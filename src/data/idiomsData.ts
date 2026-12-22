export type IdiomLang = "en" | "fr" | "es" | "de" | "tr";

export type IdiomCategory =
  | "everyday"
  | "mind"
  | "work"
  | "feelings"
  | "time_money"
  | "people"
  | "tough";

export type IdiomRegister = "يومي" | "شارع" | "عملي";

export interface IdiomEntry {
  id: string;
  lang: IdiomLang;
  cat: IdiomCategory;
  phrase: string;
  pronAr: string;
  literalAr: string;
  meaningAr: string;
  register: IdiomRegister;
  example: string;
  exampleAr: string;
}

export const IDIOM_CATEGORIES: { id: "all" | "favorites" | IdiomCategory; labelAr: string }[] = [
  { id: "all", labelAr: "الكل" },
  { id: "favorites", labelAr: "المحفوظة" },
  { id: "everyday", labelAr: "كلام يومي وشارع" },
  { id: "mind", labelAr: "التفكير والقرارات" },
  { id: "work", labelAr: "العمل والنجاح" },
  { id: "feelings", labelAr: "المشاعر وردود الفعل" },
  { id: "time_money", labelAr: "الوقت والمال" },
  { id: "people", labelAr: "العلاقات والناس" },
  { id: "tough", labelAr: "المواقف الصعبة" },
];

export const IDIOM_LANGS: { code: IdiomLang; labelAr: string }[] = [
  { code: "en", labelAr: "الإنجليزية" },
  { code: "fr", labelAr: "الفرنسية" },
  { code: "es", labelAr: "الإسبانية" },
  { code: "de", labelAr: "الألمانية" },
  { code: "tr", labelAr: "التركية" },
];

type RawTuple = [
  cat: IdiomCategory,
  phrase: string,
  pronAr: string,
  literalAr: string,
  meaningAr: string,
  register: IdiomRegister,
  example: string,
  exampleAr: string,
];

function buildPack(lang: IdiomLang, rows: RawTuple[]): IdiomEntry[] {
  return rows.map((r, i) => ({
    id: `${lang}-idm-${i + 1}`,
    lang,
    cat: r[0],
    phrase: r[1],
    pronAr: r[2],
    literalAr: r[3],
    meaningAr: r[4],
    register: r[5],
    example: r[6],
    exampleAr: r[7],
  }));
}

const EN_RAW: RawTuple[] = [
  // EVERYDAY & STREET (45)
  ["everyday", "A piece of cake", "أ بيس أوف كيك", "قطعة من الكعك", "أمر في غاية السهولة", "يومي", "Don't worry about the exam—it'll be a piece of cake.", "لا تقلق بشأن الامتحان — سيكون سهلاً جداً."],
  ["everyday", "Break a leg", "بريك أ ليغ", "اكسر ساقاً", "بالتوفيق! (تُقال قبل عرض أو اختبار)", "يومي", "You're going to do great in the interview—break a leg!", "ستؤدي بشكل رائع في المقابلة — بالتوفيق!"],
  ["everyday", "So far, so good", "سو فار سو غود", "حتى هذا البعد جيد", "كل شيء يسير على ما يرام حتى الآن", "يومي", "How's the new apartment? So far, so good!", "كيف هي الشقة الجديدة؟ الأمور ممتازة حتى الآن!"],
  ["everyday", "No big deal", "نو بيغ ديل", "ليست صفقة كبيرة", "ليست مشكلة، لا تشغل بالك", "شارع", "You spilled some water—no big deal, I'll grab a towel.", "سكبت بعض الماء — لا بأس، سأحضر منشفة."],
  ["everyday", "Long story short", "لونغ ستوري شورت", "قصة طويلة قصيرة", "باختصار شديد / خلاصة القول", "يومي", "Long story short, we missed the train and took a taxi.", "باختصار شديد، فاتنا القطار وأخذنا سيارة أجرة."],
  ["everyday", "Out of the blue", "آوت أوف ذا بلو", "خارج اللون الأزرق", "فجأة وبلا أي مقدمات", "يومي", "Out of the blue, my childhood friend called me after ten years.", "فجأة ودون مقدمات، اتصل بي صديق طفولتي بعد عشر سنوات."],
  ["everyday", "Hang in there", "هانغ إن ذير", "تعلّق هناك", "اصمد / لا تستسلم، القادم أفضل", "يومي", "I know finals week is tough, just hang in there!", "أعرف أن أسبوع الامتحانات صعب، فقط اصمد!"],
  ["everyday", "Call it a day", "كول إت أ داي", "سمّه يوماً", "نتوقف عن العمل لهذا اليوم ونرتاح", "يومي", "We've been coding for nine hours—let's call it a day.", "نحن نبرمج منذ تسع ساعات — لنكتفِ بهذا القدر اليوم."],
  ["everyday", "Better late than never", "بيتر ليت ذان نيفر", "متأخر أفضل من أبداً", "أن تصل متأخراً خير من ألا تصل أبداً", "يومي", "You finally joined the gym—better late than never!", "أخيراً اشتركت في النادي — أن تبدأ متأخراً خير من ألا تبدأ!"],
  ["everyday", "Spill the beans", "سبيل ذا بينز", "اسكب الفاصولياء", "يفشي السر / يحكي كل ما يخفيه", "شارع", "Come on, spill the beans—what did the manager say?", "هيا، أخبرنا بكل شيء — ماذا قال المدير؟"],
  ["everyday", "Let the cat out of the bag", "ليت ذا كات آوت أوف ذا باغ", "أخرج القطة من الحقيبة", "كشف سراً عن غير قصد (زلّ لسانه)", "يومي", "She let the cat out of the bag about the surprise party.", "أفشت سر الحفلة المفاجئة بالخطأ."],
  ["everyday", "Under the weather", "أندر ذا ويذر", "تحت الطقس", "يشعر بتعب خفيف أو وعكة صحية", "يومي", "I'm feeling a bit under the weather, so I'll stay home today.", "أشعر ببعض التعب اليوم، لذا سأبقى في المنزل."],
  ["everyday", "Hit the sack", "هيت ذا ساك", "اضرب الكيس", "يذهب للنوم فوراً من شدة التعب", "شارع", "I'm exhausted—I'm going to hit the sack early tonight.", "أنا منهك — سأخلد للنوم مبكراً الليلة."],
  ["everyday", "Hit the road", "هيت ذا رود", "اضرب الطريق", "ينطلق في رحلته / يغادر المكان", "شارع", "Let's pack up and hit the road before traffic gets bad.", "لنحزم أغراضنا وننطلق قبل اشتداد الزحام."],
  ["everyday", "Pull someone's leg", "بول سمونز ليغ", "يسحب ساق شخص", "يمزح معه / يمازحه بخفة", "شارع", "Are you serious or are you just pulling my leg?", "هل أنت جاد أم تمزح معي فقط؟"],
  ["everyday", "Go with the flow", "غو ويذ ذا فلو", "اذهب مع التدفق", "يتماشى مع الظروف بمرونة ولا يعقّدها", "شارع", "We don't have a strict plan—we'll just go with the flow.", "ليس لدينا خطة صارمة — سنتصرف حسب الظروف."],
  ["everyday", "Rain check", "رين تشيك", "فحص المطر", "تأجيل دعوة أو موعد لوقت لاحق", "شارع", "Can I take a rain check on dinner tonight? I'm stuck at work.", "هل يمكنني تأجيل العشاء لمرة أخرى؟ أنا عالق في العمل."],
  ["everyday", "By the way", "باي ذا واي", "بواسطة الطريق", "بالمناسبة (للانتقال لموضوع جانبي)", "يومي", "By the way, did you remember to lock the back door?", "بالمناسبة، هل تذكرت قفل الباب الخلفي؟"],
  ["everyday", "At the end of the day", "آت ذا إند أوف ذا داي", "في نهاية اليوم", "في نهاية المطاف / خلاصة الموضوع", "يومي", "At the end of the day, your health matters more than any job.", "في نهاية المطاف، صحتك أهم من أي وظيفة."],
  ["everyday", "No strings attached", "نو سترينغز أتاتشد", "بلا خيوط مربوطة", "بدون أي شروط خفية أو التزامات", "يومي", "It's a free trial with no strings attached.", "إنها تجربة مجانية دون أي التزامات."],
  ["everyday", "Down to earth", "داون تو إيرث", "نازل إلى الأرض", "شخص متواضع وعملي وبسيط", "يومي", "Even after his success, he's still very down to earth.", "حتى بعد نجاحه، ما زال متواضعاً جداً."],
  ["everyday", "Give it a shot", "غيف إت أ شوت", "أعطه رمية", "جرّب حظك في الأمر / حاول", "شارع", "I've never surfed before, but I'll give it a shot!", "لم أتزلج على الأمواج من قبل، لكني سأجرّب!"],
  ["everyday", "Take it easy", "تيك إت إيزي", "خذه بسهولة", "اهدأ / خذ الأمور ببساطة (أو وداعاً)", "يومي", "Take it easy this weekend—you've earned some rest.", "ارتَح في عطلة نهاية الأسبوع — لقد استحققت الراحة."],
  ["everyday", "Speak of the devil", "سبيك أوف ذا ديفل", "تحدّث عن الشيطان", "عند ذكر شخص يظهر فجأة أمامك (جبنا سيرة...)", "يومي", "Speak of the devil! We were just talking about Omar and here he is.", "ابن الحلال عند ذكره! كنا نتحدث عن عمر وها قد وصل."],
  ["everyday", "Cut it out", "كات إت آوت", "اقطعه للخارج", "توقّف عن ذلك فوراً! (لإزعاج أو مزاح ثقيل)", "شارع", "Cut it out, guys—I'm trying to concentrate.", "كفى يا رفاق — أحاول التركيز."],
  ["everyday", "Wrap it up", "راب إت أب", "لفّه للأعلى", "نختم / ننهي الكلام أو الاجتماع", "يومي", "Let's wrap it up here and continue tomorrow morning.", "لنختم هنا ونكمل صباح الغد."],
  ["everyday", "Play it by ear", "بلاي إت باي إير", "يعزفها بالأذن", "نقرر في لحظتها دون خطة مسبقة", "يومي", "Let's not book anything yet—we'll play it by ear.", "لن نحجز شيئاً بعد — سنقرر حسب الوضع وقتها."],
  ["everyday", "Get the hang of it", "غيت ذا هانغ أوف إت", "أمسك تعليقه", "يتقن الشيء ويفهم طريقته مع الممارسة", "يومي", "Driving feels tricky at first, then you get the hang of it.", "القيادة تبدو صعبة بالبداية، ثم تتقنها سريعاً."],
  ["everyday", "Keep an eye on", "كيب آن آي أون", "أبقِ عيناً على", "راقب / انتبه لشيء مؤقتاً", "يومي", "Could you keep an eye on my bag while I order?", "هل يمكنك الانتباه لحقيبتي ريثما أطلب؟"],
  ["everyday", "In a nutshell", "إن أ نات شيل", "في قشرة جوزة", "باختصار شديد / في كلمتين", "يومي", "In a nutshell, the update makes the app twice as fast.", "باختصار، التحديث يجعل التطبيق أسرع بمرتين."],
  ["everyday", "Off the top of my head", "أوف ذا توب أوف ماي هيد", "من قمة رأسي", "ارتجالاً من الذاكرة دون بحث", "يومي", "Off the top of my head, I'd say the flight takes three hours.", "من ذاكرتي الآن، أظن أن الرحلة تستغرق ثلاث ساعات."],
  ["everyday", "For good", "فور غود", "من أجل الخير", "إلى الأبد / بشكل نهائي", "يومي", "They moved to Canada for good last summer.", "انتقلوا إلى كندا بشكل نهائي الصيف الماضي."],
  ["everyday", "Once in a blue moon", "وانس إن أ بلو مون", "مرة في قمر أزرق", "نادراً جداً / مرة في العمر", "يومي", "He lives abroad, so we only see him once in a blue moon.", "يعيش في الخارج، لذا نراه نادراً جداً."],
  ["everyday", "Sleep on it", "سليب أون إت", "نم عليه", "فكّر بالأمر حتى الغد قبل أن تقرر", "يومي", "Don't rush your answer—sleep on it and tell me tomorrow.", "لا تتسرع في الرد — فكّر حتى الغد وأخبرني."],
  ["everyday", "Ring a bell", "رينغ أ بيل", "يدق جرساً", "يبدو مألوفاً (كأنني سمعت به سابقاً)", "يومي", "That name rings a bell, but I can't place his face.", "هذا الاسم يبدو مألوفاً لي، لكني لا أتذكر وجهه."],
  ["everyday", "Touch wood / Knock on wood", "نوك أون وود", "اطرق على الخشب", "حتى لا نصيب الأمر بالعين / تفادياً للحسد", "يومي", "I haven't missed a single workout this month—knock on wood!", "لم أُفوّت أي تمرين هذا الشهر — ما شاء الله!"],
  ["everyday", "Fair enough", "فير إيناف", "عادل بما يكفي", "معك حق / منطقي ومقبول", "شارع", "You're tired after a double shift? Fair enough, let's meet Friday.", "أنت متعب بعد مناوبتين؟ معك حق، لنلتقِ الجمعة."],
  ["everyday", "Beats me", "بيتس مي", "يهزمني", "لا أدري إطلاقاً / ليس لدي أي فكرة", "شارع", "Where did he put the keys? Beats me!", "أين وضع المفاتيح؟ لا علم لي أبداً!"],
  ["everyday", "My bad", "ماي باد", "سيئي", "خطئي أنا، أعتذر (غير رسمية جداً)", "شارع", "Oh, I sent you the wrong file—my bad!", "أوه، أرسلت لك الملف الخطأ — الحق عليّ!"],
  ["everyday", "You bet", "يو بيت", "أنت تراهن", "بكل تأكيد / على الرحب والسعة", "شارع", "Thanks for driving me home! — You bet, anytime.", "شكراً لإيصالي للبيت! — ولو، في أي وقت."],

  // DECISIONS & MIND (30)
  ["mind", "Make up your mind", "ميك أب يور مايند", "اصنع عقلك", "احسم قرارك / توقف عن التردد", "يومي", "We leave in ten minutes—make up your mind!", "سنغادر خلال عشر دقائق — احسم قرارك!"],
  ["mind", "A no-brainer", "أ نو برينر", "بلا دماغ", "قرار بديهي وسهل جداً لا يحتاج تفكيراً", "شارع", "Accepting a higher salary for fewer hours is a no-brainer.", "قبول راتب أعلى لساعات أقل قرار بديهي تماماً."],
  ["mind", "On the fence", "أون ذا فينس", "على السياج", "متردد بين خيارين ولم يحسم أمره", "يومي", "I'm still on the fence about buying a hybrid car.", "ما زلت متردداً بشأن شراء سيارة هجينة."],
  ["mind", "Change of heart", "تشينج أوف هارت", "تبدّل القلب", "تغيير الرأي أو القرار بعد تفكير", "يومي", "He wasn't going to travel, then had a change of heart.", "لم يكن ينوي السفر، ثم غيّر رأيه."],
  ["mind", "Second thoughts", "سيكند ثوتس", "أفكار ثانية", "شكوك وتردد بعد اتخاذ القرار", "يومي", "I'm having second thoughts about quitting my job so soon.", "تراودني شكوك حول ترك وظيفتي بهذه السرعة."],
  ["mind", "Read between the lines", "ريد بيتوين ذا لاينز", "اقرأ بين السطور", "يفهم المعنى المبطّن غير المصرّح به", "يومي", "Read between the lines—she wasn't really happy with the offer.", "اقرأ ما بين السطور — لم تكن راضية حقاً عن العرض."],
  ["mind", "Cross my mind", "كروس ماي مايند", "يعبر ذهني", "يخطر على بالي للحظة", "يومي", "It never even crossed my mind that the shop might be closed.", "لم يخطر ببالي قط أن المتجر قد يكون مغلقاً."],
  ["mind", "Food for thought", "فود فور ثوت", "طعام للفكر", "فكرة تستحق التأمل والتفكير العميق", "يومي", "Your feedback gave the whole team great food for thought.", "ملاحظاتك أعطت الفريق بأكمله نقاطاً تستحق التفكير."],
  ["mind", "Look at the big picture", "لوك آت ذا بيغ بيكتشر", "انظر للصورة الكبيرة", "انظر للأمر بشمولية بدل التفاصيل الصغيرة", "عملي", "Forget the minor delay and look at the big picture.", "انسَ التأخير البسيط وانظر إلى الصورة الأشمل."],
  ["mind", "Food vs Gut feeling", "غات فيلينغ", "شعور الأمعاء", "حدْس داخلي قوي دون دليل مادي", "يومي", "Always trust your gut feeling when something feels off.", "ثق بحدسك دائماً عندما تشعر أن أمراً ما غير مريح."],
  ["mind", "Keep an open mind", "كيب آن أوبن مايند", "أبقِ عقلاً مفتوحاً", "تقبّل الأفكار الجديدة دون تحيّز مسبق", "يومي", "Try the course with an open mind before judging it.", "جرّب الدورة بعقل منفتح قبل الحكم عليها."],
  ["mind", "Lost my train of thought", "لوست ماي ترين أوف ثوت", "فقدت قطار أفكاري", "نسيت ما كنت أريد قوله بسبب المقاطعة", "يومي", "Wait—sorry, I completely lost my train of thought.", "انتظر — عذراً، نسيت تماماً تسلسل أفكاري."],
  ["mind", "Think outside the box", "ثينك آوتسايد ذا بوكس", "فكّر خارج الصندوق", "يفكّر بطريقة إبداعية وغير تقليدية", "عملي", "To solve this budget issue, we need to think outside the box.", "لحل مشكلة الميزانية هذه، نحتاج لتفكير إبداعي."],
  ["mind", "See eye to eye", "سي آي تو آي", "نرى عيناً بعين", "نتفق تماماً في الرأي ونفس النظرة", "يومي", "My brother and I don't always see eye to eye on politics.", "أنا وأخي لا نتفق دائماً في الآراء السياسية."],
  ["mind", "Hit the nail on the head", "هيت ذا نيل أون ذا هيد", "اضرب المسمار على رأسه", "أصاب كبد الحقيقة تماماً / كلامك بالصميم", "يومي", "You hit the nail on the head—poor communication was the real bug.", "أصبت كبد الحقيقة — ضعف التواصل كان المشكلة الفعلية."],
  ["mind", "In two minds", "إن تو مايندز", "في عقلين", "محتار بين قرارين متساويين", "يومي", "I'm in two minds about whether to rent or buy.", "أنا محتار بين الاستئجار أو الشراء."],
  ["mind", "Draw the line", "درو ذا لاين", "ارسم الخط", "يضع حداً قاطعاً لا يسمح بتجاوزه", "يومي", "I help friends move, but I draw the line at painting walls.", "أساعد أصدقائي في النقل، لكني أضع حداً عند طلاء الجدران."],
  ["mind", "Slip my mind", "سليب ماي مايند", "يزلق من ذهني", "نسيته سهواً دون قصد", "يومي", "I meant to text you back, but it completely slipped my mind.", "نويت مراسلتك، لكن الأمر سقط من ذهني تماماً."],
  ["mind", "Wrap my head around", "راب ماي هيد أراوند", "ألفّ رأسي حول", "أستوعب أو أفهم أمراً معقداً", "شارع", "I still can't wrap my head around how fast AI tools evolved.", "ما زلت لا أستوعب سرعة تطور هذه الأدوات."],
  ["mind", "Rule of thumb", "رول أوف ثمب", "قاعدة الإبهام", "قاعدة عملية تقريبية تعتمد على الخبرة", "يومي", "As a rule of thumb, save 20% of what you earn.", "كقاعدة عملية عامة، ادّخر 20% مما تكسب."],
  ["mind", "Read someone's mind", "ريد سمونز مايند", "يقرأ عقل شخص", "يخمن بالضبط ما يفكر فيه الشخص الآخر", "يومي", "Coffee right now? You just read my mind!", "قهوة الآن؟ لقد قرأت أفكاري للتو!"],
  ["mind", "Take it with a grain of salt", "ويذ أ غرين أوف سولت", "خذه مع حبة ملح", "لا تصدقه بنسبة 100% — تعامل معه بحذر", "يومي", "Take rumors online with a grain of salt.", "تعامل مع الشائعات على الإنترنت بشيء من التحفظ."],
  ["mind", "A blessing in disguise", "أ بليسنغ إن ديسغايز", "نعمة متنكرة", "محنة ظاهرها شر وباطنها خير كبير (رب ضارة نافعة)", "يومي", "Missing that job was a blessing in disguise—I found a much better one.", "فوات تلك الوظيفة كان خيراً خفياً — وجدت أفضل منها بكثير."],
  ["mind", "Jump to conclusions", "جامب تو كونكلوجنز", "يقفز للنتائج", "يتسرع في الحكم قبل معرفة الحقيقة", "يومي", "Let's hear her side first before jumping to conclusions.", "لنسمع وجهة نظرها أولاً قبل التسرع بالحكم."],
  ["mind", "Keep it in mind", "كيب إت إن مايند", "احفظه في الذهن", "تذكّره وضعه بالحسبان لاحقاً", "يومي", "Thanks for the tip—I'll keep it in mind next time.", "شكراً على النصيحة — سأضعها بالحسبان في المرة القادمة."],

  // WORK & SUCCESS (30)
  ["work", "On the same page", "أون ذا سيم بيج", "على نفس الصفحة", "متفقون ومتفاهمون تماماً على الخطة", "عملي", "Before we start, let's make sure everyone is on the same page.", "قبل أن نبدأ، لنتأكد أن الجميع متفق على نفس الرؤية."],
  ["work", "Burn the midnight oil", "بيرن ذا ميدنايت أويل", "يحرق زيت منتصف الليل", "يسهر للعمل أو الدراسة بجد حتى وقت متأخر", "يومي", "We had to burn the midnight oil to finish the launch report.", "اضطررنا للسهر طويلاً لإنهاء تقرير الإطلاق."],
  ["work", "The ball is in your court", "ذا بول إز إن يور كورت", "الكرة في ملعبك", "الخطوة القادمة والقرار بيدك الآن", "عملي", "I've sent the proposal—now the ball is in your court.", "أرسلت العرض — الآن القرار في ملعبك."],
  ["work", "Cut corners", "كات كورنرز", "يقطع الزوايا", "يتحايل لتوفير الجهد أو المال على حساب الجودة", "عملي", "Never cut corners on safety checks.", "لا تستهِن أبداً بإجراءات السلامة لتوفير الوقت."],
  ["work", "By the book", "باي ذا بوك", "بواسطة الكتاب", "وفق القوانين والتعليمات الرسمية حرفياً", "عملي", "Our accountant does everything strictly by the book.", "محاسبنا ينفذ كل شيء بدقة وفق اللوائح تماماً."],
  ["work", "Touch base", "تاتش بيس", "يلمس القاعدة", "يتواصل سريعاً للاطمئنان أو متابعة آخر التطورات", "عملي", "Let's touch base on Monday morning to review the design.", "لنتواصل سريعاً صباح الاثنين لمراجعة التصميم."],
  ["work", "Get the ball rolling", "غيت ذا بول رولينغ", "دحرج الكرة", "يبدأ المشروع أو يطلق شرارة العمل", "عملي", "Who wants to share their slides first to get the ball rolling?", "من يريد عرض شرائحه أولاً لبدء الجلسة؟"],
  ["work", "Ahead of the curve", "أهيد أوف ذا كيرف", "أمام المنحنى", "متفوق ومبادر قبل المنافسين", "عملي", "Learning these skills early keeps you ahead of the curve.", "تعلم هذه المهارات مبكراً يبقيك في المقدمة."],
  ["work", "Back to square one", "باك تو سكوير وان", "العودة للمربع الأول", "البدء من الصفر بعد فشل المحاولة", "يومي", "The file wasn't saved, so we're back to square one.", "لم يُحفظ الملف، لذا عدنا لنقطة الصفر."],
  ["work", "Go the extra mile", "غو ذا إكسترا مايل", "امشِ الميل الإضافي", "يبذل جهداً إضافياً فوق المتوقع لإبهار الآخرين", "عملي", "She always goes the extra mile for her clients.", "هي دائماً تبذل جهداً إضافياً لعملائها."],
  ["work", "Learn the ropes", "ليرن ذا روبس", "يتعلم الحبال", "يتعلم أساسيات عمل جديد أو بيئة جديدة", "عملي", "It took two weeks to learn the ropes at my new company.", "استغرقت أسبوعين لأتعلّم تفاصيل العمل في شركتي الجديدة."],
  ["work", "Raise the bar", "ريز ذا بار", "يرفع العارضة", "يرفع معيار الجودة والتوقعات للجميع", "عملي", "Their customer service really raised the bar for the industry.", "خدمة العملاء لديهم رفعت سقف المنافسة في القطاع."],
  ["work", "In the loop", "إن ذا لوب", "في الحلقة", "مُطّلع على آخر المستجدات والأخبار", "عملي", "Please keep me in the loop on any schedule changes.", "يرجى إبقائي على اطلاع بأي تغييرات في الجدول."],
  ["work", "Off the record", "أوف ذا ريكورد", "خارج السجل", "تصريح غير رسمي للنشر (سري وخاص)", "عملي", "Off the record, they plan to open a branch in Dubai.", "بشكل غير رسمي، يخططون لفتح فرع في دبي."],
  ["work", "Step up your game", "ستيب أب يور غيم", "ارفع مستوى لعبتك", "حسّن أداءك وكن أكثر جدية واحترافية", "شارع", "Competition is fierce—time to step up your game.", "المنافسة شرسة — حان وقت رفع مستواك."],
  ["work", "Pull your weight", "بول يور ويت", "اسحب وزنك", "يقوم بنصيبه العادل من العمل دون اتكال", "عملي", "A group project only works if everyone pulls their weight.", "عمل الفريق لا ينجح إلا إذا أدّى كل شخص دوره."],
  ["work", "Hands are tied", "هاندز آر تايد", "الأيدي مقيدة", "لا يملك صلاحية التصرف رغم رغبته في المساعدة", "عملي", "I'd love to offer a discount, but my hands are tied by policy.", "أود منحك خصماً، لكن يديّ مقيدتان بسياسة الشركة."],
  ["work", "Call the shots", "كول ذا شوتس", "ينادي بالطلقات", "هو صاحب القرار الأعلى والمسؤول عن التوجيه", "عملي", "She founded the studio, so she calls the shots.", "هي من أسست الاستوديو، لذا هي صاحبة القرار."],
  ["work", "Bring to the table", "برينغ تو ذا تيبل", "يحضر إلى الطاولة", "المهارة أو القيمة التي يضيفها الشخص للفريق", "عملي", "What unique experience do you bring to the table?", "ما الخبرة المميزة التي تضيفها إلى فريقنا؟"],
  ["work", "Wear many hats", "وير ميني هاتس", "يرتدي قبعات كثيرة", "يقوم بعدة أدوار ومهام مختلفة في وقت واحد", "عملي", "At a startup, every engineer wears many hats.", "في الشركات الناشئة، كل مهندس يتولى عدة أدوار."],

  // FEELINGS & REACTIONS (25)
  ["feelings", "Over the moon", "أوفر ذا مون", "فوق القمر", "في قمة السعادة والفرح العارم", "يومي", "She was over the moon when she got the scholarship!", "كانت في غاية السعادة عندما حصلت على المنحة!"],
  ["feelings", "Cold feet", "كولد فيت", "أقدام باردة", "خوف وتوتر مفاجئ قبل خطوة كبيرة", "يومي", "He got cold feet right before starting his own business.", "أصابه التوتر والتردد قبيل إطلاق مشروعه الخاص."],
  ["feelings", "Get on my nerves", "غيت أون ماي نيرفز", "يصعد على أعصابي", "يزعجني ويستفز أعصابي بشدة", "شارع", "That constant clicking sound is really getting on my nerves.", "هذا الصوت المتكرر يوتر أعصابي فعلاً."],
  ["feelings", "Butterflies in my stomach", "بترفلايز إن ماي ستاميك", "فراشات في معدتي", "شعور القلق اللطيف والحماس قبل موقف مهم", "يومي", "I always get butterflies in my stomach before public speaking.", "أشعر دائماً بتوتر الحماس قبل التحدث أمام الجمهور."],
  ["feelings", "Keep your chin up", "كيب يور تشين أب", "أبقِ ذقنك للأعلى", "ارفع معنوياتك ولا تحزن، ستتحسن الأمور", "يومي", "Keep your chin up—one rejected draft doesn't define your talent.", "ارفع رأسك — مسودة مرفوضة واحدة لا تحدد موهبتك."],
  ["feelings", "Blow off steam", "بلو أوف ستيم", "ينفّس البخار", "يفرّغ التوتر والغضب بالرياضة أو الكلام", "يومي", "I go for a long run after work to blow off steam.", "أخرج للجري بعد العمل لتفريغ التوتر."],
  ["feelings", "Lose your temper", "لوز يور تيمبر", "يفقد مزاجه", "ينفجر غضباً ويفقد أعصابه", "يومي", "Even when customers complain, try not to lose your temper.", "حتى عند شكوى العملاء، حاول ألا تفقد أعصابك."],
  ["feelings", "Down in the dumps", "داون إن ذا دامبس", "تحت في القمامة", "يشعر بالحزن والكآبة وانخفاض المعنويات", "يومي", "He's been a bit down in the dumps since his team lost.", "كان محبطاً قليلاً منذ خسارة فريقه."],
  ["feelings", "Bite someone's head off", "بايت سمونز هيد أوف", "يعض رأس شخص", "يرد بعصبية وحدة مبالغ فيها على سؤال بسيط", "شارع", "Whoa, don't bite my head off—I was only asking!", "مهلاً، لا تهاجمني بغضب — كنت أسأل فقط!"],
  ["feelings", "Walk on air", "ووك أون إير", "يمشي على الهواء", "يطير من الفرح والارتياح", "يومي", "After passing the final exam, I was walking on air.", "بعد اجتياز الاختبار النهائي، كنت أطير من الفرح."],
  ["feelings", "Bent out of shape", "بنت آوت أوف شيب", "مثني خارج الشكل", "منزعج ومغتاظ لأمر لا يستحق", "شارع", "Don't get bent out of shape over a delayed email.", "لا تغضب وتتوتر بسبب تأخر رسالة بريد."],
  ["feelings", "Cry over spilled milk", "كراي أوفر سبليد ميلك", "يبكي على اللبن المسكوب", "يندم على ما فات ولا يمكن تغييره", "يومي", "The ticket is non-refundable—no use crying over spilled milk.", "التذكرة غير مستردة — لا فائدة من الندم على ما فات."],
  ["feelings", "Fed up with", "فيد أب ويذ", "شبع حتى الامتلاء من", "ضاق ذرعاً / سئم تماماً من شيء متكرر", "شارع", "I'm completely fed up with this slow internet connection.", "لقد سئمت تماماً من بطء الإنترنت هذا."],
  ["feelings", "Mixed feelings", "ميكسد فيلينغز", "مشاعر مختلطة", "تضارب مشاعر الفرح والحزن أو القبول والرفض معاً", "يومي", "I have mixed feelings about moving to a bigger city.", "لدي مشاعر متضاربة حول الانتقال لمدينة أكبر."],
  ["feelings", "Take it personally", "تيك إت بيرسونالي", "يأخذه شخصياً", "يحزن ويعتبر النقد موجهاً لشخصه لا للعمل", "يومي", "It's just design feedback—try not to take it personally.", "هذه مجرد ملاحظات على التصميم — لا تأخذها بشكل شخصي."],

  // TIME & MONEY (25)
  ["time_money", "Cost an arm and a leg", "كوست آن آرم آند أ ليغ", "يكلف ذراعاً وساقاً", "باهظ الثمن جداً / غالٍ بشكل مبالغ فيه", "يومي", "Repairing a luxury car screen can cost an arm and a leg.", "إصلاح شاشة سيارة فاخرة قد يكلف ثروة."],
  ["time_money", "Break the bank", "بريك ذا بانك", "يكسر البنك", "يستنزف كل ما معك من مال / غالٍ جداً", "يومي", "A weekend road trip doesn't have to break the bank.", "رحلة نهاية الأسبوع لا يلزم أن تكون مكلفة."],
  ["time_money", "Time flies", "تايم فلايز", "الوقت يطير", "الوقت يمر بسرعة البرق دون أن تشعر", "يومي", "Time flies when you're having a good conversation.", "الوقت يمر سريعاً عندما تخوض حديثاً ممتعاً."],
  ["time_money", "In the nick of time", "إن ذا نيك أوف تايم", "في حزة الوقت", "في اللحظة الأخيرة قبل فوات الأوان", "يومي", "We reached the boarding gate in the nick of time!", "وصلنا بوابة الصعود في اللحظة الأخيرة تماماً!"],
  ["time_money", "Make ends meet", "ميك إندز ميت", "يجعل الطرفين يلتقيان", "يكفي دخله بصعوبة لتغطية احتياجاته الأساسية", "يومي", "With rising rent, many families struggle to make ends meet.", "مع ارتفاع الإيجارات، تكافح أسر كثيرة لتدبير أمورها."],
  ["time_money", "On the house", "أون ذا هاوس", "على البيت", "مجاناً كضيافة من المطعم أو المقهى", "يومي", "Since you waited so long, your desserts are on the house.", "بما أنكم انتظرتم طويلاً، فالحلوى على حساب المحل."],
  ["time_money", "Foot the bill", "فوت ذا بيل", "يدوس الفاتورة بالقدم", "يتكفل بدفع كامل الحساب عن الجميع", "يومي", "My uncle insisted on footing the bill for the family dinner.", "أصر عمي على دفع فاتورة عشاء العائلة بالكامل."],
  ["time_money", "Around the clock", "أراوند ذا كلوك", "حول الساعة", "على مدار الـ 24 ساعة دون توقف", "يومي", "Hospital emergency teams work around the clock.", "تعمل فرق الطوارئ في المستشفى على مدار الساعة."],
  ["time_money", "Bang for your buck", "بانغ فور يور باك", "قيمة مقابل دولارك", "أفضل قيمة وجودة مقابل ما تدفعه من مال", "شارع", "This laptop gives you serious bang for your buck.", "هذا الحاسوب يمنحك قيمة ممتازة مقابل سعره."],
  ["time_money", "Kill time", "كيل تايم", "يقتل الوقت", "يشغل نفسه بشيء عابر ريثما يحين الموعد", "يومي", "I read a magazine at the airport to kill time before boarding.", "قرأت مجلة في المطار لتمضية الوقت قبل الصعود."],
  ["time_money", "Save for a rainy day", "سيف فور أ ريني داي", "يدخر ليوم ممطر", "يدخر مالاً للطوارئ والأوقات الصعبة", "يومي", "It's smart to set aside a little cash for a rainy day.", "من الذكاء ادخار بعض المال لوقت الحاجة."],
  ["time_money", "Pay through the nose", "باي ثرو ذا نوز", "يدفع عبر الأنف", "يدفع مبلغاً مبالغاً فيه مجبراً", "شارع", "If you book a flight the night before, you'll pay through the nose.", "إن حجزت قبل الرحلة بليلة ستدفع سعراً باهظاً."],
  ["time_money", "Behind schedule", "بيهايند سكجول", "خلف الجدول", "متأخر عن الموعد المخطط له", "عملي", "The renovation is two weeks behind schedule.", "أعمال التجديد متأخرة أسبوعين عن الجدول."],
  ["time_money", "Split the bill", "سبليت ذا بيل", "يقسم الفاتورة", "يتقاسم الحساب بالتساوي مع الأصدقاء", "يومي", "Shall we split the bill or pay separately?", "هل نتقاسم الفاتورة أم يدفع كل شخص طلبه؟"],
  ["time_money", "At the eleventh hour", "آت ذا إليفنث أور", "في الساعة الحادية عشرة", "في الرمق الأخير قبل الموعد النهائي", "يومي", "They reached an agreement at the eleventh hour.", "توصلوا إلى اتفاق في اللحظة الأخيرة."],

  // SOCIAL & PEOPLE (25)
  ["people", "Break the ice", "بريك ذا آيس", "يكسر الجليد", "يزيل التوتر ويكسر الصمت في أول لقاء", "يومي", "Starting with a light joke is a great way to break the ice.", "البدء بنكتة لطيفة طريقة رائعة لكسر الجمود."],
  ["people", "Beat around the bush", "بيت أراوند ذا بوش", "يضرب حول الشجيرة", "يلفّ ويدور ولا يدخل في صلب الموضوع", "يومي", "Stop beating around the bush and tell me what happened.", "توقف عن اللف والدوران وأخبرني ماذا حدث."],
  ["people", "Bury the hatchet", "بيري ذا هاتشت", "يدفن الفأس", "يتصالح وينهي خلافاً قديماً للأبد", "يومي", "After years of silence, the cousins finally buried the hatchet.", "بعد سنوات من القطيعة، تصالح أبناء العم أخيراً."],
  ["people", "Give someone the cold shoulder", "ذا كولد شولدر", "يعطيه الكتف البارد", "يتجاهل شخصاً عمداً ويعامله بجفاء", "يومي", "Why is he giving me the cold shoulder since the meeting?", "لماذا يتجاهلني ببرود منذ الاجتماع؟"],
  ["people", "Have someone's back", "هاف سمونز باك", "يمسك ظهر شخص", "يسانده ويحميه ويدافع عنه في غيابه", "شارع", "Don't worry about the presentation—I've got your back.", "لا تقلق بشأن العرض — أنا أساندك تماماً."],
  ["people", "Hit it off", "هيت إت أوف", "يضربانها بقوة", "ينسجمان معاً بسرعة منذ اللقاء الأول", "شارع", "We met at the workshop and hit it off right away.", "التقينا في الورشة وانسجمنا من اللحظة الأولى."],
  ["people", "Word of mouth", "وورد أوف ماوث", "كلمة الفم", "توصية شفهية بين الناس دون إعلانات", "يومي", "Most of their customers come through word of mouth.", "معظم عملائهم يأتون بتوصية من معارفهم."],
  ["people", "On good terms", "أون غود تيرمز", "على شروط طيبة", "علاقتهم ودية وطيبة ومتفاهمة", "يومي", "Even after switching jobs, he stayed on good terms with his boss.", "حتى بعد تغيير عمله، بقيت علاقته طيبة بمديره."],
  ["people", "Two peas in a pod", "تو بيز إن أ بود", "حبّتا بازلاء في قرن", "شخصان متشابهان جداً في الطباع والاهتمامات", "يومي", "My sister and my mom are like two peas in a pod.", "أختي وأمي متشابهتان للغاية في كل شيء."],
  ["people", "Behind someone's back", "بيهايند سمونز باك", "خلف ظهر شخص", "يتكلم أو يتصرف دون علم الشخص الآخر (بالخفاء)", "يومي", "Never talk about colleagues behind their back.", "لا تتحدث أبداً عن زملائك من وراء ظهورهم."],
  ["people", "Get along like a house on fire", "غيت ألونغ لايك أ هاوس أون فاير", "ينسجم كبيت مشتعل", "ينسجمان ويصبحان صديقين مقربين بسرعة مذهلة", "يومي", "Our parents met yesterday and got along like a house on fire.", "التقى والدانا أمس وانسجما بشكل رائع فوراً."],
  ["people", "Give the benefit of the doubt", "بينفيت أوف ذا داوت", "يعطي فائدة الشك", "يحسن الظن بالشخص حتى يثبت العكس", "يومي", "He's usually punctual, so let's give him the benefit of the doubt.", "هو منضبط عادة، فلنحسن به الظن الآن."],

  // TOUGH MOMENTS & PRESSURE (25)
  ["tough", "Bite the bullet", "بايت ذا بوليت", "يعض الرصاصة", "يتحلى بالشجاعة ويواجه موقفاً صعباً كان يؤجله", "يومي", "I hate dental visits, so I just bit the bullet and booked one.", "أكره زيارة طبيب الأسنان، لذا تشجعت وحجزت موعداً."],
  ["tough", "Get out of hand", "غيت آوت أوف هاند", "يخرج من اليد", "يفلت زمام الأمور ولا يعود تحت السيطرة", "يومي", "The debate got out of hand before the moderator stepped in.", "خرج النقاش عن السيطرة قبل أن يتدخل المنسق."],
  ["tough", "Miss the boat", "ميس ذا بوت", "يفوته القارب", "يضيع الفرصة بسبب التأخر أو التردد", "يومي", "Early-bird tickets sold out—looks like we missed the boat.", "نفدت التذاكر المبكرة — يبدو أن الفرصة فاتتنا."],
  ["tough", "In hot water", "إن هوت ووتر", "في ماء ساخن", "يقع في ورطة أو مشكلة حقيقية مع أحد", "يومي", "He landed in hot water for missing two deadlines in a row.", "وقع في ورطة لتجاوزه موعدين نهائيين متتاليين."],
  ["tough", "Between a rock and a hard place", "بيتوين أ روك آند أ هارد بليس", "بين صخرة ومكان صلب", "في مأزق بين خيارين كلاهما صعب (أحلاهما مر)", "يومي", "Keep the stressful job or lose health insurance—I'm between a rock and a hard place.", "الاستمرار في عمل مرهق أم خسارة التأمين — وضع صعب جداً."],
  ["tough", "Last straw", "لاست سترو", "القشة الأخيرة", "التصرف الصغير الذي يفجّر الصبر بعد تراكمات", "يومي", "Canceling the meeting without notice was the last straw.", "إلغاء الاجتماع دون إشعار كان القشة التي قصمت ظهر البعير."],
  ["tough", "Barking up the wrong tree", "باركينغ أب ذا رونغ تري", "ينبح على الشجرة الخطأ", "يلوم الشخص الخطأ أو يتبع مساراً غير صحيح", "يومي", "If you think I broke it, you're barking up the wrong tree.", "إن كنت تظن أنني كسرته، فأنت تتهم الشخص الخطأ."],
  ["tough", "Blessing in the storm / Silver lining", "سيلفر لاينينغ", "البطانة الفضية", "بصيص الأمل والجانب الإيجابي داخل أزمة صعبة", "يومي", "Every setback has a silver lining if you look closely.", "لكل عثرة جانب مشرق إن نظرت جيداً."],
  ["tough", "Add fuel to the fire", "آد فيول تو ذا فاير", "يضيف وقوداً للنار", "يزيد المشكلة أو الغضب اشتعالاً (يزيد الطين بلة)", "يومي", "Raising your voice now will only add fuel to the fire.", "رفع صوتك الآن سيزيد الموقف اشتعالاً فقط."],
  ["tough", "Bite off more than you can chew", "بايت أوف مور ذان يو كان تشو", "تقضم أكثر مما تمضغ", "تتحمل مسؤوليات أكبر من طاقتك ووقتك", "يومي", "Taking three extra courses might mean biting off more than you can chew.", "أخذ ثلاث مواد إضافية قد يكون فوق طاقتك."],
  ["tough", "Throw in the towel", "ثرو إن ذا تاول", "يرمي المنشفة", "يستسلم ويعترف بالهزيمة (من الملاكمة)", "يومي", "We failed twice, but we're not throwing in the towel yet.", "فشلنا مرتين، لكننا لن نستسلم بعد."],
  ["tough", "Face the music", "فيس ذا ميوزيك", "يواجه الموسيقى", "يتحمل عواقب قراره بشجاعة دون تهرب", "يومي", "Eventually, he had to come clean and face the music.", "في النهاية، كان عليه الاعتراف وتحمل النتائج."],
  ["tough", "Nip it in the bud", "نيب إت إن ذا باد", "يقرصه في البرعم", "يعالج المشكلة في بدايتها قبل أن تتفاقم", "يومي", "Let's fix that billing glitch now and nip it in the bud.", "لنصلح خطأ الفوترة الآن قبل أن يتضخم."],
  ["tough", "Dodged a bullet", "دوجد أ بوليت", "تفادى رصاصة", "نجا بأعجوبة من مشكلة أو خسارة كبيرة", "شارع", "We sold the old car right before the engine failed—we dodged a bullet!", "بعنا السيارة القديمة قبل تعطل المحرك مباشرة — نجونا بأعجوبة!"],
  ["tough", "Out of the woods", "آوت أوف ذا وودز", "خارج الغابة", "تجاوز مرحلة الخطر الشديد وأصبح بأمان", "يومي", "The server is back online, though we're not completely out of the woods yet.", "عاد الخادم للعمل، لكننا لم نخرج من مرحلة الخطر تماماً بعد."],
];

const FR_RAW: RawTuple[] = [
  ["everyday", "C'est du gâteau", "سي دو غاتو", "إنه من الكعك", "أمر سهل للغاية (مثل piece of cake)", "يومي", "Cet exercice est facile, c'est du gâteau !", "هذا التمرين سهل، إنه بسيط للغاية!"],
  ["everyday", "Avoir le coup de foudre", "أفوار لو كو دو فودر", "ضربة صاعقة", "الوقوع في الحب أو الإعجاب من النظرة الأولى", "يومي", "J'ai eu un coup de foudre pour cette ville.", "أحببت هذه المدينة من أول نظرة."],
  ["everyday", "Poser un lapin", "بوزيه أن لابان", "يضع أرنباً", "يخلف موعداً ولا يحضر دون اعتذار", "شارع", "Il m'a posé un lapin hier soir au café.", "أخلف موعده معي ولم يحضر للمقهى أمس."],
  ["everyday", "Coûter les yeux de la tête", "كوتيه ليزيو دو لا تيت", "يكلف عيون الرأس", "باهظ الثمن جداً", "يومي", "Ce billet d'avion coûte les yeux de la tête.", "تذكرة الطيران هذه غالية جداً."],
  ["feelings", "Avoir le cafard", "أفوار لو كافار", "لديه الصرصور", "يشعر بالحزن والكآبة الخفيفة", "شارع", "Quand il pleut toute la semaine, j'ai un peu le cafard.", "عندما تمطر طوال الأسبوع، أشعر ببعض الكآبة."],
  ["mind", "Donner sa langue au chat", "دونيه سا لانغ أو شا", "يعطي لسانه للقط", "يستسلم عن التخمين ويطلب معرفة الجواب", "يومي", "Je ne trouve pas la réponse—je donne ma langue au chat !", "لا أجد الجواب — أستسلم، أخبرني!"],
  ["work", "Mettre la main à la pâte", "ميتر لا مان آ لا بات", "يضع يده في العجين", "يشارك ويساعد عملياً في العمل", "يومي", "Tout le monde a mis la main à la pâte pour finir à temps.", "شارك الجميع بجد لإنهاء العمل في الوقت المحدد."],
  ["tough", "Tomber dans les pommes", "تومبيه دان لي بوم", "يسقط في التفاح", "يُغمى عليه مؤقتاً", "يومي", "Il faisait si chaud qu'il a failli tomber dans les pommes.", "كان الجو حاراً لدرجة أنه كاد يُغمى عليه."],
];

const ES_RAW: RawTuple[] = [
  ["everyday", "Ser pan comido", "سير بان كوميدو", "يكون خبزاً مأكولاً", "سهل جداً وبسيط للغاية", "يومي", "No te preocupes por la prueba, es pan comido.", "لا تقلق بشأن الاختبار، إنه سهل جداً."],
  ["everyday", "Tomar el pelo", "تومار إل بيلو", "يأخذ الشعر", "يمزح مع شخص أو يمازحه بخفة", "شارع", "¿Hablas en serio o me estás tomando el pelo?", "هل تتحدث بجد أم تمزح معي؟"],
  ["time_money", "Costar un ojo de la cara", "كوستار أون أوخو دي لا كارا", "يكلف عيناً من الوجه", "غالٍ ومكلف للغاية", "يومي", "Este reloj cuesta un ojo de la cara.", "هذه الساعة باهظة الثمن جداً."],
  ["mind", "Estar en las nubes", "إستار إن لاس نوبيس", "يكون في الغيوم", "شارد الذهن / يحلم يقظة", "يومي", "Perdona, hoy estoy un poco en las nubes.", "عذراً، أنا شارد الذهن قليلاً اليوم."],
  ["people", "Romper el hielo", "رومبير إل ييلو", "يكسر الجليد", "يزيل الخجل في بداية التعارف", "يومي", "Contó un chiste para romper el hielo.", "روى نكتة لكسر الجمود."],
  ["tough", "Meter la pata", "ميتير لا باتا", "يدخل الساق", "يرتكب هفوة أو زلة لسان محرجة", "شارع", "Creo que metí la pata al mencionar la fiesta.", "أظن أنني أخطأت حين ذكرت الحفلة."],
];

const DE_RAW: RawTuple[] = [
  ["everyday", "Das ist ein Kinderspiel", "داس إيست آين كيندرشبيل", "هذه لعبة أطفال", "أمر سهل للغاية ومضمون", "يومي", "Mach dir keine Sorgen, die Prüfung ist ein Kinderspiel.", "لا تقلق، الامتحان سهل جداً."],
  ["everyday", "Die Daumen drücken", "دي داومن دروكن", "يضغط الإبهامين", "يتمنى التوفيق والنجاح لشخص بشدة", "يومي", "Ich drücke dir morgen die Daumen!", "أتمنى لك كل التوفيق غداً!"],
  ["mind", "Tomaten auf den Augen haben", "توماتن آوف دين آوغن", "عنده طماطم على عينيه", "لا يلاحظ أمراً واضحاً أمامه مباشرة", "شارع", "Hast du Tomaten auf den Augen? Der Schlüssel liegt dort!", "ألا ترى؟ المفتاح هناك أمامك!"],
  ["people", "Jemandem auf den Keks gehen", "آوف دين كيكس غيهن", "يمشي على البسكويت لشخص", "يزعج شخصاً ويضايقه بتصرف متكرر", "شارع", "Der Lärm geht mir langsam auf den Keks.", "هذه الضوضاء بدأت تزعجني فعلاً."],
  ["work", "Alles unter einen Hut bringen", "أونتر آينن هوت برينغن", "يجمع الكل تحت قبعة واحدة", "يوفّق وينسق بين مهام كثيرة في وقت واحد", "عملي", "Es ist nicht leicht, Arbeit und Familie unter einen Hut zu bringen.", "ليس سهلاً التوفيق بين العمل والعائلة."],
];

const TR_RAW: RawTuple[] = [
  ["everyday", "Çocuk oyuncağı", "تشوجوك أويونجاغى", "لعبة أطفال", "أمر بسيط وسهل جداً", "يومي", "Bu soru benim için çocuk oyuncağı!", "هذا السؤال سهل جداً بالنسبة لي!"],
  ["everyday", "Kulak misafiri olmak", "كولاك مسافيري أولماك", "يصبح ضيف أذن", "يسمع حديثاً بالصدفة دون قصد التنصت", "يومي", "Yan masadaki konuşmaya istemeden kulak misafiri oldum.", "سمعت حديث الطاولة المجاورة بالصدفة."],
  ["feelings", "Etekleri zil çalmak", "إتيكليري زيل تشالماك", "تدق حوافه أجراساً", "يفرح فرحاً شديداً لا يُوصف", "يومي", "İyi haberi alınca etekleri zil çaldı.", "عندما سمع الخبر السار طار من الفرح."],
  ["mind", "İki arada bir derede kalmak", "إيكي أرادا بير ديريده", "يبقى بين اثنتين ووادٍ", "يقع في حيرة شديدة بين خيارين صعبين", "يومي", "İş mi yüksek lisans mı derken iki arada bir derede kaldım.", "بين العمل والماجستير بقيت في حيرة كبيرة."],
  ["work", "Elini taşın altına koymak", "إليني تاشن آلتنا كويماك", "يضع يده تحت الحجر", "يتحمل المسؤولية ويبادر في الأوقات الصعبة", "عملي", "Bu projede herkes elini taşın altına koymalı.", "في هذا المشروع يجب أن يتحمل الجميع المسؤولية."],
];

export const IDIOMS_DATA: IdiomEntry[] = [
  ...buildPack("en", EN_RAW),
  ...buildPack("fr", FR_RAW),
  ...buildPack("es", ES_RAW),
  ...buildPack("de", DE_RAW),
  ...buildPack("tr", TR_RAW),
];
