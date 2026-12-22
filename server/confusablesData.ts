export type ConfusableCategory = "meaning" | "sound" | "traps" | "grammar";

export interface ConfusableSide {
  word: string;
  pronAr: string;
  meaningAr: string;
  example: string;
  exampleAr: string;
}

export interface ConfusableEntry {
  id: string;
  cat: ConfusableCategory;
  title: string;
  ruleAr: string;
  sides: ConfusableSide[];
  mistakeEx?: string;
  correctEx?: string;
  quiz?: {
    sentence: string;
    answer: string;
    options: string[];
  };
}

export const ENGLISH_CONFUSABLES: ConfusableEntry[] = [
  // ==================== 1. MEANING & USAGE TRAPS (40) ====================
  {
    id: "m-make-do",
    cat: "meaning",
    title: "make vs do",
    ruleAr: "make لصنع أو إنتاج شيء جديد أو قرار، أما do فأداء عمل أو واجب أو نشاط عام.",
    sides: [
      { word: "make", pronAr: "مَيك", meaningAr: "يصنع / يرتكب / يتّخذ قراراً", example: "She made a cup of coffee and made a decision.", exampleAr: "صنعت فنجان قهوة واتخذت قراراً." },
      { word: "do", pronAr: "دو", meaningAr: "يفعل / يؤدي عملاً أو واجباً", example: "I need to do my homework and do the dishes.", exampleAr: "أحتاج أن أؤدي واجبي وأغسل الصحون." },
    ],
    mistakeEx: "I did a mistake.",
    correctEx: "I made a mistake.",
    quiz: { sentence: "Please don't ___ the same mistake again.", answer: "make", options: ["make", "do"] },
  },
  {
    id: "m-say-tell",
    cat: "meaning",
    title: "say vs tell vs speak vs talk",
    ruleAr: "say للكلام المنقول (بدون شخص مباشر أو بـ to)، tell لإخبار شخص محدد فوراً، speak للغات والرسميات، talk للدردشة.",
    sides: [
      { word: "say", pronAr: "سَي", meaningAr: "يقول (القول نفسه)", example: "He said that he was tired.", exampleAr: "قال إنه كان متعباً." },
      { word: "tell", pronAr: "تِل", meaningAr: "يُخبر شخصاً (يلزم مفعول به)", example: "She told me the truth immediately.", exampleAr: "أخبرتني الحقيقة فوراً." },
      { word: "speak / talk", pronAr: "سبيك / توك", meaningAr: "يتحدث لغة / يدردش مع شخص", example: "I speak Arabic and want to talk to you.", exampleAr: "أتحدث العربية وأريد التحدث معك." },
    ],
    mistakeEx: "He said me the secret.",
    correctEx: "He told me the secret.",
    quiz: { sentence: "Could you ___ me what time the train leaves?", answer: "tell", options: ["say", "tell"] },
  },
  {
    id: "m-listen-hear",
    cat: "meaning",
    title: "listen (to) vs hear",
    ruleAr: "hear سماع الصوت الذي يصل لأذنك دون قصد، أما listen to فهو الإنصات بتركيز وإرادة.",
    sides: [
      { word: "hear", pronAr: "هير", meaningAr: "يسمع (تلقائياً بدون قصد)", example: "Did you hear that loud noise outside?", exampleAr: "هل سمعت ذلك الضجيج بالخارج؟" },
      { word: "listen to", pronAr: "لِسِن تو", meaningAr: "يستمع / ينصت بانتباه", example: "I listen to English podcasts every morning.", exampleAr: "أستمع إلى البودكاست الإنجليزي كل صباح." },
    ],
    mistakeEx: "I am hearing music right now.",
    correctEx: "I am listening to music right now.",
    quiz: { sentence: "Wait, be quiet! Can you ___ someone knocking?", answer: "hear", options: ["hear", "listen"] },
  },
  {
    id: "m-see-look-watch",
    cat: "meaning",
    title: "see vs look (at) vs watch",
    ruleAr: "see تقع عينك عليه، look توجّه نظرك إليه قصداً، watch تتابع شيئاً يتحرك (تلفاز/مباراة).",
    sides: [
      { word: "see", pronAr: "سي", meaningAr: "يرى (بشكل طبيعي أو مصادفة)", example: "I saw Ahmed at the mall yesterday.", exampleAr: "رأيت أحمد في المول أمس." },
      { word: "look at", pronAr: "لوك آت", meaningAr: "ينظر إلى شيء ثابت بتركيز", example: "Look at this photo carefully.", exampleAr: "انظر إلى هذه الصورة بتمعّن." },
      { word: "watch", pronAr: "واتش", meaningAr: "يشاهد حدثاً متحركاً", example: "We watched a great documentary last night.", exampleAr: "شاهدنا وثائقياً رائعاً الليلة الماضية." },
    ],
    quiz: { sentence: "Let's stay home and ___ the football match.", answer: "watch", options: ["watch", "look", "see"] },
  },
  {
    id: "m-borrow-lend",
    cat: "meaning",
    title: "borrow vs lend",
    ruleAr: "borrow معناها تأخذ سلفة من شخص (تستعير)، أما lend فتعطي سلفة لشخص (تُقرض).",
    sides: [
      { word: "borrow", pronAr: "بورو", meaningAr: "يستعير (يأخذ من غيره)", example: "Can I borrow your charger for ten minutes?", exampleAr: "هل يمكنني استعارة شاحنك لعشر دقائق؟" },
      { word: "lend", pronAr: "لِند", meaningAr: "يُعير / يُقرض (يعطي لغيره)", example: "Could you lend me some cash until Friday?", exampleAr: "هل يمكنك إقراضي بعض المال حتى الجمعة؟" },
    ],
    mistakeEx: "Can you borrow me your pen?",
    correctEx: "Can you lend me your pen?",
    quiz: { sentence: "I forgot my umbrella; can I ___ yours?", answer: "borrow", options: ["borrow", "lend"] },
  },
  {
    id: "m-bring-take",
    cat: "meaning",
    title: "bring vs take",
    ruleAr: "bring إحضار الشيء باتجاه المكان الذي يتحدث منه الشخص (إلى هنا)، take أخذه بعيداً (إلى هناك).",
    sides: [
      { word: "bring", pronAr: "برِنغ", meaningAr: "يُحضر (نحو المتكلم)", example: "Please bring your passport when you come here.", exampleAr: "أحضر جواز سفرك عند مجيئك إلى هنا." },
      { word: "take", pronAr: "تَيك", meaningAr: "يأخذ (بعيداً إلى مكان آخر)", example: "Take an umbrella with you when you go out.", exampleAr: "خذ مظلة معك عندما تخرج." },
    ],
    quiz: { sentence: "Don't forget to ___ your jacket when you leave!", answer: "take", options: ["take", "bring"] },
  },
  {
    id: "m-win-earn-beat",
    cat: "meaning",
    title: "win vs earn vs beat",
    ruleAr: "win للفوز بمسابقة أو جائزة، earn لكسب المال مقابل عملك، beat لهزيمة خصم أو فريق.",
    sides: [
      { word: "win", pronAr: "وِن", meaningAr: "يفوز (ببطولة / جائزة / مباراة)", example: "Our team won the championship.", exampleAr: "فاز فريقنا بالبطولة." },
      { word: "earn", pronAr: "إيرن", meaningAr: "يكسب مالاً أو احتراماً بجهد", example: "She earns a good salary as a surgeon.", exampleAr: "تكسب راتباً جيداً كجرّاحة." },
      { word: "beat", pronAr: "بيت", meaningAr: "يهزم شخصاً أو فريقاً منافساً", example: "We beat them three to one.", exampleAr: "هزمناهم ثلاثة مقابل واحد." },
    ],
    mistakeEx: "How much do you win in your job?",
    correctEx: "How much do you earn in your job?",
    quiz: { sentence: "He works hard to ___ enough money for his family.", answer: "earn", options: ["earn", "win", "beat"] },
  },
  {
    id: "m-job-work",
    cat: "meaning",
    title: "job vs work",
    ruleAr: "job اسم معدود يشير للوظيفة أو المنصب (a job / jobs)، أما work ففعل أو اسم غير معدود (لا نضع له a أو s بمعنى العمل).",
    sides: [
      { word: "job", pronAr: "جوب", meaningAr: "وظيفة / مهنة (معدود)", example: "He found a great new job in Dubai.", exampleAr: "وجد وظيفة جديدة رائعة في دبي." },
      { word: "work", pronAr: "ويرك", meaningAr: "عمل / مجهود (غير معدود)", example: "I have a lot of work to finish today.", exampleAr: "لدي الكثير من العمل لأنهيه اليوم." },
    ],
    mistakeEx: "I have a good work.",
    correctEx: "I have a good job.",
    quiz: { sentence: "She applied for a ___ at an international hospital.", answer: "job", options: ["job", "work"] },
  },
  {
    id: "m-house-home",
    cat: "meaning",
    title: "house vs home",
    ruleAr: "house هو المبنى المادي نفسه، أما home فهو بيتك/مسكنك بمعناه العاطفي وبدون حرف جر (go home).",
    sides: [
      { word: "house", pronAr: "هاوس", meaningAr: "منزل (المبنى الجدران والغرف)", example: "They bought a white house with a garden.", exampleAr: "اشتروا منزلاً أبيض مع حديقة." },
      { word: "home", pronAr: "هوم", meaningAr: "البيت / الوطن / المأوى", example: "I'm tired, I just want to go home.", exampleAr: "أنا متعب، أريد فقط العودة للبيت." },
    ],
    mistakeEx: "I am going to home.",
    correctEx: "I am going home.",
    quiz: { sentence: "It's getting late; let's go ___ now.", answer: "home", options: ["home", "house"] },
  },
  {
    id: "m-miss-lose",
    cat: "meaning",
    title: "miss vs lose",
    ruleAr: "miss لتفويت موعد/قطار/فرصة أو للاشتياق لشخص، أما lose فلضياع شيء مملوك أو خسارة مباراة.",
    sides: [
      { word: "miss", pronAr: "مِس", meaningAr: "يفوّت (رحلة/فرصة) أو يشتاق", example: "Hurry up or we'll miss the flight!", exampleAr: "أسرع وإلا ستفوتنا الرحلة!" },
      { word: "lose", pronAr: "لوز", meaningAr: "يفقد شيئاً أو يخسر", example: "I lost my wallet on the bus.", exampleAr: "أضعت محفظتي في الحافلة." },
    ],
    mistakeEx: "I lost the bus this morning.",
    correctEx: "I missed the bus this morning.",
    quiz: { sentence: "If you leave late, you will ___ the morning train.", answer: "miss", options: ["miss", "lose"] },
  },
  {
    id: "m-remember-remind",
    cat: "meaning",
    title: "remember vs remind",
    ruleAr: "remember تتذكر من تلقاء نفسك، أما remind فشخص أو شيء يُذكّرك بشيء.",
    sides: [
      { word: "remember", pronAr: "رِميمبَر", meaningAr: "يتذكّر (بنفسه)", example: "I remember meeting him two years ago.", exampleAr: "أتذكر أنني قابلته قبل سنتين." },
      { word: "remind", pronAr: "رِمايند", meaningAr: "يُذكِّر شخصاً", example: "Please remind me to call the bank.", exampleAr: "من فضلك ذكّرني بالاتصال بالبنك." },
    ],
    mistakeEx: "Remember me to buy milk.",
    correctEx: "Remind me to buy milk.",
    quiz: { sentence: "Can you ___ me to lock the door before we leave?", answer: "remind", options: ["remember", "remind"] },
  },
  {
    id: "m-wait-expect-hope",
    cat: "meaning",
    title: "wait vs expect vs hope",
    ruleAr: "wait للانتظار الجسدي في مكان/لوقت، expect لتوقّع حدوث شيء بناءً على منطق، hope للتمني والأمل.",
    sides: [
      { word: "wait (for)", pronAr: "ويت", meaningAr: "ينتظر شخصاً أو شيئاً", example: "We waited for the taxi for twenty minutes.", exampleAr: "انتظرنا التاكسي عشرين دقيقة." },
      { word: "expect", pronAr: "إكسبيكت", meaningAr: "يتوقّع (حدوث أمر مرجّح)", example: "I expect the package to arrive tomorrow.", exampleAr: "أتوقع وصول الطرد غداً." },
      { word: "hope", pronAr: "هوب", meaningAr: "يأمل / يتمنى", example: "I hope you feel better very soon.", exampleAr: "أتمنى أن تشعر بتحسن قريباً." },
    ],
    quiz: { sentence: "I'm ___ for my friend outside the café.", answer: "waiting", options: ["waiting", "expecting", "hoping"] },
  },
  {
    id: "m-fun-funny",
    cat: "meaning",
    title: "fun vs funny",
    ruleAr: "fun ممتع ومسلي (تجربة جميلة)، أما funny فمضحك (يثير الضحك).",
    sides: [
      { word: "fun", pronAr: "فان", meaningAr: "ممتع / مُسلٍّ", example: "Learning with real videos is really fun.", exampleAr: "التعلم بالفيديوهات الحقيقية ممتع حقاً." },
      { word: "funny", pronAr: "فاني", meaningAr: "مُضحك / طريف", example: "He told a really funny joke.", exampleAr: "حكى نكتة مضحكة جداً." },
    ],
    quiz: { sentence: "We had so much ___ at the beach today!", answer: "fun", options: ["fun", "funny"] },
  },
  {
    id: "m-good-well",
    cat: "meaning",
    title: "good vs well",
    ruleAr: "good صفة تصف الأسماء (a good driver)، أما well فظرف يصف كيفية أداء الفعل (drives well) أو بمعنى بصحة جيدة.",
    sides: [
      { word: "good", pronAr: "غود", meaningAr: "جيد (صفة للشيء/الشخص)", example: "She is a good English speaker.", exampleAr: "هي متحدثة إنجليزية جيدة." },
      { word: "well", pronAr: "ويل", meaningAr: "بشكل جيد (ظرف للفعل) / بصحة طيبة", example: "She speaks English very well.", exampleAr: "هي تتحدث الإنجليزية بشكل جيد جداً." },
    ],
    mistakeEx: "You did good today.",
    correctEx: "You did well today.",
    quiz: { sentence: "Did the interview go ___?", answer: "well", options: ["good", "well"] },
  },
  {
    id: "m-hard-hardly",
    cat: "meaning",
    title: "hard vs hardly",
    ruleAr: "انتبه! hard معناها بجد/صعب، أما hardly فتعني بالكاد / لا يكاد (نفي تقريباً ولا تأخذ -ly لتوكيد الجد!).",
    sides: [
      { word: "hard", pronAr: "هارد", meaningAr: "بجدّ واجتهاد / صلب / صعب", example: "He works hard every single day.", exampleAr: "يعمل بجد كل يوم." },
      { word: "hardly", pronAr: "هاردلي", meaningAr: "بالكاد / قليلاً جداً", example: "I could hardly hear him in that noise.", exampleAr: "بالكاد استطعت سماعه وسط الضجيج." },
    ],
    mistakeEx: "She studies hardly for exams.",
    correctEx: "She studies hard for exams.",
    quiz: { sentence: "I'm exhausted; I could ___ sleep last night.", answer: "hardly", options: ["hard", "hardly"] },
  },
  {
    id: "m-affect-effect",
    cat: "meaning",
    title: "affect vs effect",
    ruleAr: "affect فعل معناه يؤثّر على، أما effect فاسم معناه التأثير أو الأثر نفسه.",
    sides: [
      { word: "affect (فعل)", pronAr: "أَفيكت", meaningAr: "يؤثّر على", example: "Lack of sleep affects your memory.", exampleAr: "قلة النوم تؤثر على ذاكرتك." },
      { word: "effect (اسم)", pronAr: "إيفيكت", meaningAr: "تأثير / نتيجة", example: "Coffee has an immediate effect on focus.", exampleAr: "للقهوة تأثير فوري على التركيز." },
    ],
    quiz: { sentence: "Stress can negatively ___ your health.", answer: "affect", options: ["affect", "effect"] },
  },
  {
    id: "m-advice-advise",
    cat: "meaning",
    title: "advice vs advise",
    ruleAr: "advice بالـ c اسم غير معدود (نصيحة)، أما advise بالـ s ففعل معناه ينصح.",
    sides: [
      { word: "advice (اسم)", pronAr: "أَدفايس", meaningAr: "نصيحة (لا تُجمع بـ s)", example: "Thank you for that great advice.", exampleAr: "شكراً على هذه النصيحة الرائعة." },
      { word: "advise (فعل)", pronAr: "أَدفايز", meaningAr: "ينصح", example: "I advise you to start slowly.", exampleAr: "أنصحك أن تبدأ بهدوء." },
    ],
    mistakeEx: "He gave me some advices.",
    correctEx: "He gave me some advice.",
    quiz: { sentence: "Doctors ___ drinking water regularly.", answer: "advise", options: ["advice", "advise"] },
  },
  {
    id: "m-breath-breathe",
    cat: "meaning",
    title: "breath vs breathe",
    ruleAr: "breath بدون e اسم (نَفَس)، أما breathe بالـ e ففعل (يتنفّس) وتُلفظ الـ th فيها ذ.",
    sides: [
      { word: "breath (اسم)", pronAr: "برِث", meaningAr: "نَفَس", example: "Take a deep breath and relax.", exampleAr: "خذ نَفَساً عميقاً واسترخِ." },
      { word: "breathe (فعل)", pronAr: "بريذ", meaningAr: "يتنفّس", example: "It's easier to breathe fresh air here.", exampleAr: "من الأسهل تنفّس الهواء النقي هنا." },
    ],
    quiz: { sentence: "Close your eyes and ___ slowly.", answer: "breathe", options: ["breath", "breathe"] },
  },
  {
    id: "m-lose-loose",
    cat: "meaning",
    title: "lose vs loose",
    ruleAr: "lose بـ o واحدة فعل (يفقد/يخسر)، أما loose بـ oo صفة (فضفاض/واسع/مرتخٍ).",
    sides: [
      { word: "lose", pronAr: "لوز", meaningAr: "يفقد / يخسر", example: "Don't lose your boarding pass.", exampleAr: "لا تُضِع بطاقة الصعود." },
      { word: "loose", pronAr: "لوس", meaningAr: "فضفاض / غير مشدود", example: "This shirt is a little loose on me.", exampleAr: "هذا القميص واسع قليلاً عليّ." },
    ],
    quiz: { sentence: "Make sure the screw isn't ___.", answer: "loose", options: ["lose", "loose"] },
  },
  {
    id: "m-accept-except",
    cat: "meaning",
    title: "accept vs except",
    ruleAr: "accept فعل معناه يقبل/يوافق، أما except فحرف جر معناه ما عدا / باستثناء.",
    sides: [
      { word: "accept", pronAr: "أَكسِبت", meaningAr: "يقبل", example: "Do you accept credit cards here?", exampleAr: "هل تقبلون البطاقات البنكية هنا؟" },
      { word: "except", pronAr: "إكسِبت", meaningAr: "ما عدا / باستثناء", example: "Everyone came except Kareem.", exampleAr: "حضر الجميع ما عدا كريم." },
    ],
    quiz: { sentence: "The store is open every day ___ Sunday.", answer: "except", options: ["accept", "except"] },
  },
  {
    id: "m-among-between",
    cat: "meaning",
    title: "between vs among",
    ruleAr: "between بين طرفين أو عناصر واضحة محددة، أما among فوسط مجموعة كبيرة (3 فأكثر).",
    sides: [
      { word: "between", pronAr: "بِتوين", meaningAr: "بين (اثنين أو نقاط محددة)", example: "The café is between the bank and the pharmacy.", exampleAr: "المقهى بين البنك والصيدلية." },
      { word: "among", pronAr: "أَمانغ", meaningAr: "وسط / ضمن مجموعة", example: "She felt comfortable among her friends.", exampleAr: "شعرت بالراحة وسط أصدقائها." },
    ],
    quiz: { sentence: "Keep this secret just ___ you and me.", answer: "between", options: ["between", "among"] },
  },
  {
    id: "m-beside-besides",
    cat: "meaning",
    title: "beside vs besides",
    ruleAr: "beside بدون s معناها بجانب (مكانياً)، أما besides بالـ s فمعناها بالإضافة إلى / علاوة على ذلك.",
    sides: [
      { word: "beside", pronAr: "بِسايد", meaningAr: "بجانب (بجوار)", example: "Come sit beside me.", exampleAr: "تعال اجلس بجانبي." },
      { word: "besides", pronAr: "بِسايدز", meaningAr: "علاوةً على ذلك / بالإضافة إلى", example: "Besides Arabic, she speaks French.", exampleAr: "بالإضافة للعربية، تتحدث الفرنسية." },
    ],
    quiz: { sentence: "Who was sitting ___ you on the plane?", answer: "beside", options: ["beside", "besides"] },
  },
  {
    id: "m-raise-rise",
    cat: "meaning",
    title: "raise vs rise",
    ruleAr: "raise ترفع شيئاً (يحتاج مفعولاً به)، أما rise فيرتفع أو يشرق من تلقاء نفسه (بدون مفعول به).",
    sides: [
      { word: "raise", pronAr: "رَيز", meaningAr: "يرفع شيئاً (يداً / سعراً)", example: "Please raise your hand if you have a question.", exampleAr: "ارفع يدك إذا كان لديك سؤال." },
      { word: "rise", pronAr: "رايز", meaningAr: "يرتفع / تشرق الشمس", example: "Prices tend to rise in the summer.", exampleAr: "تميل الأسعار للارتفاع صيفاً." },
    ],
    quiz: { sentence: "The sun ___ in the east every morning.", answer: "rises", options: ["raises", "rises"] },
  },
  {
    id: "m-fit-suit",
    cat: "meaning",
    title: "fit vs suit",
    ruleAr: "fit للمقاس والحجم (واسع/ضيق/مضبوط)، أما suit فللمظهر واللون أو لكون الوقت/الشيء مناسباً لك.",
    sides: [
      { word: "fit", pronAr: "فِت", meaningAr: "يناسب في المقاس والحجم", example: "These shoes fit me perfectly.", exampleAr: "هذا الحذاء يناسب مقاسي تماماً." },
      { word: "suit", pronAr: "سوت", meaningAr: "يليق بك / يناسب جدولك", example: "Dark blue really suits you; does Friday suit you?", exampleAr: "الأزرق الداكن يليق بك؛ وهل يناسبك الجمعة؟" },
    ],
    quiz: { sentence: "I love the jacket, and the color really ___ you!", answer: "suits", options: ["fits", "suits"] },
  },
  {
    id: "m-dress-wear-puton",
    cat: "meaning",
    title: "wear vs put on vs dress",
    ruleAr: "wear حالة ارتداء الملابس حالياً، put on لحظة لبس قطعة واحدة، get dressed ارتداء الملابس عموماً (بدون ذكر القطعة).",
    sides: [
      { word: "wear", pronAr: "وِير", meaningAr: "يرتدي (حالة مستمرة)", example: "He is wearing a black coat today.", exampleAr: "يرتدي معطفاً أسود اليوم." },
      { word: "put on", pronAr: "بوت أون", meaningAr: "يلبس / يضع (لحظة الفعل)", example: "Put on your jacket, it's cold outside.", exampleAr: "البس سترتك، الجو بارد بالخارج." },
      { word: "get dressed", pronAr: "غِت درِست", meaningAr: "يرتدي ملابسه (عامة)", example: "Give me five minutes to get dressed.", exampleAr: "أمهلني خمس دقائق لأرتدي ملابسي." },
    ],
    quiz: { sentence: "Wait a moment, let me ___ my shoes first.", answer: "put on", options: ["wear", "put on", "dress"] },
  },
  {
    id: "m-price-cost",
    cat: "meaning",
    title: "price vs cost",
    ruleAr: "price سعر البيع المكتوب على السلعة، أما cost فالتكلفة المالية أو المجهود الكلي، وتُستعمل كفعل أيضاً (it costs $10).",
    sides: [
      { word: "price", pronAr: "برايس", meaningAr: "السعر المكتوب للبيع", example: "What is the price of this laptop?", exampleAr: "ما سعر هذا اللابتوب؟" },
      { word: "cost", pronAr: "كوست", meaningAr: "التكلفة / يكلّف (فعل)", example: "How much does this repair cost?", exampleAr: "كم يكلف هذا الإصلاح؟" },
    ],
    quiz: { sentence: "How much did the tickets ___?", answer: "cost", options: ["price", "cost"] },
  },
  {
    id: "m-arrive-reach",
    cat: "meaning",
    title: "arrive vs reach",
    ruleAr: "arrive تأخذ دائماً حرف جر (arrive at لمكان صغير / arrive in لمدينة أو بلد)، أما reach فتأتي مباشرةً بدون حرف جر.",
    sides: [
      { word: "arrive at / in", pronAr: "أَرايف", meaningAr: "يصل إلى (مع حرف جر)", example: "We arrived at the airport / arrived in London.", exampleAr: "وصلنا إلى المطار / إلى لندن." },
      { word: "reach", pronAr: "ريتش", meaningAr: "يصل إلى (بدون حرف جر)", example: "We reached the hotel before midnight.", exampleAr: "وصلنا الفندق قبل منتصف الليل." },
    ],
    mistakeEx: "We arrived to the hotel.",
    correctEx: "We arrived at the hotel.",
    quiz: { sentence: "Call me as soon as you ___ the station.", answer: "reach", options: ["arrive", "reach"] },
  },
  {
    id: "m-teach-learn",
    cat: "meaning",
    title: "teach vs learn",
    ruleAr: "teach يعني تُعلِّم غيرك (تُدرِّس)، أما learn فتعني تتعلّم أنت بنفسك.",
    sides: [
      { word: "teach", pronAr: "تيتش", meaningAr: "يُعلِّم / يُدرِّس", example: "She teaches medical students.", exampleAr: "هي تدرّس طلاب الطب." },
      { word: "learn", pronAr: "ليرن", meaningAr: "يتعلّم", example: "I am learning three phrases a day.", exampleAr: "أنا أتعلّم ثلاث عبارات يومياً." },
    ],
    mistakeEx: "Can you learn me how to drive?",
    correctEx: "Can you teach me how to drive?",
    quiz: { sentence: "Could you ___ me how to pronounce this?", answer: "teach", options: ["teach", "learn"] },
  },
  {
    id: "m-travel-trip",
    cat: "meaning",
    title: "travel vs trip vs journey",
    ruleAr: "travel السفر بشكل عام (فعل أو اسم غير معدود)، trip رحلة محددة قصيرة ذهاباً وإياباً، journey مسافة الانتقال من نقطة لأخرى.",
    sides: [
      { word: "travel", pronAr: "ترافِل", meaningAr: "السفر عامة / يسافر", example: "I love to travel by train.", exampleAr: "أحب السفر بالقطار." },
      { word: "trip", pronAr: "ترِب", meaningAr: "رحلة قصيرة (عمل / سياحة)", example: "How was your business trip to Ankara?", exampleAr: "كيف كانت رحلة عملك إلى أنقرة؟" },
      { word: "journey", pronAr: "جيرني", meaningAr: "مشوار الانتقال / الرحلة الطويلة", example: "The car journey took four hours.", exampleAr: "استغرقت رحلة السيارة أربع ساعات." },
    ],
    quiz: { sentence: "Have a safe ___ back home!", answer: "trip", options: ["travel", "trip"] },
  },
  {
    id: "m-bored-boring",
    cat: "meaning",
    title: "-ed vs -ing (bored / boring · interested / interesting)",
    ruleAr: "الصفة المنتهية بـ -ed تصف شعور الشخص، والمنتهية بـ -ing تصف الشيء أو الشخص الذي يسبب هذا الشعور.",
    sides: [
      { word: "bored / tired / interested", pronAr: "-إد", meaningAr: "يشعر بالملل / التعب / الاهتمام", example: "I'm bored and tired after work.", exampleAr: "أشعر بالملل والتعب بعد العمل." },
      { word: "boring / tiring / interesting", pronAr: "-إنغ", meaningAr: "مُمل / مُتعِب / مثير للاهتمام", example: "The movie was boring, not interesting.", exampleAr: "كان الفيلم مُملاً وغير ممتع." },
    ],
    mistakeEx: "I am boring today.",
    correctEx: "I am bored today.",
    quiz: { sentence: "This book is really ___! You should read it.", answer: "interesting", options: ["interested", "interesting"] },
  },
  {
    id: "m-alone-lonely",
    cat: "meaning",
    title: "alone vs lonely",
    ruleAr: "alone معناها بمفردك (حالة جسدية قد تكون مريحة)، أما lonely فتعني تشعر بالوحدة والحزن.",
    sides: [
      { word: "alone", pronAr: "أَلون", meaningAr: "بمفرده (وحده فقط)", example: "I prefer studying alone in the morning.", exampleAr: "أفضل الدراسة بمفردي صباحاً." },
      { word: "lonely", pronAr: "لونلي", meaningAr: "يشعر بالوحدة والحنين", example: "Moving to a new city felt lonely at first.", exampleAr: "كان الانتقال لمدينة جديدة يشعرني بالوحدة بالبداية." },
    ],
    quiz: { sentence: "He lives ___, but he is never ___ because of his friends.", answer: "alone", options: ["alone", "lonely"] },
  },
  {
    id: "m-quiet-quite",
    cat: "meaning",
    title: "quiet vs quite",
    ruleAr: "لاحظ مكان حرف e! quiet معناها هادئ، أما quite فمعناها إلى حد ما / تماماً.",
    sides: [
      { word: "quiet", pronAr: "كوايَت", meaningAr: "هادئ / ساكن", example: "Please be quiet in the library.", exampleAr: "من فضلك كن هادئاً في المكتبة." },
      { word: "quite", pronAr: "كوايت", meaningAr: "إلى حد كبير / تماماً", example: "The test was quite easy today.", exampleAr: "كان الاختبار سهلاً إلى حد كبير اليوم." },
    ],
    quiz: { sentence: "Could you request a ___ room away from the street?", answer: "quiet", options: ["quiet", "quite"] },
  },
  {
    id: "m-sensitive-sensible",
    cat: "meaning",
    title: "sensitive vs sensible",
    ruleAr: "sensitive معناها حسّاس عاطفياً أو جسدياً، أما sensible فمعناها عاقل وحكيم ومنطقي!",
    sides: [
      { word: "sensitive", pronAr: "سِنسِتِف", meaningAr: "حسّاس (يتأثر بسرعة)", example: "My skin is sensitive to the sun.", exampleAr: "بشرتي حساسة للشمس." },
      { word: "sensible", pronAr: "سِنسِبِل", meaningAr: "عاقل / حكيم / منطقي", example: "Saving part of your income is a sensible decision.", exampleAr: "ادخار جزء من دخلك قرار حكيم." },
    ],
    quiz: { sentence: "Always wear ___ shoes when walking all day.", answer: "sensible", options: ["sensitive", "sensible"] },
  },
  {
    id: "m-invent-discover",
    cat: "meaning",
    title: "invent vs discover",
    ruleAr: "invent اختراع شيء جديد لم يكن موجوداً (الهاتف)، discover اكتشاف شيء موجود أصلاً بالطبيعة (كوكب/علاج).",
    sides: [
      { word: "invent", pronAr: "إنفِنت", meaningAr: "يخترع شيئاً جديداً", example: "Who invented the telephone?", exampleAr: "من اخترع الهاتف؟" },
      { word: "discover", pronAr: "دِسكافَر", meaningAr: "يكتشف شيئاً موجوداً مسبقاً", example: "Scientists discovered a new planet.", exampleAr: "اكتشف العلماء كوكباً جديداً." },
    ],
    quiz: { sentence: "Alexander Fleming ___ penicillin by accident.", answer: "discovered", options: ["invented", "discovered"] },
  },
  {
    id: "m-rob-steal",
    cat: "meaning",
    title: "rob vs steal",
    ruleAr: "rob نسرق المكان أو الشخص (rob a bank / rob a tourist)، أما steal فنسرق الشيء نفسه (steal money / steal a phone).",
    sides: [
      { word: "rob (شخص/مكان)", pronAr: "روب", meaningAr: "يسطو على شخص أو بنك", example: "They robbed the jewelry store at night.", exampleAr: "سطوا على محل المجوهرات ليلاً." },
      { word: "steal (الشيء)", pronAr: "ستيل", meaningAr: "يسرق شيئاً محدداً", example: "Someone stole my phone at the station.", exampleAr: "سرق أحدهم هاتفي في المحطة." },
    ],
    mistakeEx: "Someone robbed my phone.",
    correctEx: "Someone stole my phone.",
    quiz: { sentence: "Watch your pockets so no one ___ your wallet.", answer: "steals", options: ["robs", "steals"] },
  },
  {
    id: "m-historic-historical",
    cat: "meaning",
    title: "historic vs historical",
    ruleAr: "historic حدث عظيم أو مكان مفصلي في التاريخ، أما historical فأي شيء مرتبط بدراسة التاريخ (رواية/وثيقة).",
    sides: [
      { word: "historic", pronAr: "هستورِك", meaningAr: "تاريخي ومهم ومؤثر", example: "Today is a historic moment for the city.", exampleAr: "اليوم لحظة تاريخية للمدينة." },
      { word: "historical", pronAr: "هستورِكَل", meaningAr: "متعلق بالتاريخ (دراسة/فيلم)", example: "I enjoy reading historical novels.", exampleAr: "أستمتع بقراءة الروايات التاريخية." },
    ],
  },
  {
    id: "m-economic-economical",
    cat: "meaning",
    title: "economic vs economical",
    ruleAr: "economic خاص بعلم الاقتصاد والأموال، أما economical فمعناها موفّر واقتصادي في الصرف والوقود.",
    sides: [
      { word: "economic", pronAr: "إيكونومِك", meaningAr: "اقتصادي (خاص بالاقتصاد)", example: "The country announced a new economic plan.", exampleAr: "أعلنت الدولة خطة اقتصادية جديدة." },
      { word: "economical", pronAr: "إيكونومِكَل", meaningAr: "موفّر / غير مُسرف", example: "Small hybrid cars are very economical.", exampleAr: "السيارات الهجينة الصغيرة موفّرة جداً." },
    ],
  },
  {
    id: "m-farther-further",
    cat: "meaning",
    title: "farther vs further",
    ruleAr: "farther للمسافة الجغرافية الملموسة (أبعد مسافةً)، أما further فلمزيد من التفاصيل أو خطوة إضافية (معنوي أو مسافة).",
    sides: [
      { word: "farther", pronAr: "فارذَر", meaningAr: "أبعد مسافةً", example: "The airport is farther from downtown than I thought.", exampleAr: "المطار أبعد عن وسط المدينة مما ظننت." },
      { word: "further", pronAr: "فيرذَر", meaningAr: "إضافي / مزيد من", example: "Contact us if you need any further information.", exampleAr: "تواصل معنا إذا احتجت أي معلومات إضافية." },
    ],
    quiz: { sentence: "Let's discuss this in ___ detail tomorrow.", answer: "further", options: ["farther", "further"] },
  },
  {
    id: "m-tall-high",
    cat: "meaning",
    title: "tall vs high",
    ruleAr: "tall للأشخاص والأشياء الطويلة الرفيعة المرتكزة على الأرض (شخص/شجرة/برج)، high للارتفاع عن الأرض أو الدرجات والأسعار (جبل/طائرة/سعر).",
    sides: [
      { word: "tall", pronAr: "تول", meaningAr: "طويل القامة / شاهق", example: "My brother is very tall.", exampleAr: "أخي طويل القامة جداً." },
      { word: "high", pronAr: "هاي", meaningAr: "مرتفع / عالٍ (جبل / ضغط / سعر)", example: "Prices are high and the mountain is high.", exampleAr: "الأسعار مرتفعة والجبل عالٍ." },
    ],
    mistakeEx: "He is very high.",
    correctEx: "He is very tall.",
    quiz: { sentence: "Blood pressure shouldn't stay too ___.", answer: "high", options: ["tall", "high"] },
  },
  {
    id: "m-sympathy-empathy",
    cat: "meaning",
    title: "sympathy vs empathy",
    ruleAr: "sympathy تعاطف وشعور بالأسف تجاه شخص من الخارج، أما empathy فتقمّص مشاعره كأنك تعيشها معه.",
    sides: [
      { word: "sympathy", pronAr: "سِمبَثي", meaningAr: "تعاطف ومواساة", example: "We offered our sympathy after the bad news.", exampleAr: "قدّمنا مواساتنا بعد الخبر السيئ." },
      { word: "empathy", pronAr: "إمبَثي", meaningAr: "تفهّم عميق لمشاعر الآخر", example: "A great teacher listens with genuine empathy.", exampleAr: "المعلم الرائع ينصت بتفهّم عميق." },
    ],
  },

  // ==================== 2. PRONUNCIATION, MINIMAL PAIRS & HOMOPHONES (45) ====================
  {
    id: "s-ship-sheep",
    cat: "sound",
    title: "ship vs sheep (قصيرة vs ممدودة)",
    ruleAr: "الكسر القصير (i) مقابل المد الطويل (ee) يغيّر المعنى كلياً في الإنجليزية!",
    sides: [
      { word: "ship", pronAr: "شِب (خاطفة)", meaningAr: "سفينة", example: "The cargo ship arrived at the port.", exampleAr: "وصلت سفينة البضائع إلى الميناء." },
      { word: "sheep", pronAr: "شيييب (ممدودة)", meaningAr: "خروف / أغنام", example: "We saw sheep grazing on the hill.", exampleAr: "رأينا أغناماً ترعى على التل." },
    ],
  },
  {
    id: "s-live-leave",
    cat: "sound",
    title: "live vs leave",
    ruleAr: "live (يَعِيش) قصيرة جداً بالكسرة، أما leave (يغادر) فتمد فيها الياء بشكل واضح!",
    sides: [
      { word: "live", pronAr: "لِف (قصيرة)", meaningAr: "يعيش / يسكن", example: "Where do you live right now?", exampleAr: "أين تعيش حالياً؟" },
      { word: "leave", pronAr: "ليييف (ممدودة)", meaningAr: "يغادر / يترك", example: "What time does our flight leave?", exampleAr: "متى تغادر رحلتنا؟" },
    ],
    quiz: { sentence: "Please don't ___ your bag unattended.", answer: "leave", options: ["live", "leave"] },
  },
  {
    id: "s-sheet-beach",
    cat: "sound",
    title: "sheet vs shit · beach vs bitch (تنبيه حرج!)",
    ruleAr: "إطالة الياء في sheet (ورقة) وbeach (شاطئ) ضرورية جداً لأن تقصيرها يحوّلها إلى ألفاظ نابية!",
    sides: [
      { word: "sheet · beach", pronAr: "شيييت · بيييتش", meaningAr: "ورقة / غطاء · شاطئ", example: "Please sign this paper sheet near the beach.", exampleAr: "وقّع هذه الورقة قرب الشاطئ." },
      { word: "تنبيه النطق القصير", pronAr: "تجنّب التقصير هنا!", meaningAr: "التقصير الخاطئ يُخرج كلمات محرجة", example: "Always stretch the 'ee' and 'ea' sound clearly.", exampleAr: "مدّ صوت الياء دائماً بوضوح في هذه الكلمات." },
    ],
  },
  {
    id: "s-feel-fill",
    cat: "sound",
    title: "feel vs fill",
    ruleAr: "feel ممدودة بمعنى يشعر، أما fill فقصيرة وخاطفة بمعنى يملأ.",
    sides: [
      { word: "feel", pronAr: "فيييل", meaningAr: "يشعر", example: "I feel much better today.", exampleAr: "أشعر بتحسن كبير اليوم." },
      { word: "fill", pronAr: "فِل", meaningAr: "يملأ", example: "Please fill out this registration form.", exampleAr: "يرجى تعبئة استمارة التسجيل هذه." },
    ],
    quiz: { sentence: "Could you ___ this bottle with cold water?", answer: "fill", options: ["feel", "fill"] },
  },
  {
    id: "s-sit-seat",
    cat: "sound",
    title: "sit vs seat",
    ruleAr: "sit فعل قصير (يجلس)، أما seat فاسم ممدود (مقعد).",
    sides: [
      { word: "sit", pronAr: "سِت", meaningAr: "يجلس (فعل)", example: "Please sit down right here.", exampleAr: "تفضل بالجلوس هنا." },
      { word: "seat", pronAr: "سيييت", meaningAr: "مقعد / كرسي (اسم)", example: "I'd like a window seat, please.", exampleAr: "أريد مقعداً عند النافذة من فضلك." },
    ],
    mistakeEx: "Please take a sit.",
    correctEx: "Please take a seat.",
  },
  {
    id: "s-sleep-slip",
    cat: "sound",
    title: "sleep vs slip",
    ruleAr: "sleep ممدودة (ينام)، أما slip فقصيرة (ينزلق / زلّة قدم).",
    sides: [
      { word: "sleep", pronAr: "سليييب", meaningAr: "ينام", example: "Try to sleep eight hours a night.", exampleAr: "حاول أن تنام ثماني ساعات ليلاً." },
      { word: "slip", pronAr: "سلِب", meaningAr: "ينزلق", example: "Be careful not to slip on the wet floor.", exampleAr: "احذر أن تنزلق على الأرض المبللة." },
    ],
  },
  {
    id: "s-cheap-sheep",
    cat: "sound",
    title: "cheap vs sheep (ch vs sh)",
    ruleAr: "cheap تبدأ بصوت (تش) قوي ومعناها رخيص، أما sheep فتبدأ بصوت (ش) ناعم ومعناها خروف.",
    sides: [
      { word: "cheap", pronAr: "تشيييب", meaningAr: "رخيص الثمن", example: "This hotel is clean and surprisingly cheap.", exampleAr: "هذا الفندق نظيف ورخيص بشكل مفاجئ." },
      { word: "sheep", pronAr: "شيييب", meaningAr: "خروف", example: "Wool comes from sheep.", exampleAr: "الصوف يأتي من الأغنام." },
    ],
  },
  {
    id: "s-full-fool",
    cat: "sound",
    title: "full vs fool · pull vs pool",
    ruleAr: "الضمة الخاطفة في full (ممتلئ) وpull (يسحب)، مقابل الواو الممدودة في fool (أحمق) وpool (مسبح).",
    sides: [
      { word: "full · pull", pronAr: "فُل · بُل (قصيرة)", meaningAr: "ممتلئ · يسحب", example: "The hotel is full; pull the door to open.", exampleAr: "الفندق ممتلئ؛ اسحب الباب للفتح." },
      { word: "fool · pool", pronAr: "فوول · بوول (طويلة)", meaningAr: "أحمق / يخدع · حوض سباحة", example: "Let's swim in the hotel pool.", exampleAr: "دعنا نسبح في مسبح الفندق." },
    ],
  },
  {
    id: "s-heart-hurt",
    cat: "sound",
    title: "heart vs hurt",
    ruleAr: "heart بفتحة طويلة صافية (هارت = قلب)، أما hurt بصوت مفخّم مضموم قليلاً (هِيرت = يؤلم/يجرح).",
    sides: [
      { word: "heart", pronAr: "هارت", meaningAr: "قلب", example: "She has a very kind heart.", exampleAr: "لديها قلب طيب جداً." },
      { word: "hurt", pronAr: "هيرت", meaningAr: "يؤلم / يُؤذي", example: "My back hurts after lifting that box.", exampleAr: "ظهري يؤلمني بعد رفع ذلك الصندوق." },
    ],
    quiz: { sentence: "Does your knee still ___ when you walk?", answer: "hurt", options: ["heart", "hurt"] },
  },
  {
    id: "s-walk-work",
    cat: "sound",
    title: "walk vs work · word vs world",
    ruleAr: "في walk الـ l صامتة وتُنطق (ووك)، أما work فـ (ويرك). وword كلمة بينما world فيها L وتُنطق (ويرلد).",
    sides: [
      { word: "walk · word", pronAr: "ووك · ويرد", meaningAr: "يمشي · كلمة", example: "I walk to work and learn a new word.", exampleAr: "أمشي إلى العمل وأتعلم كلمة جديدة." },
      { word: "work · world", pronAr: "ويرك · ويرلد", meaningAr: "يعمل · العالَم", example: "People around the world work hard.", exampleAr: "الناس حول العالم يعملون بجد." },
    ],
  },
  {
    id: "s-bad-bed-pen-pan",
    cat: "sound",
    title: "bad vs bed · pen vs pan",
    ruleAr: "الفتحة الواسعة المفتوحة (a) في bad (سيئ) وpan (مقلاة)، مقابل الفتحة الخفيفة المائلة للكسرة (e) في bed (سرير) وpen (قلم).",
    sides: [
      { word: "bad · pan", pronAr: "باااد · بااان", meaningAr: "سيئ · مقلاة", example: "That's a bad pan for frying eggs.", exampleAr: "تلك مقلاة سيئة لقلي البيض." },
      { word: "bed · pen", pronAr: "بِد · بِن", meaningAr: "سرير · قلم حبر", example: "Leave the pen on the desk beside the bed.", exampleAr: "اترك القلم على الطاولة بجانب السرير." },
    ],
  },
  {
    id: "s-p-b-traps",
    cat: "sound",
    title: "P vs B (park/bark · pay/bay · price/prize)",
    ruleAr: "حرف P يخرج بهواء قوي (نفخة هواء)، وخلطه مع B يغيّر معنى الكلمة فوراً!",
    sides: [
      { word: "park · pay · price", pronAr: "بارك (بنفخة هواء P)", meaningAr: "يركن سيارة/حديقة · يدفع مالاً · سعر", example: "Park the car and pay the exact price.", exampleAr: "اركن السيارة وادفع السعر المحدد." },
      { word: "bark · bay · prize", pronAr: "بارك · باي · برايز (صوت B/Z)", meaningAr: "ينبح الكلب · خليج · جائزة", example: "She won the first prize.", exampleAr: "فازت بالجائزة الأولى." },
    ],
  },
  {
    id: "s-v-f-traps",
    cat: "sound",
    title: "V vs F (very/ferry · van/fan · save/safe)",
    ruleAr: "حرف V يهتز فيه الحلق والشفة السفلى مع الأسنان العليا (فْ مرققة مهتزة)، بينما F هواء فقط بدون اهتزاز.",
    sides: [
      { word: "very · van · save", pronAr: "فيري · فان · سيف (V مهتز)", meaningAr: "جداً · شاحنة صغيرة · يحفظ/ينقذ", example: "Save this file—it's very important.", exampleAr: "احفظ هذا الملف، إنه مهم جداً." },
      { word: "ferry · fan · safe", pronAr: "فيري · فان · سيف (F هوائي)", meaningAr: "عبّارة بحرية · مروحة/مشجع · آمن", example: "Keep your passport in a safe place.", exampleAr: "احتفظ بجوازك في مكان آمن." },
    ],
  },
  {
    id: "s-th-s-traps",
    cat: "sound",
    title: "TH vs S / T (think/sink · thank/sank · three/tree)",
    ruleAr: "لإخراج صوت ث الصحيح (think / three) ضع طرف لسانك بلطف بين أسنانك! نطقها س أو ت يحوّلها لكلمة مختلفة تماماً.",
    sides: [
      { word: "think · thank · three", pronAr: "ثِنك · ثانك · ثري", meaningAr: "يفكّر · يشكر · ثلاثة", example: "Thank you for these three great ideas.", exampleAr: "شكراً لك على هذه الأفكار الثلاث الرائعة." },
      { word: "sink · sank · tree", pronAr: "سِنك · سانك · تري", meaningAr: "يغرق/حوض · غَرِق · شجرة", example: "The boat didn't sink near the big tree.", exampleAr: "لم يغرق القارب قرب الشجرة الكبيرة." },
    ],
  },
  {
    id: "s-ough-family",
    cat: "sound",
    title: "though · through · thought · tough · thorough",
    ruleAr: "أشهر خمس كلمات متشابهة شكلاً في الإنجليزية! كل واحدة تُلفظ بشكل مختلف تماماً.",
    sides: [
      { word: "though / through", pronAr: "ذو (مع أن) / ثرو (عبر)", meaningAr: "على الرغم من / من خلال", example: "Even though it rained, we walked through the park.", exampleAr: "رغم المطر، مشينا عبر الحديقة." },
      { word: "thought / tough / thorough", pronAr: "ثوت / تاف / ثارو", meaningAr: "فكّر / قاسٍ صعب / شامل دقيق", example: "I thought it was a tough but thorough test.", exampleAr: "ظننته اختباراً صعباً لكنه شامل." },
    ],
    quiz: { sentence: "We walked ___ the security gate at the airport.", answer: "through", options: ["though", "through", "thought", "tough"] },
  },
  {
    id: "s-there-their",
    cat: "sound",
    title: "there vs their vs they're",
    ruleAr: "تُنطق جميعها بنفس الصوت تماماً (ذير)، لكن المعنى والكتابة مختلفان كلياً!",
    sides: [
      { word: "there", pronAr: "ذير", meaningAr: "هناك / يوجد (there is)", example: "Put the luggage over there.", exampleAr: "ضع الأمتعة هناك." },
      { word: "their", pronAr: "ذير", meaningAr: "ملكهم (للملكية)", example: "They forgot their tickets at home.", exampleAr: "نسوا تذاكرهم في البيت." },
      { word: "they're", pronAr: "ذير", meaningAr: "هم يكونون (اختصار they are)", example: "They're arriving at five o'clock.", exampleAr: "هم قادمون الساعة الخامسة." },
    ],
    quiz: { sentence: "The students left ___ books on the table.", answer: "their", options: ["there", "their", "they're"] },
  },
  {
    id: "s-your-youre",
    cat: "sound",
    title: "your vs you're",
    ruleAr: "نفس النطق (يور)، لكن your للملكية ويليها اسم، وyou're اختصار you are.",
    sides: [
      { word: "your", pronAr: "يور", meaningAr: "ملكك (كتابك / اسمك)", example: "What is your email address?", exampleAr: "ما عنوان بريدك الإلكتروني؟" },
      { word: "you're", pronAr: "يور", meaningAr: "أنت تكون (you are)", example: "You're doing a fantastic job!", exampleAr: "أنت تقوم بعمل رائع!" },
    ],
    quiz: { sentence: "___ welcome to join us anytime!", answer: "You're", options: ["Your", "You're"] },
  },
  {
    id: "s-its-its",
    cat: "sound",
    title: "its vs it's",
    ruleAr: "انتبه للعكس الشائع! its بدون فاصلة للملكية، أما it's بفاصلة فهي اختصار it is أو it has دائماً.",
    sides: [
      { word: "its (بدون فاصلة)", pronAr: "إتس", meaningAr: "ملكه / ملكها (لغير العاقل)", example: "The hotel is famous for its breakfast.", exampleAr: "الفندق مشهور بفطوره." },
      { word: "it's (بفاصلة)", pronAr: "إتس", meaningAr: "إنها تكون / لقد (it is / it has)", example: "It's raining outside, take an umbrella.", exampleAr: "إنها تمطر بالخارج، خذ مظلة." },
    ],
    quiz: { sentence: "The company changed ___ logo last month.", answer: "its", options: ["its", "it's"] },
  },
  {
    id: "s-to-too-two",
    cat: "sound",
    title: "to vs too vs two",
    ruleAr: "تُلفظ الثلاثة (تو)، ولكن: to حرف جر أو مصدر، too أيضاً/جداً، two رقم 2.",
    sides: [
      { word: "to", pronAr: "تو", meaningAr: "إلى / لـ (مصدر الفعل)", example: "I want to go to London.", exampleAr: "أريد أن أذهب إلى لندن." },
      { word: "too", pronAr: "تو", meaningAr: "أيضاً / أكثر من اللازم", example: "It's too hot today, and I'm tired too.", exampleAr: "الجو حار جداً اليوم، وأنا متعب أيضاً." },
      { word: "two", pronAr: "تو", meaningAr: "الرقم اثنان (2)", example: "Two coffees, please.", exampleAr: "قهوتان من فضلك." },
    ],
    quiz: { sentence: "This suitcase is ___ heavy to carry alone.", answer: "too", options: ["to", "too", "two"] },
  },
  {
    id: "s-than-then",
    cat: "sound",
    title: "than vs then",
    ruleAr: "than بحرف a للمقارنة (أكبر من / أفضل من)، أما then بحرف e فمعناها ثمّ أو عندئذٍ.",
    sides: [
      { word: "than", pronAr: "ذان", meaningAr: "مِن (في المقارنات)", example: "She runs faster than me.", exampleAr: "هي تركض أسرع مني." },
      { word: "then", pronAr: "ذِن", meaningAr: "ثمّ / بعد ذلك / وقتها", example: "First pay at the desk, then take your receipt.", exampleAr: "ادفع عند المكتب أولاً، ثم خذ إيصالك." },
    ],
    quiz: { sentence: "Speaking every day is better ___ memorizing lists alone.", answer: "than", options: ["than", "then"] },
  },
  {
    id: "s-weather-whether",
    cat: "sound",
    title: "weather vs whether",
    ruleAr: "نفس النطق (وِذَر)! weather تعني الطقس، وwhether تعني إذا ما / سواءً.",
    sides: [
      { word: "weather", pronAr: "وِذَر", meaningAr: "الطقس والمناخ", example: "The weather is sunny and pleasant today.", exampleAr: "الطقس مشمس ولطيف اليوم." },
      { word: "whether", pronAr: "وِذَر", meaningAr: "سواءً / ما إذا كان", example: "Let me know whether you can come.", exampleAr: "أخبرني ما إذا كنت تستطيع الحضور." },
    ],
  },
  {
    id: "s-desert-dessert",
    cat: "sound",
    title: "desert vs dessert",
    ruleAr: "s واحدة = صحراء (دِزَرت) أو يهجر. اثنتان ss = حلوى بعد الأكل (دِزيرت) — تذكّر أننا نطلب دبل من الحلوى!",
    sides: [
      { word: "desert (s واحدة)", pronAr: "دِزَرت", meaningAr: "صحراء", example: "Camels live in the desert.", exampleAr: "تعيش الجمال في الصحراء." },
      { word: "dessert (اثنتان ss)", pronAr: "دِزيرت", meaningAr: "الحلوى بعد الطعام", example: "Would you like chocolate cake for dessert?", exampleAr: "هل تحب كعك الشوكولاتة للتحلية؟" },
    ],
    quiz: { sentence: "What do they serve for ___ at this restaurant?", answer: "dessert", options: ["desert", "dessert"] },
  },
  {
    id: "s-stationary-stationery",
    cat: "sound",
    title: "stationary vs stationery",
    ruleAr: "بالـ a معناها ثابت لا يتحرك، بالـ e معناها قرطاسية ومستلزمات مكتبية (تذكّر e مثل pen/envelope).",
    sides: [
      { word: "stationary (بالـ a)", pronAr: "ستَيشِنَري", meaningAr: "ثابت غير متحرك", example: "The traffic remained stationary for an hour.", exampleAr: "بقي السير متوقفاً ساعة كاملة." },
      { word: "stationery (بالـ e)", pronAr: "ستَيشِنِري", meaningAr: "قرطاسية (أقلام وأوراق)", example: "I bought notebooks from the stationery shop.", exampleAr: "اشتريت دفاتر من مكتبة القرطاسية." },
    ],
  },
  {
    id: "s-principal-principle",
    cat: "sound",
    title: "principal vs principle",
    ruleAr: "principal (ينتهي بـ al) = مدير مدرسة أو رئيسي، أما principle (ينتهي بـ le) = مبدأ أو قاعدة أخلاقية وعلمية.",
    sides: [
      { word: "principal", pronAr: "برِنسِبَل", meaningAr: "مدير المدرسة / أساسي", example: "The school principal welcomed the parents.", exampleAr: "رحّب مدير المدرسة بأولياء الأمور." },
      { word: "principle", pronAr: "برِنسِبِل", meaningAr: "مبدأ / قاعدة", example: "Honesty is an important principle in business.", exampleAr: "الصدق مبدأ مهم في العمل." },
    ],
  },
  {
    id: "s-complement-compliment",
    cat: "sound",
    title: "complement vs compliment",
    ruleAr: "بالـ e (complement) معناها يُكمِّل شيئاً ليكون أفضل (مثل complete)، وبالـ i (compliment) معناها مجاملة أو مدح.",
    sides: [
      { word: "complement", pronAr: "كومبلِمِنت", meaningAr: "يُكمّل / يتناغم مع", example: "The sauce complements the grilled fish nicely.", exampleAr: "الصلصة تكمّل السمك المشوي بشكل رائع." },
      { word: "compliment", pronAr: "كومبلِمِنت", meaningAr: "مجاملة / إطراء", example: "Thank you for the kind compliment!", exampleAr: "شكراً على هذه المجاملة اللطيفة!" },
    ],
  },
  {
    id: "s-conscience-conscious",
    cat: "sound",
    title: "conscience vs conscious",
    ruleAr: "conscience هو الضمير (اسم)، أما conscious فمعناها واعٍ أو منتبه / مدرك (صفة).",
    sides: [
      { word: "conscience", pronAr: "كونشَنس", meaningAr: "الضمير الأخلاقي", example: "Follow your conscience and do the right thing.", exampleAr: "اتبع ضميرك وافعل الصواب." },
      { word: "conscious", pronAr: "كونشَس", meaningAr: "واعٍ / مُدرك / صاحٍ", example: "The patient was awake and conscious.", exampleAr: "كان المريض مستيقظاً وواعياً." },
    ],
  },
  {
    id: "s-cloth-clothes",
    cat: "sound",
    title: "cloth vs clothe vs clothes",
    ruleAr: "cloth قطعة قماش (صوت ث)، clothe فعل يكسو/يُلبس (صوت ذ)، clothes ملابس وهي دائماً جمع فقط (كلوذز).",
    sides: [
      { word: "cloth", pronAr: "كلوث", meaningAr: "قماش / فوطة تنظيف", example: "Wipe the table with a clean cloth.", exampleAr: "امسح الطاولة بقطعة قماش نظيفة." },
      { word: "clothes", pronAr: "كلوذز", meaningAr: "ملابس (جمع دائماً)", example: "Pack warm clothes for winter.", exampleAr: "احزم ملابس دافئة للشتاء." },
    ],
  },
  {
    id: "s-patience-patients",
    cat: "sound",
    title: "patience vs patients",
    ruleAr: "تُلفظان متشابهتين جداً (بَيشَنس / بَيشَنتس): الأولى الصبر (غير معدود)، والثانية المرضى (جمع patient).",
    sides: [
      { word: "patience", pronAr: "بَيشَنس", meaningAr: "الصبر والأناة", example: "Learning a language requires daily patience.", exampleAr: "تعلّم اللغة يتطلب صبراً يومياً." },
      { word: "patients", pronAr: "بَيشَنتس", meaningAr: "المرضى", example: "The doctor sees twenty patients a day.", exampleAr: "يعاين الطبيب عشرين مريضاً يومياً." },
    ],
  },
  {
    id: "s-write-right",
    cat: "sound",
    title: "write vs right · know vs no · hour vs our",
    ruleAr: "ثلاثي الحروف الصامتة! نفس النطق بالضبط لأن الحرف الأول صامت (w / k / h).",
    sides: [
      { word: "write · know · hour", pronAr: "رايت · نو · آوَر", meaningAr: "يكتب · يعرف · ساعة زمنية", example: "I know how to write that in one hour.", exampleAr: "أعرف كيف أكتب ذلك في ساعة." },
      { word: "right · no · our", pronAr: "رايت · نو · آوَر", meaningAr: "صحيح/يمين · لا · خاصتنا", example: "Turn right—no problem, it's our street.", exampleAr: "انعطف يميناً، لا مشكلة، هذا شارعنا." },
    ],
  },
  {
    id: "s-peace-piece",
    cat: "sound",
    title: "peace vs piece · week vs weak · meat vs meet",
    ruleAr: "نفس النطق الممدود بالياء! راقب الإملاء جيداً حسب المعنى في الجملة.",
    sides: [
      { word: "peace · week · meet", pronAr: "بيس · ويك · ميت", meaningAr: "سلام · أسبوع · يقابل", example: "Let's meet next week in peace.", exampleAr: "لنتقابل الأسبوع القادم بسلام." },
      { word: "piece · weak · meat", pronAr: "بيس · ويك · ميت", meaningAr: "قطعة · ضعيف · لحم", example: "I ate a piece of grilled meat when I felt weak.", exampleAr: "أكلت قطعة لحم مشوي عندما شعرت بضعف." },
    ],
  },
  {
    id: "s-buy-by-bye",
    cat: "sound",
    title: "buy vs by vs bye · break vs brake",
    ruleAr: "متطابقة في الصوت تماماً! buy يشتري، by بواسطة، bye وداعاً. وbreak يكسر/استراحة بينما brake فرامل السيارة.",
    sides: [
      { word: "buy · by · bye", pronAr: "باي", meaningAr: "يشتري · بواسطة/بقرب · وداعاً", example: "Bye! I'll buy it by card.", exampleAr: "وداعاً! سأشتريه بالبطاقة." },
      { word: "break · brake", pronAr: "برَيك", meaningAr: "يكسر/استراحة · فرامل السيارة", example: "Press the brake pedal after our coffee break.", exampleAr: "اضغط دواسة الفرامل بعد استراحة القهوة." },
    ],
  },
  {
    id: "s-wait-weight",
    cat: "sound",
    title: "wait vs weight · sail vs sale · allowed vs aloud",
    ruleAr: "تطابق صوتي كامل! انتبه لـ weight (الوزن/الحقيبة) مقابل wait (ينتظر)، وsale (تخفيض) مقابل sail (يبحر).",
    sides: [
      { word: "wait · sale · allowed", pronAr: "ويت · سَيل · أَلاود", meaningAr: "ينتظر · تخفيض/بيع · مسموح", example: "Wait, this coat is on sale and photos are allowed.", exampleAr: "انتظر، هذا المعطف عليه خصم والتصوير مسموح." },
      { word: "weight · sail · aloud", pronAr: "ويت · سَيل · أَلاود", meaningAr: "وزن · يبحر · بصوت مسموع", example: "Check the luggage weight and read the sentence aloud.", exampleAr: "تحقّق من وزن الحقيبة واقرأ الجملة بصوت عالٍ." },
    ],
  },
  {
    id: "s-hole-whole",
    cat: "sound",
    title: "hole vs whole · steal vs steel · knight vs night",
    ruleAr: "صامت أول الكلمة يصنع التطابق! whole بالـ w معناها كامل/كل (the whole day)، أما hole فتعني ثقب أو حفرة.",
    sides: [
      { word: "hole · steal · night", pronAr: "هول · ستيل · نايت", meaningAr: "ثقب · يسرق · ليل", example: "Don't walk near that hole at night.", exampleAr: "لا تمشِ قرب تلك الحفرة ليلاً." },
      { word: "whole · steel · knight", pronAr: "هول · ستيل · نايت", meaningAr: "كامل/بأكمله · فولاذ · فارس", example: "I stayed the whole week; the door is made of steel.", exampleAr: "بقيت الأسبوع كله؛ الباب مصنوع من الفولاذ." },
    ],
  },
  {
    id: "s-site-sight-cite",
    cat: "sound",
    title: "site vs sight vs cite",
    ruleAr: "ثلاثتها تُلفظ (سايت)! site موقع إلكتروني أو بناء، sight البصر/منظر طبيعي، cite يستشهد بمصدر.",
    sides: [
      { word: "site", pronAr: "سايت", meaningAr: "موقع (ويب / بناء / أثري)", example: "Visit our official website for details.", exampleAr: "زر موقعنا الرسمي للتفاصيل." },
      { word: "sight / cite", pronAr: "سايت", meaningAr: "منظر/بصر · يستشهد بمرجع", example: "The mountain view was an amazing sight.", exampleAr: "كان منظر الجبل مشهداً مذهلاً." },
    ],
  },

  // ==================== 3. ARABIC TRANSLATION TRAPS (25) ====================
  {
    id: "t-open-light",
    cat: "traps",
    title: "open the light ❌ → turn on the light ✅",
    ruleAr: "بالعربية نقول «افتح الضوء/التلفاز» و«أغلق»، لكن بالإنجليزية للأجهزة والكهرباء نستخدم turn on و turn off دائماً.",
    sides: [
      { word: "turn on / switch on", pronAr: "تيرن أون", meaningAr: "يُشغّل (الضوء / التكييف / التلفاز)", example: "Could you turn on the air conditioning?", exampleAr: "هل يمكنك تشغيل المكيّف؟" },
      { word: "turn off / switch off", pronAr: "تيرن أوف", meaningAr: "يُطفئ الجهاز أو الكهرباء", example: "Please turn off the lights before sleeping.", exampleAr: "أطفئ الأنوار قبل النوم من فضلك." },
    ],
    mistakeEx: "Open the TV and close the light.",
    correctEx: "Turn on the TV and turn off the light.",
    quiz: { sentence: "It's dark in here; could you ___ the light?", answer: "turn on", options: ["open", "turn on"] },
  },
  {
    id: "t-i-agree",
    cat: "traps",
    title: "I am agree ❌ → I agree ✅",
    ruleAr: "agree و disagree أفعال وليست صفات! لذلك لا تضع قبلها am / is / are أبداً.",
    sides: [
      { word: "I agree / Do you agree?", pronAr: "آي أَغري", meaningAr: "أنا أوافق / هل توافق؟", example: "I completely agree with your point.", exampleAr: "أتفق تماماً مع نقطتك." },
      { word: "I don't agree (I disagree)", pronAr: "آي دونت أَغري", meaningAr: "أنا لا أوافق", example: "I don't agree with that decision.", exampleAr: "لا أوافق على ذلك القرار." },
    ],
    mistakeEx: "I am agree with you.",
    correctEx: "I agree with you.",
    quiz: { sentence: "Yes, you are right; I ___ with you.", answer: "agree", options: ["agree", "am agree"] },
  },
  {
    id: "t-age-be",
    cat: "traps",
    title: "I have 25 years ❌ → I am 25 years old ✅",
    ruleAr: "للتعبير عن العمر بالإنجليزية نستخدم verb to be (am/is/are) وليس have!",
    sides: [
      { word: "am / is / are ... years old", pronAr: "آيم ... ييرز أولد", meaningAr: "عمري كذا سنة", example: "My son is seven years old.", exampleAr: "ابني عمره سبع سنوات." },
      { word: "have (للملكية فقط)", pronAr: "هاف", meaningAr: "يملك شيئاً (وليس العمر)", example: "I have two sisters.", exampleAr: "لدي أختان." },
    ],
    mistakeEx: "He has 20 years.",
    correctEx: "He is 20 years old.",
    quiz: { sentence: "How old is she? She ___ thirty years old.", answer: "is", options: ["is", "has"] },
  },
  {
    id: "t-smoke-drink",
    cat: "traps",
    title: "drink a cigarette ❌ → smoke a cigarette ✅",
    ruleAr: "بالعامية نقول «يشرب سيجارة»، لكن بالإنجليزية السجائر والأرجيلة تُدخَّن (smoke) فقط.",
    sides: [
      { word: "smoke", pronAr: "سموك", meaningAr: "يدخّن (سجائر / أرجيلة)", example: "Is smoking allowed on the balcony?", exampleAr: "هل التدخين مسموح في الشرفة؟" },
      { word: "drink", pronAr: "درِنك", meaningAr: "يشرب (سوائل فقط)", example: "Drink plenty of water when traveling.", exampleAr: "اشرب الكثير من الماء أثناء السفر." },
    ],
    mistakeEx: "He drinks two cigarettes a day.",
    correctEx: "He smokes two cigarettes a day.",
  },
  {
    id: "t-cross-street",
    cat: "traps",
    title: "cut the street ❌ → cross the street ✅",
    ruleAr: "الترجمة الحرفية «يقطع الشارع» خطأ؛ بالإنجليزية نعبر الشارع (cross the street).",
    sides: [
      { word: "cross the street", pronAr: "كروس ذَ ستريت", meaningAr: "يعبر الشارع", example: "Look both ways before you cross the street.", exampleAr: "انظر للجهتين قبل عبور الشارع." },
      { word: "cut (للورق/الطعام)", pronAr: "كات", meaningAr: "يقص / يجرح", example: "Cut the bread into slices.", exampleAr: "قطّع الخبز إلى شرائح." },
    ],
    quiz: { sentence: "Use the crosswalk when you ___ the street.", answer: "cross", options: ["cut", "cross"] },
  },
  {
    id: "t-uncountable-trap",
    cat: "traps",
    title: "informations / advices ❌ → information / advice ✅",
    ruleAr: "كلمات (information معلومات، advice نصيحة، news أخبار، luggage أمتعة، furniture أثاث، equipment معدات) لا تُجمع بـ s أبداً بالإنجليزية!",
    sides: [
      { word: "information · advice · luggage", pronAr: "مفردة الشكل دائماً", meaningAr: "معلومات · نصيحة · حقائب/أمتعة", example: "I need some information about my luggage.", exampleAr: "أحتاج بعض المعلومات عن أمتعتي." },
      { word: "a piece of ... (عند العدّ)", pronAr: "أَ بيس أوف", meaningAr: "قطعة / معلومة واحدة", example: "That is a useful piece of advice.", exampleAr: "تلك نصيحة مفيدة." },
    ],
    mistakeEx: "Give me some informations and advices.",
    correctEx: "Give me some information and advice.",
    quiz: { sentence: "This website has great ___ for travelers.", answer: "information", options: ["information", "informations"] },
  },
  {
    id: "t-news-hair-money",
    cat: "traps",
    title: "the news are ❌ → the news is ✅",
    ruleAr: "news تنتهي بـ s لكنها مفردة دائماً (is)! وكذلك money و hair و homework تأخذ فعل المفرد دائماً.",
    sides: [
      { word: "The news is...", pronAr: "ذَ نيوز إز", meaningAr: "الأخبار (تعامل كمفرد)", example: "No news is good news.", exampleAr: "غياب الأخبار السيئة خبر جيد." },
      { word: "Money / Hair is...", pronAr: "ماني / هير إز", meaningAr: "المال / الشعر (مفرد دائماً)", example: "Her hair is dark brown, and the money is ready.", exampleAr: "شعرها بني داكن، والمال جاهز." },
    ],
    quiz: { sentence: "The good news ___ that our flight is on time.", answer: "is", options: ["is", "are"] },
  },
  {
    id: "t-explain-suggest",
    cat: "traps",
    title: "explain me ❌ → explain to me ✅",
    ruleAr: "الفعلان explain و suggest لا يأخذان الشخص بعدهما مباشرةً! نضع (to + الشخص) أو (explain something to someone).",
    sides: [
      { word: "explain to me", pronAr: "إكسبلَين تو مي", meaningAr: "يشرح لي", example: "Could you explain this rule to me?", exampleAr: "هل يمكنك شرح هذه القاعدة لي؟" },
      { word: "suggest + that / -ing", pronAr: "سَجِست", meaningAr: "يقترح (بدون to me بعده مباشرة)", example: "I suggest that we leave early.", exampleAr: "أقترح أن نغادر مبكراً." },
    ],
    mistakeEx: "Please explain me the lesson.",
    correctEx: "Please explain the lesson to me.",
    quiz: { sentence: "Can you explain the problem ___ the manager?", answer: "to", options: ["to", "for", "(بدون شيء)"] },
  },
  {
    id: "t-discuss-enter-enjoy",
    cat: "traps",
    title: "discuss about / enter to ❌ → بدون حرف جر ✅",
    ruleAr: "أفعال (discuss يناقش، enter يدخل مكاناً، marry يتزوج، enjoy يستمتع، answer يجيب) تأخذ المفعول مباشرة بدون about / to / with / from!",
    sides: [
      { word: "discuss · enter · marry", pronAr: "مباشرة بدون حرف جر", meaningAr: "يناقش · يدخل · يتزوج", example: "Let's discuss the plan when we enter the room.", exampleAr: "لنناقش الخطة عندما ندخل الغرفة." },
      { word: "enjoy + noun / -ing", pronAr: "إنجوي", meaningAr: "يستمتع بـ (بدون from)", example: "Did you enjoy the trip?", exampleAr: "هل استمتعت بالرحلة؟" },
    ],
    mistakeEx: "We discussed about the problem and enjoyed from the trip.",
    correctEx: "We discussed the problem and enjoyed the trip.",
    quiz: { sentence: "Please knock before you ___ the office.", answer: "enter", options: ["enter", "enter to", "enter in"] },
  },
  {
    id: "t-same-thing",
    cat: "traps",
    title: "same ❌ → the same ✅",
    ruleAr: "كلمة same لا تأتي وحدها أبداً، بل يسبقها دائماً the (the same / the same as)!",
    sides: [
      { word: "the same (as)", pronAr: "ذَ سَيم", meaningAr: "نفس الشيء (مثل...)", example: "We ordered the same dish!", exampleAr: "طلبنا نفس الطبق!" },
      { word: "similar to", pronAr: "سِمِلَر تو", meaningAr: "مشابه لـ", example: "Your bag is similar to mine.", exampleAr: "حقيبتك مشابهة لحقيبتي." },
    ],
    mistakeEx: "Your phone is same my phone.",
    correctEx: "Your phone is the same as mine.",
  },
  {
    id: "t-almost-most",
    cat: "traps",
    title: "almost vs most",
    ruleAr: "لا تخلط بينهما! almost معناها تقريباً (before numbers/all/always)، أما most فمعناها معظم أو الأكثر.",
    sides: [
      { word: "almost", pronAr: "أولموست", meaningAr: "تقريباً (قرب الاكتمال)", example: "Almost everyone passed the test.", exampleAr: "تقريباً الجميع اجتازوا الاختبار." },
      { word: "most (of)", pronAr: "موست", meaningAr: "معظم / أغلب", example: "Most people prefer simple examples.", exampleAr: "معظم الناس يفضّلون الأمثلة البسيطة." },
    ],
    mistakeEx: "Almost people like coffee.",
    correctEx: "Most people like coffee.",
    quiz: { sentence: "___ doctors recommend regular walking.", answer: "Most", options: ["Almost", "Most"] },
  },
  {
    id: "t-thanks-god",
    cat: "traps",
    title: "Thanks God ❌ → Thank God ✅",
    ruleAr: "العبارة الصحيحة للإنجليزية اليومية هي Thank God بدون s في Thank!",
    sides: [
      { word: "Thank God!", pronAr: "ثانك غاد", meaningAr: "الحمد لله!", example: "Thank God we arrived safely.", exampleAr: "الحمد لله وصلنا بسلام." },
      { word: "Thanks (to you)", pronAr: "ثانكس", meaningAr: "شكراً (لشخص فقط)", example: "Thanks for your help today!", exampleAr: "شكراً على مساعدتك اليوم!" },
    ],
  },
  {
    id: "t-every-time-all",
    cat: "traps",
    title: "all the time vs every time",
    ruleAr: "all the time تعني طوال الوقت (باستمرار)، أما every time فتعني في كل مرة يحدث فيها شيء.",
    sides: [
      { word: "all the time", pronAr: "أول ذَ تايم", meaningAr: "طوال الوقت / دائماً", example: "He checks his phone all the time.", exampleAr: "يتفقد هاتفه طوال الوقت." },
      { word: "every time", pronAr: "إيفري تايم", meaningAr: "في كل مرة", example: "Every time I visit, the café is busy.", exampleAr: "في كل مرة أزور المقهى يكون مزدحماً." },
    ],
  },

  // ==================== 4. GRAMMAR & PREPOSITIONS (25) ====================
  {
    id: "g-prepositions-traps",
    cat: "grammar",
    title: "أشهر حروف الجر المضلّلة (depend on · afraid of · good at)",
    ruleAr: "حروف الجر بالإنجليزية لا تطابق العربية! depend يأخذ on، afraid يأخذ of، good يأخذ at، married يأخذ to، interested يأخذ in.",
    sides: [
      { word: "depend on · afraid of", pronAr: "دِبِند أون · أَفرَيد أوف", meaningAr: "يعتمد على · خائف من", example: "It depends on the price; don't be afraid of mistakes.", exampleAr: "الأمر يعتمد على السعر؛ لا تخف من الأخطاء." },
      { word: "good at · married to · interested in", pronAr: "غود آت · ماريد تو", meaningAr: "جيد في · متزوج من · مهتم بـ", example: "She is good at math and interested in medicine.", exampleAr: "هي بارعة في الرياضيات ومهتمة بالطب." },
    ],
    mistakeEx: "It depends in the weather. She is married with a doctor.",
    correctEx: "It depends on the weather. She is married to a doctor.",
    quiz: { sentence: "Our arrival time depends ___ the traffic.", answer: "on", options: ["on", "in", "from"] },
  },
  {
    id: "g-in-on-at-time",
    cat: "grammar",
    title: "in / on / at للوقت (هرم الزمن)",
    ruleAr: "in للشهور والفصول والسنين (الكبير)، on للأيام والتواريخ (الوسط)، at للساعات الدقيقة (الصغير)!",
    sides: [
      { word: "in (شهور/سنوات/فترات)", pronAr: "إن", meaningAr: "في مايو / في 2026 / في الصباح", example: "I was born in May, in 1998.", exampleAr: "وُلدت في مايو، عام 1998." },
      { word: "on (أيام) · at (ساعة)", pronAr: "أون · آت", meaningAr: "يوم الإثنين · الساعة 7:30", example: "Let's meet on Monday at 8:00 AM.", exampleAr: "لنتقابل يوم الإثنين الساعة الثامنة." },
    ],
    quiz: { sentence: "The flight departs ___ Friday ___ 6:15 AM.", answer: "on ... at", options: ["on ... at", "in ... on", "at ... in"] },
  },
  {
    id: "g-since-for",
    cat: "grammar",
    title: "since vs for",
    ruleAr: "since يجي بعدها نقطة بداية محددة بالزمن (since 2020 / Monday)، أما for فيجي بعدها مدة زمنية كاملة (for two years).",
    sides: [
      { word: "since + نقطة البداية", pronAr: "سِنس", meaningAr: "منذ (تاريخ أو حدث محدد)", example: "I have lived here since 2021.", exampleAr: "أسكن هنا منذ عام 2021." },
      { word: "for + المدة المحسوبة", pronAr: "فور", meaningAr: "لمدة (ساعتين / 3 سنوات)", example: "I have lived here for five years.", exampleAr: "أسكن هنا لمدة خمس سنوات." },
    ],
    quiz: { sentence: "She has been studying English ___ six months.", answer: "for", options: ["since", "for"] },
  },
  {
    id: "g-still-yet-already",
    cat: "grammar",
    title: "still vs yet vs already",
    ruleAr: "still ما زال مستمراً، already حدث مبكراً (بالإثبات)، yet لم يحدث حتى الآن (في النفي والسؤال آخر الجملة).",
    sides: [
      { word: "still / already", pronAr: "ستِل / أولرِدي", meaningAr: "ما زال · بالفعل (أُنجز)", example: "He is still waiting, but I have already finished.", exampleAr: "ما زال ينتظر، لكنني أنهيت بالفعل." },
      { word: "yet (نفي وسؤال)", pronAr: "يِت", meaningAr: "بعد / حتى الآن (آخر الجملة)", example: "Haven't you checked in yet?", exampleAr: "ألم تسجّل دخولك بعد؟" },
    ],
    quiz: { sentence: "We haven't received the confirmation email ___.", answer: "yet", options: ["still", "already", "yet"] },
  },
  {
    id: "g-much-many",
    cat: "grammar",
    title: "much vs many · few vs little",
    ruleAr: "many و few للأشياء المعدودة بالجمع (books / people)، أما much و little فللكميات غير المعدودة (water / money / time).",
    sides: [
      { word: "many / a few (معدود)", pronAr: "مِني / أَ فيو", meaningAr: "كثير من / قليل من (يُعدّ)", example: "How many bags? Just a few.", exampleAr: "كم حقيبة؟ فقط بضع حقائب." },
      { word: "much / a little (غير معدود)", pronAr: "ماتش / أَ لِتِل", meaningAr: "كثير من / قليل من (لا يُعدّ)", example: "How much time? Just a little.", exampleAr: "كم من الوقت؟ القليل فقط." },
    ],
    quiz: { sentence: "How ___ luggage can we take on board?", answer: "much", options: ["much", "many"] },
  },
  {
    id: "g-used-to",
    cat: "grammar",
    title: "used to vs be used to",
    ruleAr: "used to + مصدر = اعتدتُ في الماضي ولم أعد أفعلها. أما am/is/are used to + (ing/اسم) = معتاد حالياً على شيء!",
    sides: [
      { word: "used to + فعل", pronAr: "يوست تو", meaningAr: "كنتُ أفعل سابقاً (انتهى)", example: "I used to wake up at noon.", exampleAr: "كنت أستيقظ ظهراً سابقاً." },
      { word: "am used to + (-ing)", pronAr: "آم يوست تو", meaningAr: "معتاد على الأمر الآن", example: "I am used to waking up early now.", exampleAr: "أنا معتاد على الاستيقاظ مبكراً الآن." },
    ],
    quiz: { sentence: "Don't worry about the cold; you'll soon be used to ___ here.", answer: "living", options: ["live", "living"] },
  },
  {
    id: "g-other-another",
    cat: "grammar",
    title: "another vs other",
    ruleAr: "another للمفرد الواحد الإضافي (another cup)، أما other فللجمع أو مع (the other) لمحدد.",
    sides: [
      { word: "another (مفرد)", pronAr: "أَناذَر", meaningAr: "واحد آخر / إضافي", example: "Could I have another glass of water?", exampleAr: "هل لي بكوب ماء آخر؟" },
      { word: "other (جمع)", pronAr: "أَذَر", meaningAr: "آخرون / أخرى", example: "Do you have other colors available?", exampleAr: "هل لديكم ألوان أخرى؟" },
    ],
    quiz: { sentence: "Let's wait ___ five minutes, then go.", answer: "another", options: ["another", "other"] },
  },
  {
    id: "g-so-such",
    cat: "grammar",
    title: "so vs such",
    ruleAr: "so تأتي مع الصفة وحدها (so fast)، أما such فتأتي مع اسم موصوف (such a fast car).",
    sides: [
      { word: "so + صفة", pronAr: "سو", meaningAr: "جداً (قبل الصفة فقط)", example: "The hotel was so clean!", exampleAr: "كان الفندق نظيفاً جداً!" },
      { word: "such + (a) صفة + اسم", pronAr: "ساتش", meaningAr: "جداً (مع وجود الاسم)", example: "It was such a clean hotel!", exampleAr: "لقد كان فندقاً نظيفاً جداً!" },
    ],
    quiz: { sentence: "He is ___ a helpful doctor!", answer: "such", options: ["so", "such"] },
  },
  {
    id: "g-must-haveto",
    cat: "grammar",
    title: "mustn't vs don't have to",
    ruleAr: "فرق حاسم في النفي! mustn't معناها ممنوع تماماً (خطر/قانون)، أما don't have to فمعناها لا داعي / لستَ مجبراً إذا لم ترغب.",
    sides: [
      { word: "mustn't", pronAr: "ماسِنت", meaningAr: "ممنوع / محظور تماماً", example: "You mustn't bring liquids over 100ml.", exampleAr: "ممنوع حمل سوائل تتجاوز 100 مل." },
      { word: "don't have to", pronAr: "دونت هاف تو", meaningAr: "غير مضطر (خياري)", example: "You don't have to wear a tie today.", exampleAr: "لستَ مضطراً لارتداء ربطة عنق اليوم." },
    ],
    quiz: { sentence: "Entrance is free, so you ___ buy a ticket.", answer: "don't have to", options: ["mustn't", "don't have to"] },
  },
  {
    id: "g-by-until",
    cat: "grammar",
    title: "by vs until",
    ruleAr: "by تعني قبل هذا الموعد على الأكثر (للانتهاء)، أما until فتعني استمرار الفعل حتى لحظة التوقف.",
    sides: [
      { word: "by (آخر موعد)", pronAr: "باي", meaningAr: "بحلول / قبل كذا", example: "Submit the form by Friday.", exampleAr: "سلّم الاستمارة قبل الجمعة كحد أقصى." },
      { word: "until (استمرار حتى)", pronAr: "أَنتِل", meaningAr: "حتى / إلى أن", example: "Wait here until the doctor calls you.", exampleAr: "انتظر هنا حتى يناديك الطبيب." },
    ],
    quiz: { sentence: "The pharmacy stays open ___ midnight.", answer: "until", options: ["by", "until"] },
  },
];

// Native dedicated confusables for major non-English languages selectable in Settings
export const NATIVE_LANG_CONFUSABLES: Record<string, ConfusableEntry[]> = {
  tr: [
    {
      id: "tr-de-da",
      cat: "grammar",
      title: "-de / -da (ملتصقة) vs de / da (منفصلة)",
      ruleAr: "الملتصقة حرف جر معناه (في/عند)، أما المنفصلة فمعناها (أيضاً)! ويُخطئ فيها حتى الأتراك أحياناً.",
      sides: [
        { word: "evde / okulda (في)", pronAr: "إفدِه / أوكولدا", meaningAr: "في البيت / في المدرسة", example: "Ben şimdi evde çalışıyorum.", exampleAr: "أنا أعمل الآن في البيت." },
        { word: "ben de (أيضاً)", pronAr: "بِن دِه", meaningAr: "أنا أيضاً", example: "Ben de Türkçe öğreniyorum!", exampleAr: "أنا أيضاً أتعلّم التركية!" },
      ],
      quiz: { sentence: "Sen gidiyorsan ben ___ geliyorum.", answer: "de", options: ["-de", "de"] },
    },
    {
      id: "tr-yapmak-etmek",
      cat: "meaning",
      title: "yapmak vs etmek",
      ruleAr: "yapmak لصنع شيء ملموس أو عمل عام، أما etmek ففعل مساعد يركّب مع أسماء أجنبية أو حالات (teşekkür etmek / yardım etmek).",
      sides: [
        { word: "yapmak", pronAr: "يابماك", meaningAr: "يصنع / يفعل", example: "Kahvaltı yapıyorum.", exampleAr: "أنا أحضّر الفطور." },
        { word: "etmek", pronAr: "إتميك", meaningAr: "يؤدّي / فعل مساعد مركب", example: "Size nasıl yardım edebilirim?", exampleAr: "كيف يمكنني مساعدتكم؟" },
      ],
    },
    {
      id: "tr-bilmek-tanimak",
      cat: "meaning",
      title: "bilmek vs tanımak",
      ruleAr: "bilmek لمعرفة معلومة أو لغة أو مهارة، أما tanımak فلمعرفة شخص أو مكان مألوف.",
      sides: [
        { word: "bilmek", pronAr: "بيلميك", meaningAr: "يعرف (معلومة / لغة)", example: "Bu kelimenin anlamını biliyorum.", exampleAr: "أعرف معنى هذه الكلمة." },
        { word: "tanımak", pronAr: "تانِماك", meaningAr: "يعرف شخصاً أو مدينة", example: "Onu yıllardır tanıyorum.", exampleAr: "أعرفه منذ سنوات." },
      ],
      quiz: { sentence: "İstanbul'u çok iyi ___.", answer: "tanıyorum", options: ["biliyorum", "tanıyorum"] },
    },
    {
      id: "tr-bakmak-gormek",
      cat: "meaning",
      title: "bakmak vs görmek · dinlemek vs duymak",
      ruleAr: "bakmak ينظر قصداً / görmak يرى؛ dinlemek ينصت قصداً / duymak يسمع.",
      sides: [
        { word: "bakmak · dinlemek", pronAr: "باكماك · دينليميك", meaningAr: "ينظر بتركيز · يستمع بانتباه", example: "Fotoğrafa bak ve müziği dinle.", exampleAr: "انظر للصورة واستمع للموسيقى." },
        { word: "görmek · duymak", pronAr: "غورميك · دويماك", meaningAr: "يرى · يسمع", example: "Seni dün çarşıda gördüm.", exampleAr: "رأيتك أمس في السوق." },
      ],
    },
    {
      id: "tr-sormak-istemek",
      cat: "meaning",
      title: "sormak vs istemek",
      ruleAr: "sormak للسؤال والاستفسار فقط (لا يُستعمل لطلب كوب ماء!)، أما istemek فللطلب والرغبة.",
      sides: [
        { word: "sormak", pronAr: "سورماك", meaningAr: "يسأل سؤالاً", example: "Size bir şey sorabilir miyim?", exampleAr: "هل يمكنني سؤالكم عن شيء؟" },
        { word: "istemek", pronAr: "إستيميك", meaningAr: "يريد / يطلب شيئاً", example: "Bir bardak su istiyorum, lütfen.", exampleAr: "أريد كوب ماء من فضلك." },
      ],
      quiz: { sentence: "Hesabı ___ lütfen.", answer: "istiyorum", options: ["soruyorum", "istiyorum"] },
    },
    {
      id: "tr-almak-goturmek",
      cat: "meaning",
      title: "almak vs getirmek vs götürmek",
      ruleAr: "almak يأخذ/يشتري، getirmek يُحضر إلى هنا، götürmek يأخذ/يوصل إلى هناك.",
      sides: [
        { word: "getirmek (إلى هنا)", pronAr: "غيتيرميك", meaningAr: "يُحضر نحو المتكلم", example: "Bize iki çay getirir misiniz?", exampleAr: "هل تحضر لنا كوبَي شاي؟" },
        { word: "götürmek (إلى هناك)", pronAr: "غوتورميك", meaningAr: "يوصل إلى مكان آخر", example: "Lütfen beni bu adrese götürün.", exampleAr: "من فضلك خذني إلى هذا العنوان." },
      ],
    },
    {
      id: "tr-icin-gore",
      cat: "grammar",
      title: "için vs göre",
      ruleAr: "için معناها من أجل/لـ، أما göre (مع حرف الجر -e/-a) فمعناها بحسب/برأي (bana göre = برأيي).",
      sides: [
        { word: "için", pronAr: "إتشين", meaningAr: "من أجل / لكي", example: "Bu hediye senin için.", exampleAr: "هذه الهدية من أجلك." },
        { word: "-e göre", pronAr: "غورِه", meaningAr: "بحسب / في رأي...", example: "Bana göre bu yol daha hızlı.", exampleAr: "برأيي هذا الطريق أسرع." },
      ],
    },
    {
      id: "tr-cok-fazla",
      cat: "meaning",
      title: "çok vs fazla",
      ruleAr: "çok معناها كثير/جداً (طبيعي وإيجابي)، أما fazla فمعناها زائد عن الحد المطلوب!",
      sides: [
        { word: "çok", pronAr: "تشوك", meaningAr: "كثير / جداً", example: "Bu kahve çok lezzetli!", exampleAr: "هذه القهوة لذيذة جداً!" },
        { word: "fazla", pronAr: "فازلا", meaningAr: "زائد عن اللزوم", example: "Şeker biraz fazla olmuş.", exampleAr: "السكر زاد قليلاً عن الحد." },
      ],
    },
    {
      id: "tr-o-u-sound",
      cat: "sound",
      title: "o vs ö · u vs ü · ı vs i (أخطاء النطق الشهيرة)",
      ruleAr: "الحروف المنقوطة في التركية (ö, ü, i) مرقّقة وأمامية، وغير المنقوطة (o, u, ı) مفخمة وتغيّر المعنى كلياً!",
      sides: [
        { word: "on (عشرة) · dur (قف)", pronAr: "أون · دور", meaningAr: "عشرة · توقّف", example: "Saat on, lütfen burada dur.", exampleAr: "الساعة العاشرة، توقف هنا من فضلك." },
        { word: "ön (أمام) · dür (مِلحف)", pronAr: "أون مرققة", meaningAr: "مقدمة / أمام", example: "Ön kapıda buluşalım.", exampleAr: "لنلتقِ عند الباب الأمامي." },
      ],
    },
    {
      id: "tr-var-yok",
      cat: "traps",
      title: "var / yok vs sahip olmak",
      ruleAr: "في التركية لا نترجم «أملك/لدي» بـ sahip حرفياً في الكلام اليومي؛ نقول (عندي وقت = vaktim var)!",
      sides: [
        { word: "vaktim var / param yok", pronAr: "فاكتيم فار", meaningAr: "عندي وقت / لا أملك مالاً", example: "Bugün hiç vaktim yok.", exampleAr: "ليس لدي وقت اليوم إطلاقاً." },
        { word: "var mı?", pronAr: "فار مِ؟", meaningAr: "هل يوجد؟", example: "Boş oda var mı?", exampleAr: "هل توجد غرفة شاغرة؟" },
      ],
    },
  ],

  es: [
    {
      id: "es-ser-estar",
      cat: "meaning",
      title: "ser vs estar (أهم فرق بالإسبانية)",
      ruleAr: "الاثنان يعنيان «يكون»! ser للصفات الدائمة والهوية والمهنة، أما estar فللمكان المؤقت والمشاعر والحال.",
      sides: [
        { word: "ser (دائم/هوية)", pronAr: "سير", meaningAr: "يكون (الجنسية/المهنة/الطبع)", example: "Soy médico y soy de Irak.", exampleAr: "أنا طبيب وأنا من العراق." },
        { word: "estar (مكان/حال)", pronAr: "إستار", meaningAr: "يكون (الموقع الحالي/الشعور)", example: "Estoy en el hotel y estoy cansado.", exampleAr: "أنا في الفندق وأنا متعب." },
      ],
      quiz: { sentence: "¿Dónde ___ la estación de tren?", answer: "está", options: ["es", "está"] },
    },
    {
      id: "es-por-para",
      cat: "grammar",
      title: "por vs para",
      ruleAr: "para للهدف والوجهة والمستلم والوقت المحدد، أما por فللسبب والثمن ومدة الزمن وعبر المكان.",
      sides: [
        { word: "para (لأجل/نحو)", pronAr: "بارا", meaningAr: "لكي / إلى / لشخص", example: "Este regalo es para ti. Voy para Madrid.", exampleAr: "هذه الهدية لك. أنا متجه إلى مدريد." },
        { word: "por (بسبب/عبر/مقابل)", pronAr: "بور", meaningAr: "بسبب / بمقابل سعر / عبر", example: "Gracias por tu ayuda; pagué veinte euros por esto.", exampleAr: "شكراً لمساعدتك؛ دفعت 20 يورو مقابل هذا." },
      ],
      quiz: { sentence: "Muchas gracias ___ explicármelo tan bien.", answer: "por", options: ["por", "para"] },
    },
    {
      id: "es-saber-conocer",
      cat: "meaning",
      title: "saber vs conocer",
      ruleAr: "saber لمعرفة حقائق أو مهارة (أعرف السباحة)، أما conocer فمعرفة شخص أو مدينة أو مكان لأول مرة.",
      sides: [
        { word: "saber", pronAr: "سابير", meaningAr: "يعرف معلومة أو مهارة", example: "No sé dónde está la llave.", exampleAr: "لا أعرف أين المفتاح." },
        { word: "conocer", pronAr: "كونوثير", meaningAr: "يعرف شخصاً أو مكاناً", example: "¿Conoces un buen restaurante aquí?", exampleAr: "هل تعرف مطعماً جيداً هنا؟" },
      ],
    },
    {
      id: "es-muy-mucho",
      cat: "grammar",
      title: "muy vs mucho",
      ruleAr: "muy قبل الصفات والظروف فقط (muy bien / muy grande)، أما mucho فمع الأسماء والأفعال (mucho tiempo).",
      sides: [
        { word: "muy (+ صفة)", pronAr: "موي", meaningAr: "جداً", example: "La comida está muy rica.", exampleAr: "الطعام لذيذ جداً." },
        { word: "mucho (+ اسم/فعل)", pronAr: "موتشو", meaningAr: "كثيراً / كثير من", example: "Trabajo mucho y tengo mucho frío.", exampleAr: "أعمل كثيراً وأشعر ببرد شديد." },
      ],
      quiz: { sentence: "Este hotel es ___ cómodo y tranquilo.", answer: "muy", options: ["muy", "mucho"] },
    },
    {
      id: "es-pero-sino",
      cat: "grammar",
      title: "pero vs sino",
      ruleAr: "pero (لكن) عامة، أما sino فتأتي حصراً بعد جملة منفية لتصحيح المعلومة (ليس هذا، بل ذاك!).",
      sides: [
        { word: "pero", pronAr: "بيرو", meaningAr: "لكن / غير أن", example: "Es caro, pero es de buena calidad.", exampleAr: "هو غالٍ، لكنه ذو جودة عالية." },
        { word: "sino", pronAr: "سينو", meaningAr: "بل (بعد نفي)", example: "No es azul, sino verde.", exampleAr: "ليس أزرق، بل أخضر." },
      ],
    },
    {
      id: "es-pedir-preguntar",
      cat: "meaning",
      title: "pedir vs preguntar",
      ruleAr: "pedir لطلب شيء مادي أو خدمة (أطلب الفاتورة)، أما preguntar فلطرح سؤال معرفي فقط.",
      sides: [
        { word: "pedir", pronAr: "بيدير", meaningAr: "يطلب شيئاً", example: "Quiero pedir la cuenta, por favor.", exampleAr: "أريد أن أطلب الحساب من فضلك." },
        { word: "preguntar", pronAr: "بريغونتار", meaningAr: "يسأل سؤالاً", example: "¿Puedo preguntar a qué hora abren?", exampleAr: "هل لي أن أسأل متى تفتحون؟" },
      ],
    },
    {
      id: "es-tu-si",
      cat: "sound",
      title: "tú vs tu · sí vs si · él vs el",
      ruleAr: "الشدّة الكتابية (tilde) تغيّر المعنى تماماً مع نفس النطق!",
      sides: [
        { word: "tú · sí · él", pronAr: "بشدّة كتابية", meaningAr: "أنتَ · نعم · هو", example: "Sí, tú y él tenéis razón.", exampleAr: "نعم، أنت وهو على حق." },
        { word: "tu · si · el", pronAr: "بدون شدّة", meaningAr: "ملكك · إذا (لو) · الـ التعريف", example: "Si ves tu libro, ponlo en el escritorio.", exampleAr: "إذا رأيت كتابك ضعه على المكتب." },
      ],
    },
    {
      id: "es-bueno-bien",
      cat: "meaning",
      title: "bueno vs bien",
      ruleAr: "bueno صفة تصف الاسم (un buen libro)، وbien ظرف يصف حالة الفعل أو كيف حالك (estoy bien).",
      sides: [
        { word: "bueno / buen", pronAr: "بوينو", meaningAr: "جيد (صفة)", example: "Es un buen restaurante.", exampleAr: "إنه مطعم جيد." },
        { word: "bien", pronAr: "بيين", meaningAr: "بخير / بشكل جيد", example: "Hablas español muy bien.", exampleAr: "تتحدث الإسبانية جيداً جداً." },
      ],
    },
  ],

  fr: [
    {
      id: "fr-savoir-connaitre",
      cat: "meaning",
      title: "savoir vs connaître",
      ruleAr: "savoir لمعرفة معلومة أو جملة أو مهارة (أتقن السباحة)، أما connaître فلأشخاص وأماكن وكتب.",
      sides: [
        { word: "savoir", pronAr: "سافوار", meaningAr: "يعرف معلومة أو مهارة", example: "Je sais parler un peu français.", exampleAr: "أعرف التحدث بالفرنسية قليلاً." },
        { word: "connaître", pronAr: "كونيتر", meaningAr: "يعرف شخصاً أو مكاناً", example: "Vous connaissez cette rue ?", exampleAr: "هل تعرفون هذا الشارع؟" },
      ],
      quiz: { sentence: "Je ___ exactement où est la gare.", answer: "sais", options: ["sais", "connais"] },
    },
    {
      id: "fr-bon-bien",
      cat: "meaning",
      title: "bon vs bien · meilleur vs mieux",
      ruleAr: "bon و meilleur صفات للأسماء، أما bien و mieux فظروف تصف الأفعال والأداء.",
      sides: [
        { word: "bon / meilleur", pronAr: "بون / مييور", meaningAr: "جيد / أفضل (للأسماء)", example: "C'est un bon café, le meilleur du quartier.", exampleAr: "إنها قهوة جيدة، الأفضل في الحي." },
        { word: "bien / mieux", pronAr: "بيان / ميو", meaningAr: "جيداً / بشكل أفضل (للأفعال)", example: "Tu parles déjà mieux, très bien !", exampleAr: "أنت تتحدث بالفعل بشكل أفضل، ممتاز!" },
      ],
    },
    {
      id: "fr-cest-ilest",
      cat: "grammar",
      title: "c'est vs il est",
      ruleAr: "c'est يليها اسم مسبوق بأداة تعريف/نكرة (c'est un médecin) أو وصف عام، أما il est فيليها صفة أو مهنة بدون أداة (il est médecin).",
      sides: [
        { word: "c'est (+ أداة واسم)", pronAr: "سيه", meaningAr: "إنه ... (مع أداة)", example: "C'est un excellent médecin.", exampleAr: "إنه طبيب ممتاز." },
        { word: "il est (+ صفة/مهنة)", pronAr: "إل إيه", meaningAr: "هو ... (بدون أداة)", example: "Il est médecin et il est gentil.", exampleAr: "هو طبيب وهو لطيف." },
      ],
      quiz: { sentence: "Regarde ! ___ mon nouvel hôtel.", answer: "C'est", options: ["C'est", "Il est"] },
    },
    {
      id: "fr-depuis-pendant",
      cat: "grammar",
      title: "depuis vs pendant",
      ruleAr: "depuis لفعل بدأ بالماضي وما زال مستمراً للآن، أما pendant فلمدة منتهية أو محددة.",
      sides: [
        { word: "depuis", pronAr: "دوبوي", meaningAr: "منذ (وما زال مستمراً)", example: "J'habite ici depuis deux ans.", exampleAr: "أعيش هنا منذ سنتين (حتى الآن)." },
        { word: "pendant", pronAr: "باندان", meaningAr: "خلال / لمدة محددة", example: "J'ai voyagé pendant trois semaines.", exampleAr: "سافرت لمدة ثلاثة أسابيع." },
      ],
    },
    {
      id: "fr-ou-a",
      cat: "sound",
      title: "ou vs où · a vs à · son vs sont",
      ruleAr: "تطابق صوتي تام بالفرنسية! الشرطة المائلة فوق الحرف تغيّر المعنى تماماً.",
      sides: [
        { word: "où (أين) · à (إلى)", pronAr: "أو · آ", meaningAr: "أين (للمكان) · حرف جر إلى/في", example: "Où vas-tu à midi ?", exampleAr: "أين تذهب عند الظهر؟" },
        { word: "ou (أو) · a (يملك)", pronAr: "أو · آ", meaningAr: "أو (للاختيار) · فعل avoir", example: "Thé ou café ? Il a le billet.", exampleAr: "شاي أم قهوة؟ هو معه التذكرة." },
      ],
    },
    {
      id: "fr-entendre-ecouter",
      cat: "meaning",
      title: "entendre vs écouter · voir vs regarder",
      ruleAr: "entendre يسمع / voir يرى (عفوياً)، أما écouter ينصت وregarder يشاهد (بقصد وتركيز).",
      sides: [
        { word: "entendre · voir", pronAr: "أنتاندر · فوار", meaningAr: "يسمع · يرى", example: "Tu entends ce bruit ? Je vois la porte.", exampleAr: "هل تسمع هذا الصوت؟ أرى الباب." },
        { word: "écouter · regarder", pronAr: "إيكوتيه · ريغارديه", meaningAr: "يستمع · يشاهد", example: "J'écoute l'audio et je regarde la leçon.", exampleAr: "أستمع للصوت وأشاهد الدرس." },
      ],
    },
  ],

  de: [
    {
      id: "de-kennen-wissen",
      cat: "meaning",
      title: "kennen vs wissen (أشهر فرق بالألمانية)",
      ruleAr: "kennen لمعرفة شخص أو مدينة أو فيلم، أما wissen فمعرفة حقيقة أو إجابة سؤال.",
      sides: [
        { word: "kennen", pronAr: "كينِن", meaningAr: "يعرف شخصاً أو مكاناً", example: "Kennen Sie ein gutes Hotel hier?", exampleAr: "هل تعرف فندقاً جيداً هنا؟" },
        { word: "wissen", pronAr: "فيسِن", meaningAr: "يعرف معلومة أو جملة", example: "Ich weiß nicht, wann der Zug abfährt.", exampleAr: "لا أعرف متى يغادر القطار." },
      ],
      quiz: { sentence: "Entschuldigung, ___ Sie, wo die Apotheke ist?", answer: "wissen", options: ["kennen", "wissen"] },
    },
    {
      id: "de-als-wenn-wann",
      cat: "grammar",
      title: "als vs wenn vs wann",
      ruleAr: "الثلاثة معناها (عندما/متى)! wann للسؤال فقط، als لحدث وقع مرة واحدة بالماضي، wenn للحاضر/المستقبل أو التكرار.",
      sides: [
        { word: "wann · als", pronAr: "فان · ألس", meaningAr: "متى (سؤال) · عندما (ماضي مرة واحدة)", example: "Wann kommst du? Als ich ein Kind war...", exampleAr: "متى تأتي؟ عندما كنت طفلاً..." },
        { word: "wenn", pronAr: "فين", meaningAr: "عندما / إذا (حاضر ومستقبل)", example: "Ruf mich an, wenn du ankommst.", exampleAr: "اتصل بي عندما تصل." },
      ],
      quiz: { sentence: "Sag mir Bescheid, ___ du Zeit hast.", answer: "wenn", options: ["als", "wenn", "wann"] },
    },
    {
      id: "de-seit-vor",
      cat: "grammar",
      title: "seit vs vor",
      ruleAr: "seit (منذ) لشيء بدأ وما زال مستمراً حتى الآن (مع المضارع!)، أما vor (قبل) لحدث انتهى بالماضي.",
      sides: [
        { word: "seit (مستمر للآن)", pronAr: "زايت", meaningAr: "منذ", example: "Ich lerne seit drei Monaten Deutsch.", exampleAr: "أتعلّم الألمانية منذ ثلاثة أشهر." },
        { word: "vor (انتهى بالماضي)", pronAr: "فور", meaningAr: "قبل", example: "Ich bin vor drei Tagen angekommen.", exampleAr: "وصلتُ قبل ثلاثة أيام." },
      ],
    },
    {
      id: "de-kein-nicht",
      cat: "grammar",
      title: "kein vs nicht",
      ruleAr: "kein تنفي الأسماء (بمعنى لا يوجد / بدون أداة نكرة: kein Geld)، أما nicht فتنفي الأفعال والصفات والمعرّف.",
      sides: [
        { word: "kein / keine (للأسماء)", pronAr: "كاين / كاينه", meaningAr: "ليس عندي / لا يوجد (قبل اسم)", example: "Ich habe leider keine Zeit.", exampleAr: "للأسف ليس لدي وقت." },
        { word: "nicht (للأفعال والصفات)", pronAr: "نيشت", meaningAr: "لا / ليس (فعل أو صفة)", example: "Das ist nicht teuer; ich verstehe nicht.", exampleAr: "هذا ليس غالياً؛ أنا لا أفهم." },
      ],
    },
    {
      id: "de-seid-seit",
      cat: "sound",
      title: "seid vs seit",
      ruleAr: "نفس النطق تماماً (زايت)! seid للجمع المخاطب (أنتم تكونون)، أما seit بالـ t فتعني (منذ).",
      sides: [
        { word: "seid (أنتم تكونون)", pronAr: "زايت", meaningAr: "تصريف sein مع ihr", example: "Seid ihr bereit?", exampleAr: "هل أنتم مستعدون؟" },
        { word: "seit (منذ)", pronAr: "زايت", meaningAr: "منذ (زمنية)", example: "Wir warten seit zehn Minuten.", exampleAr: "نحن ننتظر منذ عشر دقائق." },
      ],
    },
    {
      id: "de-viel-viele",
      cat: "grammar",
      title: "viel vs viele",
      ruleAr: "viel بدون e للكميات غير المعدودة (viel Wasser / viel Glück)، وviele بالـ e للأشياء المعدودة بالجمع (viele Leute).",
      sides: [
        { word: "viel (غير معدود)", pronAr: "فيل", meaningAr: "كثير من (وقت/مال/حظ)", example: "Vielen Dank! Ich habe nicht viel Zeit.", exampleAr: "شكراً جزيلاً! ليس لدي وقت كثير." },
        { word: "viele (معدود جمع)", pronAr: "فيله", meaningAr: "كثير من (أشخاص/كلمات)", example: "Ich lerne jeden Tag viele neue Wörter.", exampleAr: "أتعلم كل يوم كلمات جديدة كثيرة." },
      ],
    },
  ],

  it: [
    {
      id: "it-essere-stare",
      cat: "meaning",
      title: "essere vs stare",
      ruleAr: "essere للوصف الدائم والمهن والمكان العام، وstare للصحة والحال والأفعال المستمرة (sto andando).",
      sides: [
        { word: "essere", pronAr: "إيسّيري", meaningAr: "يكون (هوية / مكان / صفة)", example: "Sono in Italia e sono molto felice.", exampleAr: "أنا في إيطاليا وسعيد جداً." },
        { word: "stare", pronAr: "ستاري", meaningAr: "يكون حاله / يمكث / يستمر", example: "Come stai? Sto molto bene, grazie.", exampleAr: "كيف حالك؟ أنا بخير جداً، شكراً." },
      ],
    },
    {
      id: "it-sapere-conoscere",
      cat: "meaning",
      title: "sapere vs conoscere",
      ruleAr: "sapere لمعرفة معلومة أو مهارة، وconoscere لمعرفة شخص أو مدينة.",
      sides: [
        { word: "sapere", pronAr: "سابيري", meaningAr: "يعرف (معلومة / كيف)", example: "Non so dov'è la fermata.", exampleAr: "لا أعرف أين موقف الباص." },
        { word: "conoscere", pronAr: "كونوشيري", meaningAr: "يعرف شخصاً أو مكاناً", example: "Conosci un buon bar qui vicino?", exampleAr: "هل تعرف مقهى جيداً قريباً هنا؟" },
      ],
    },
    {
      id: "it-buono-bene",
      cat: "meaning",
      title: "buono vs bene",
      ruleAr: "buono صفة للطعام والاسم (buon caffè)، أما bene فظرف لكيف تصف الفعل والحال.",
      sides: [
        { word: "buono / buon", pronAr: "بوونو", meaningAr: "لذيذ / جيد (اسم)", example: "Questo piatto è davvero buono!", exampleAr: "هذا الطبق لذيذ حقاً!" },
        { word: "bene", pronAr: "بينِه", meaningAr: "بشكل جيد / بخير", example: "Parli italiano molto bene.", exampleAr: "تتحدث الإيطالية بشكل جيد جداً." },
      ],
    },
  ],

  pt: [
    {
      id: "pt-ser-estar",
      cat: "meaning",
      title: "ser vs estar",
      ruleAr: "ser للصفات الدائمة والهوية، أما estar فللحال المؤقت والمكان الآني.",
      sides: [
        { word: "ser", pronAr: "سير", meaningAr: "يكون (دائم)", example: "Eu sou médico.", exampleAr: "أنا طبيب." },
        { word: "estar", pronAr: "إستار", meaningAr: "يكون (حالاً / مكاناً)", example: "Estou no hotel agora.", exampleAr: "أنا في الفندق الآن." },
      ],
    },
    {
      id: "pt-por-para",
      cat: "grammar",
      title: "por vs para",
      ruleAr: "para للوجهة والمستفيد والهدف، وpor للسبب والشكر والسعر.",
      sides: [
        { word: "para", pronAr: "بارا", meaningAr: "إلى / من أجل", example: "Este café é para você.", exampleAr: "هذه القهوة لك." },
        { word: "por", pronAr: "بور", meaningAr: "بسبب / شكراً على", example: "Obrigado pela sua ajuda!", exampleAr: "شكراً على مساعدتك!" },
      ],
    },
    {
      id: "pt-muito-bom",
      cat: "meaning",
      title: "bom vs bem · saber vs conhecer",
      ruleAr: "bom للاسم وbem للفعل؛ وsaber للمعرفة مقابل conhecer للأشخاص والأماكن.",
      sides: [
        { word: "bom · saber", pronAr: "بون · سابير", meaningAr: "جيد (صفة) · يعرف معلومة", example: "Sei onde fica um bom hotel.", exampleAr: "أعرف أين يوجد فندق جيد." },
        { word: "bem · conhecer", pronAr: "بَين · كونيسير", meaningAr: "بخير (ظرف) · يعرف شخصاً/مكاناً", example: "Você conhece bem a cidade?", exampleAr: "هل تعرف المدينة جيداً؟" },
      ],
    },
  ],

  ru: [
    {
      id: "ru-znat-umet",
      cat: "meaning",
      title: "знать vs уметь",
      ruleAr: "знать لمعرفة معلومة أو شخص، أما уметь فلمعرفة مهارة عملية مثل السباحة أو التحدث بلغة.",
      sides: [
        { word: "знать", pronAr: "زنات", meaningAr: "يعرف (شخصاً / معلومة)", example: "Я знаю, где находится вокзал.", exampleAr: "أعرف أين تقع المحطة." },
        { word: "уметь", pronAr: "أوميت", meaningAr: "يُجيد / يستطيع مهارة", example: "Он умеет хорошо готовить.", exampleAr: "هو يُجيد الطبخ جيداً." },
      ],
    },
    {
      id: "ru-govorit-skazat",
      cat: "meaning",
      title: "говорить vs сказать",
      ruleAr: "говорить فعل مستمر (يتحدث لغة أو يكرر القول)، أما сказать ففعل مكتمل لقول جملة محددة مرة واحدة (أخبرني).",
      sides: [
        { word: "говорить", pronAr: "غافاريت", meaningAr: "يتكلم / يتحدث (مستمر)", example: "Вы говорите по-английски?", exampleAr: "هل تتحدث الإنجليزية؟" },
        { word: "сказать", pronAr: "سكازات", meaningAr: "يقول / يُخبر (مرة واحدة)", example: "Скажите, пожалуйста, сколько это стоит?", exampleAr: "قل لي من فضلك كم يكلف هذا؟" },
      ],
    },
    {
      id: "ru-slushat-slyshat",
      cat: "meaning",
      title: "слушать vs слышать · смотреть vs видеть",
      ruleAr: "слушать (يستمع) وсмотреть (يشاهد) أفعال بإرادة وانتباه؛ أما слышать (يسمع) وвидеть (يرى) فتقع تلقائياً.",
      sides: [
        { word: "слушать · смотреть", pronAr: "سلوشَت · سماتريت", meaningAr: "ينصت · يشاهد بتركيز", example: "Я слушаю урок и смотрю видео.", exampleAr: "أستمع للدرس وأشاهد الفيديو." },
        { word: "слышать · видеть", pronAr: "سليشَت · فيدِت", meaningAr: "يسمع · يرى", example: "Извините, я вас плохо слышу.", exampleAr: "عذراً، بالكاد أسمعك." },
      ],
    },
    {
      id: "ru-idti-ekhat",
      cat: "meaning",
      title: "идти vs ехать",
      ruleAr: "идти للذهاب مشياً على الأقدام دائماً، أما ехать فللذهاب بوسيلة نقل (سيارة/قطار/باص)!",
      sides: [
        { word: "идти / ходить (مشياً)", pronAr: "إيدتي", meaningAr: "يمشي على قدميه", example: "Мы идём пешком в центр.", exampleAr: "نحن ذاهبون مشياً لوسط المدينة." },
        { word: "ехать / ездить (بمركبة)", pronAr: "ييخات", meaningAr: "يذهب بسيارة أو قطار", example: "Я еду в аэропорт на такси.", exampleAr: "أنا ذاهب للمطار بالتاكسي." },
      ],
    },
  ],

  ja: [
    {
      id: "ja-wa-ga",
      cat: "grammar",
      title: "は (wa) vs が (ga)",
      ruleAr: "は يحدّد موضوع الحديث العام (عن نفسي/عن هذا)، أما が فيركّز على الفاعل الحصري أو المعلومة الجديدة!",
      sides: [
        { word: "は (wa)", pronAr: "وا", meaningAr: "تحديد الموضوع العام", example: "私は学生です。(Watashi wa gakusei desu)", exampleAr: "أما أنا، فأنا طالب." },
        { word: "が (ga)", pronAr: "غا", meaningAr: "تحديد الفاعل أو الشيء المحبوب/الموجود", example: "コーヒーが好きです。(Koohii ga suki desu)", exampleAr: "القهوة هي ما أحب." },
      ],
    },
    {
      id: "ja-ni-de",
      cat: "grammar",
      title: "に (ni) vs で (de) للمكان",
      ruleAr: "に للوجود الثابت أو الوجهة (أين أنت موجود/إلى أين تذهب)، أما で فللمكان الذي يجري فيه الفعل الحركي (أدرس في/آكل في).",
      sides: [
        { word: "に (ni) وجود / وجهة", pronAr: "ني", meaningAr: "في (وجود) أو إلى (اتجاه)", example: "ホテルにいます。(Hoteru ni imasu)", exampleAr: "أنا موجود في الفندق." },
        { word: "で (de) مكان النشاط", pronAr: "دِه", meaningAr: "في (أثناء فعل عمل ما)", example: "カフェで勉強します。(Kafe de benkyou shimasu)", exampleAr: "أدرس في المقهى." },
      ],
    },
    {
      id: "ja-kiku-miru",
      cat: "sound",
      title: "聞く (kiku) vs 効く (kiku) · 長音 المد",
      ruleAr: "في اليابانية تطويل الحركة يغيّر الكلمة تماماً! (obasan عمة/خالة ≠ obaasan جدة؛ ie بيت ≠ iie لا).",
      sides: [
        { word: "おばさん / いえ", pronAr: "أوباسان / إي-إيه (قصيرة)", meaningAr: "عمّة/خالة · بيت", example: "いえに帰ります。", exampleAr: "أعود إلى البيت." },
        { word: "おばあさん / いいえ", pronAr: "أوبااسان / إيييه (ممدودة)", meaningAr: "جدّة · لا (النفي)", example: "いいえ、大丈夫です。", exampleAr: "لا، لا بأس." },
      ],
    },
  ],

  ko: [
    {
      id: "ko-eun-i",
      cat: "grammar",
      title: "은/는 vs 이/가",
      ruleAr: "은/는 للموضوع والمقارنة (أما أنا فـ)، و이/가 للفاعل الجديد في الجملة وعند السؤال بـ من/ماذا.",
      sides: [
        { word: "은 / 는", pronAr: "أون / نُن", meaningAr: "موضوع الحديث والمقارنة", example: "저는 한국어를 배워요.", exampleAr: "أنا أتعلّم الكورية." },
        { word: "이 / 가", pronAr: "إي / غا", meaningAr: "تعيين الفاعل أو مع 있어요", example: "시간이 없어요.", exampleAr: "لا يوجد وقت." },
      ],
    },
    {
      id: "ko-e-eseo",
      cat: "grammar",
      title: "에 (e) vs 에서 (eseo)",
      ruleAr: "에 للوجهة أو المكان الثابت (أذهب إلى / موجود في)، و에서 لمكان وقوع الحدث أو (مِن).",
      sides: [
        { word: "에 (وجهة / وجود)", pronAr: "إيه", meaningAr: "إلى / في (ثابت)", example: "호텔에 있어요.", exampleAr: "أنا في الفندق." },
        { word: "에서 (مكان الفعل)", pronAr: "إيسو", meaningAr: "في (أثناء العمل/الأكل)", example: "카페에서 커피를 마셔요.", exampleAr: "أشرب القهوة في المقهى." },
      ],
    },
    {
      id: "ko-double-consonants",
      cat: "sound",
      title: "الحروف الخفيفة vs المشددة (불/뿔 · 자다/짜다)",
      ruleAr: "تشديد الحرف أو نفخ الهواء بالكورية يبدّل المعنى كلياً!",
      sides: [
        { word: "자다 · 달", pronAr: "جادا · دال (ناعم)", meaningAr: "ينام · قمر/شهر", example: "잘 자요!", exampleAr: "تصبح على خير!" },
        { word: "짜다 · 딸", pronAr: "تجادا · تال (مشدّد)", meaningAr: "مالح · ابنة", example: "이 음식이 조금 짜요.", exampleAr: "هذا الطعام مالح قليلاً." },
      ],
    },
  ],

  zh: [
    {
      id: "zh-tones-ma",
      cat: "sound",
      title: "تأثير النغمات الأربع (mā · má · mǎ · mà)",
      ruleAr: "نفس الحروف في الصينية تتغيّر كلياً حسب نغمة الصوت صعوداً وهبوطاً!",
      sides: [
        { word: "mā (妈 أم) · mǎ (马 حصان)", pronAr: "ما الأولى · ما الهابطة الصاعدة", meaningAr: "أمّ · حصان", example: "我妈妈喜欢马。", exampleAr: "أمي تحب الخيل." },
        { word: "mà (骂 يشتم) · ma (吗 هل؟)", pronAr: "ما القاطعة · ما الخفيفة", meaningAr: "يوبّخ · أداة استفهام", example: "你好吗？", exampleAr: "هل أنت بخير؟" },
      ],
    },
    {
      id: "zh-bu-mei",
      cat: "grammar",
      title: "不 (bù) vs 没 (méi)",
      ruleAr: "不 لنفي الحاضر والمستقبل والعادات، أما 没 فلنفي الماضي ولفعل الملكية (没有 = ليس لدي).",
      sides: [
        { word: "不 (bù)", pronAr: "بو", meaningAr: "لا (حاضر/مستقبل/عادة)", example: "我不喝咖啡。", exampleAr: "أنا لا أشرب القهوة (عادةً)." },
        { word: "没 / 没有 (méi)", pronAr: "مَي", meaningAr: "لم (ماضي) / لا أملك", example: "昨天我没去，今天我没有时间。", exampleAr: "أمس لم أذهب، واليوم ليس لدي وقت." },
      ],
    },
    {
      id: "zh-er-liang",
      cat: "meaning",
      title: "二 (èr) vs 两 (liǎng)",
      ruleAr: "الاثنان يعنيان رقم 2! نستخدم èr في العد والأرقام والتواريخ، وliǎng قبل المعدودات (شخصان / كوبان).",
      sides: [
        { word: "二 (èr)", pronAr: "أَر", meaningAr: "2 (للعدّ والتواريخ)", example: "一、二、三；二月。", exampleAr: "1، 2، 3؛ شهر فبراير." },
        { word: "两 (liǎng)", pronAr: "ليانغ", meaningAr: "اثنان من (قبل المعدود)", example: "两杯茶，谢谢。", exampleAr: "كوبان من الشاي، شكراً." },
      ],
    },
  ],

  ar: [
    {
      id: "ar-ta-ha",
      cat: "sound",
      title: "التاء المربوطة (ة) vs الهاء (ه)",
      ruleAr: "جرّب تنوين الكلمة أو وصلها: إن ظهرت التاء فهي (ة) مثل «مدرسةٌ»، وإن بقيت هاءً فهي (ه) مثل «وجهٌ / كتابُه».",
      sides: [
        { word: "ة (تاء مربوطة)", pronAr: "تاء عند الوصل", meaningAr: "تُلفظ تاءً عند الإضافة والتنوين", example: "هذهِ مدرسةٌ جميلةٌ.", exampleAr: "This is a beautiful school." },
        { word: "ه (هاء آخر الكلمة)", pronAr: "هاء دائماً", meaningAr: "تُلفظ هاءً في الوصل والوقف", example: "هذا كتابُه وهذه مياهٌ صافية.", exampleAr: "This is his book and clear water." },
      ],
      quiz: { sentence: "قضيتُ ___ ممتعةً في المدينة.", answer: "عطلةً", options: ["عطلةً", "عطلهً"] },
    },
    {
      id: "ar-dad-za",
      cat: "sound",
      title: "الضاد (ض) vs الظاء (ظ)",
      ruleAr: "الظاء يخرج معها طرف اللسان بين الأسنان (ظَهر، نظر، حافظ)، أما الضاد فمن حافة اللسان الداخلية دون إخراجه (ضَرب، أرض، مريض).",
      sides: [
        { word: "ض (حرف الضاد)", pronAr: "من حافة اللسان", meaningAr: "حضر · مريض · ضاع · أبيض", example: "حضر المريضُ إلى المستشفى.", exampleAr: "The patient arrived at the hospital." },
        { word: "ظ (حرف الظاء)", pronAr: "بإخراج طرف اللسان", meaningAr: "ظهر · نظر · حظّ · انتظار", example: "انتظرتُه حتى وقت الظهيرة.", exampleAr: "I waited for him until noon." },
      ],
      quiz: { sentence: "انتهى وقت الـ___، سنبدأ الدرس الآن.", answer: "انتظار", options: ["انتظار", "انتضار"] },
    },
    {
      id: "ar-alif-maqsoora",
      cat: "sound",
      title: "الألف الممدودة (ا) vs المقصورة (ى)",
      ruleAr: "حوّل الفعل للمضارع أو الاسم للمثنى: إن انقلبت واواً فـ(ا) مثل «دعا ← يدعو»، وإن انقلبت ياءً فـ(ى) مثل «مشى ← يمشي».",
      sides: [
        { word: "ا (ألف ممدودة)", pronAr: "أصلها واو", meaningAr: "دعا · سما · عصا · نجا", example: "دعا الصديقُ أصدقاءَه.", exampleAr: "The friend invited his friends." },
        { word: "ى (ألف مقصورة)", pronAr: "أصلها ياء", meaningAr: "مشى · هدى · فتى · مستشفى", example: "مشى إلى المستشفى مبكراً.", exampleAr: "He walked to the hospital early." },
      ],
      quiz: { sentence: "___ الطفلُ في الحديقة صباحاً.", answer: "جرى", options: ["جرى", "جرا"] },
    },
    {
      id: "ar-hamza",
      cat: "grammar",
      title: "همزة القطع (أ/إ) vs همزة الوصل (ا)",
      ruleAr: "ضع حرف (و) قبل الكلمة وانطقها: إن نطقت الهمزة فهي قطع (وَأحمد، وَإرسال)، وإن سقطت فهي وصل (واستخرج، واسم).",
      sides: [
        { word: "أ / إ (قطع تُكتب وتُنطق)", pronAr: "تُلفظ بعد الواو", meaningAr: "أرسل · إنسان · أخت · إذا", example: "أرسلتُ إليه رسالةً وأخبرتُه.", exampleAr: "I sent him a message and told him." },
        { word: "ا (وصل بلا همزة)", pronAr: "تسقط في الوصل", meaningAr: "اسم · ابن · استمع · اكتب", example: "استمع جيداً واكتب الملاحظات.", exampleAr: "Listen carefully and write the notes." },
      ],
    },
    {
      id: "ar-in-an",
      cat: "grammar",
      title: "إنّ vs أنْ vs أنّ",
      ruleAr: "إنّ (بكسر الهمزة) تأتي في بداية الجملة وبعد القول، أنّ (بفتحها وتشديد النون) لتوكيد جملة وسط الكلام، أمّا أنْ (بسكون النون) فتنصب المضارع.",
      sides: [
        { word: "إنّ / أنّ (حرف توكيد)", pronAr: "بشدّة على النون", meaningAr: "توكيد الاسم والخبر", example: "إنّ الصدقَ منجاةٌ، وأعلمُ أنّ الوقتَ ثمينٌ.", exampleAr: "Indeed truth saves, and I know time is precious." },
        { word: "أنْ (مصدرية ناصبة)", pronAr: "بنون ساكنة", meaningAr: "تأتي قبل الفعل المضارع", example: "أريدُ أنْ أتعلمَ لغةً جديدةً.", exampleAr: "I want to learn a new language." },
      ],
    },
  ],
};

export const EN_GB_EXTRA_CONFUSABLES: ConfusableEntry[] = [
  {
    id: "gb-pants-trousers",
    cat: "traps",
    title: "trousers vs pants (فخ بريطاني خطير!)",
    ruleAr: "في أمريكا pants تعني بنطالاً، لكن في بريطانيا pants تعني ملابس داخلية والبنطال اسمه trousers!",
    sides: [
      { word: "trousers (UK)", pronAr: "تراوزَرز", meaningAr: "بنطال (الاستخدام البريطاني الصحيح)", example: "I bought new dark grey trousers for work.", exampleAr: "اشتريت بنطالاً رمادياً غامقاً جديداً للعمل." },
      { word: "pants (UK ≠ US)", pronAr: "بانتس", meaningAr: "ملابس داخلية في بريطانيا!", example: "Pack clean socks and pants for the trip.", exampleAr: "جهّز جوارب وملابس داخلية نظيفة للرحلة." },
    ],
    mistakeEx: "Nice pants! (in London)",
    correctEx: "Nice trousers!",
    quiz: { sentence: "In London, what should you say when buying jeans or suit ___?", answer: "trousers", options: ["trousers", "pants"] },
  },
  {
    id: "gb-chips-crisps",
    cat: "traps",
    title: "chips vs crisps vs fries",
    ruleAr: "في بريطانيا chips هي البطاطس المقلية السميكة (Fish & Chips)، أما الشيبس المقرّمش بالكيس فاسمه crisps!",
    sides: [
      { word: "chips (UK)", pronAr: "تشِبس", meaningAr: "بطاطس مقلية ساخنة", example: "I'd like fish and chips with vinegar, please.", exampleAr: "أريد سمكاً وبطاطس مقلية مع الخل من فضلك." },
      { word: "crisps (UK)", pronAr: "كرِسبس", meaningAr: "شيبس الأكياس المقرمش", example: "Grab a packet of salt and vinegar crisps.", exampleAr: "خذ كيس شيبس بالملح والخل." },
    ],
    quiz: { sentence: "In a UK supermarket, potato snacks in a bag are called ___.", answer: "crisps", options: ["crisps", "fries"] },
  },
  {
    id: "gb-flat-lift-queue",
    cat: "meaning",
    title: "flat · lift · queue · petrol (مفردات بريطانيا)",
    ruleAr: "في بريطانيا يستعملون flat بدل apartment، وlift بدل elevator، وqueue بدل line، وpetrol بدل gas.",
    sides: [
      { word: "flat · lift · queue", pronAr: "فلات · لِفت · كيو", meaningAr: "شقة · مصعد · طابور", example: "Take the lift up to my flat; there's no queue.", exampleAr: "اصعد بالمصعد إلى شقتي؛ لا يوجد طابور." },
      { word: "petrol · underground", pronAr: "بِترول · أندَرغراوند", meaningAr: "بنزين · قطار الأنفاق (The Tube)", example: "Get petrol or just take the Underground.", exampleAr: "عبّئ بنزين أو استقلّ قطار الأنفاق ببساطة." },
    ],
  },
  {
    id: "gb-jumper-trainers",
    cat: "meaning",
    title: "jumper · trainers · bill · holiday",
    ruleAr: "البريطانيون يقولون jumper (كنزة) بدل sweater، وtrainers (حذاء رياضي) بدل sneakers، وbill (فاتورة) بدل check، وholiday بدل vacation.",
    sides: [
      { word: "jumper · trainers", pronAr: "جمبَر · ترينَرز", meaningAr: "كنزة شتوية · حذاء رياضي", example: "Put on a warm jumper and comfortable trainers.", exampleAr: "ارتدِ كنزة دافئة وحذاءً رياضياً مريحاً." },
      { word: "the bill · go on holiday", pronAr: "ذا بِيل · هوليداي", meaningAr: "الحساب · يذهب في إجازة", example: "Could we have the bill before our holiday flight?", exampleAr: "هل يمكننا طلب الحساب قبل رحلة إجازتنا؟" },
    ],
  },
];

// IDs from ENGLISH_CONFUSABLES whose meaning distinctions translate naturally across most languages
export const UNIVERSAL_SEMANTIC_IDS: string[] = [
  "m-listen-hear",
  "m-see-look-watch",
  "m-borrow-lend",
  "m-bring-take",
  "m-win-earn-beat",
  "m-job-work",
  "m-house-home",
  "m-miss-lose",
  "m-remember-remind",
  "m-wait-expect-hope",
  "m-fun-funny",
  "m-good-well",
  "m-among-between",
  "m-beside-besides",
  "m-raise-rise",
  "m-fit-suit",
  "m-price-cost",
  "m-arrive-reach",
  "m-teach-learn",
  "m-travel-trip",
  "m-alone-lonely",
  "m-invent-discover",
  "m-rob-steal",
  "m-tall-high",
  "m-sympathy-empathy",
  "g-since-for",
  "g-still-yet-already",
  "g-much-many",
  "g-other-another",
  "g-by-until",
];

