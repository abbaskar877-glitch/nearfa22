import type { FamilyExamBank } from "./globalCertsBank";
import type {
  ExamListeningBlock,
  ExamReadingPassage,
  ExamVocabItem,
} from "../types";

/* ============================================================================
   AUTHORITATIVE EURASIAN & MENA CERTIFICATION BANKS
   - RUSSIAN_DEEP_BANK: TORFL / ТРКИ 1–4 & РВП / ВНЖ / Гражданство (36 terms)
   - TURKISH_DEEP_BANK: Ankara TÖMER / TYS & ÖSYM YDS / YÖKDİL (36 terms)
   - ARABIC_DEEP_BANK:  ALPT / CIMA & اختبار همزة مجمع الملك سلمان (36 terms)
   - PERSIAN_DEEP_BANK: SAMFA / AZFA Academic Persian (32 terms)
   Zero A1/elementary leakage. Every term carries phonetic/stress guide & exam tips.
   ============================================================================ */

function rotateBlock(blocks: ExamListeningBlock[], stageNumber: number, suffix: string): ExamListeningBlock {
  const b = blocks[(Math.max(1, stageNumber) - 1) % blocks.length];
  return { ...b, title: `${b.title} · ${suffix} ${stageNumber}` };
}

function rotatePassage(passages: ExamReadingPassage[], stageNumber: number, suffix: string): ExamReadingPassage {
  const p = passages[(Math.max(1, stageNumber) - 1) % passages.length];
  return { ...p, title: `${p.title} · ${suffix} ${stageNumber}` };
}

// ---------------------------------------------------------------------------
// 1. RUSSIAN (TORFL / ТРКИ 1–4 & РВП / ВНЖ) — 36 terms
// ---------------------------------------------------------------------------
const RUSSIAN_VOCAB: Omit<ExamVocabItem, "id">[] = [
  { term: "однако", reading: "однáко (odnáko)", toneOrTag: "ТРКИ-2 · Союз", arabic: "ومع ذلك / غير أن", collocation: "Однако следует отметить", contextSentence: "Исследование заняло много времени, однако результаты полностью оправдали ожидания.", contextArabic: "استغرق البحث وقتاً طويلاً، غير أن النتائج فاقت التوقعات تماماً.", examTip: "أرفع من но في الكتابة العلمية لـ TORFL." },
  { term: "несмотря на", reading: "несмотря́ на (+ В.п.)", toneOrTag: "ТРКИ-1–2 · Предлог", arabic: "على الرغم من (توجب حالة النصب)", collocation: "несмотря на трудности", contextSentence: "Несмотря на сложные погодные условия, конференция прошла успешно.", contextArabic: "على الرغم من الظروف الجوية الصعبة، انعقد المؤتمر بنجاح.", examTip: "تأتي بعدها دائماً حالة المفعول به Винительный падеж." },
  { term: "следовательно", reading: "слéдовательно", toneOrTag: "ТРКИ-3 · Вводное слово", arabic: "وبالتالي / ومن ثَمّ", collocation: "Следовательно, можно сделать вывод", contextSentence: "Спрос резко вырос; следовательно, компании необходимо расширить производство.", contextArabic: "ارتفع الطلب بشدة؛ وبالتالي تحتاج الشركة إلى توسيع الإنتاج.", examTip: "تُحاط بفاصلتين دائماً في الإملاء الروسي الرسمي." },
  { term: "обеспечить", reading: "обеспéчить (СВ)", toneOrTag: "ТРКИ-2 · Глагол СВ", arabic: "يضمن / يوفّر (مكتمل)", collocation: "обеспечить безопасность", contextSentence: "Новые правила призваны обеспечить равные условия для всех заявителей.", contextArabic: "تهدف القواعد الجديدة إلى ضمان شروط متكافئة لجميع المتقدمين.", examTip: "المضارع غير المكتمل: обеспечивать (НСВ)." },
  { term: "способствовать", reading: "спосóбствовать (+ Д.п.)", toneOrTag: "ТРКИ-2–3 · Глагол", arabic: "يسهم في / يعزّز (تأخذ حالة الجر)", collocation: "способствовать развитию", contextSentence: "Международный обмен способствует укреплению научных связей между университетами.", contextArabic: "يسهم التبادل الدولي في تعزيز الروابط العلمية بين الجامعات.", examTip: "يأخذ دائماً Дательный падеж (чему?)." },
  { term: "преодолеть", reading: "преодолéть (СВ)", toneOrTag: "ТРКИ-2 · Глагол СВ", arabic: "يتغلب على (صعوبة / حاجز)", collocation: "преодолеть языковой барьер", contextSentence: "Благодаря регулярной практике он сумел преодолеть языковой барьер.", contextArabic: "بفضل الممارسة المنتظمة استطاع التغلب على حاجز اللغة.", examTip: "تتلازم مع трудности / кризис / препятствие." },
  { term: "обусловлен", reading: "обуслóвлен (+ Т.п.)", toneOrTag: "ТРКИ-3–4 · Краткое причастие", arabic: "ناجم عن / مشروط بـ (حالة الآلية)", collocation: "рост обусловлен спросом", contextSentence: "Успех проекта обусловлен слаженной работой всех отделов.", contextArabic: "يعود نجاح المشروع إلى العمل المتناغم لجميع الأقسام.", examTip: "تستوجب Творительный падеж (чем?)." },
  { term: "подчеркнуть", reading: "подчеркну́ть (СВ)", toneOrTag: "ТРКИ-2 · Глагол СВ", arabic: "يُبرز / يشدّد على", collocation: "подчеркнуть важность", contextSentence: "В своём выступлении профессор подчеркнул роль критического мышления.", contextArabic: "شدّد الأستاذ في كلمته على دور التفكير النقدي.", examTip: "شائعة جداً في قسم التلخيص والاستماع بـ ТРКИ." },
  { term: "свидетельствовать", reading: "свидéтельствовать о (+ П.п.)", toneOrTag: "ТРКИ-3 · Глагол", arabic: "يدلّ على / يشهد على", collocation: "данные свидетельствуют о росте", contextSentence: "Опубликованные данные свидетельствуют об устойчивом росте интереса к науке.", contextArabic: "تشهد البيانات المنشورة على نمو مستدام في الاهتمام بالعلم.", examTip: "دائماً مع حرف الجر о/об + Предложный падеж." },
  { term: "целесообразно", reading: "целесообрáзно", toneOrTag: "ТРКИ-3–4 · Наречие", arabic: "من الملائم والمجدي عملياً", collocation: "целесообразно внедрить", contextSentence: "В текущих условиях целесообразно внедрять энергосберегающие технологии.", contextArabic: "في الظروف الحالية من المجدي تبني تقنيات موفّرة للطاقة.", examTip: "مفردة قمة الرسمية في التقارير والأوراق البحثية." },
  { term: "неотъемлемый", reading: "неотъéмлемый", toneOrTag: "ТРКИ-3 · Прилагательное", arabic: "لا يتجزأ / أصيل لا يُفصل", collocation: "неотъемлемая часть культуры", contextSentence: "Чтение классической литературы — неотъемлемая часть гуманитарного образования.", contextArabic: "قراءة الأدب الكلاسيكي جزء لا يتجزأ من التعليم الإنساني.", examTip: "انتبه لكتابة العلامة الصلبة ъ." },
  { term: "нехватка", reading: "нехвáтка (+ Р.п.)", toneOrTag: "ТРКИ-2 · Существительное", arabic: "نقص حاد / شحّ", collocation: "нехватка квалифицированных кадров", contextSentence: "Многие регионы сталкиваются с нехваткой врачей и инженеров.", contextArabic: "تواجه مناطق عديدة نقصاً في الأطباء والمهندسين.", examTip: "تستلزم Родительный падеж دائماً." },
  { term: "привлекательность", reading: "привлекáтельность", toneOrTag: "ТРКИ-2–3 · Сущ. ж.р.", arabic: "الجاذبية (الاقتصادية أو السياحية)", collocation: "повысить привлекательность региона", contextSentence: "Развитие транспорта повышает инвестиционную привлекательность города.", contextArabic: "يرفع تطوير النقل من الجاذبية الاستثمارية للمدينة.", examTip: "مألوفة في أخبار الاقتصاد الروسية." },
  { term: "осуществить", reading: "осуществи́ть (СВ)", toneOrTag: "ТРКИ-2 · Глагол СВ", arabic: "يُنفّذ / يُنجز خطة", collocation: "осуществить переход", contextSentence: "Университет планирует осуществить полный переход на электронный документооборот.", contextArabic: "تخطط الجامعة لإنجاز التحول الكامل إلى التوثيق الإلكتروني.", examTip: "بديل أكاديمي لـ сделать / выполнить." },
  { term: "устойчивый", reading: "устóйчивый", toneOrTag: "ТРКИ-2 · Прилагательное", arabic: "مستدام / ثابت ومستقر", collocation: "устойчивое развитие", contextSentence: "Программа направлена на устойчивое развитие городских территорий.", contextArabic: "يركز البرنامج على التنمية المستدامة للمناطق الحضرية.", examTip: "الترجمة الرسمية لـ sustainable development." },
  { term: "существенный", reading: "сущéственный", toneOrTag: "ТРКИ-2–3 · Прилагательное", arabic: "جوهري / كبير وملموس", collocation: "существенный прогресс", contextSentence: "За последний год в сфере цифровизации достигнут существенный прогресс.", contextArabic: "تحقق خلال العام الماضي تقدم جوهري في مجال الرقمنة.", examTip: "تتلازم مع вклад / разница / влияние." },
  { term: "вид на жительство", reading: "вид на жи́тельство (ВНЖ)", toneOrTag: "РВП / ВНЖ · Юридич.", arabic: "تصريح الإقامة الدائمة في روسيا", collocation: "получить вид на жительство", contextSentence: "Для подачи на вид на жительство требуется успешно сдать комплексный экзамен.", contextArabic: "للتقديم على الإقامة الدائمة يجب اجتياز الامتحان الشامل بنجاح.", examTip: "مصطلح إلزامي في اختبار الإقامة والجنسية الروسية." },
  { term: "заявление", reading: "заявлéние", toneOrTag: "РВП / ВНЖ · Сущ. ср.р.", arabic: "طلب رسمي مكتوب / بيان", collocation: "подать заявление в срок", contextSentence: "Заявление на регистрацию необходимо подать не позднее тридцатого сентября.", contextArabic: "يجب تقديم طلب التسجيل في موعد أقصاه الثلاثون من سبتمبر.", examTip: "الفعل الملازم هو подать أو написать." },
  { term: "предотвратить", reading: "предотврати́ть (СВ)", toneOrTag: "ТРКИ-3 · Глагол СВ", arabic: "يحول دون / يمنع وقوع ضرر", collocation: "предотвратить конфликт", contextSentence: "Своевременная проверка оборудования помогает предотвратить серьёзные аварии.", contextArabic: "يساعد الفحص الدوري للمعدات على منع وقوع أعطال جسيمة.", examTip: "من أعلى أفعال القراءة الإخبارية." },
  { term: "напротив", reading: "напрóтив", toneOrTag: "ТРКИ-2 · Наречие", arabic: "على العكس / في المقابل", collocation: "напротив, ситуация улучшилась", contextSentence: "Расходы не выросли; напротив, они заметно сократились.", contextArabic: "لم ترتفع النفقات؛ بل على العكس تراجعت بشكل ملحوظ.", examTip: "تُفصل بفاصلة كأداة استدراك عكسي." },
  { term: "вопреки", reading: "вопреки́ (+ Д.п.)", toneOrTag: "ТРКИ-3 · Предлог", arabic: "على خلاف / رغماً عن (حالة الجر)", collocation: "вопреки ожиданиям", contextSentence: "Вопреки скептическим прогнозам, стартап вышел на прибыль уже через год.", contextArabic: "على خلاف التوقعات المتشائمة، حققت الشركة الناشئة أرباحاً خلال عام.", examTip: "انتبه للفارق: несмотря на (+В.п.) بينما вопреки (+Д.п.)." },
  { term: "впоследствии", reading: "впослéдствии", toneOrTag: "ТРКИ-3 · Наречие", arabic: "وفيما بعد / لاحقاً", collocation: "впоследствии стало известно", contextSentence: "Сначала идею критиковали, однако впоследствии её признали эффективной.", contextArabic: "انتُقدت الفكرة بدايةً، غير أنها اعتُبرت لاحقاً فعّالة.", examTip: "كلمة متصلة دائماً وتنتهي بحرف и." },
  { term: "достоверный", reading: "достовéрный", toneOrTag: "ТРКИ-3 · Прилагательное", arabic: "موثوق / ثابت الصحة", collocation: "достоверный источник информации", contextSentence: "Журналист обязан опираться исключительно на достоверные источники данных.", contextArabic: "يجب على الصحفي الاعتماد حصراً على مصادر بيانات موثوقة.", examTip: "تُستعمل لتقييم صحة الأخبار والأبحاث." },
  { term: "повысить", reading: "повы́сить (СВ)", toneOrTag: "ТРКИ-1–2 · Глагол СВ", arabic: "يرفع من مستوى / يحسّن", collocation: "повысить квалификацию", contextSentence: "Курсы переподготовки позволяют специалистам повысить свою квалификацию.", contextArabic: "تتيح دورات إعادة التأهيل للمختصين رفع كفاءتهم المهنية.", examTip: "المضارع غير المكتمل: повышать (НСВ)." },
  { term: "снизить", reading: "сни́зить (СВ)", toneOrTag: "ТРКИ-2 · Глагол СВ", arabic: "يُخفّض / يقلّص", collocation: "снизить уровень шума", contextSentence: "Озеленение дворов помогает снизить температуру воздуха летом.", contextArabic: "يساعد تشجير الساحات على خفض حرارة الهواء صيفاً.", examTip: "عكسها повысить أو увеличить." },
  { term: "поскольку", reading: "поскóльку", toneOrTag: "ТРКИ-2 · Союз", arabic: "بما أن / نظراً لأن", collocation: "поскольку срок истёк", contextSentence: "Поскольку мест в общежитии осталось мало, подайте заявку заранее.", contextArabic: "نظراً لقلة الأماكن المتبقية في السكن الجامعي، قدّم طلبك مبكراً.", examTip: "أرفع أسلوباً من потому что في المقدمات." },
  { term: "срок", reading: "срок", toneOrTag: "ТРКИ / РВП · Сущ. м.р.", arabic: "مهلة / مدة زمنية محددة", collocation: "в установленный срок", contextSentence: "Ответ от ведомства приходит в установленный законом срок — тридцать дней.", contextArabic: "يصل الرد من الجهة الرسمية خلال المهلة القانونية وهي ثلاثون يوماً.", examTip: "تعبير إداري شائع جداً في РВП/ВНЖ." },
  { term: "современный", reading: "совремéнный", toneOrTag: "ТРКИ-1–2 · Прилагательное", arabic: "معاصر / حديث", collocation: "современные технологии", contextSentence: "Современные библиотеки всё чаще превращаются в открытые образовательные центры.", contextArabic: "تتحول المكتبات المعاصرة بشكل متزايد إلى مراكز تعليمية مفتوحة.", examTip: "تتلازم مع требования / методы / вызовы." },
  { term: "разнообразный", reading: "разнообрáзный", toneOrTag: "ТРКИ-2 · Прилагательное", arabic: "متنوع ومتعدد الأشكال", collocation: "разнообразные программы", contextSentence: "Факультет предлагает разнообразные курсы для иностранных студентов.", contextArabic: "تقدم الكلية مساقات متنوعة للطلاب الأجانب.", examTip: "تبرز تنوع الأمثلة في الكتابة." },
  { term: "убедительный", reading: "убеди́тельный", toneOrTag: "ТРКИ-3 · Прилагательное", arabic: "مقنع وقوي الحجة", collocation: "убедительный аргумент", contextSentence: "Докладчик привёл убедительные аргументы в пользу реформы транспорта.", contextArabic: "قدم المحاضر حججاً مقنعة لصالح إصلاح النقل.", examTip: "يُثني عليها الممتحنون في القسم الشفوي." },
  { term: "обосновать", reading: "обосновáть (СВ)", toneOrTag: "ТРКИ-3 · Глагол СВ", arabic: "يُعلّل ويُبرهن بالأدلة", collocation: "обосновать свою позицию", contextSentence: "На экзамене важно не только высказать мнение, но и чётко обосновать его.", contextArabic: "في الامتحان لا يكفي إبداء الرأي بل يجب تبريره بوضوح.", examTip: "من متطلبات التقييم العالي في ТРКИ-3." },
  { term: "оспаривать", reading: "оспáривать (НСВ)", toneOrTag: "ТРКИ-4 · Глагол НСВ", arabic: "يعترض على / يُنازع صحة أمر", collocation: "оспаривать решение", contextSentence: "Никто из экспертов не стал оспаривать необходимость обновления правил.", contextArabic: "لم يعترض أي من الخبراء على ضرورة تحديث القواعد.", examTip: "مفردة قمة المستوى C2." },
  { term: "взаимосвязь", reading: "взаимосвя́зь", toneOrTag: "ТРКИ-3–4 · Сущ. ж.р.", arabic: "الترابط المتبادل", collocation: "тесная взаимосвязь", contextSentence: "Учёные выявили тесную взаимосвязь между качеством сна и памятью.", contextArabic: "كشف العلماء عن ترابط وثيق بين جودة النوم والذاكرة.", examTip: "مؤنثة مثل كل الأسماء المنتهية بـ -связь." },
  { term: "приоритет", reading: "приоритéт", toneOrTag: "ТРКИ-2 · Сущ. м.р.", arabic: "أولوية قصوى", collocation: "определить приоритеты", contextSentence: "Безопасность пассажиров остаётся абсолютным приоритетом метрополитена.", contextArabic: "تظل سلامة الركاب أولوية مطلقة لشبكة المترو.", examTip: "كلمة شائعة في التقارير الرسمية." },
  { term: "исчерпывающий", reading: "исчéрпывающий", toneOrTag: "ТРКИ-4 · Прилагательное", arabic: "وافٍ وشامل لا يترك نقصاً", collocation: "исчерпывающий ответ", contextSentence: "Комиссия предоставила исчерпывающее разъяснение всех новых требований.", contextArabic: "قدّمت اللجنة توضيحاً وافياً وشاملاً لجميع المتطلبات الجديدة.", examTip: "يرفع تقييم الدقة في ТРКИ-4." },
  { term: "подвести итоги", reading: "подвести́ итóги", toneOrTag: "ТРКИ-2–3 · Выражение", arabic: "يستخلص النتائج / يلخص الختام", collocation: "подводя итоги сказанному", contextSentence: "Подводя итоги, можно утверждать, что проект доказал свою эффективность.", contextArabic: "خلاصةً للنتائج، يمكن التأكيد أن المشروع أثبت فاعليته.", examTip: "العبارة النموذجية لفقرة الخاتمة." },
];

const RU_LISTENING_RAPID: ExamListeningBlock[] = [
  {
    title: "ТРКИ-2 · Аудирование — Библиотека и электронная запись",
    durationLabel: "1:25 Russian Audio",
    keywords: ["заявление", "срок", "обеспечить", "однако"],
    script:
      "Сотрудник : Чтобы получить читательский билет, нужно подать заявление онлайн и загрузить фотографию. Однако сам билет выдают лично при предъявлении паспорта. Срок изготовления — два рабочих дня.",
    questions: [
      { id: "ru-lr1-q1", subKind: "mcq", prompt: "Что необходимо предъявить при личном получении билета?", options: ["Паспорт", "Только номер телефона", "Старую книгу", "Диплом врача"], answer: "Паспорт", hint: "при предъявлении...", explanation: "يجب إبراز جواز السفر عند الاستلام الشخصي." },
      { id: "ru-lr1-q2", subKind: "fill", prompt: "Сколько рабочих дней занимает изготовление билета? (Цифра)", answer: "2", acceptedAnswers: ["2", "два"], hint: "Срок изготовления...", explanation: "مدة الإصدار يومان عمل." },
    ],
  },
  {
    title: "РВП / ВНЖ · Объявление в центре документов",
    durationLabel: "1:15 Russian Audio",
    keywords: ["вид на жительство", "срок", "достоверный", "заявление"],
    script:
      "Уважаемые заявители! Приём документов на вид на жительство ведётся с понедельника по пятницу строго по предварительной записи. Проверяйте, чтобы все сведения в заявлении были достоверными.",
    questions: [
      { id: "ru-lr2-q1", subKind: "tf", prompt: "Верно или Неверно: Подать документы можно без предварительной записи в воскресенье.", options: ["ВЕРНО", "НЕВЕРНО", "НЕ УПОМЯНУТО"], answer: "НЕВЕРНО", hint: "с понедельника по пятницу строго по записи", explanation: "الاستقبال من الاثنين للجمعة وبموعد مسبق فقط." },
    ],
  },
];

const RU_LISTENING_EXT: ExamListeningBlock[] = [
  {
    title: "ТРКИ-3 · Лекция — Устойчивые города и транспорт",
    durationLabel: "1:50 Russian Audio",
    keywords: ["устойчивый", "способствовать", "несмотря на", "нехватка"],
    script:
      "Профессор : Несмотря на рост числа электромобилей, основу устойчивой городской мобильности составляет общественный транспорт. Развитие метро и трамваев способствует снижению пробок, но в ряде районов по-прежнему ощущается нехватка перехватывающих парковок.",
    questions: [
      { id: "ru-le1-q1", subKind: "mcq", prompt: "Чего по-прежнему не хватает в ряде районов согласно лекции?", options: ["Перехватывающих парковок", "Электромобилей", "Новых ресторанов", "Библиотек"], answer: "Перехватывающих парковок", hint: "ощущается нехватка...", explanation: "يشير الأستاذ إلى نقص مواقف السيارات التبادلية." },
      { id: "ru-le1-q2", subKind: "dictation", prompt: "Напишите русское слово со значением « مستدام »:", dictationText: "устойчивый", answer: "устойчивый", acceptedAnswers: ["устойчивый", "устойчивое"], hint: "Начинается на устой...", explanation: "устойчивый تعني مستدام/ثابت." },
    ],
  },
  {
    title: "ТРКИ-4 · Дискуссия — Научная проверка источников",
    durationLabel: "1:40 Russian Audio",
    keywords: ["достоверный", "следовательно", "обосновать", "подчеркнуть"],
    script:
      "Эксперт : В эпоху быстрых новостей читателям труднее отличать факты от мнений. Следовательно, школы должны учить проверять достоверность источников и аргументированно обосновывать выводы.",
    questions: [
      { id: "ru-le2-q1", subKind: "mcq", prompt: "Чему должны учить школы согласно эксперту?", options: ["Проверять достоверность источников и обосновывать выводы", "Запоминать все новости наизусть", "Полностью отказаться от чтения", "Игнорировать научные факты"], answer: "Проверять достоверность источников и обосновывать выводы", hint: "школы должны учить...", explanation: "يدعو الخبير لتعليم التحقق من المصادر وتبرير الاستنتاجات." },
    ],
  },
];

const RU_READING_POOL: ExamReadingPassage[] = [
  {
    title: "ТРКИ-3 · Чтение — Цифровое обучение и личный контакт",
    subtitle: "Понимание структуры текста и доказательство",
    paragraphs: [
      { label: "А", text: "Онлайн-курсы позволили преодолеть географические барьеры и существенно повысить доступность образования. Однако эксперты отмечают, что самодисциплина становится решающим фактором успеха." },
      { label: "Б", text: "Поскольку живое общение способствует формированию критического мышления, многие университеты предпочитают смешанный формат обучения." },
    ],
    questions: [
      { id: "ru-r1-q1", subKind: "mcq", prompt: "Почему университеты выбирают смешанный формат?", options: ["Потому что живое общение развивает критическое мышление", "Потому что онлайн-курсы запрещены", "Чтобы полностью закрыть аудитории", "Чтобы снизить качество обучения"], answer: "Потому что живое общение развивает критическое мышление", paragraphLabel: "Б", evidenceSentence: "живое общение способствует формированию критического мышления", explanation: "الفقرة B توضح أهمية التواصل المباشر في تنمية التفكير النقدي." },
      { id: "ru-r1-q2", subKind: "fill", prompt: "Вставьте союз причины из начала абзаца Б: « ____ живое общение способствует ».", answer: "Поскольку", acceptedAnswers: ["Поскольку", "поскольку"], paragraphLabel: "Б", evidenceSentence: "Поскольку живое общение", explanation: "الأداة السببية الصحيحة هي Поскольку." },
    ],
  },
  {
    title: "ТРКИ-2 · Пресса — Экология и экономия",
    subtitle: "Анализ фактов",
    paragraphs: [
      { label: "А", text: "Вопреки распространённому мнению, энергосберегающие технологии в офисах позволяют не только снизить нагрузку на природу, но и сократить расходы на двадцать пять процентов." },
    ],
    questions: [
      { id: "ru-r2-q1", subKind: "inference", prompt: "На сколько процентов можно сократить расходы благодаря энергосбережению?", options: ["На 25%", "На 5%", "На 90%", "Расходы только растут"], answer: "На 25%", paragraphLabel: "А", evidenceSentence: "сократить расходы на двадцать пять процентов", explanation: "النسبة المذكورة في النص هي 25%." },
    ],
  },
];

export const RUSSIAN_DEEP_BANK: FamilyExamBank = {
  domains: [
    { title: "Образование и наука (ТРКИ)", arabic: "التعليم والبحث العلمي في روسيا" },
    { title: "РВП, ВНЖ и Гражданство РФ", arabic: "ملف الإقامة والجنسية الروسية الرسمية" },
    { title: "Экономика, технологии и работа", arabic: "الاقتصاد والتقنية وسوق العمل" },
    { title: "Экология и устойчивые города", arabic: "البيئة والمدن المستدامة" },
    { title: "Академический стиль ТРКИ-3/4", arabic: "الأسلوب الأكاديمي الرفيع TORFL C1/C2" },
  ],
  vocab: RUSSIAN_VOCAB,
  grammarDrills: [
    { category: "ТРКИ-2 — Управление глагола (способствовать)", prompt: "أي حالة إعرابية يأخذها الفعل способствовать؟", snippet: "Обмен студентами способствует ____ научных связей.", options: ["укреплению (Д.п.)", "укрепление (В.п.)", "укрепления (Р.п.)", "укреплением (Т.п.)"], answer: "укреплению (Д.п.)", explanation: "الفعل способствовать يوجب حالة المجرور Дательный падеж دائماً." },
    { category: "ТРКИ-3 — Предлоги (вопреки vs несмотря на)", prompt: "اختر الحرف المناسب مع كلمة ожиданиям (Дательный падеж جمع):", snippet: "____ скептическим ожиданиям, проект успешно завершился.", options: ["Вопреки", "Несмотря на", "Из-за", "Ради"], answer: "Вопреки", explanation: "вопреки يأخذ Дательный падеж (ожиданиям)، أما несмотря на فيأخذ Винительный." },
    { category: "ТРКИ-2 — Вид глагола (НСВ vs СВ)", prompt: "أي فعل مكتمل يدل على نتيجة واحدة نهائية «تمكّن من التغلب»؟", snippet: "После долгих усилий он сумел ____ языковой барьер.", options: ["преодолеть (СВ)", "преодолевать (НСВ)", "преодолевал (НСВ)", "преодолеет"], answer: "преодолеть (СВ)", explanation: "بعد сумел تأتي صيغة الفعل المكتمل (Совершенный вид) للتعبير عن النتيجة." },
    { category: "РВП / ВНЖ — Родительный падеж (нехватка)", prompt: "اختر الصيغة الصحيحة بعد كلمة нехватка:", snippet: "В городе ощущается нехватка ____ врачей.", options: ["опытных (Р.п.)", "опытные (И.п.)", "опытным (Д.п.)", "опытными (Т.п.)"], answer: "опытных (Р.п.)", explanation: "كلمة нехватка توجب المضاف إليه Родительный падеж." },
    { category: "ТРКИ-3 — Предлог о + Предложный падеж", prompt: "أكمل الجملة بالفعل المناسب الدال على «يدلّ على»:", snippet: "Новые цифры ____ о стабильном росте туризма.", options: ["свидетельствуют", "обеспечивают", "предотвращают", "оспаривают"], answer: "свидетельствуют", explanation: "свидетельствовать о + П.п. تعني يدلّ أو يشهد على." },
  ],
  sentenceBuilds: [
    { arabicMeaning: "على الرغم من الصعوبات، نجح المؤتمر.", grammarPoint: "несмотря на + В.п.", tokens: ["Несмотря", "на", "трудности,", "конференция", "прошла", "успешно."] },
    { arabicMeaning: "يسهم التبادل في تعزيز الروابط العلمية.", grammarPoint: "способствовать + Д.п.", tokens: ["Обмен", "способствует", "укреплению", "научных", "связей."] },
    { arabicMeaning: "لذا ينبغي التحقق من موثوقية المصادر.", grammarPoint: "следовательно + достоверный", tokens: ["Следовательно,", "нужно", "проверять", "достоверность", "источников."] },
  ],
  listeningRapid: (stage) => rotateBlock(RU_LISTENING_RAPID, stage, "Часть"),
  listeningExtended: (stage) => rotateBlock(RU_LISTENING_EXT, stage, "Лекция"),
  reading: (stage) => rotatePassage(RU_READING_POOL, stage, "Текст"),
  speaking: [
    { partLabel: "ТРКИ-3 · Устная речь", question: "Какой формат обучения эффективнее: онлайн или очный?", bullets: ["Упомянуть доступность", "Подчеркнуть роль живого общения"], modelAnswer: "Онлайн-обучение позволяет преодолеть расстояния, однако живое общение способствует критическому мышлению. Следовательно, наиболее целесообразно сочетать оба формата.", keyExpressions: ["преодолеть", "однако", "способствует", "целесообразно"] },
    { partLabel: "РВП/ВНЖ · Ситуация", question: "Как правильно подать заявление на вид на жительство?", bullets: ["Назвать сроки", "Упомянуть документы"], modelAnswer: "Необходимо заранее записаться, собрать достоверные документы и подать заявление в установленный срок.", keyExpressions: ["заявление", "достоверные", "в установленный срок"] },
  ],
  writingPrompts: [
    { id: "ru-wrt-1", taskLabel: "ТРКИ-3 · Аргументативное эссе", targetLengthLabel: "180 – 240 слов", prompt: "Напишите эссе о роли общественного транспорта в устойчивом развитии городов.", arabicGuide: "استعمل однако و следовательно و способствует مع دقة الحالات الإعرابية.", modelAnswer: "Развитие общественного транспорта способствует снижению загрязнения. Однако нехватка парковок снижает его привлекательность. Подводя итоги, целесообразно инвестировать в метро и трамваи.", rubricChecklist: ["ضبط الحالات الإعرابية الستة", "التفريق بين НСВ/СВ", "استعمال روابط علمية صحيحة"] },
    { id: "ru-wrt-2", taskLabel: "РВП / ВНЖ · Официальное заявление", targetLengthLabel: "90 – 130 слов", prompt: "Составьте краткое официальное заявление о переносе даты экзамена.", arabicGuide: "اذكر السبب بوضوح والتزم بأسلوب المراسلة الروسية الرسمية.", modelAnswer: "Прошу перенести дату экзамена в связи с болезнью. Справку прилагаю и обязуюсь явиться в новый установленный срок.", rubricChecklist: ["صيغة رسمية سليمة", "تحديد الموعد والسبب", "سلامة الإملاء"] },
  ],
};

// ---------------------------------------------------------------------------
// 2. TURKISH (TÖMER / TYS & YDS / YÖKDİL) — 36 terms
// ---------------------------------------------------------------------------
const TURKISH_VOCAB: Omit<ExamVocabItem, "id">[] = [
  { term: "buna rağmen", reading: "buna rağmen", toneOrTag: "TÖMER C1 / YDS · Bağlaç", arabic: "ورغم ذلك / على الرغم من هذا", collocation: "Buna rağmen sonuç olumlu", contextSentence: "Projenin bütçesi sınırlıydı; buna rağmen ekip hedefe zamanında ulaştı.", contextArabic: "كانت ميزانية المشروع محدودة؛ ورغم ذلك وصل الفريق للهدف في موعده.", examTip: "من أكثر الروابط تكراراً في YDS و TYS." },
  { term: "dolayısıyla", reading: "dolayısıyla", toneOrTag: "YDS / TYS · Bağlaç", arabic: "ولذلك / ومن ثَمَّ", collocation: "Dolayısıyla karar ertelendi", contextSentence: "Talep hızla arttı; dolayısıyla yeni kayıt merkezleri açılması gerekti.", contextArabic: "ازداد الطلب بسرعة؛ ولذلك لزم فتح مراكز تسجيل جديدة.", examTip: "أرقى من bu yüzden في الكتابة الأكاديمية." },
  { term: "sağlamak", reading: "sağlamak", toneOrTag: "TÖMER B2 · Fiil", arabic: "يوفّر / يضمن / يحقق", collocation: "fayda sağlamak / eşitlik sağlamak", contextSentence: "Düzenli tekrar, sınavlarda kalıcı başarı sağlar.", contextArabic: "المراجعة المنتظمة تضمن نجاحاً دائماً في الامتحانات.", examTip: "تتلازم مع katkı, imkan, güven." },
  { term: "vurgulamak", reading: "vurgulamak", toneOrTag: "YDS · Fiil", arabic: "يشدد على / يُبرز", collocation: "önemini vurgulamak", contextSentence: "Araştırmacılar erken dil eğitiminin bilişsel faydalarını vurguladı.", contextArabic: "شدّد الباحثون على الفوائد المعرفية لتعليم اللغة مبكراً.", examTip: "شائعة جداً في نصوص القراءة ÖSYM." },
  { term: "sürdürülebilir", reading: "sürdürülebilir", toneOrTag: "TYS C1 · Sıfat", arabic: "مستدام", collocation: "sürdürülebilir kalkınma", contextSentence: "Temiz enerji yatırımları sürdürülebilir büyümenin temelini oluşturuyor.", contextArabic: "تشكل استثمارات الطاقة النظيفة أساس النمو المستدام.", examTip: "الترجمة المعتمدة لـ sustainable." },
  { term: "olumsuz etkilemek", reading: "olumsuz etkilemek", toneOrTag: "TÖMER B2 · Kalıp", arabic: "يؤثّر سلباً في", collocation: "sağlığı olumsuz etkilemek", contextSentence: "Hava kirliliği büyük şehirlerde yaşam kalitesini olumsuz etkiliyor.", contextArabic: "يؤثر تلوث الهواء سلباً في جودة الحياة بالمدن الكبرى.", examTip: "يأخذ مفعولاً به صريحاً مع لاحقة -ı/-i/-u/-ü." },
  { term: "üstelik", reading: "üstelik", toneOrTag: "TYS / YDS · Bağlaç", arabic: "علاوةً على ذلك / بل وفوق هذا", collocation: "Üstelik ücretsizdir", contextSentence: "Kurs çok kapsamlıdır; üstelik öğrenciler için tamamen ücretsizdir.", contextArabic: "الدورة شاملة جداً؛ وعلاوة على ذلك فهي مجانية تماماً للطلاب.", examTip: "تربط لإبراز ميزة أو حجة إضافية قوية." },
  { term: "aksine", reading: "aksine", toneOrTag: "YDS · Bağlaç", arabic: "على العكس من ذلك", collocation: "Beklenenin aksine", contextSentence: "Beklenenin aksine, çevrimiçi derslerde katılım oranı yükseldi.", contextArabic: "على عكس المتوقع، ارتفعت نسبة الحضور في الدروس عبر الإنترنت.", examTip: "تأتي كثيراً مع المضاف إليه: beklenenin aksine." },
  { term: "kaynaklanmak", reading: "kaynaklanmak (-den)", toneOrTag: "YDS / YÖKDİL · Fiil", arabic: "ينشأ عن / يرجع سببه إلى", collocation: "sorun şundan kaynaklanıyor", contextSentence: "Gecikmelerin büyük bölümü teknik altyapı eksikliğinden kaynaklanmaktadır.", contextArabic: "يعود معظم التأخيرات إلى نقص البنية التحتية التقنية.", examTip: "تستوجب دائماً لاحقة المصدر -dan/-den/-tan/-ten." },
  { term: "gerçekleştirmek", reading: "gerçekleştirmek", toneOrTag: "TÖMER B2 · Fiil", arabic: "ينجز / يحقق / يُنفّذ", collocation: "araştırma gerçekleştirmek", contextSentence: "Üniversite bu yıl üç uluslararası sempozyum gerçekleştirdi.", contextArabic: "أقامت الجامعة هذا العام ثلاث ندوات دولية.", examTip: "بديل رسمي لـ yapmak في المقالات." },
  { term: "gelişmek", reading: "gelişmek", toneOrTag: "TÖMER B1–B2 · Fiil", arabic: "يتطور / ينمو", collocation: "hızla gelişmek", contextSentence: "Yenilenebilir enerji sektörü son on yılda hızla gelişti.", contextArabic: "تطور قطاع الطاقة المتجددة سريعاً في العقد الأخير.", examTip: "الفعل المتعدي منه هو geliştirmek (يُطوّر)." },
  { term: "önlem almak", reading: "önlem almak", toneOrTag: "TYS · Deyim", arabic: "يتخذ إجراءات وقائية / تدابير", collocation: "gerekli önlemleri almak", contextSentence: "Sel riskine karşı belediye önceden önlem aldı.", contextArabic: "اتخذت البلدية تدابير مسبقة لمواجهة خطر الفيضان.", examTip: "متلازمة شائعة في أخبار تركيا." },
  { term: "benimsemek", reading: "benimsemek", toneOrTag: "YDS · Fiil", arabic: "يتبنى نهجاً أو مبدأ", collocation: "yenilikçi bir yaklaşım benimsemek", contextSentence: "Şirket daha esnek bir çalışma modeli benimsedi.", contextArabic: "تبنّت الشركة نموذج عمل أكثر مرونة.", examTip: "مرادف قوي لـ kabul etmek." },
  { term: "kapsamlı", reading: "kapsamlı", toneOrTag: "YDS / TYS · Sıfat", arabic: "شامل وواسع النطاق", collocation: "kapsamlı bir rapor", contextSentence: "Komisyon konuyla ilgili kapsamlı bir rapor yayımladı.", contextArabic: "نشرت اللجنة تقريراً شاملاً حول الموضوع.", examTip: "تأتي مع analiz, araştırma, reform." },
  { term: "engel", reading: "engel", toneOrTag: "TÖMER B2 · İsim", arabic: "عائق / عقبة", collocation: "engel oluşturmak / aşmak", contextSentence: "Dil engeli uluslararası iş birliğini zorlaştırabiliyor.", contextArabic: "قد يصعّب حاجز اللغة التعاون الدولي.", examTip: "تأخذ حرف الجر -e/-a (başarıya engel)." },
  { term: "belirgin", reading: "belirgin", toneOrTag: "YDS · Sıfat", arabic: "واضح / بارز للعيان", collocation: "belirgin bir artış", contextSentence: "Son ankette belirgin bir memnuniyet artışı gözlendi.", contextArabic: "لوحظ ارتفاع واضح في الرضا في الاستطلاع الأخير.", examTip: "كلمة ممتازة لوصف الرسوم الإحصائية." },
  { term: "kaçınılmaz", reading: "kaçınılmaz", toneOrTag: "YDS / C1 · Sıfat", arabic: "حتمي لا مفر منه", collocation: "kaçınılmaz bir sonuç", contextSentence: "Dijital dönüşüm çağında sürekli öğrenme kaçınılmaz hâle geldi.", contextArabic: "في عصر التحول الرقمي أصبح التعلم المستمر أمراً حتمياً.", examTip: "من أعلى مفردات YDS." },
  { term: "katkı", reading: "katkı (-e/-a)", toneOrTag: "TYS · İsim", arabic: "إسهام / مساهمة", collocation: "katkıda bulunmak / katkı sağlamak", contextSentence: "Bilimsel projelere önemli katkıda bulundu.", contextArabic: "أسهم إسهاماً مهماً في المشاريع العلمية.", examTip: "دائماً مع المفعول إليه (-e/-a)." },
  { term: "verimlilik", reading: "verimlilik", toneOrTag: "TÖMER C1 · İsim", arabic: "الكفاءة والإنتاجية", collocation: "enerji verimliliği", contextSentence: "Yalıtım çalışmaları binalarda enerji verimliliğini artırır.", contextArabic: "ترفع أعمال العزل كفاءة الطاقة في المباني.", examTip: "مكافئة لـ efficiency." },
  { term: "yaklaşım", reading: "yaklaşım", toneOrTag: "YÖKDİL · İsim", arabic: "نهج / مقاربة تحليلية", collocation: "bütüncül bir yaklaşım", contextSentence: "Eğitim sorunları bütüncül bir yaklaşımla çözülmelidir.", contextArabic: "ينبغي حل مشكلات التعليم بنهج شمولي.", examTip: "مألوفة في العلوم الاجتماعية والتربية." },
  { term: "yetersiz", reading: "yetersiz", toneOrTag: "TÖMER B2 · Sıfat", arabic: "غير كافٍ / قاصر", collocation: "yetersiz kalmak", contextSentence: "Eski yöntemler modern beklentileri karşılamakta yetersiz kalıyor.", contextArabic: "تعجز الأساليب القديمة عن تلبية التوقعات الحديثة.", examTip: "عكسها yeterli." },
  { term: "giderek", reading: "giderek", toneOrTag: "TYS / YDS · Zarf", arabic: "تدريجياً / شيئاً فشيئاً", collocation: "giderek artmak", contextSentence: "Bisiklet kullanımı şehirlerde giderek yaygınlaşıyor.", contextArabic: "يزداد انتشار استخدام الدراجات في المدن تدريجياً.", examTip: "تستبدل yavaş yavaş." },
  { term: "özellikle", reading: "özellikle", toneOrTag: "TÖMER B1 · Zarf", arabic: "لا سيما / خصوصاً", collocation: "özellikle gençler arasında", contextSentence: "Bu uygulama özellikle üniversite öğrencileri arasında popülerdir.", contextArabic: "هذا التطبيق شائع لا سيما بين طلاب الجامعات.", examTip: "تبرز الفئة المحورية." },
  { term: "sonuç olarak", reading: "sonuç olarak", toneOrTag: "TYS · Kalıp", arabic: "ونتيجةً لذلك / ختاماً", collocation: "Sonuç olarak denilebilir ki", contextSentence: "Sonuç olarak, dengeyi korumak uzun vadeli başarıyı getirir.", contextArabic: "خلاصة القول، إن الحفاظ على التوازن يحقق نجاحاً طويل الأمد.", examTip: "افتتاحية نموذجية لفقرة الخاتمة." },
  { term: "kıyasla", reading: "kıyasla (-e)", toneOrTag: "YDS · İlgeç", arabic: "مقارنةً بـ", collocation: "geçen yıla kıyasla", contextSentence: "Geçen yıla kıyasla ihracat yüzde on iki arttı.", contextArabic: "مقارنةً بالعام الماضي ارتفعت الصادرات بنسبة اثني عشر بالمئة.", examTip: "تأخذ دائماً -e/-a (yıla kıyasla)." },
  { term: "tarafsız", reading: "tarafsız", toneOrTag: "YDS · Sıfat", arabic: "محايد / موضوعي", collocation: "tarafsız bir değerlendirme", contextSentence: "Rapor tüm verileri tarafsız bir bakış açısıyla inceliyor.", contextArabic: "يدرس التقرير جميع البيانات من منظور محايد.", examTip: "مرادفة لـ nesnel." },
  { term: "çözüm üretmek", reading: "çözüm üretmek", toneOrTag: "TYS C1 · Kalıp", arabic: "يبتكر حلولاً عملية", collocation: "kalıcı çözüm üretmek", contextSentence: "Yerel yönetimler trafik sorununa kalıcı çözümler üretmeye çalışıyor.", contextArabic: "تحاول الإدارات المحلية ابتكار حلول دائمة لمشكلة المرور.", examTip: "أبلغ من çözüm bulmak." },
  { term: "dikkate almak", reading: "dikkate almak", toneOrTag: "TÖMER B2 · Kalıp", arabic: "يأخذ بعين الاعتبار", collocation: "görüşleri dikkate almak", contextSentence: "Plan hazırlanırken vatandaşların önerileri dikkate alındı.", contextArabic: "أُخذت مقترحات المواطنين بعين الاعتبار عند إعداد الخطة.", examTip: "أساسية في المحادثة والرسائل." },
  { term: "bağımlılık", reading: "bağımlılık", toneOrTag: "TÖMER B2 · İsim", arabic: "إدمان / اعتماد مفرط", collocation: "teknoloji bağımlılığı", contextSentence: "Ekran bağımlılığı gençlerde uyku kalitesini düşürebilir.", contextArabic: "قد يخفض إدمان الشاشات جودة النوم لدى الشباب.", examTip: "موضوع متكرر في كتابة TÖMER." },
  { term: "dayanıklı", reading: "dayanıklı", toneOrTag: "TYS · Sıfat", arabic: "متين / قادر على الصمود", collocation: "depreme dayanıklı binalar", contextSentence: "Şehir planlamasında dayanıklı altyapı öncelik kazanmıştır.", contextArabic: "اكتسبت البنية التحتية المتينة أولوية في تخطيط المدن.", examTip: "شائعة في النصوص الهندسية والبيئية." },
  { term: "fırsat eşitliği", reading: "fırsat eşitliği", toneOrTag: "TÖMER C1 · Terim", arabic: "تكافؤ الفرص", collocation: "eğitimde fırsat eşitliği", contextSentence: "Burs programları eğitimde fırsat eşitliğini güçlendirir.", contextArabic: "تعزز برامج المنح تكافؤ الفرص في التعليم.", examTip: "تعبير قوي في مقالات التعليم والمجتمع." },
  { term: "teşvik etmek", reading: "teşvik etmek", toneOrTag: "YDS · Fiil", arabic: "يُشجّع / يُحفّز", collocation: "yatırımı teşvik etmek", contextSentence: "Devlet güneş enerjisi kullanımını vergi indirimiyle teşvik ediyor.", contextArabic: "تشجع الدولة استخدام الطاقة الشمسية عبر تخفيض ضريبي.", examTip: "فعل مساعد etmek." },
  { term: "geçerli", reading: "geçerli", toneOrTag: "TÖMER B1–B2 · Sıfat", arabic: "ساري المفعول / مقبول ومعتمد", collocation: "geçerli bir belge", contextSentence: "Başvuru için geçerli bir pasaport fotokopisi gereklidir.", contextArabic: "يلزم تقديم نسخة جواز سفر ساري المفعول للتقديم.", examTip: "مهمة لمواقف الجامعة والإقامة في تركيا." },
  { term: "itiraz", reading: "itiraz", toneOrTag: "TÖMER B2 · İsim", arabic: "اعتراض / طعن رسمي", collocation: "itiraz etmek", contextSentence: "Sınav sonucuna beş iş günü içinde yazılı itiraz edebilirsiniz.", contextArabic: "يمكنكم الاعتراض خطياً على نتيجة الامتحان خلال خمسة أيام عمل.", examTip: "تأخذ حرف -e/-a." },
  { term: "öncelemek", reading: "öncelemek", toneOrTag: "YDS C1 · Fiil", arabic: "يُعطي الأولوية لـ", collocation: "kaliteyi öncelemek", contextSentence: "Yeni strateji hızdan ziyade kaliteyi önceliyor.", contextArabic: "تُعطي الاستراتيجية الجديدة الأولوية للجودة أكثر من السرعة.", examTip: "متلازمة راقية مع ziyade." },
  { term: "denge", reading: "denge", toneOrTag: "TÖMER B2 · İsim", arabic: "توازن", collocation: "dengeyi sağlamak", contextSentence: "İş ve özel yaşam arasındaki denge verimliliği yükseltir.", contextArabic: "يرفع التوازن بين العمل والحياة الخاصة مستوى الإنتاجية.", examTip: "تأتي مع korumak / sağlamak." },
];

const TR_LISTENING_RAPID: ExamListeningBlock[] = [
  {
    title: "TYS / TÖMER · Dinleme — Kütüphane ve sınav kaydı",
    durationLabel: "1:20 Turkish Audio",
    keywords: ["geçerli", "dolayısıyla", "sağlamak", "önlem"],
    script:
      "Duyuru : Değerli öğrenciler, dönem sonu yoğunluğu nedeniyle ana kütüphane bu aydan itibaren gece on ikiye kadar açık olacaktır. Girişte geçerli öğrenci kimliğinizi göstermeniz zorunludur. Sessiz çalışma odaları için bir gün önceden randevu almanız gerekir.",
    questions: [
      { id: "tr-lr1-q1", subKind: "mcq", prompt: "Ana kütüphane bu aydan itibaren kaça kadar açık olacaktır?", options: ["Gece 12'ye kadar", "Akşam 6'ya kadar", "Sabah 9'a kadar", "Yalnızca hafta sonu"], answer: "Gece 12'ye kadar", hint: "gece on ikiye kadar", explanation: "تبقى المكتبة مفتوحة حتى منتصف الليل." },
      { id: "tr-lr1-q2", subKind: "tf", prompt: "Doğru mu Yanlış mı: Sessiz odalara randevusuz doğrudan girilebilir.", options: ["DOĞRU", "YANLIŞ", "BELİRTİLMEMİŞ"], answer: "YANLIŞ", hint: "bir gün önceden randevu", explanation: "يشترط حجز موعد قبل يوم واحد." },
    ],
  },
  {
    title: "TÖMER B2 · İş görüşmesi ve eğitim",
    durationLabel: "1:15 Turkish Audio",
    keywords: ["teşvik etmek", "fırsat eşitliği", "katkı", "vurgulamak"],
    script:
      "Yönetici : Yeni çalışanlarımıza ilk altı ay boyunca mentorluk desteği sağlıyoruz. Böylece ekibe uyumları hızlanıyor ve verimlilik belirgin biçimde artıyor.",
    questions: [
      { id: "tr-lr2-q1", subKind: "fill", prompt: "Yeni çalışanlara kaç ay boyunca mentorluk desteği veriliyor? (Rakam)", answer: "6", acceptedAnswers: ["6", "altı"], hint: "ilk ... ay boyunca", explanation: "الدعم التوجيهي يمتد لستة أشهر." },
    ],
  },
];

const TR_LISTENING_EXT: ExamListeningBlock[] = [
  {
    title: "TYS C1 · Konferans — Sürdürülebilir şehirler",
    durationLabel: "1:45 Turkish Audio",
    keywords: ["sürdürülebilir", "buna rağmen", "kaynaklanmak", "verimlilik"],
    script:
      "Uzman : Enerji verimliliğini artırmak için binaların yalıtımı şarttır. Buna rağmen maliyet endişeleri bazı projeleri yavaşlatıyor. Ancak uzun vadede sağlanan tasarruf ilk yatırımı fazlasıyla karşılamaktadır.",
    questions: [
      { id: "tr-le1-q1", subKind: "mcq", prompt: "Uzmana göre bazı yalıtım projelerini ne yavaşlatıyor?", options: ["Maliyet endişeleri", "İklimin çok sıcak olması", "İnsanların ev istememesi", "Teknoloji yasağı"], answer: "Maliyet endişeleri", hint: "Buna rağmen...", explanation: "مخاوف التكلفة الأولية تبطئ بعض المشاريع." },
      { id: "tr-le1-q2", subKind: "dictation", prompt: "« مستدام » anlamına gelen Türkçe kelimeyi yazınız:", dictationText: "sürdürülebilir", answer: "sürdürülebilir", acceptedAnswers: ["sürdürülebilir"], hint: "sür-dü-rü...", explanation: "sürdürülebilir تعني مستدام." },
    ],
  },
  {
    title: "YDS / TYS · Bilim ve doğrulama",
    durationLabel: "1:35 Turkish Audio",
    keywords: ["tarafsız", "kapsamlı", "dolayısıyla", "sonuç olarak"],
    script:
      "Konuşmacı : Bilgi kirliliği karşısında tarafsız ve kapsamlı kaynaklara ulaşmak büyük önem taşır. Dolayısıyla eleştirel okuma eğitimi küçük yaşlarda başlamalıdır.",
    questions: [
      { id: "tr-le2-q1", subKind: "mcq", prompt: "Konuşmacı neyin küçük yaşlarda başlamasını öneriyor?", options: ["Eleştirel okuma eğitiminin", "Üniversite sınavlarının", "Reklam kampanyalarının", "Televizyon yasağının"], answer: "Eleştirel okuma eğitiminin", hint: "Dolayısıyla...", explanation: "يدعو المتحدث لبدء تعليم القراءة النقدية مبكراً." },
    ],
  },
];

const TR_READING_POOL: ExamReadingPassage[] = [
  {
    title: "YDS / TYS C1 · Okuma — Dijital eğitim ve denge",
    subtitle: "Metin analizi ve kanıt cümlesi",
    paragraphs: [
      { label: "A", text: "Çevrimiçi öğrenme platformları coğrafi engelleri azaltarak eğitimde fırsat eşitliğini güçlendirmektedir. Bununla birlikte yüz yüze etkileşim olmadan sosyal becerilerin gelişimi yetersiz kalabilir." },
      { label: "B", text: "Sonuç olarak, hem dijital araçları hem de sınıf içi tartışmayı birleştiren bütüncül bir yaklaşım en etkili çözüm olarak öne çıkmaktadır." },
    ],
    questions: [
      { id: "tr-r1-q1", subKind: "mcq", prompt: "Parçaya göre en etkili eğitim yaklaşımı hangisidir?", options: ["Dijital araçlarla yüz yüze tartışmayı birleştiren bütüncül yaklaşım", "Yalnızca kitap okumayı yasaklamak", "Sınıf içi dersleri tamamen kaldırmak", "İnterneti eğitimden tamamen çıkarmak"], answer: "Dijital araçlarla yüz yüze tartışmayı birleştiren bütüncül yaklaşım", paragraphLabel: "B", evidenceSentence: "hem dijital araçları hem de sınıf içi tartışmayı birleştiren bütüncül bir yaklaşım", explanation: "الفقرة B تفضل الدمج المتوازن بين الوسائل الرقمية والحوار الصفي." },
      { id: "tr-r1-q2", subKind: "fill", prompt: "Parçada A bölümüne göre eksik kalan şey: « sosyal becerilerin gelişimi ____ kalabilir ».", answer: "yetersiz", acceptedAnswers: ["yetersiz"], paragraphLabel: "A", evidenceSentence: "sosyal becerilerin gelişimi yetersiz kalabilir", explanation: "الكلمة النصية هي yetersiz (غير كافٍ)." },
    ],
  },
  {
    title: "TÖMER C1 · Çevre ve enerji verimliliği",
    subtitle: "Çıkarım sorusu",
    paragraphs: [
      { label: "A", text: "Geçen yıla kıyasla yenilenebilir enerji yatırımları yüzde otuz artış gösterdi. Uzmanlar bu eğilimin sürdürülebilir kalkınma açısından belirgin bir fırsat sunduğunu vurguluyor." },
    ],
    questions: [
      { id: "tr-r2-q1", subKind: "inference", prompt: "Yenilenebilir enerji yatırımları geçen yıla kıyasla ne kadar arttı?", options: ["%30", "%5", "%80", "Azaldı"], answer: "%30", paragraphLabel: "A", evidenceSentence: "yüzde otuz artış gösterdi", explanation: "النسبة المذكورة هي ثلاثون بالمئة." },
    ],
  },
];

export const TURKISH_DEEP_BANK: FamilyExamBank = {
  domains: [
    { title: "Günlük Yaşam & TÖMER B1–B2", arabic: "الحياة اليومية ومعايير TÖMER" },
    { title: "Akademik Türkçe & YDS / YÖKDİL", arabic: "التركية الأكاديمية واختبارات ÖSYM YDS" },
    { title: "Sürdürülebilirlik & Teknoloji", arabic: "الاستدامة والتكنولوجيا والاقتصاد" },
    { title: "Resmî Yazışma & İş Dünyası", arabic: "المراسلات الرسمية وبيئة العمل في تركيا" },
    { title: "Yunus Emre TYS C1/C2 İleri", arabic: "الطلاقة الكاملة في شهادة TYS" },
  ],
  vocab: TURKISH_VOCAB,
  grammarDrills: [
    { category: "YDS — Fiil + Ayrılma Hâli (-den)", prompt: "اختر اللاحقة الصحيحة مع الفعل kaynaklanmak:", snippet: "Sorun iletişim eksikliği____ kaynaklanıyor.", options: ["nden", "ni", "ne", "nde"], answer: "nden", explanation: "الفعل kaynaklanmak يأخذ دائماً لاحقة المصدر -dan/-den (eksikliğinden)." },
    { category: "TÖMER — Zıtlık Bağlaçları (buna rağmen vs dolayısıyla)", prompt: "اختر الرابط المعبر عن «وعلى الرغم من ذلك»:", snippet: "Yağmur çok şiddetliydi; ____ etkinlik iptal edilmedi.", options: ["buna rağmen", "dolayısıyla", "sonuç olarak", "bu nedenle"], answer: "buna rağmen", explanation: "بما أن الجملتين متعاكستان نستخدم buna rağmen." },
    { category: "YDS — Karşılaştırma (-e kıyasla)", prompt: "أكمل لاحقة المفعول إليه المناسبة قبل kıyasla:", snippet: "Geçen yıl____ kıyasla başvurular iki katına çıktı.", options: ["a", "ı", "da", "dan"], answer: "a", explanation: "تتطلب كلمة kıyasla حرف الجر -e/-a (yıla kıyasla)." },
    { category: "TYS — Edilgen Çatı (Passive)", prompt: "اختر صيغة المبني للمجهول المناسبة لمعنى «نُشر التقرير»:", snippet: "Yeni rapor dün bakanlık tarafından ____.", options: ["yayımlandı", "yayımladı", "yayımlanmak", "yayımlayıp"], answer: "yayımlandı", explanation: "وجود tarafından يدل على المبني للمجهول (-n/-l): yayımlandı." },
    { category: "TÖMER — Şart ve Gereklilik (-meli/-malı)", prompt: "أي فعل يعني «ينبغي أن نأخذ بعين الاعتبار»؟", snippet: "Bütün önerileri dikkatle dikkate ____.", options: ["almalıyız", "aldık mı", "almıyoruz", "alınmaz"], answer: "almalıyız", explanation: "لاحقة الوجوب -meli/-malı تعبّر عن «ينبغي أن»." },
  ],
  sentenceBuilds: [
    { arabicMeaning: "رغم محدودية الميزانية، وصل الفريق للهدف.", grammarPoint: "buna rağmen", tokens: ["Bütçe", "sınırlıydı;", "buna", "rağmen", "hedefe", "ulaştık."] },
    { arabicMeaning: "تعزز الطاقة النظيفة النمو المستدام.", grammarPoint: "sürdürülebilir + sağlamak", tokens: ["Temiz", "enerji", "sürdürülebilir", "büyüme", "sağlar."] },
    { arabicMeaning: "نتيجةً لذلك يجب اتخاذ التدابير اللازمة.", grammarPoint: "dolayısıyla + önlem almak", tokens: ["Dolayısıyla", "gerekli", "önlemleri", "almalıyız."] },
  ],
  listeningRapid: (stage) => rotateBlock(TR_LISTENING_RAPID, stage, "Bölüm"),
  listeningExtended: (stage) => rotateBlock(TR_LISTENING_EXT, stage, "Konuşma"),
  reading: (stage) => rotatePassage(TR_READING_POOL, stage, "Metin"),
  speaking: [
    { partLabel: "TYS C1 · Konuşma Sınavı", question: "Büyük şehirlerde sürdürülebilir ulaşım nasıl teşvik edilmelidir?", bullets: ["Toplu taşıma kalitesi", "Enerji verimliliği"], modelAnswer: "Öncelikle toplu taşıma ağı geliştirilmelidir. Buna rağmen özel araç kullanımı sürerse ek teşvikler gerekir. Sonuç olarak bisiklet yolları da yaygınlaştırılmalıdır.", keyExpressions: ["Buna rağmen", "Sonuç olarak", "yaygınlaştırılmak"] },
    { partLabel: "TÖMER B2 · Tartışma", question: "Çevrimiçi eğitimin avantaj ve sınırlılıkları nelerdir?", bullets: ["Fırsat eşitliği", "Sosyal etkileşim"], modelAnswer: "Çevrimiçi eğitim fırsat eşitliği sağlar; aksine yüz yüze etkileşim eksik kalabilir. Bu yüzden dengeli bir yaklaşım en doğrusu.", keyExpressions: ["fırsat eşitliği", "aksine", "yaklaşım"] },
  ],
  writingPrompts: [
    { id: "tr-wrt-1", taskLabel: "TYS / TÖMER C1 · Görüş Yazısı", targetLengthLabel: "180 – 230 kelime", prompt: "Eğitimde teknoloji kullanımının faydaları ve riskleri üzerine bir metin yazınız.", arabicGuide: "استعمل buna rağmen و dolayısıyla و sonuç olarak مع توافق صوتي سليم.", modelAnswer: "Teknoloji eğitimde fırsat eşitliğini artırır. Buna rağmen ekran bağımlılığı risk oluşturabilir. Dolayısıyla dengeli ve bütüncül bir yaklaşım benimsenmelidir.", rubricChecklist: ["سلامة التوافق الصوتي واللواحق", "توظيف روابط YDS/TYS", "وضوح الفقرة الختامية"] },
    { id: "tr-wrt-2", taskLabel: "Resmî Dilekçe / E-posta", targetLengthLabel: "110 – 150 kelime", prompt: "Sınav sonucunuzun yeniden incelenmesi için kısa bir itiraz dilekçesi yazınız.", arabicGuide: "التزم بصيغة الاحترام واستخدم geçerli و itiraz.", modelAnswer: "Sayın Yetkili, 14 Haziran tarihli sınav sonucumun yeniden değerlendirilmesini arz ederim. İtirazım yasal süre içinde sunulmuştur.", rubricChecklist: ["صياغة رسمية للطلب", "ذكر التاريخ والمبرر", "خاتمة مهذبة"] },
  ],
};

// ---------------------------------------------------------------------------
// 3. ARABIC (ALPT / CIMA & اختبار همزة مجمع الملك سلمان) — 36 terms
// ---------------------------------------------------------------------------
const ARABIC_VOCAB: Omit<ExamVocabItem, "id">[] = [
  { term: "بيدَ أنّ", reading: "bayda anna", toneOrTag: "همزة C1–C2 · أداة استدراك", arabic: "غير أن / إلا أن (للاستدراك الرسمي)", collocation: "بيد أن الأمر يقتضي تأنياً", contextSentence: "اتسع نطاق التعليم الرقمي؛ بيدَ أنّ جودة المحتوى تظلّ المعيار الحاسم.", contextArabic: "أسلوب فصيح يرقى بالكتابة إلى مستوى C1/C2.", examTip: "تُنصب الهمزة في «أنّ» بعدها لأنها تؤول بمصدر." },
  { term: "علاوةً على ذلك", reading: "ʿilāwatan ʿalā dhālik", toneOrTag: "ALPT B2 · رابط إضافة", arabic: "إضافةً إلى ذلك / فوق هذا", collocation: "علاوةً على ذلك يسهم المشروع", contextSentence: "يخفّض النقل الكهربائي الانبعاثات؛ علاوةً على ذلك يقلّل الضوضاء داخل الأحياء.", contextArabic: "ربط تراكمي رصين بين جملتين أو فقرتين.", examTip: "بديل فصيح لتكرار كلمة «وأيضاً»." },
  { term: "يُعزى إلى", reading: "yuʿzā ilā", toneOrTag: "همزة C1 · فعل مبني للمجهول", arabic: "يُرجع سببه إلى / ينشأ عن", collocation: "يُعزى هذا التحوّل إلى", contextSentence: "يُعزى نجاح المبادرة إلى وضوح الأهداف والتنسيق المستمر بين الفرق.", contextArabic: "فعل قياسي في النصوص العلمية والإحصائية.", examTip: "انتبه لكتابة الألف المقصورة في «يُعزى»." },
  { term: "مضطرد", reading: "muḍṭarid", toneOrTag: "CIMA C2 · صفة", arabic: "متواصل ومتنامٍ بانتظام", collocation: "نموّ علميّ مضطرد", contextSentence: "يشهد البحث اللغوي الحاسوبي نموّاً مضطرداً في السنوات الأخيرة.", contextArabic: "تصف الازدياد المستمر بثبات.", examTip: "تُكتب بالضاد والطاء معاً: مضطرد وليس مطّرد إلا بتفريق صرفي دقيق." },
  { term: "استدامة", reading: "istidāma", toneOrTag: "ALPT B2 · مصدر", arabic: "استمرارية وديمومة الموارد", collocation: "تحقيق الاستدامة البيئية", contextSentence: "تضع المدن الحديثة الاستدامة ركيزة أساسية في خططها العمرانية.", contextArabic: "مصطلح معياري في مقالات البيئة والتنمية.", examTip: "مصدر الفعل السداسي استدام." },
  { term: "تكافؤ الفرص", reading: "takāfuʾ al-furaṣ", toneOrTag: "همزة B2–C1 · متلازمة", arabic: "تساوي الإمكانات المتاحة للجميع", collocation: "ترسيخ تكافؤ الفرص", contextSentence: "تسهم المنح الدراسية في ترسيخ مبدأ تكافؤ الفرص بين الطلبة.", contextArabic: "همزة «تكافؤ» متطرفة على واو لأن ما قبلها مضموم.", examTip: "من أشهر فخاخ الهمزات المتطرفة في اختبار همزة." },
  { term: "إجماع", reading: "ijmāʿ", toneOrTag: "CIMA C1 · مصدر", arabic: "اتفاق عام لا خلاف عليه", collocation: "حظي بإجماع الخبراء", contextSentence: "حظيت الخطة الجديدة بإجماع أعضاء اللجنة الأكاديمية.", contextArabic: "همزة قطع مكسورة لأنها مصدر رباعي (أجمع - إجماع).", examTip: "قاعدة همزة القطع: كل المصادر الرباعية همزتها قطع." },
  { term: "حَثيث", reading: "ḥathīth", toneOrTag: "CIMA C1 · صفة", arabic: "سريع ومتواصل ومثابر", collocation: "جهود حثيثة", contextSentence: "تبذل المجامع اللغوية جهوداً حثيثة لتوحيد المصطلح التقني.", contextArabic: "تتلازم بقوة مع «جهود» و«مساعٍ».", examTip: "مفردة عالية المستوى في الصحافة العربية." },
  { term: "تباين", reading: "tabāyun", toneOrTag: "ALPT C1 · مصدر", arabic: "اختلاف وتفاوت واضح", collocation: "تباين ملحوظ في النتائج", contextSentence: "أظهر الاستطلاع تبايناً ملحوظاً بين الفئات العمرية المختلفة.", contextArabic: "تُستخدم بكثرة عند قراءة الجداول والرسوم البيانية.", examTip: "عكسها «تجانس» أو «تشابه»." },
  { term: "مناص", reading: "manāṣ", toneOrTag: "همزة C2 · اسم", arabic: "مفرّ أو مهرب (تستعمل مع لا)", collocation: "لا مناص من", contextSentence: "لا مناص من تحديث المناهج لتواكب التحولات المعرفية.", contextArabic: "تعبير بلاغي قاطع الدلالة.", examTip: "أسلوب رفيع يظهر التمكّن في الكتابة الحجاجية." },
  { term: "رَصين", reading: "raṣīn", toneOrTag: "CIMA C2 · صفة", arabic: "متين ومحكم ومتوازن", collocation: "أسلوب علمي رصين", contextSentence: "تعتمد المجلات المحكّمة على دراسات تتسم بمنهج رصين.", contextArabic: "وصف راقٍ للبحث والأسلوب.", examTip: "تستبدل صفة «جيد جداً» العامة." },
  { term: "مساعٍ", reading: "masāʿin", toneOrTag: "همزة C1 · اسم منقوص", arabic: "جهود وتحركات نحو هدف", collocation: "مساعٍ متواصلة", contextSentence: "تُكلَّل المساعي العلمية الصادقة بنتائج ملموسة.", contextArabic: "انتبه: تُحذف الياء في النكرة المرفوعة والمجرورة (مساعٍ).", examTip: "سؤال إملائي ونحوي متكرر في اختبار همزة." },
  { term: "مؤازرة", reading: "muʾāzara", toneOrTag: "CIMA C1 · مصدر", arabic: "مساندة ودعم وتأييد", collocation: "مؤازرة الكفاءات الشابة", contextSentence: "تحتاج المشروعات الناشئة إلى مؤازرة فنية وتمويلية مستدامة.", contextArabic: "الهمزة المتوسطة على واو لأن ما قبلها مضموم وهي مفتوحة.", examTip: "تدريب مهم على رسم الهمزة المتوسطة." },
  { term: "استقطاب", reading: "istiqṭāb", toneOrTag: "ALPT C1 · مصدر", arabic: "جذب واستمالة (الكفاءات / الآراء)", collocation: "استقطاب المواهب", contextSentence: "تسعى الجامعات الكبرى إلى استقطاب الباحثين المتميزين من شتى الدول.", contextArabic: "همزة وصل لأنه مصدر فعل سداسي.", examTip: "لا تضع همزة تحت الألف أبداً في «استقطاب»." },
  { term: "تداعيات", reading: "tadāʿiyāt", toneOrTag: "ALPT B2–C1 · جمع", arabic: "آثار وتبعات متتالية", collocation: "تداعيات التغير المناخي", contextSentence: "تناول المؤتمر سبل الحد من تداعيات الجفاف على الأمن الغذائي.", contextArabic: "جمع مؤنث سالم شائع في التقارير الدولية.", examTip: "مرادف دقيق لـ «عواقب»." },
  { term: "تضافر", reading: "taḍāfur", toneOrTag: "همزة C1 · مصدر", arabic: "تعاون وتكاتف متكامل", collocation: "تضافر الجهود", contextSentence: "يتطلب الإصلاح البيئي تضافر جهود المؤسسات والأفراد.", contextArabic: "تُكتب بالضاد (تضافر) وليس بالظاء!", examTip: "أحد أكثر الأخطاء الإملائية شيوعاً في العربية." },
  { term: "شائك", reading: "shāʾik", toneOrTag: "CIMA C1 · صفة", arabic: "معقد وكثير العقبات", collocation: "ملف شائك / قضية شائكة", contextSentence: "يطرح التنظيم القانوني للذكاء الاصطناعي قضايا أخلاقية شائكة.", contextArabic: "الهمزة على نبرة لأنها مكسورة.", examTip: "أبلغ من «صعب» في المقالات النقدية." },
  { term: "استقراء", reading: "istiqrāʾ", toneOrTag: "همزة C2 · مصدر", arabic: "تتبع الجزئيات للوصول لقاعدة كلية", collocation: "استقراء المعطيات", contextSentence: "يستدعي البحث الميداني استقراءً دقيقاً لآراء المشاركين.", contextArabic: "همزة متطرفة على السطر لأن ما قبلها ألف ساكنة.", examTip: "مصطلح منهجي أساسي في القراءة البحثية." },
  { term: "جدير بالذكر", reading: "jadīr bi-l-dhikr", toneOrTag: "ALPT B2 · تعبير", arabic: "مما يستحق الإشارة والتنويه", collocation: "وجدير بالذكر أن", contextSentence: "وجدير بالذكر أن نسبة القراءة بين الطلبة ارتفعت بعد افتتاح القاعات الجديدة.", contextArabic: "رابط انتقال سلس يبرز حقيقة مهمة.", examTip: "تأتي «أنّ» بعدها مفتوحة الهمزة." },
  { term: "مضمار", reading: "miḍmār", toneOrTag: "CIMA C1 · اسم", arabic: "ميدان ومجال تنافس", collocation: "في مضمار الابتكار", contextSentence: "حققت الفرق البحثية سبقاً ملموساً في مضمار الطاقة النظيفة.", contextArabic: "مفردة بلاغية أنيقة تعني «مجال».", examTip: "تثري الرصيد المعجمي في C1/C2." },
  { term: "إيلاء", reading: "īlāʾ", toneOrTag: "همزة C1 · مصدر", arabic: "توجيه عناية أو اهتمام خاص", collocation: "إيلاء أهمية قصوى", contextSentence: "ينبغي إيلاء اللغة السليمة عنايةً خاصة في جميع المراحل التعليمية.", contextArabic: "مصدر الفعل الرباعي «أولى» بهمزة قطع مكسورة.", examTip: "متلازمة مرموقة مع «اهتمام» و«عناية»." },
  { term: "حياد", reading: "ḥiyād", toneOrTag: "ALPT B2–C1 · مصدر", arabic: "موضوعية وعدم تحيّز", collocation: "موقف يتسم بالحياد", contextSentence: "تقتضي الأمانة العلمية تناول الآراء المتعددة بحياد وموضوعية.", contextArabic: "من ركائز الكتابة الأكاديمية.", examTip: "ضدها «تحيّز» أو «انحياز»." },
  { term: "مواكبة", reading: "muwākaba", toneOrTag: "ALPT B2 · مصدر", arabic: "متابعة ومسايرة التطور", collocation: "مواكبة المستجدات", contextSentence: "تحرص المعاهد المعتمدة على مواكبة أحدث طرق التقييم اللغوي.", contextArabic: "كلمة أساسية في مقالات التعليم والتقنية.", examTip: "تتلازم مع «العصر» و«التطورات»." },
  { term: "مُفضٍ إلى", reading: "mufḍin ilā", toneOrTag: "CIMA C2 · اسم فاعل", arabic: "مؤدٍّ ونتيجته كذا", collocation: "قرار مفضٍ إلى التوازن", contextSentence: "يُعد التخطيط المتوازن نهجاً مفضياً إلى استقرار طويل الأمد.", contextArabic: "صيغة رفيعة لاسم الفاعل المنقوص من أفضى.", examTip: "احذف الياء عند الرفع/الجر النكرة: مفضٍ." },
  { term: "مواءمة", reading: "muwāʾama", toneOrTag: "همزة C1 · مصدر", arabic: "ملاءمة وتوفيق بين أمرين", collocation: "مواءمة المخرجات مع السوق", contextSentence: "تهدف المراجعة إلى مواءمة الخطط الدراسية مع حاجات المجتمع.", contextArabic: "انتبه لرسم الهمزة على السطر في «مواءمة» (وقعت مفتوحة بعد واو مدّ).", examTip: "من أدق قواعد الإملاء في اختبار همزة." },
  { term: "تفنيد", reading: "tafnīd", toneOrTag: "CIMA C2 · مصدر", arabic: "دحض الحجة وإثبات خطئها بالدليل", collocation: "تفنيد المزاعم", contextSentence: "قدّم الباحث أدلة إحصائية قاطعة لتفنيد الفرضية الشائعة.", contextArabic: "مقابل refute في الحجاج.", examTip: "مفيدة جداً في المقال الجدلي." },
  { term: "شغف", reading: "shaghaf", toneOrTag: "ALPT B1–B2 · اسم", arabic: "حبّ عميق وحماس متواصل", collocation: "شغف بالمعرفة", contextSentence: "يدفع الشغف العلمي الطلبة إلى التعمق في المراجع الأصلية.", contextArabic: "كلمة تعبيرية أنيقة في المحادثة.", examTip: "تتلازم مع حرف الجر الباء." },
  { term: "استيثاق", reading: "istīthāq", toneOrTag: "CIMA C2 · مصدر", arabic: "تحقق وتوثّق دقيق", collocation: "الاستيثاق من المصادر", contextSentence: "يجب الاستيثاق من سلامة المعلومة قبل نشرها للجمهور.", contextArabic: "همزة وصل لأنه مصدر سداسي.", examTip: "مرادف دقيق لـ «التثبت»." },
  { term: "ذريعة", reading: "dharīʿa", toneOrTag: "CIMA C1 · اسم", arabic: "حجة واهية أو وسيلة مبرِّرة", collocation: "اتخاذ ذلك ذريعةً", contextSentence: "لا ينبغي اتخاذ ضيق الوقت ذريعةً لإهمال الدقة والمراجعة.", contextArabic: "جمعها «ذرائع» (همزة على نبرة).", examTip: "أسلوب نقدي محكم." },
  { term: "حَصيف", reading: "ḥaṣīf", toneOrTag: "CIMA C2 · صفة", arabic: "راجح العقل وسديد الرأي", collocation: "رأي حصيف", contextSentence: "أثبت التحليل الحصيف أن الإصلاح التدريجي أقل كلفة وأكثر ثباتاً.", contextArabic: "من صفات البلاغة العربية المتقدمة.", examTip: "أرقى من «ذكي» عند وصف القرار." },
  { term: "مُرادف", reading: "murādif", toneOrTag: "ALPT B2 · اسم", arabic: "كلمة توافق أخرى في المعنى", collocation: "مرادف دقيق في السياق", contextSentence: "لا يغني كل مرادف عن صاحبه إذا اختلف السياق البلاغي.", contextArabic: "مفهوم أساسي في أسئلة المفردات السياقية.", examTip: "ضده «مضاد» أو «طباق»." },
  { term: "صَرح", reading: "ṣarḥ", toneOrTag: "ALPT C1 · اسم", arabic: "مؤسسة أو بناء عظيم المكانة", collocation: "صرح علميّ", contextSentence: "تُعد المكتبة المركزية صرحاً علمياً يجمع التراث بالرقمنة.", contextArabic: "تستخدم في النصوص الثقافية والصحفية.", examTip: "مجاز فصيح راقٍ." },
  { term: "محكّ", reading: "miḥakk", toneOrTag: "CIMA C1 · اسم", arabic: "مقياس حقيقي للاختبار والصدق", collocation: "المحكّ الحقيقي", contextSentence: "يبقى التطبيق الميداني هو المحك الحقيقي لجدوى أي نظرية.", contextArabic: "بتشديد الكاف، من الفعل حكّ.", examTip: "كلمة مألوفة في المقالات النقدية." },
  { term: "تواتُر", reading: "tawātur", toneOrTag: "همزة C2 · مصدر", arabic: "تتابع وتكرار منتظم", collocation: "تواتر الدراسات", contextSentence: "يؤكد تواتر الدراسات المستقلة أثر القراءة المنتظمة في الفهم.", contextArabic: "يدل على ثبات الحجة وتعدد الشواهد.", examTip: "يرفع درجة التقييم البلاغي." },
  { term: "مُحْكم", reading: "muḥkam", toneOrTag: "همزة C1 · اسم مفعول", arabic: "متقن البناء خالٍ من الثغرات", collocation: "خطة مُحكمة", contextSentence: "يتطلب النجاح في الاختبارات الدولية خطةً زمنيةً محكمةً.", contextArabic: "تصف جودة الصياغة والتنظيم.", examTip: "بتسكين الحاء وفتح الكاف." },
  { term: "خلاصة القول", reading: "khulāṣat al-qawl", toneOrTag: "ALPT B2–C1 · رابط ختامي", arabic: "النتيجة النهائية للمناقشة", collocation: "وخلاصة القول إنّ", contextSentence: "وخلاصة القول إنّ التخطيط السليم والممارسة اليومية يصنعان التفوق.", contextArabic: "تأتي «إنّ» بعدها مكسورة الهمزة لأنها بعد «القول».", examTip: "قاعدة نحوية ثابتة في اختبار همزة: بعد القول تُكسر همزة إنّ." },
];

const AR_LISTENING_RAPID: ExamListeningBlock[] = [
  {
    title: "اختبار همزة · فهم المسموع — تمديد أوقات المكتبة",
    durationLabel: "1:20 Arabic Audio",
    keywords: ["مواكبة", "استدامة", "جدير بالذكر", "إجماع"],
    script:
      "أعلنت إدارة المكتبة المركزية عن تمديد ساعات العمل المسائية حتى الساعة الحادية عشرة ليلاً طوال فترة الاختبارات، استجابةً لمقترحات الطلبة. وجدير بالذكر أن قاعات الدراسة الجماعية تتطلب حجزاً إلكترونياً قبل أربع وعشرين ساعة على الأقل.",
    questions: [
      { id: "ar-lr1-q1", subKind: "mcq", prompt: "ما الشرط المطلوب لاستخدام قاعات الدراسة الجماعية؟", options: ["الحجز الإلكتروني قبل 24 ساعة", "دفع رسوم يومية مضاعفة", "الحضور بعد منتصف الليل فقط", "إلغاء البطاقة الجامعية"], answer: "الحجز الإلكتروني قبل 24 ساعة", hint: "قبل أربع وعشرين ساعة", explanation: "الإعلان يشترط حجزاً إلكترونياً مسبقاً بـ 24 ساعة." },
      { id: "ar-lr1-q2", subKind: "tf", prompt: "صواب أم خطأ: تُغلق المكتبة الساعة الخامسة مساءً خلال فترة الاختبارات.", options: ["صواب", "خطأ", "غير مذكور"], answer: "خطأ", hint: "حتى الساعة الحادية عشرة ليلاً", explanation: "المكتبة مفتوحة حتى الساعة 11 ليلاً." },
    ],
  },
  {
    title: "CIMA · حوار أكاديمي — توحيد المصطلحات",
    durationLabel: "1:15 Arabic Audio",
    keywords: ["تضافر", "حثيث", "رصين", "مواكبة"],
    script:
      "المحاور: كيف تنجح المجامع اللغوية في مواكبة التقنية الحديثة؟\n" +
      "الباحث: عبر تضافر الجهود مع كليات الهندسة والحاسوب لاعتماد مصطلح عربي دقيق وسهل التداول.",
    questions: [
      { id: "ar-lr2-q1", subKind: "mcq", prompt: "مع مَن تتعاون المجامع اللغوية وفق الباحث؟", options: ["كليات الهندسة والحاسوب", "المطاعم والمتاجر", "شركات السياحة فقط", "دون أي تعاون"], answer: "كليات الهندسة والحاسوب", hint: "عبر تضافر الجهود...", explanation: "ذكر الباحث التعاون مع كليات الهندسة والحاسوب." },
    ],
  },
];

const AR_LISTENING_EXT: ExamListeningBlock[] = [
  {
    title: "ALPT C1 · ندوة علمية — الاستيثاق من المعلومات الرقمية",
    durationLabel: "1:45 Arabic Audio",
    keywords: ["استيثاق", "تفنيد", "تباين", "حياد"],
    script:
      "في ظل التوسع الهائل للنشر الرقمي، أصبحت مهارة الاستيثاق من المصادر وتفنيد الشائعات ضرورةً لا غنى عنها لكل متعلم. فالمتعجل قد يقع في فخ المعلومات غير الدقيقة؛ بيدَ أنّ المنهج الرصين يعتمد على مقارنة الشواهد بحياد تام.",
    questions: [
      { id: "ar-le1-q1", subKind: "mcq", prompt: "بم يتميز المنهج الرصين في التعامل مع الأخبار وفق الندوة؟", options: ["مقارنة الشواهد بحياد تام", "التصديق السريع دون تحقق", "رفض كل مصدر علمي", "الاعتماد على الشائعات"], answer: "مقارنة الشواهد بحياد تام", hint: "بيدَ أنّ المنهج الرصين...", explanation: "يعتمد المنهج الرصين على المقارنة المحايدة." },
      { id: "ar-le1-q2", subKind: "dictation", prompt: "اكتب المصدر الفصيح بمعنى «تعاون وتكاتف» (بالضاد):", dictationText: "تضافر", answer: "تضافر", acceptedAnswers: ["تضافر", "التضافر"], hint: "تـ ضـ ا فـ ر", explanation: "الصواب الإملائي هو «تضافر» بالضاد." },
    ],
  },
  {
    title: "همزة C2 · محاضرة — مستقبل الترجمة العلمية",
    durationLabel: "1:35 Arabic Audio",
    keywords: ["مواءمة", "مضطرد", "مناص", "حَصيف"],
    script:
      "يشهد قطاع الترجمة نمواً مضطرداً، ولا مناص من مواءمة الأدوات الرقمية مع ذائقة المترجم البشري المتخصص لصون دقة المعنى وبلاغة الأسلوب.",
    questions: [
      { id: "ar-le2-q1", subKind: "mcq", prompt: "ما هدف المواءمة بين الأدوات الرقمية والمترجم البشري؟", options: ["صون دقة المعنى وبلاغة الأسلوب", "إلغاء المترجمين نهائياً", "تجاهل اللغة الفصحى", "تقليل جودة النصوص"], answer: "صون دقة المعنى وبلاغة الأسلوب", hint: "لصون دقة المعنى...", explanation: "الهدف حفظ الدقة والبلاغة." },
    ],
  },
];

const AR_READING_POOL: ExamReadingPassage[] = [
  {
    title: "اختبار همزة · فهم المقروء — البحث العلمي واللغة",
    subtitle: "تحليل الروابط والأدلة النصية",
    paragraphs: [
      { label: "أ", text: "يُعزى تميّز بعض الجامعات في النشر العلمي إلى إيلاء عنايةٍ فائقة بجودة الصياغة والوضوح المنهجي، علاوةً على ذلك تحرص على تكافؤ الفرص في الوصول إلى قواعد البيانات." },
      { label: "ب", text: "بيدَ أنّ الأدوات الحديثة وحدها لا تصنع باحثاً متمكناً ما لم يقترن استخدامها بتفكير نقدي واستيثاق مستمر من المصادر." },
    ],
    questions: [
      { id: "ar-r1-q1", subKind: "mcq", prompt: "ما الشرط الذي لا غنى عنه بجانب الأدوات الحديثة وفق الفقرة (ب)؟", options: ["التفكير النقدي والاستيثاق المستمر", "إغلاق قواعد البيانات", "الاستغناء عن جودة الصياغة", "تجنب النشر العلمي"], answer: "التفكير النقدي والاستيثاق المستمر", paragraphLabel: "ب", evidenceSentence: "ما لم يقترن استخدامها بتفكير نقدي واستيثاق مستمر", explanation: "الفقرة تشترط التفكير النقدي والتوثق." },
      { id: "ar-r1-q2", subKind: "fill", prompt: "استخرج من الفقرة (أ) الفعل المبني للمجهول بمعنى «يرجع سببه إلى»: « ____ تميّز بعض الجامعات ».", answer: "يُعزى", acceptedAnswers: ["يُعزى", "يعزى"], paragraphLabel: "أ", evidenceSentence: "يُعزى تميّز بعض الجامعات", explanation: "الفعل النصي هو «يُعزى»." },
    ],
  },
  {
    title: "CIMA C1 · قراءة تحليلية — الاستدامة الحضرية",
    subtitle: "الاستنتاج الدقيق",
    paragraphs: [
      { label: "أ", text: "لا يقتصر مفهوم الاستدامة على حماية البيئة فحسب، بل يشمل تضافر الجهود لتوفير مواصلات ميسّرة ومساحات خضراء ترفع جودة الحياة." },
    ],
    questions: [
      { id: "ar-r2-q1", subKind: "inference", prompt: "بماذا يتجاوز مفهوم الاستدامة حماية البيئة فقط؟", options: ["بتوفير مواصلات ميسّرة ومساحات خضراء", "بإغلاق جميع المدن", "بمنع الحدائق العامة", "برفع التلوث"], answer: "بتوفير مواصلات ميسّرة ومساحات خضراء", paragraphLabel: "أ", evidenceSentence: "لتوفير مواصلات ميسّرة ومساحات خضراء", explanation: "يشمل تحسين جودة الحياة الحضرية." },
    ],
  },
];

export const ARABIC_DEEP_BANK: FamilyExamBank = {
  domains: [
    { title: "السلامة اللغوية والهمزات (همزة)", arabic: "قواعد الإملاء والهمزات والإعراب الدقيق" },
    { title: "الفصحى الإعلامية والأكاديمية", arabic: "الصحافة والمقالات العلمية المعاصرة" },
    { title: "البلاغة والتماسك النصي (CIMA)", arabic: "السبك والربط والحجاج الفصيح" },
    { title: "الاستماع التحليلي والندوات", arabic: "فهم المحاضرات والندوات الفصيحة" },
    { title: "التعبير الرسمي المتقدم C2", arabic: "ذروة الإتقان في ALPT واختبار همزة" },
  ],
  vocab: ARABIC_VOCAB,
  grammarDrills: [
    { category: "همزة — رسم الهمزة المتوسطة (مواءمة)", prompt: "أي رسم إملائي صحيح لمصدر الفعل «واءم»؟", snippet: "تسعى الجامعة إلى ____ المناهج مع متطلبات العصر.", options: ["مواءمة", "مؤاءمة", "موءامة", "موأمة"], answer: "مواءمة", explanation: "إذا وقعت الهمزة المتوسطة مفتوحةً بعد ألف ساكنة رُسمت مفردة على السطر: مواءمة." },
    { category: "همزة — كسر وفتح همزة (إنّ / أنّ)", prompt: "اختر الضبط الصحيح لهمزة «إنّ» بعد جملة «خلاصة القول»:", snippet: "وخلاصة القول ____ التخطيط السليم يصنع النجاح.", options: ["إنّ", "أنّ", "أنْ", "إنْ"], answer: "إنّ", explanation: "تُكسر همزة «إنّ» وجوباً إذا وقعت في ابتداء الكلام المحكي بالقول." },
    { category: "ALPT — الاسم المنقوص (مساعٍ)", prompt: "اختر الضبط الصحيح للاسم المنقوص النكرة المرفوع:", snippet: "بذلت المؤسسة ____ حثيثةً لخدمة الباحثين.", options: ["مساعيَ (منصوب)", "مساعٍ (مرفوع)", "مساعيٌ", "مساعاً"], answer: "مساعيَ (منصوب)", explanation: "هنا موقع الكلمة مفعول به منصوب، فلا تُحذف الياء وتُمنع من الصرف (مساعيَ)." },
    { category: "CIMA — الخطأ الشائع (تضافر بالضاد)", prompt: "اختر الجملة السليمة إملائياً:", options: ["يتحقق الإنجاز بتضافر الجهود.", "يتحقق الإنجاز بتظافر الجهود.", "يتحقق الإنجاز بإستقطاب الكفاءات.", "يتحقق الإنجاز بإجتماع الخبراء."], answer: "يتحقق الإنجاز بتضافر الجهود.", explanation: "الصواب بالضاد «تضافر»، أما استقطاب واجتماع فهمزتهما وصل وليست قطعاً." },
    { category: "همزة — همزة الوصل والقطع", prompt: "أي كلمة تبدأ بهمزة قطع صحيحة؟", options: ["إجماع (مصدر رباعي)", "إستخدام", "إستدامة", "إستقراء"], answer: "إجماع (مصدر رباعي)", explanation: "مصادر الأفعال الرباعية همزتها قطع دائماً (أجمع - إجماع)، أما السداسية فوصل." },
  ],
  sentenceBuilds: [
    { arabicMeaning: "يُعزى تميز البحث إلى تضافر الجهود العلمية.", grammarPoint: "يُعزى إلى + تضافر", tokens: ["يُعزى", "تميز", "البحث", "إلى", "تضافر", "الجهود", "العلمية."] },
    { arabicMeaning: "بيدَ أنّ جودة المحتوى تظلّ المعيار الحاسم.", grammarPoint: "استدراك بيد أنّ", tokens: ["بيدَ", "أنّ", "جودة", "المحتوى", "تظلّ", "المعيار", "الحاسم."] },
    { arabicMeaning: "علاوة على ذلك يعزز المشروع تكافؤ الفرص.", grammarPoint: "رابط إضافة + همزة متطرفة", tokens: ["علاوةً", "على", "ذلك", "يعزز", "المشروع", "تكافؤ", "الفرص."] },
  ],
  listeningRapid: (stage) => rotateBlock(AR_LISTENING_RAPID, stage, "مقطع"),
  listeningExtended: (stage) => rotateBlock(AR_LISTENING_EXT, stage, "ندوة"),
  reading: (stage) => rotatePassage(AR_READING_POOL, stage, "نص"),
  speaking: [
    { partLabel: "CIMA / همزة · المحادثة الفصيحة", question: "ما دور الاستيثاق من المصادر في الارتقاء بجودة البحث العلمي؟", bullets: ["التأكيد على الحياد", "تفنيد المعلومات المغلوطة"], modelAnswer: "إن الاستيثاق من المصادر يُعد المحكّ الحقيقي للبحث الرصين؛ إذ يتيح تفنيد الشائعات بحياد، وخلاصة القول إن المنهج الدقيق يصون المعرفة.", keyExpressions: ["الاستيثاق", "المحكّ الحقيقي", "الرصين", "وخلاصة القول"] },
    { partLabel: "ALPT · عرض فكرة", question: "كيف تحقق الجامعات تكافؤ الفرص في التعليم الرقمي؟", bullets: ["مواءمة البرامج", "مؤازرة الطلبة"], modelAnswer: "يتطلب ذلك تضافر الجهود لإيلاء الدعم التقني أهميةً قصوى ومؤازرة الطلبة في مختلف المناطق.", keyExpressions: ["تضافر الجهود", "إيلاء", "مؤازرة"] },
  ],
  writingPrompts: [
    { id: "ar-wrt-1", taskLabel: "اختبار همزة · مقال تحليلي", targetLengthLabel: "160 – 220 كلمة", prompt: "اكتب مقالاً متوازناً عن أثر التقنية في تطوير البحث العلمي وصون الفصحى.", arabicGuide: "وظّف يُعزى إلى و بيدَ أنّ و علاوةً على ذلك مع ضبط الهمزات.", modelAnswer: "يُعزى التقدم المعرفي الحديث إلى مواكبة التقنية، علاوةً على ذلك أصبحت قواعد البيانات متاحة للجميع. بيدَ أنّ الجودة تظل رهناً بالاستيثاق الرصين.", rubricChecklist: ["سلامة رسم الهمزات", "ضبط النحو والتذكير والتأنيث", "ثراء الروابط الفصيحة"] },
    { id: "ar-wrt-2", taskLabel: "CIMA · رسالة رسمية", targetLengthLabel: "110 – 150 كلمة", prompt: "اكتب رسالة رسمية إلى عمادة الكلية تقترح فيها تمديد ساعات المكتبة أيام الاختبارات.", arabicGuide: "التزم بأسلوب الخطاب الرسمي وتجنب العامية.", modelAnswer: "سعادة العميد المحترم، تحية طيبة وبعد؛ نرفع إليكم مقترح تمديد ساعات المكتبة المركزية لإيلاء الطلبة بيئة ملائمة، وتفضلوا بقبول فائق التقدير.", rubricChecklist: ["التحية والخاتمة الرسميتان", "إيجاز الفكرة ووضوحها", "دقة الإملاء"] },
  ],
};

// ---------------------------------------------------------------------------
// 4. PERSIAN (SAMFA / AZFA) — 32 terms
// ---------------------------------------------------------------------------
const PERSIAN_VOCAB: Omit<ExamVocabItem, "id">[] = [
  { term: "با وجود این", reading: "bā vojūd-e īn", toneOrTag: "SAMFA B2 · ربط", arabic: "ورغم ذلك / مع وجود هذا", collocation: "با وجود این چالش‌ها", contextSentence: "هزینه پژوهش بالا بود؛ با وجود این، دانشگاه از اجرای طرح حمایت کرد.", contextArabic: "كانت كلفة البحث مرتفعة؛ ومع ذلك دعمت الجامعة تنفيذ المشروع.", examTip: "مكافئ لـ nevertheless في نصوص SAMFA." },
  { term: "به عبارت دیگر", reading: "be ebārat-e dīgar", toneOrTag: "SAMFA C1 · توضیح", arabic: "بعبارة أخرى / أي أنّ", collocation: "به عبارت دیگر می‌توان گفت", contextSentence: "خواندن متون اصیل سرعت درک را بالا می‌برد؛ به عبارت دیگر، ذهن الگوی زبان را می‌آموزد.", contextArabic: "ترفع قراءة النصوص الأصيلة سرعة الفهم؛ وبعبارة أخرى يتعلم الذهن أنماط اللغة.", examTip: "ممتازة لإعادة الصياغة والشرح." },
  { term: "نقش اساسی", reading: "naqsh-e asāsī", toneOrTag: "SAMFA · متلازمة", arabic: "دور جوهري وأساسي", collocation: "نقش اساسی ایفا کردن", contextSentence: "کتابخانه‌های دانشگاهی نقش اساسی در پیشرفت پژوهش‌های علمی ایفا می‌کنند.", contextArabic: "تؤدي المكتبات الجامعية دوراً أساسياً في تقدّم الأبحاث العلمية.", examTip: "الفعل المركب الملازم هو ایفا کردن." },
  { term: "علاوه بر این", reading: "alāve bar īn", toneOrTag: "SAMFA B2 · ربط", arabic: "علاوةً على ذلك", collocation: "علاوه بر این موارد", contextSentence: "این روش زمان را کاهش می‌دهد؛ علاوه بر این، دقت نتایج را بالا می‌برد.", contextArabic: "تقلص هذه الطريقة الوقت؛ وعلاوة على ذلك ترفع دقة النتائج.", examTip: "تربط لإضافة حجة مساندة." },
  { term: "بنابراین", reading: "banābarīn", toneOrTag: "SAMFA B2 · نتیجه‌گیری", arabic: "ولذلك / وبناءً عليه", collocation: "بنابراین ضروری است", contextSentence: "منابع محدود است؛ بنابراین باید برنامه‌ریزی دقیقی انجام شود.", contextArabic: "الموارد محدودة؛ لذلك يجب إجراء تخطيط دقيق.", examTip: "تستخدم في بداية الاستنتاج." },
  { term: "پایدار", reading: "pāydār", toneOrTag: "SAMFA C1 · صفت", arabic: "مستدام / ثابت", collocation: "توسعه پایدار", contextSentence: "سرمایه‌گذاری در انرژی خورشیدی به توسعه پایدار کمک می‌کند.", contextArabic: "يسهم الاستثمار في الطاقة الشمسية في التنمية المستدامة.", examTip: "الترجمة المعتمدة لـ sustainable." },
  { term: "بهره‌گیری", reading: "bahre-gīrī", toneOrTag: "SAMFA C1 · مصدر", arabic: "الاستفادة / التوظيف الأمثل", collocation: "بهره‌گیری از فناوری", contextSentence: "بهره‌گیری درست از ابزارهای دیجیتال کیفیت آموزش را بهبود می‌بخشد.", contextArabic: "يحسّن التوظيف السليم للأدوات الرقمية جودة التعليم.", examTip: "تأخذ حرف الجر «از»." },
  { term: "تأثیرگذار", reading: "taʾsīr-gozār", toneOrTag: "SAMFA B2 · صفت", arabic: "مؤثّر / فعّال", collocation: "عوامل تأثیرگذار", contextSentence: "مطالعه منظم یکی از عوامل تأثیرگذار در موفقیت تحصیلی است.", contextArabic: "المطالعة المنتظمة من العوامل المؤثرة في النجاح الدراسي.", examTip: "من أكثر الصفات وروداً في المقالات الفارسية." },
  { term: "به منظور", reading: "be manzūr-e", toneOrTag: "SAMFA C1 · حرف اضافه", arabic: "بهدف / من أجلِ", collocation: "به منظور ارتقای کیفیت", contextSentence: "این کارگاه به منظور تقویت مهارت نگارش دانشجویان برگزار می‌شود.", contextArabic: "تُعقد هذه الورشة بهدف تقوية مهارة الكتابة لدى الطلاب.", examTip: "تُوصل بالإضافة (-e) بالاسم التالي." },
  { term: "ضروری", reading: "żarūrī", toneOrTag: "SAMFA B1 · صفت", arabic: "ضروري لا بد منه", collocation: "ضروری است که (+ التزامی)", contextSentence: "ضروری است که پژوهشگران منابع خود را به دقت بررسی کنند.", contextArabic: "من الضروري أن يتحقق الباحثون من مصادرهم بدقة.", examTip: "بعد «ضروری است که» يأتي الفعل بالصيغة الالتزامية (بکنند)." },
  { term: "کاهش یافتن", reading: "kāhesh yāftan", toneOrTag: "SAMFA B2 · فعل مرکب", arabic: "ينخفض / يتناقص", collocation: "هزینه‌ها کاهش یافت", contextSentence: "با استفاده از حمل‌ونقل عمومی، آلودگی هوا به طور محسوسی کاهش یافت.", contextArabic: "باستخدام النقل العام انخفض تلوث الهواء بدرجة ملحوظة.", examTip: "عكسه افزایش یافتن (يرتفع)." },
  { term: "افزایش یافتن", reading: "afzāyesh yāftan", toneOrTag: "SAMFA B2 · فعل مرکب", arabic: "يرتفع / يزداد", collocation: "تقاضا افزایش یافته است", contextSentence: "در سال‌های اخیر علاقه به آموزش آنلاین افزایش یافته است.", contextArabic: "ارتفع الاهتمام بالتعليم الرقمي في السنوات الأخيرة.", examTip: "فعل رسمي لوصف الرسوم البيانية." },
  { term: "چالش", reading: "chālesh", toneOrTag: "SAMFA B2 · اسم", arabic: "تحدٍ / صعوبة", collocation: "روبه‌رو شدن با چالش", contextSentence: "مدیریت زمان یکی از مهم‌ترین چالش‌های دانشجویان در آزمون است.", contextArabic: "إدارة الوقت أحد أهم تحديات الطلاب في الامتحان.", examTip: "مكافئة لـ challenge." },
  { term: "راهکار", reading: "rāhkār", toneOrTag: "SAMFA C1 · اسم", arabic: "حلّ عملي / مخرج", collocation: "ارائه راهکار عملی", contextSentence: "در این گزارش سه راهکار عملی برای صرفه‌جویی در مصرف آب پیشنهاد شده است.", contextArabic: "اقترح هذا التقرير ثلاثة حلول عملية لترشيد استهلاك المياه.", examTip: "مفردة محورية في قسم الكتابة التحليلية." },
  { term: "بررسی کردن", reading: "barrasī kardan", toneOrTag: "SAMFA B2 · فعل مرکب", arabic: "يدرس / يفحص موضوعاً", collocation: "با دقت بررسی کردن", contextSentence: "استاد پیش از اعلام نظر، تمام جنبه‌های موضوع را بررسی کرد.", contextArabic: "فحص الأستاذ جميع جوانب الموضوع قبل إبداء رأيه.", examTip: "أكثر رسمية من نگاه کردن." },
  { term: "به طور کلی", reading: "be ṭowr-e kollī", toneOrTag: "SAMFA B2 · قید", arabic: "بصورة عامة / إجمالاً", collocation: "به طور کلی می‌توان گفت", contextSentence: "به طور کلی، تعادل میان کار و استراحت بهره‌وری را بالا می‌برد.", contextArabic: "إجمالاً، يرفع التوازن بين العمل والراحة مستوى الإنتاجية.", examTip: "افتتاحية ممتازة للتلخيص." },
  { term: "در نتیجه", reading: "dar natīje", toneOrTag: "SAMFA B1 · ربط", arabic: "ونتيجةً لذلك", collocation: "در نتیجه کیفیت بهبود یافت", contextSentence: "تیم با هماهنگی کامل کار کرد و در نتیجه پروژه زودتر پایان یافت.", contextArabic: "عمل الفريق بتناغم كامل ونتيجة لذلك انتهى المشروع مبكراً.", examTip: "من أيسر وأدق أدوات الربط النتيجي." },
  { term: "فرآیند", reading: "farāyand", toneOrTag: "SAMFA C1 · اسم", arabic: "عملية / مسار إجرائي", collocation: "فرآیند یادگیری", contextSentence: "یادگیری عمیق یک فرآیند تدریجی و نیازمند تکرار مستمر است.", contextArabic: "التعلم العميق عملية تدريجية تتطلب تكراراً مستمراً.", examTip: "تُكتب أيضاً «فرایند»." },
  { term: "ارزیابی", reading: "arzyābī", toneOrTag: "SAMFA C1 · مصدر", arabic: "تقييم موضوعي", collocation: "ارزیابی دقیق عملکرد", contextSentence: "ارزیابی مستمر به بهبود کیفیت برنامه‌های آموزشی کمک می‌کند.", contextArabic: "يساعد التقييم المستمر على تحسين جودة البرامج التعليمية.", examTip: "مرادف دقيق لـ evaluation." },
  { term: "همکاری", reading: "hamkārī", toneOrTag: "SAMFA B1 · اسم", arabic: "تعاون ومشاركة", collocation: "همکاری علمی", contextSentence: "همکاری میان دانشگاه‌ها باعث تبادل سریع‌تر دانش می‌شود.", contextArabic: "يؤدي التعاون بين الجامعات إلى تبادل أسرع للمعرفة.", examTip: "تتلازم مع کردن / داشتن." },
  { term: "دسترسی", reading: "dastrasī", toneOrTag: "SAMFA B2 · اسم", arabic: "إتاحة / وصول", collocation: "دسترسی آسان به منابع", contextSentence: "کتابخانه‌های دیجیتال دسترسی آسان‌تر به مقالات علمی را فراهم کرده‌اند.", contextArabic: "أتاحت المكتبات الرقمية وصولاً أسهل للمقالات العلمية.", examTip: "تأخذ حرف «به»." },
  { term: "پیشرفت", reading: "pīshraft", toneOrTag: "SAMFA B1 · اسم", arabic: "تقدّم وتطوّر", collocation: "پیشرفت چشمگیر", contextSentence: "تمرین روزانه موجب پیشرفت چشمگیر در مهارت شنیداری می‌شود.", contextArabic: "يؤدي التدريب اليومي إلى تقدم لافت في مهارة الاستماع.", examTip: "تأتي مع کردن / داشتن." },
  { term: "چشمگیر", reading: "chashm-gīr", toneOrTag: "SAMFA C1 · صفت", arabic: "لافت للنظر / بارز", collocation: "رشد چشمگیر", contextSentence: "آمارها نشان‌دهنده رشد چشمگیر انرژی‌های پاک است.", contextArabic: "تُظهر الإحصاءات نمواً لافتاً في الطاقات النظيفة.", examTip: "ترفع مستوى الوصف البياني." },
  { term: "تأکید کردن", reading: "taʾkīd kardan", toneOrTag: "SAMFA B2 · فعل مرکب", arabic: "يؤكّد / يشدّد على", collocation: "بر اهمیت چیزی تأکید کردن", contextSentence: "کارشناسان بر اهمیت صرفه‌جویی در انرژی تأکید کردند.", contextArabic: "شدّد الخبراء على أهمية ترشيد الطاقة.", examTip: "تأخذ حرف الجر «بر»." },
  { term: "اولویت", reading: "owlawīyat", toneOrTag: "SAMFA C1 · اسم", arabic: "أولوية", collocation: "در اولویت قرار داشتن", contextSentence: "حفظ سلامت عمومی باید همواره در اولویت قرار گیرد.", contextArabic: "يجب أن يظل الحفاظ على الصحة العامة في مقدمة الأولويات.", examTip: "مصطلح أساسي في السياسات والمقالات." },
  { term: "کارآمد", reading: "kārāmad", toneOrTag: "SAMFA C1 · صفت", arabic: "فعّال وذو كفاءة", collocation: "سیستم کارآمد", contextSentence: "مدیریت کارآمد منابع مانع از اتلاف هزینه می‌شود.", contextArabic: "تمنع الإدارة الكفوءة للموارد هدر التكاليف.", examTip: "مكافئة لـ efficient." },
  { term: "گرچه", reading: "garche", toneOrTag: "SAMFA C1 · ربط", arabic: "على الرغم من أن", collocation: "گرچه ... اما ...", contextSentence: "گرچه این موضوع پیچیده است، اما با بررسی دقیق قابل فهم است.", contextArabic: "رغم أن هذا الموضوع معقّد، فإنه قابل للفهم بالدراسة الدقيقة.", examTip: "أرفع أسلوباً من با اینکه في النصوص الأدبية." },
  { term: "معتبر", reading: "moʿtabar", toneOrTag: "SAMFA B2 · صفت", arabic: "موثوق ومعتمد رسمياً", collocation: "منبع معتبر", contextSentence: "در نگارش مقاله باید تنها از منابع علمی معتبر استفاده شود.", contextArabic: "يجب في كتابة المقال الاعتماد فقط على المصادر العلمية المعتمدة.", examTip: "أساسية في قراءة البحوث." },
  { term: "بهبود بخشیدن", reading: "behbūd bakhshīdan", toneOrTag: "SAMFA C1 · فعل مرکب", arabic: "يُحسّن / يُطوّر", collocation: "کیفیت را بهبود بخشیدن", contextSentence: "این اصلاحات می‌تواند شرایط کاری کارکنان را بهبود بخشد.", contextArabic: "يمكن لهذه الإصلاحات تحسين ظروف عمل الموظفين.", examTip: "أرقى من بهتر کردن." },
  { term: "مقابله با", reading: "moqābele bā", toneOrTag: "SAMFA C1 · تركيب", arabic: "مواجهة / التصدي لـ", collocation: "مقابله با آلودگی هوا", contextSentence: "همکاری جهانی برای مقابله با تغییرات اقلیمی ضروری است.", contextArabic: "التعاون العالمي ضروري لمواجهة التغيرات المناخية.", examTip: "تأخذ حرف «با» دائماً." },
  { term: "تنوع", reading: "tanawwōʿ", toneOrTag: "SAMFA B2 · اسم", arabic: "تنوّع وتعدّد", collocation: "تنوع فرهنگی", contextSentence: "تنوع فرهنگی غنای جامعه را افزایش می‌دهد.", contextArabic: "يزيد التنوع الثقافي من ثراء المجتمع.", examTip: "كلمة مألوفة في موضوعات المجتمع." },
  { term: "در مجموع", reading: "dar majmūʿ", toneOrTag: "SAMFA C1 · قید", arabic: "في المجمل / خلاصةً", collocation: "در مجموع می‌توان نتیجه گرفت", contextSentence: "در مجموع می‌توان نتیجه گرفت که آموزش مداوم کلید موفقیت است.", contextArabic: "في المجمل يمكن الاستنتاج أن التعلم المستمر مفتاح النجاح.", examTip: "عبارة خاتمة متقنة." },
];

const FA_LISTENING_RAPID: ExamListeningBlock[] = [
  {
    title: "شنیدار آزمون سامفا SAMFA · اطلاعیه دانشگاهی",
    durationLabel: "1:20 Persian Audio",
    keywords: ["چهارشنبه", "ساعت ۱۶", "تمدید", "حضوری"],
    script:
      "توجه دانشجویان گرامی: زمان ثبت‌نام خوابگاه تا روز چهارشنبه ساعت ۱۶ تمدید شد و نیازی به مراجعه حضوری نیست. مدارک خود را از طریق سامانه الکترونیکی بارگذاری کنید.",
    questions: [
      { id: "fa-lr1-q1", subKind: "mcq", prompt: "إلى متى مُدّد التسجيل للسكن الجامعي وفق الإعلان؟", options: ["الأربعاء الساعة 16:00", "الاثنين صباحاً", "بالحضور الشخصي فقط", "أُغلق نهائياً"], answer: "الأربعاء الساعة 16:00", hint: "تا روز چهارشنبه ساعت ۱۶", explanation: "مُدّدت الفترة حتى الأربعاء الساعة الرابعة إلكترونياً." },
      { id: "fa-lr1-q2", subKind: "tf", prompt: "صحیح یا غلط: دانشجویان باید حتماً حضوری به دفتر مراجعه کنند.", options: ["صحیح", "غلط", "ذکر نشده"], answer: "غلط", hint: "نیازی به مراجعه حضوری نیست", explanation: "لا حاجة للحضور الشخصي." },
    ],
  },
  {
    title: "گفت‌وگوی کتابخانه SAMFA",
    durationLabel: "1:10 Persian Audio",
    keywords: ["دسترسی", "منبع معتبر", "همکاری", "ارزیابی"],
    script:
      "کتابدار: برای استفاده از پایگاه مقالات معتبر می‌توانید با کارت دانشجویی وارد سامانه شوید و تا پنج منبع را به صورت رایگان دانلود کنید.",
    questions: [
      { id: "fa-lr2-q1", subKind: "fill", prompt: "چند منبع را می‌توان به صورت رایگان دانلود کرد؟ (عدد)", answer: "5", acceptedAnswers: ["5", "پنج", "۵"], hint: "تا ... منبع", explanation: "يمكن تحميل خمسة مصادر مجاناً." },
    ],
  },
];

const FA_LISTENING_EXT: ExamListeningBlock[] = [
  {
    title: "گفت‌وگوی علمی SAMFA · روش مطالعه",
    durationLabel: "1:40 Persian Audio",
    keywords: ["کلمات ربط", "بهره‌گیری", "نظر اصلی", "فرآیند"],
    script:
      "استاد: برای موفقیت در بخش خواندن سامفا، تمرکز بر کلمات ربط و تشخیص نظر اصلی نویسنده از مثال‌های فرعی بسیار مهم است. همچنین بهره‌گیری از متون معتبر سرعت درک شما را چشمگیر افزایش می‌دهد.",
    questions: [
      { id: "fa-le1-q1", subKind: "mcq", prompt: "ما النصيحة الأساسية للنجاح في قسم القراءة لـ SAMFA؟", options: ["التركيز على أدوات الربط وتمييز الفكرة الرئيسية", "الترجمة الحرفية لكل كلمة", "تجاهل الجملة الافتتاحية", "التخمين العشوائي"], answer: "التركيز على أدوات الربط وتمييز الفكرة الرئيسية", hint: "تمرکز بر کلمات ربط...", explanation: "الأستاذ يبرز فهم الروابط والفكرة الرئيسية." },
      { id: "fa-le1-q2", subKind: "dictation", prompt: "واژه فارسی به معنای «مستدام» را بنویسید:", dictationText: "پایدار", answer: "پایدار", acceptedAnswers: ["پایدار"], hint: "پا...", explanation: "پایدار تعني مستدام." },
    ],
  },
  {
    title: "سخنرانی محیط زیست SAMFA",
    durationLabel: "1:35 Persian Audio",
    keywords: ["پایدار", "کاهش یافتن", "راهکار", "مقابله با"],
    script:
      "کارشناس: بهترین راهکار برای مقابله با آلودگی هوا، گسترش حمل‌ونقل عمومی کارآمد و حمایت از انرژی خورشیدی در شهرها است.",
    questions: [
      { id: "fa-le2-q1", subKind: "mcq", prompt: "ما أفضل حل لمواجهة تلوث الهواء وفق الخبير؟", options: ["توسيع النقل العام ودعم الطاقة الشمسية", "إيقاف النقل العام", "زيادة السيارات الخاصة", "إهمال الطاقة المتجددة"], answer: "توسيع النقل العام ودعم الطاقة الشمسية", hint: "بهترین راهکار...", explanation: "يوصي الخبير بالنقل العام والطاقة الشمسية." },
    ],
  },
];

const FA_READING_POOL: ExamReadingPassage[] = [
  {
    title: "درک مطلب SAMFA · انرژی‌های پاک و محیط زیست",
    subtitle: "تحليل الروابط والاستدلال",
    paragraphs: [
      { label: "۱", text: "بهره‌گیری از انرژی خورشیدی در شهرهای بزرگ علاوه بر کاهش آلودگی هوا، هزینه‌های بلندمدت شبکه برق را نیز کم می‌کند." },
      { label: "۲", text: "با وجود این، سرمایه‌گذاری اولیه نیازمند برنامه‌ریزی دقیق و همکاری نهادهای دولتی و خصوصی است." },
    ],
    questions: [
      { id: "fa-r1-q1", subKind: "inference", prompt: "ما الفائدة الإضافية للطاقة الشمسية بجانب تقليل التلوث؟", options: ["تقليل التكاليف طويلة الأمد لشبكة الكهرباء", "زيادة استهلاك الوقود", "تعطيل الشبكة ليلاً", "رفع التلوث الضوضائي"], answer: "تقليل التكاليف طويلة الأمد لشبكة الكهرباء", paragraphLabel: "۱", evidenceSentence: "هزینه‌های بلندمدت شبکه برق را نیز کم می‌کند", explanation: "الفقرة تنص على خفض التكاليف طويلة الأمد." },
      { id: "fa-r1-q2", subKind: "fill", prompt: "واژه هم‌معنی «استفاده» در ابتدای متن را بنویسید: « ____ از انرژی خورشیدی ».", answer: "بهره‌گیری", acceptedAnswers: ["بهره‌گیری", "بهره گیری"], paragraphLabel: "۱", evidenceSentence: "بهره‌گیری از انرژی خورشیدی", explanation: "الكلمة هي بهره‌گیری." },
    ],
  },
  {
    title: "درک مطلب آکادمیک · کتابخانه‌های دیجیتال",
    subtitle: "استخراج الفكرة الرئيسية",
    paragraphs: [
      { label: "۱", text: "در مجموع، کتابخانه‌های دیجیتال نقش اساسی در دسترسی برابر پژوهشگران به منابع معتبر ایفا می‌کنند و فرآیند پژوهش را سرعت می‌بخشند." },
    ],
    questions: [
      { id: "fa-r2-q1", subKind: "mcq", prompt: "ما الأثر الرئيسي للمكتبات الرقمية على الباحثين؟", options: ["تسهيل الوصول المتساوي وتسريع البحث", "إبطاء الوصول للمصادر", "تقليل عدد المقالات", "إلغاء الجامعات"], answer: "تسهيل الوصول المتساوي وتسريع البحث", paragraphLabel: "۱", evidenceSentence: "دسترسی برابر پژوهشگران به منابع معتبر", explanation: "تسهل الوصول المتكافئ وتسرّع البحث." },
    ],
  },
];

export const PERSIAN_DEEP_BANK: FamilyExamBank = {
  domains: [
    { title: "دانشگاه و جامعه ایران (سامفا SAMFA)", arabic: "الحياة الجامعية والمجتمع في الفارسية" },
    { title: "دستور، اضافه و افعال مرکب", arabic: "الإضافة وعلامة «را» والأفعال المركبة" },
    { title: "محیط زیست و توسعه پایدار", arabic: "البيئة والطاقة والتنمية المستدامة" },
    { title: "نگارش تحلیلی و استدلالی", arabic: "الكتابة التحليلية والأكاديمية" },
  ],
  vocab: PERSIAN_VOCAB,
  grammarDrills: [
    { category: "قواعد الإضافة و (را) في الفارسية SAMFA", prompt: "اختر الحرف الصحيح لتمييز المفعول به المعرّف:", snippet: "دانشجویان گزارش پژوهشی ___ با دقت تمام تکمیل کردند.", options: ["را", "به", "از", "در"], answer: "را", explanation: "المفعول به المعرّف يتطلب علامة المفعولية «را» بعده مباشرة." },
    { category: "الفعل الالتزامي بعد (ضروری است که)", prompt: "اختر صيغة الفعل الالتزامي الصحيحة:", snippet: "ضروری است که همه پژوهشگران منابع را بررسی ____.", options: ["کنند", "می‌کنند", "کردند", "خواهند کرد"], answer: "کنند", explanation: "بعد «ضروری است که» يأتي الفعل في المضارع الالتزامي (بکنند / کنند)." },
    { category: "حروف الجر المتلازمة (مقابله با / بهره‌گیری از)", prompt: "أي حرف جر يتلازم مع مصدر «بهره‌گیری»؟", snippet: "بهره‌گیری ____ انرژی خورشیدی بسیار سودمند است.", options: ["از", "با", "در", "به"], answer: "از", explanation: "المتلازمة الفارسية الثابتة هي «بهره‌گیری از»." },
    { category: "حرف الجر مع (تأکید کردن)", prompt: "اختر حرف الجر المناسب بعد الفعل «تأکید کردن»:", snippet: "استاد ____ اهمیت خواندن متون اصیل تأکید کرد.", options: ["بر", "از", "تا", "بدون"], answer: "بر", explanation: "يُقال في الفارسية الرسمية: بر چیزی تأکید کردن." },
    { category: "الربط بين الجمل (گرچه ... اما ...)", prompt: "أكمل الجملة بأداة التنازل الرسمية:", snippet: "____ هزینه اولیه بالا بود، اما طرح در بلندمدت سودآور شد.", options: ["گرچه", "بنابراین", "در نتیجه", "علاوه بر این"], answer: "گرچه", explanation: "تقترن «گرچه» بـ «اما» للتعبير عن التنازل (رغم أن)." },
  ],
  sentenceBuilds: [
    { arabicMeaning: "تؤدي الجامعات دوراً أساسياً في تطور العلوم.", grammarPoint: "تركيب الإضافة والفعل المركب", tokens: ["دانشگاه‌ها", "نقش", "اساسی", "در", "پیشرفت", "علوم", "ایفا", "می‌کنند."] },
    { arabicMeaning: "من الضروري استخدام مصادر علمية موثوقة.", grammarPoint: "ضروری است که + بهره‌گیری از", tokens: ["بهره‌گیری", "از", "منابع", "علمی", "معتبر", "ضروری", "است."] },
    { arabicMeaning: "علاوةً على ذلك، يتحسن التعاون بين الباحثين.", grammarPoint: "علاوه بر این", tokens: ["علاوه", "بر", "این،", "همکاری", "میان", "پژوهشگران", "بهبود", "می‌یابد."] },
  ],
  listeningRapid: (stage) => rotateBlock(FA_LISTENING_RAPID, stage, "بخش"),
  listeningExtended: (stage) => rotateBlock(FA_LISTENING_EXT, stage, "گفت‌وگو"),
  reading: (stage) => rotatePassage(FA_READING_POOL, stage, "متن"),
  speaking: [
    { partLabel: "مصاحبه شفاهی SAMFA", question: "نقش کتابخانه‌های دیجیتال در پژوهش امروز چیست؟", bullets: ["دسترسی سریع", "تنوع منابع"], modelAnswer: "به نظر من کتابخانه‌های دیجیتال دسترسی پژوهشگران را به منابع معتبر بسیار سریع‌تر کرده و به پیشرفت علمی شتاب بخشیده‌اند.", keyExpressions: ["به نظر من", "دسترسی سریع‌تر", "شتاب بخشیدن"] },
    { partLabel: "بحث تحلیلی", question: "چگونه می‌توان از انرژی‌های پاک بهتر بهره‌گیری کرد؟", bullets: ["همکاری نهادها", "توسعه پایدار"], modelAnswer: "گرچه هزینه اولیه زیاد است، با وجود این سرمایه‌گذاری در انرژی خورشیدی راهکاری کارآمد برای توسعه پایدار است.", keyExpressions: ["گرچه", "با وجود این", "توسعه پایدار"] },
  ],
  writingPrompts: [
    { id: "fa-wrt-1", taskLabel: "نگارش تحلیلی SAMFA", targetLengthLabel: "130 – 190 کلمه", prompt: "یک پاراگراف درباره اهمیت انرژی پاک و توسعه پایدار بنویسید.", arabicGuide: "استخدم علاوه بر این و با وجود این مع ضبط الأفعال المركبة.", modelAnswer: "توسعه انرژی خورشیدی گرچه نیازمند سرمایه‌گذاری اولیه است، با وجود این در بلندمدت بسیار مقرون‌به‌صرفه خواهد بود. علاوه بر این، آلودگی هوا را به طور چشمگیری کاهش می‌دهد.", rubricChecklist: ["تطابق الإضافة", "الأفعال المركبة الدقيقة", "الربط المنطقي"] },
    { id: "fa-wrt-2", taskLabel: "نامه رسمی دانشگاهی", targetLengthLabel: "90 – 130 کلمه", prompt: "نامه‌ای کوتاه برای تمدید مهلت تحویل گزارش پژوهشی بنویسید.", arabicGuide: "التزم بالأسلوب الفارسي الرسمي المهذب.", modelAnswer: "استاد گرامی، با احترام درخواست می‌کنم مهلت ارسال گزارش پژوهشی سه روز تمدید شود تا بتوانم داده‌های جدید را با دقت بررسی کنم.", rubricChecklist: ["أسلوب المخاطبة الرسمي", "تحديد المدة والسبب", "خاتمة مهذبة"] },
  ],
};
