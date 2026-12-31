import type {
  ExamCertSpec,
  ExamGrammarDrill,
  ExamListeningBlock,
  ExamReadingPassage,
  ExamSentenceBuildSpec,
  ExamSpeakingCue,
  ExamVocabItem,
  ExamWritingPrompt,
} from "../types";
import type { FamilyExamBank } from "./globalCertsBank";

interface CompactWorldLangSpec {
  code: string;
  native: string;
  arabicName: string;
  examBody: string;
  domains: [string, string, string]; // Arabic domains
  vocab: Array<{
    term: string;
    reading?: string;
    arabic: string;
    collocation: string;
    sentence: string;
    sentenceAr: string;
    tip: string;
  }>;
  grammar: Array<{
    category: string;
    prompt: string;
    snippet: string;
    options: [string, string, string, string];
    answer: string;
    explanation: string;
  }>;
  listeningScript: string;
  listeningQ: string;
  listeningOpts: [string, string, string, string];
  listeningAns: string;
  listeningHint: string;
  extScript: string;
  extQ: string;
  extOpts: [string, string, string, string];
  extAns: string;
  readingPara: string;
  readingQ: string;
  readingOpts: [string, string, string, string];
  readingAns: string;
  writingModel: string;
}

function compileWorldBank(spec: CompactWorldLangSpec): FamilyExamBank {
  const v: Omit<ExamVocabItem, "id">[] = spec.vocab.map((w, idx) => ({
    term: w.term,
    reading: w.reading,
    toneOrTag: `${spec.examBody} · Core ${idx + 1}`,
    arabic: w.arabic,
    collocation: w.collocation,
    contextSentence: w.sentence,
    contextArabic: w.sentenceAr,
    examTip: w.tip,
  }));

  const grammarDrills: ExamGrammarDrill[] = [
    ...spec.grammar,
    {
      category: `${spec.examBody} · التوظيف الدلالي الدقيق`,
      prompt: `اختر المفردة الأنسب للمعنى الأكاديمي «${spec.vocab[0].arabic}» في ${spec.arabicName}:`,
      snippet: spec.vocab[0].sentence.replace(spec.vocab[0].term, "____"),
      options: [spec.vocab[0].term, spec.vocab[1].term, spec.vocab[2].term, spec.vocab[3].term],
      answer: spec.vocab[0].term,
      explanation: `${spec.vocab[0].term} تعني «${spec.vocab[0].arabic}». ${spec.vocab[0].tip}`,
    },
  ];

  const sentenceBuilds: ExamSentenceBuildSpec[] = spec.vocab.slice(0, 3).map((w) => {
    const rawTokens = w.sentence.trim().split(/\s+/).filter(Boolean);
    const tokens =
      rawTokens.length >= 3
        ? rawTokens
        : Array.from(w.sentence.trim())
            .reduce<string[]>((acc, ch, i) => {
              if (i % 3 === 0) acc.push(ch);
              else acc[acc.length - 1] += ch;
              return acc;
            }, [])
            .filter(Boolean);
    return {
      arabicMeaning: w.sentenceAr,
      grammarPoint: `${spec.examBody} · تركيب رسمي`,
      tokens,
    };
  });

  return {
    domains: [
      { title: `${spec.examBody} Core & Phonetics`, arabic: spec.domains[0] },
      { title: `${spec.examBody} Listening & Discourse`, arabic: spec.domains[1] },
      { title: `${spec.examBody} Reading & Academic Writing`, arabic: spec.domains[2] },
    ],
    vocab: v,
    grammarDrills,
    sentenceBuilds,
    listeningRapid: (stage: number): ExamListeningBlock => ({
      title: `${spec.examBody} · استماع رسمي (${spec.native}) — مرحلة ${stage}`,
      durationLabel: "1:15",
      script: `${spec.listeningScript} ${spec.vocab[stage % spec.vocab.length].sentence}`,
      keywords: [spec.vocab[0].term, spec.vocab[1].term, spec.vocab[2].term],
      questions: [
        {
          id: `wl-lr-1-${spec.code}-${stage}`,
          subKind: "mcq",
          prompt: spec.listeningQ,
          options: [...spec.listeningOpts],
          answer: spec.listeningAns,
          hint: spec.listeningHint,
          explanation: `الإجابة الدقيقة من المقطع المسموع هي: ${spec.listeningAns}.`,
        },
        {
          id: `wl-lr-2-${spec.code}-${stage}`,
          subKind: "dictation",
          prompt: `اكتب المفردة المستهدفة التي سمعتها بمعنى «${spec.vocab[stage % spec.vocab.length].arabic}»:`,
          answer: spec.vocab[stage % spec.vocab.length].term,
          acceptedAnswers: [
            spec.vocab[stage % spec.vocab.length].term,
            spec.vocab[stage % spec.vocab.length].reading || spec.vocab[stage % spec.vocab.length].term,
          ],
          hint: spec.vocab[stage % spec.vocab.length].reading
            ? `النطق: ${spec.vocab[stage % spec.vocab.length].reading}`
            : spec.vocab[stage % spec.vocab.length].collocation,
          explanation: `المصطلح الصحيح هو ${spec.vocab[stage % spec.vocab.length].term}.`,
          dictationText: spec.vocab[stage % spec.vocab.length].term,
        },
      ],
    }),
    listeningExtended: (stage: number): ExamListeningBlock => ({
      title: `${spec.examBody} · حوار ومحاضرة طويلة (${spec.native})`,
      durationLabel: "1:50",
      script: `${spec.extScript} ${spec.vocab[(stage + 1) % spec.vocab.length].sentence}`,
      keywords: [spec.vocab[2].term, spec.vocab[3].term, spec.vocab[4].term],
      questions: [
        {
          id: `wl-le-1-${spec.code}-${stage}`,
          subKind: "mcq",
          prompt: spec.extQ,
          options: [...spec.extOpts],
          answer: spec.extAns,
          hint: `استمع لمفتاح المعنى حول: ${spec.vocab[2].term}`,
          explanation: `الاستنتاج الصحيح من المحاضرة هو: ${spec.extAns}.`,
        },
        {
          id: `wl-le-2-${spec.code}-${stage}`,
          subKind: "tf",
          prompt: `صحيح أم خطأ: عبارة «${spec.vocab[(stage + 1) % spec.vocab.length].sentence}» تعبّر عن «${spec.vocab[(stage + 1) % spec.vocab.length].sentenceAr}».`,
          options: ["صحيح (True)", "خطأ (False)"],
          answer: "صحيح (True)",
          hint: "قارن بين المسموع والمعنى العربي المثبت.",
          explanation: `صحيح، الترجمة المطابقة هي: ${spec.vocab[(stage + 1) % spec.vocab.length].sentenceAr}.`,
        },
      ],
    }),
    reading: (stage: number): ExamReadingPassage => ({
      title: `${spec.examBody} Reading · ${spec.native} (${stage})`,
      subtitle: `القراءة التحليلية الرسمية للغة ${spec.arabicName}`,
      paragraphs: [
        { label: "A", text: spec.readingPara },
        {
          label: "B",
          text: `${spec.vocab[2].sentence} ${spec.vocab[3].sentence}`,
        },
      ],
      questions: [
        {
          id: `wl-rd-1-${spec.code}-${stage}`,
          subKind: "inference",
          prompt: spec.readingQ,
          options: [...spec.readingOpts],
          answer: spec.readingAns,
          paragraphLabel: "A",
          evidenceSentence: spec.readingPara,
          explanation: `الدليل من الفقرة A يثبت أن الجواب هو: ${spec.readingAns}.`,
        },
        {
          id: `wl-rd-2-${spec.code}-${stage}`,
          subKind: "vocab_in_context",
          prompt: `في الفقرة B، أي كلمة تعني «${spec.vocab[2].arabic}»؟`,
          options: [spec.vocab[2].term, spec.vocab[0].term, spec.vocab[1].term, spec.vocab[4].term],
          answer: spec.vocab[2].term,
          paragraphLabel: "B",
          evidenceSentence: spec.vocab[2].sentence,
          explanation: `الكلمة المطابقة في النص هي ${spec.vocab[2].term}.`,
        },
      ],
    }),
    speaking: [
      {
        partLabel: `${spec.examBody} Speaking Part 1`,
        question: spec.vocab[0].sentence,
        bullets: [spec.vocab[0].arabic, spec.vocab[1].arabic, spec.vocab[2].collocation],
        modelAnswer: `${spec.vocab[0].sentence} ${spec.vocab[1].sentence}`,
        keyExpressions: [spec.vocab[0].term, spec.vocab[1].term, spec.vocab[2].term],
      },
      {
        partLabel: `${spec.examBody} Speaking Part 2`,
        question: spec.vocab[3].sentence,
        bullets: [spec.vocab[3].arabic, spec.vocab[4].arabic],
        modelAnswer: `${spec.vocab[3].sentence} ${spec.vocab[4].sentence}`,
        keyExpressions: [spec.vocab[3].term, spec.vocab[4].term],
      },
    ],
    writingPrompts: [
      {
        id: `wl-wrt-${spec.code}-1`,
        taskLabel: `${spec.examBody} Formal Writing`,
        targetLengthLabel: "110–170 كلمة",
        prompt: `${spec.vocab[0].collocation} / ${spec.vocab[1].collocation}`,
        arabicGuide: `اكتب فقرة رسمية باللغة ${spec.arabicName} توظّف فيها «${spec.vocab[0].term}» (${spec.vocab[0].arabic}) و«${spec.vocab[1].term}» (${spec.vocab[1].arabic}).`,
        modelAnswer: spec.writingModel,
        rubricChecklist: [
          `توظيف «${spec.vocab[0].term}» بدقة نحوية في اللغة ${spec.arabicName}`,
          "سلامة أدوات الربط والتوافق الصرفي الرسمي",
          "ترابط الفكرة الرئيسية مع الخاتمة",
        ],
      },
    ],
  };
}

const WORLD_LANG_SPECS: CompactWorldLangSpec[] = [
  {
    code: "nl",
    native: "Nederlands",
    arabicName: "الهولندية",
    examBody: "CNaVT / NT2",
    domains: ["قواعد V2 وأدوات التعريف de/het (NT2)", "الاستماع الإداري والعمل الهولندي", "القراءة الأكاديمية والكتابة (CNaVT)"],
    vocab: [
      { term: "daarentegen", reading: "daar-en-te-gen", arabic: "على النقيض من ذلك", collocation: "hij daarentegen besloot", sentence: "De kosten stegen licht; daarentegen nam de productiviteit sterk toe.", sentenceAr: "ارتفعت التكاليف قليلاً؛ وعلى النقيض من ذلك زادت الإنتاجية بشدة.", tip: "رابط تضاد رسمي يُستخدم بكثافة في CNaVT Staatsexamen II." },
      { term: "indien", reading: "in-dien", arabic: "إذا / في حال (رسمي لـ als)", collocation: "indien noodzakelijk", sentence: "Indien u vragen heeft, kunt u contact opnemen met de balie.", sentenceAr: "إذا كانت لديكم أسئلة، يمكنكم التواصل مع مكتب الاستقبال.", tip: "يحوّل ترتيب الفعل إلى نهاية الجملة الفرعية (bijzin)." },
      { term: "hoewel", reading: "hoe-wel", arabic: "على الرغم من أن", collocation: "hoewel het regende", sentence: "Hoewel het project vertraging opliep, bleef de kwaliteit hoog.", sentenceAr: "على الرغم من تأخر المشروع، ظلت الجودة عالية.", tip: "رابط تنازل يُبقِي الفعل المصرّف في آخر الجملة الثانوية." },
      { term: "verantwoordelijk", reading: "ver-ant-woor-de-lijk", arabic: "مسؤول عن", collocation: "verantwoordelijk voor het beleid", sentence: "De afdeling is verantwoordelijk voor de tijdige uitvoering.", sentenceAr: "القسم مسؤول عن التنفيذ في الوقت المحدد.", tip: "يتلازم دائماً مع حرف الجر voor." },
      { term: "aangezien", reading: "aan-ge-zien", arabic: "نظراً لأن / بما أن", collocation: "aangezien de cijfers stijgen", sentence: "Aangezien de aanvraag op tijd was, wordt het dossier verwerkt.", sentenceAr: "نظراً لأن الطلب كان في الموعد، ستتم معالجة الملف.", tip: "بديل رصين لـ omdat في الرسائل الرسمية NT2." },
      { term: "ondanks", reading: "on-danks", arabic: "برغم (يليه اسم)", collocation: "ondanks de drukte", sentence: "Ondanks de stevige tegenwind bereikten de fietsers op tijd het station.", sentenceAr: "برغم الرياح المعاكسة الشديدة وصل راكبو الدراجات للمحطة في الموعد.", tip: "يليه اسم أو عبارة اسمية بخلاف hoewel التي يليها جملة فعلية." },
    ],
    grammar: [
      { category: "NT2 V2 & Bijzin", prompt: "اختر الترتيب السليم للفعل بعد أداة الربط Omdat:", snippet: "Hij blijft thuis omdat hij vandaag hard ___.", options: ["moet werken", "werken moet", "werkt moeten", "heeft werk"], answer: "moet werken", explanation: "في الجملة الفرعية الهولندية تجتمع الأفعال في نهاية الجملة." },
      { category: "de vs het (Het-woorden)", prompt: "اختر أداة التعريف والإشارة الصحيحة لكلمة huis:", snippet: "___ moderne huis aan de gracht is gerenoveerd.", options: ["Het", "De", "Deze", "Die"], answer: "Het", explanation: "كلمة huis محايدة (het huis) لذا تأخذ Het في التعريف." },
    ],
    listeningScript: "Goedemorgen reizigers, de intercity naar Utrecht vertrekt over vijf minuten vanaf spoor zeven in plaats van spoor vier.",
    listeningQ: "من أي رصيف سيغادر القطار المتجه إلى أوتريخت؟",
    listeningOpts: ["الرصيف 7 (spoor zeven)", "الرصيف 4", "بعد ساعة كاملة", "أُلغيت الرحلة"],
    listeningAns: "الرصيف 7 (spoor zeven)",
    listeningHint: "انتبه للعبارة: vanaf spoor zeven in plaats van spoor vier.",
    extScript: "Volgens het jaarverslag is het openbaar vervoer duurzamer geworden, mits gemeenten voldoende investeren in elektrische bussen en snelle fietspaden.",
    extQ: "ما شرط استدامة النقل العام وفق التقرير؟",
    extOpts: ["استثمار البلديات في الحافلات الكهربائية ومسارات الدراجات", "إلغاء جميع القطارات", "رفع أسعار التذاكر ثلاثة أضعاف", "منع الدراجات في المدن"],
    extAns: "استثمار البلديات في الحافلات الكهربائية ومسارات الدراجات",
    readingPara: "Steeds meer Nederlandse universiteiten combineren digitaal onderwijs met kleinschalige werkgroepen op de campus, zodat studenten persoonlijke begeleiding behouden.",
    readingQ: "لماذا تجمع الجامعات الهولندية بين التعليم الرقمي والمجموعات الصغيرة؟",
    readingOpts: ["لضمان استمرار الإشراف الشخصي للطلبة", "لإغلاق القاعات الجامعية كلياً", "لتقليص عدد الأساتذة فقط", "لمنع استخدام الكتب الورقية"],
    readingAns: "لضمان استمرار الإشراف الشخصي للطلبة",
    writingModel: "Hoewel online lessen flexibel zijn, blijft persoonlijk contact onmisbaar; daarentegen helpt digitale voorbereiding om verdiepende vragen te stellen.",
  },
  {
    code: "sv",
    native: "Svenska",
    arabicName: "السويدية",
    examBody: "TISUS / Swedex",
    domains: ["قاعدة V2 والأسماء en/ett (Swedex)", "الاستماع الجامعي السويدي", "القراءة التحليلية والكتابة (TISUS)"],
    vocab: [
      { term: "dessutom", reading: "des-u-tom", arabic: "علاوة على ذلك", collocation: "dessutom bör man", sentence: "Forskningen är noggrann; dessutom ger den tydliga rekommendationer.", sentenceAr: "البحث دقيق؛ وعلاوة على ذلك يقدّم توصيات واضحة.", tip: "تتصدر الجملة فتسبّب قلب الفاعل والفعل (Inversion) لقاعدة V2." },
      { term: "emellertid", reading: "e-mel-ler-tid", arabic: "غير أن / ومع ذلك", collocation: "resultatet var emellertid", sentence: "Planen verkade enkel; det uppstod emellertid oväntade hinder.", sentenceAr: "بدت الخطة بسيطة؛ غير أنه ظهرت عقبات غير متوقعة.", tip: "تأتي غالباً بعد الفعل المصرّف في الأسلوب الأكاديمي TISUS." },
      { term: "eftersom", reading: "ef-ter-som", arabic: "بما أن / لأن", collocation: "eftersom tiden är knapp", sentence: "Eftersom vädret försämrades, flyttades mötet inomhus.", sentenceAr: "بما أن الطقس ساء، نُقل الاجتماع إلى الداخل.", tip: "يسبق ظرف النفي inte الفعلَ في الجملة الفرعية (BIFF-regeln)." },
      { term: "samtidigt", reading: "sam-ti-digt", arabic: "في الوقت نفسه", collocation: "samtidigt som", sentence: "Vi minskar kostnaderna samtidigt som kvaliteten höjs.", sentenceAr: "نخفض التكاليف وفي الوقت نفسه ترتفع الجودة.", tip: "رابط موازنة أساسي في كتابة المقال TISUS." },
      { term: "avgörande", reading: "av-gö-ran-de", arabic: "حاسم / جوهري", collocation: "en avgörande faktor", sentence: "Lärarens återkoppling spelar en avgörande roll för språkutvecklingen.", sentenceAr: "تؤدي تغذية المعلم الراجعة دوراً حاسماً في تطور اللغة.", tip: "اسم فاعل يستخدم كصفة رسمية لا يتغير مع الجمع." },
      { term: "trovärdig", reading: "tro-vär-dig", arabic: "جدير بالثقة / موثوق", collocation: "en trovärdig källa", sentence: "I uppsatsen måste du alltid hänvisa till trovärdiga källor.", sentenceAr: "في البحث يجب الإحالة دائماً إلى مصادر موثوقة.", tip: "أساس تقييم القراءة النقدية في TISUS." },
    ],
    grammar: [
      { category: "TISUS BIFF-regeln", prompt: "اختر موضع inte الصحيح في الجملة الفرعية:", snippet: "Han stannade hemma eftersom han ___ komma.", options: ["inte kunde", "kunde inte", "inte kan inte", "kunna inte"], answer: "inte kunde", explanation: "وفق قاعدة BIFF في السويدية تأتي inte قبل الفعل في الجملة الثانوية (bisats)." },
      { category: "V2 Ordföljd", prompt: "أكمل الجملة بالترتيب الصحيح بعد تصدّر الظرف الزمني:", snippet: "Igår ___ vi rapporten i tid.", options: ["lämnade", "vi lämnade", "lämnar har", "att lämna"], answer: "lämnade", explanation: "يجب أن يحتل الفعل المصرّف المركز الثاني دائماً في الجملة الرئيسية." },
    ],
    listeningScript: "Hej allihopa! Bibliotekets huvudingång är stängd för reparation fram till torsdag, så använd sidoingången mot parken.",
    listeningQ: "أي مدخل يجب استخدامه لدخول المكتبة حتى يوم الخميس؟",
    listeningOpts: ["المدخل الجانبي باتجاه الحديقة", "المدخل الرئيسي فقط", "المكتبة مغلقة لشهر", "عبر السطح"],
    listeningAns: "المدخل الجانبي باتجاه الحديقة",
    listeningHint: "استمع لـ använd sidoingången mot parken.",
    extScript: "Svenska kommuner satsar nu på fjärrvärme och återvinning, vilket både sänker energikostnaderna och minskar koldioxidutsläppen markant.",
    extQ: "ما الفائدة المزدوجة لاستثمار البلديات في التدفئة المركزية وإعادة التدوير؟",
    extOpts: ["خفض تكاليف الطاقة وتقليل انبعاثات الكربون", "إلغاء الكهرباء نهائياً", "زيادة الازدحام المروري", "رفع استهلاك الفحم"],
    extAns: "خفض تكاليف الطاقة وتقليل انبعاثات الكربون",
    readingPara: "Genom att förena teori med praktik i gymnasieutbildningen får eleverna en djupare förståelse för arbetsmarknadens verkliga krav.",
    readingQ: "ما أثر دمج النظرية بالتطبيق وفق الفقرة؟",
    readingOpts: ["فهم أعمق لمتطلبات سوق العمل الحقيقية", "تقليل سنوات الدراسة إلى شهر", "إلغاء الامتحانات التحريرية", "الاستغناء عن المعلمين"],
    readingAns: "فهم أعمق لمتطلبات سوق العمل الحقيقية",
    writingModel: "Eftersom digitala verktyg sprids snabbt, spelar läraren fortfarande en avgörande roll; dessutom utvecklas elevernas kritiska tänkande bäst i samtal.",
  },
  {
    code: "pl",
    native: "Polski",
    arabicName: "البولندية",
    examBody: "Polski B1–C2",
    domains: ["الإعراب والهيئة الفعلية (Polski B1–C2)", "الاستماع الجامعي والإداري", "القراءة والكتابة الرسمية البولندية"],
    vocab: [
      { term: "ponieważ", reading: "po-nie-waż", arabic: "لأن / بما أن (رسمي)", collocation: "ponieważ termin minął", sentence: "Wykład został przełożony, ponieważ profesor wyjechał na konferencję.", sentenceAr: "تأجلت المحاضرة لأن الأستاذ سافر إلى مؤتمر.", tip: "تُسبق غالباً بفاصلة وتُفضَّل على bo في الامتحان التحريري." },
      { term: "jednakże", reading: "jed-nak-że", arabic: "ومع ذلك / غير أن", collocation: "warto jednakże zauważyć", sentence: "Projekt jest ambitny; wymaga jednakże znacznego nakładu pracy.", sentenceAr: "المشروع طموح؛ غير أنه يتطلب جهداً كبيراً.", tip: "أداة استدراك رفيعة لامتحان C1/C2 البولندي." },
      { term: "mimo że", reading: "mi-mo że", arabic: "على الرغم من أن", collocation: "mimo że padał deszcz", sentence: "Mimo że droga była długa, dotarliśmy na miejsce przed zmrokiem.", sentenceAr: "على الرغم من طول الطريق وصلنا قبل حلول الغسق.", tip: "عكس pomimo + Miejscownik/Dopełniacz الاسمية." },
      { term: "wpływać na", reading: "wpły-wać na", arabic: "يؤثر على (+ Biernik)", collocation: "wpływać na decyzję", sentence: "Jakość snu bezpośrednio wpływa na naszą koncentrację w pracy.", sentenceAr: "جودة النوم تؤثر مباشرة في تركيزنا بالعمل.", tip: "يحكم حرف الجر na حالة النصب (Biernik)." },
      { term: "uzasadnić", reading: "u-za-sad-nić", arabic: "يبرّر / يعلّل بالأدلة", collocation: "uzasadnić swoje stanowisko", sentence: "Kandydat musi jasno uzasadnić swój wybór podczas egzaminu ustnego.", sentenceAr: "يجب على المرشح تعليل اختياره بوضوح خلال الامتحان الشفوي.", tip: "مفتاح أسئلة المقال الجدلي (Rozprawka)." },
      { term: "skuteczny", reading: "sku-tecz-ny", arabic: "فعّال / ناجع", collocation: "skuteczna metoda nauki", sentence: "Regularne powtarzanie jest najskuteczniejszą metodą zapamiętywania słów.", sentenceAr: "المراجعة المنتظمة هي أنجع وسيلة لحفظ المفردات.", tip: "المقارنة بالصفات: skuteczniejszy / najskuteczniejszy." },
    ],
    grammar: [
      { category: "Przypadki (Dopełniacz po przeczeniu)", prompt: "اختر الإعراب الصحيح بعد النفي nie mam:", snippet: "Przepraszam, ale dzisiaj nie mam ___ na spotkanie.", options: ["czasu", "czas", "czasem", "czasie"], answer: "czasu", explanation: "الفعل المنفي nie mam يحوّل المفعول به من Biernik إلى Dopełniacz (czas -> czasu)." },
      { category: "Aspekt czasownika", prompt: "اختر الصيغة المكتملة (Dokonany) لإتمام الحدث أمس:", snippet: "Wczoraj wreszcie ___ cały artykuł naukowy.", options: ["przeczytałem", "czytałem", "czytać", "przeczytuję"], answer: "przeczytałem", explanation: "وجود wreszcie (أخيراً) وإتمام قراءة المقال كله يستدعي الفعل التام przeczytałem." },
    ],
    listeningScript: "Uwaga studenci: rejestracja na egzaminy certyfikatowe kończy się w piątek o godzinie piętnastej w sekretariacie wydziału.",
    listeningQ: "متى ينتهي التسجيل لامتحانات الشهادة؟",
    listeningOpts: ["الجمعة الساعة 15:00", "الاثنين صباحاً", "السبت ليلاً", "بعد شهر"],
    listeningAns: "الجمعة الساعة 15:00",
    listeningHint: "انتبه لـ w piątek o godzinie piętnastej.",
    extScript: "Eksperci podkreślają, że znajomość języka polskiego ułatwia nie tylko studia na politechnikach, lecz także szybki rozwój kariery w Europie Środkowej.",
    extQ: "ما الذي يسهّله إتقان البولندية وفق الخبراء؟",
    extOpts: ["الدراسة الجامعية والنمو المهني في وسط أوروبا", "تجنّب كل المهام المكتبية", "إلغاء الحاجة للمعرفة التقنية", "العمل دون عقود"],
    extAns: "الدراسة الجامعية والنمو المهني في وسط أوروبا",
    readingPara: "Współczesne miasta inwestują w zieleń miejską oraz cichy transport szynowy, ponieważ badania dowodzą ich korzystnego wpływu na zdrowie mieszkańców.",
    readingQ: "لماذا تستثمر المدن الحديثة في المساحات الخضراء والنقل الهادئ؟",
    readingOpts: ["لثبوت أثرها الإيجابي في صحة السكان", "لزيادة الضوضاء المرورية", "لتقليص الحدائق العامة", "لإغلاق محطات القطار"],
    readingAns: "لثبوت أثرها الإيجابي في صحة السكان",
    writingModel: "Mimo że gramatyka polska bywa wymagająca, regularne czytanie szybko wpływa na płynność wypowiedzi; ponadto pomaga lepiej uzasadnić własne argumenty.",
  },
  {
    code: "el",
    native: "Ελληνικά",
    arabicName: "اليونانية",
    examBody: "Ellinomatheia",
    domains: ["الصرف والحالات في اليونانية (Ellinomatheia)", "الاستماع والحوار الثقافي اليوناني", "القراءة والتعبير الرسمي (Γ1–Γ2)"],
    vocab: [
      { term: "ωστόσο", reading: "o-stó-so", arabic: "ومع ذلك / غير أنّ", collocation: "ωστόσο, πρέπει να", sentence: "Το πρόγραμμα ήταν απαιτητικό· ωστόσο, όλοι οι μαθητές πέτυχαν.", sentenceAr: "كان البرنامج متطلباً؛ ومع ذلك نجح جميع الطلبة.", tip: "رابط استدراك رفيع لامتحانات B2–Γ2 اليونانية." },
      { term: "επομένως", reading: "e-po-mé-nos", arabic: "وبالتالي / بناءً عليه", collocation: "επομένως, συμπεραίνουμε", sentence: "Τα δεδομένα είναι σαφή· επομένως, προχωρούμε στην εφαρμογή.", sentenceAr: "البيانات واضحة؛ وبالتالي نمضي قدماً في التنفيذ.", tip: "يستخدم لاستخلاص النتيجة المنطقية في المقال." },
      { term: "παρόλο που", reading: "pa-ró-lo pu", arabic: "على الرغم من أن", collocation: "παρόλο που έβρεχε", sentence: "Παρόλο που καθυστέρησε το τρένο, προλάβαμε την έναρξη.", sentenceAr: "على الرغم من تأخر القطار لحقنا بالافتتاح.", tip: "يليه فعل مصرف دون να، عكس παρά το ότι." },
      { term: "αποδεικνύω", reading: "a-po-dik-ný-o", arabic: "يُثبت / يبرهن", collocation: "αποδεικνύω με στοιχεία", sentence: "Η μελέτη αποδεικνύει τη σημασία της έγκαιρης διάγνωσης.", sentenceAr: "تثبت الدراسة أهمية التشخيص المبكر.", tip: "انتبه لصيغة الماضي: απέδειξα." },
      { term: "εξασφαλίζω", reading: "ek-sas-fa-lí-zo", arabic: "يضمن / يوفّر أماناً", collocation: "εξασφαλίζω πρόσβαση", sentence: "Οι υποτροφίες εξασφαλίζουν ίσες ευκαιρίες στην εκπαίδευση.", sentenceAr: "تضمن المنح تكافؤ الفرص في التعليم.", tip: "فعل محوري في موضوعات التعليم والمجتمع." },
      { term: "προϋπόθεση", reading: "pro-i-pó-the-si", arabic: "شرط مسبق", collocation: "απαραίτητη προϋπόθεση", sentence: "Η καλή γνώση της γλώσσας αποτελεί προϋπόθεση για την πιστοποίηση.", sentenceAr: "المعرفة الجيدة باللغة تشكل شرطاً مسبقاً للشهادة.", tip: "اسم مؤنث ينتهي بـ -η ويتصرف مثل πόλη." },
    ],
    grammar: [
      { category: "Ellinomatheia Υποτακτική", prompt: "اختر الصيغة التامة بعد να للتعبير عن هدف مستقبلي واحد:", snippet: "Θέλω να ___ το κείμενο προσεκτικά αύριο.", options: ["διαβάσω", "διαβάζω κάθε", "διάβασα χθες", "διαβασμένος"], answer: "διαβάσω", explanation: "الحدث المفرد المستقبلي يأخذ να + صيغة التمام (Απλή Υποτακτική: να διαβάσω)." },
      { category: "Γενική κτητική", prompt: "أكمل حالة الإضافة للمفرد المذكر:", snippet: "Το γραφείο ___ καθηγητή είναι στον δεύτερο όροφο.", options: ["του", "τον", "το", "τους"], answer: "του", explanation: "الإضافة للمفرد المذكر تأخذ أداة التعريف του." },
    ],
    listeningScript: "Ανακοίνωση: Η βιβλιοθήκη του πανεπιστημίου θα παραμείνει ανοιχτή έως τις δέκα το βράδυ καθ’ όλη τη διάρκεια των εξετάσεων.",
    listeningQ: "حتى أي ساعة ستبقى مكتبة الجامعة مفتوحة خلال الامتحانات؟",
    listeningOpts: ["حتى العاشرة مساءً", "حتى الثانية ظهراً", "مغلقة بالكامل", "تفتح في منتصف الليل فقط"],
    listeningAns: "حتى العاشرة مساءً",
    listeningHint: "انتبه للعبارة: έως τις δέκα το βράδυ.",
    extScript: "Η προστασία των ιστορικών μνημείων απαιτεί συνεχή συντήρηση και περιβαλλοντική ευαισθητοποίηση από τους πολίτες και τους επισκέπτες.",
    extQ: "ما الذي تتطلبه حماية المعالم التاريخية؟",
    extOpts: ["صيانة مستمرة ووعياً بيئياً من المواطنين والزوار", "إغلاق المتاحف أمام الجميع", "هدم المباني القديمة", "إهمال الترميم"],
    extAns: "صيانة مستمرة ووعياً بيئياً من المواطنين والزوار",
    readingPara: "Η σύγχρονη εκπαίδευση αξιοποιεί ψηφιακά μέσα, ωστόσο ο διάλογος στην τάξη παραμένει αναντικατάστατος για την κριτική σκέψη.",
    readingQ: "ما الذي يبقى غير قابل للاستبدال في التعليم الحديث؟",
    readingOpts: ["الحوار الصفي لتنمية التفكير النقدي", "إلغاء جميع المناهج", "الاعتماد على الحفظ فقط", "منع التقنية"],
    readingAns: "الحوار الصفي لتنمية التفكير النقدي",
    writingModel: "Παρόλο που οι ψηφιακές πλατφόρμες διευκολύνουν τη μάθηση, ο ζωντανός διάλογος αποτελεί απαραίτητη προϋπόθεση· επομένως, χρειάζεται ισορροπία.",
  },
  {
    code: "hi",
    native: "हिन्दी",
    arabicName: "الهندية",
    examBody: "KHS / Hindi B2–C2",
    domains: ["الهيكل الصرفي وحروف الجر ने/को (हिन्दी)", "الاستماع الإداري والثقافي الهندي", "القراءة الفصحى والكتابة (KHS)"],
    vocab: [
      { term: "हालांकि", reading: "hālāṅki", arabic: "على الرغم من أن", collocation: "हालांकि यह कठिन है", sentence: "हालांकि समय कम था, फिर भी हमने पूरा काम समय पर समाप्त किया।", sentenceAr: "على الرغم من قلة الوقت، أنهينا العمل كله في موعده.", tip: "تقترن في الشق الثاني مع फिर भी أو लेकिन." },
      { term: "परिणामस्वरूप", reading: "pariṇāmsvarūp", arabic: "ونتيجةً لذلك", collocation: "परिणामस्वरूप सुधार हुआ", sentence: "नई नीति लागू की गई, परिणामस्वरूप उत्पादन में स्पष्ट वृद्धि हुई।", sentenceAr: "طُبّقت السياسة الجديدة، ونتيجةً لذلك حدثت زيادة واضحة في الإنتاج.", tip: "أداة ربط عالية المستوى في تقارير الصحافة الهندية." },
      { term: "आवश्यक", reading: "āvaśyak", arabic: "ضروري / لا غنى عنه", collocation: "अत्यंत आवश्यक है", sentence: "नियमित अभ्यास भाषा में दक्षता पाने के लिए अत्यंत आवश्यक है।", sentenceAr: "التدريب المنتظم ضروري للغاية لبلوغ الكفاءة في اللغة.", tip: "صفة سنسكريتية متلازمة مع के लिए." },
      { term: "योगदान", reading: "yogdān", arabic: "مساهمة / إسهام فعّال", collocation: "महत्वपूर्ण योगदान देना", sentence: "युवा वैज्ञानिकों ने स्वच्छ ऊर्जा के क्षेत्र में महत्वपूर्ण योगदान दिया।", sentenceAr: "قدم العلماء الشباب مساهمة مهمة في مجال الطاقة النظيفة.", tip: "يتلازم مع الفعل देना ومع حرف الجر में." },
      { term: "दृष्टिकोण", reading: "dṛṣṭikoṇ", arabic: "وجهة نظر / منظور", collocation: "सकारात्मक दृष्टिकोण", sentence: "किसी भी समस्या को सुलझाने के लिए संतुलित दृष्टिकोण अपनाना चाहिए।", sentenceAr: "لحل أي مشكلة ينبغي تبني منظور متوازن.", tip: "مفتاح أسئلة تحليل الآراء في القراءة المتقدمة." },
      { term: "सफलतापूर्वक", reading: "saphaltāpūrvak", arabic: "بنجاح تام", collocation: "सफलतापूर्वक पूरा करना", sentence: "सभी प्रतिभागियों ने प्रशिक्षण कार्यक्रम सफलतापूर्वक पूरा किया।", sentenceAr: "أتمّ جميع المشاركين البرنامج التدريبي بنجاح.", tip: "اللاحقة -पूर्वक تحول الاسم إلى حال (بـ ...)." },
    ],
    grammar: [
      { category: "Ergative (ने का प्रयोग)", prompt: "اختر الحرف الصحيح للفاعل في الماضي التام المتعدي:", snippet: "छात्र ___ कल एक सुंदर निबंध लिखा।", options: ["ने", "से", "में", "पर"], answer: "ने", explanation: "الفعل المتعدي लिखना في الماضي التام يفرض ने بعد الفاعل (छात्र ने लिखा)." },
      { category: "लिंग और वचन", prompt: "اختر صيغة الصفة المطابقة للاسم المؤنث किताब:", snippet: "यह ___ किताब मुझे बहुत पसंद आई।", options: ["नई", "नया", "नए", "नयों"], answer: "नई", explanation: "किताब اسم مؤنث في الهندية لذا تأخذ الصفة المؤنثة नई." },
    ],
    listeningScript: "ध्यान दें, कल सुबह नौ बजे मुख्य सभागार में अंतर्राष्ट्रीय हिंदी संगोष्ठी का आयोजन किया जाएगा।",
    listeningQ: "متى وأين ستُعقد الندوة الدولية للهندية؟",
    listeningOpts: ["غداً الساعة 9 صباحاً في القاعة الرئيسية", "مساء الجمعة في المكتبة", "بعد أسبوعين عبر البريد", "أُلغي الموعد"],
    listeningAns: "غداً الساعة 9 صباحاً في القاعة الرئيسية",
    listeningHint: "انتبه لـ कल सुबह नौ बजे मुख्य सभागार में.",
    extScript: "प्रोफ़ेसर ने कहा कि किसी भी भाषा में उच्च अंक प्राप्त करने के लिए केवल व्याकरण रटना काफी नहीं है, बल्कि दैनिक श्रवण और पठन भी समान रूप से ज़रूरी हैं।",
    extQ: "ما نصيحة الأستاذ لتحقيق أعلى الدرجات؟",
    extOpts: ["عدم الاكتفاء بحفظ القواعد، بل الجمع مع الاستماع والقراءة اليومية", "حفظ القواميس دون قراءة", "ترك التحدث تماماً", "الاعتماد على الترجمة الآلية"],
    extAns: "عدم الاكتفاء بحفظ القواعد، بل الجمع مع الاستماع والقراءة اليومية",
    readingPara: "डिजिटल पुस्तकालयों के विस्तार से दूरदराज़ के विद्यार्थियों को भी शोध पत्रों और प्रामाणिक सामग्री तक सरल पहुँच मिल गई है।",
    readingQ: "ما الذي أتاحه توسّع المكتبات الرقمية للطلبة في المناطق النائية؟",
    readingOpts: ["الوصول السهل إلى الأبحاث والمواد الموثوقة", "تقليص عدد المدارس", "حذف الكتب العلمية", "زيادة كلفة السفر"],
    readingAns: "الوصول السهل إلى الأبحاث والمواد الموثوقة",
    writingModel: "हालांकि तकनीकी साधन बहुत मददगार हैं, फिर भी नियमित पठन अत्यंत आवश्यक है; परिणामस्वरूप छात्र भाषा में उच्च दक्षता प्राप्त करते हैं।",
  },
  {
    code: "ur",
    native: "اردو",
    arabicName: "الأردية",
    examBody: "NCPUL / Urdu Proficiency",
    domains: ["الإضافة والتذكير والتأنيث في الأردية", "الاستماع الفصيح والحوارات الثقافية", "القراءة والإنشاء الأدبي (NCPUL)"],
    vocab: [
      { term: "تاہم", reading: "tāham", arabic: "ومع ذلك / بيد أن", collocation: "تاہم یہ ضروری ہے", sentence: "سفر طویل تھا، تاہم تمام مسافر خیریت سے منزل پر پہنچ گئے۔", sentenceAr: "كان السفر طويلاً، ومع ذلك وصل جميع المسافرين بسلام إلى الوجهة.", tip: "رابط استدراك رصين يتكرر في مقالات الصحافة الأردية." },
      { term: "لہٰذا", reading: "lihāzā", arabic: "ولذلك / بناءً عليه", collocation: "لہٰذا ضروری ہے کہ", sentence: "وقت محدود ہے، لہٰذا ہمیں سب سے اہم کام پہلے مکمل کرنا چاہیے۔", sentenceAr: "الوقت محدود، ولذلك يجب أن ننجز العمل الأهم أولاً.", tip: "أداة تعليل واستنتاج قياسية في الامتحانات التحريرية." },
      { term: "باوجود", reading: "bā-wujūd", arabic: "برغم / على الرغم من", collocation: "مشکلات کے باوجود", sentence: "موسم کی خرابی کے باوجود تقریب مقررہ وقت پر شروع ہوئی۔", sentenceAr: "برغم سوء الطقس بدأت الفعالية في وقتها المحدد.", tip: "يسبقها دائماً حرف الإضافة کے." },
      { term: "اہمیت", reading: "ahmiyyat", arabic: "الأهمية البالغة", collocation: "اہمیت کا حامل", sentence: "تعلیمی تحقیق میں بنیادی مصادر کا مطالعہ غیر معمولی اہمیت رکھتا ہے۔", sentenceAr: "تحظى دراسة المصادر الأولية بأهمية استثنائية في البحث العلمي.", tip: "اسم مؤنث يتلازم مع رکھنا أو دینا." },
      { term: "تجربہ", reading: "tajriba", arabic: "تجربة / خبرة عملية", collocation: "عملی تجربہ حاصل کرنا", sentence: "اس منصوبے سے طلبہ کو ٹیم ورک کا قیمتی تجربہ حاصل ہوا۔", sentenceAr: "اكتسب الطلبة من هذا المشروع خبرة قيّمة في العمل الجماعي.", tip: "انتبه لتذكير كلمة تجربہ في الأردية." },
      { term: "کامیابی", reading: "kāmyābī", arabic: "النجاح والتوفيق", collocation: "نمایاں کامیابی", sentence: "مسلسل محنت اور منظم تیاری ہی نمایاں کامیابی کی ضمانت ہے۔", sentenceAr: "الاجتهاد المستمر والإعداد المنظم هما ضمان النجاح البارز.", tip: "الجمع والتركيب مع حاصل کرنا." },
    ],
    grammar: [
      { category: "حروف الإضافة (کا / کی / کے)", prompt: "اختر أداة الإضافة المطابقة للاسم المؤنث کتاب:", snippet: "یہ اردو ادب ___ بہترین کتاب ہے۔", options: ["کی", "کا", "کے", "کو"], answer: "کی", explanation: "المضاف إليه المؤنث المفرد (کتاب) يفرض استخدام «کی»." },
      { category: "نے کا استعمال", prompt: "أكمل الجملة الصحيحة مع الفعل المتعدي لکھا:", snippet: "طالب علم ___ مضمون نہایت خوبصورتی سے لکھا۔", options: ["نے", "کا", "میں", "پر"], answer: "نے", explanation: "الفاعل في الماضي التام المتعدي يتبعه «نے» وجوباً." },
    ],
    listeningScript: "اطلاع عام: جامعہ کی مرکزی لائبریری امتحان کے دنوں میں رات نو بجے تک کھلی رہے گی۔",
    listeningQ: "حتى متى ستبقى المكتبة المركزية مفتوحة خلال أيام الامتحان؟",
    listeningOpts: ["الساعة التاسعة ليلاً", "الثانية ظهراً", "مغلقة تماماً", "العاشرة صباحاً فقط"],
    listeningAns: "الساعة التاسعة ليلاً",
    listeningHint: "انتبه للعبارة: رات نو بجے تک.",
    extScript: "ماہرینِ تعلیم کے مطابق مادری زبان کے ساتھ غیر ملکی زبانوں پر عبور طلبہ کے فکری افق کو وسیع کرتا ہے اور عالمی مواقع فراہم کرتا ہے۔",
    extQ: "ما أثر إتقان اللغات الأجنبية وفق خبراء التعليم؟",
    extOpts: ["توسيع الأفق الفكري وتوفير فرص عالمية", "إضعاف الذاكرة", "منع العمل الأكاديمي", "إلغاء القراءة"],
    extAns: "توسيع الأفق الفكري وتوفير فرص عالمية",
    readingPara: "ڈیجیٹل تعلیمی وسائل کی بدولت اب دور دراز علاقوں کے طلبہ بھی معیاری کتب اور لیکچرز سے بآسانی استفادہ کر سکتے ہیں۔",
    readingQ: "ما الفائدة المباشرة للمصادر التعليمية الرقمية وفق الفقرة؟",
    readingOpts: ["استفادة طلبة المناطق البعيدة من الكتب والمحاضرات بسهولة", "إلغاء المدارس", "صعوبة الوصول للمعلومة", "زيادة تكاليف السفر"],
    readingAns: "استفادة طلبة المناطق البعيدة من الكتب والمحاضرات بسهولة",
    writingModel: "مشکلات کے باوجود مسلسل محنت کامیابی کی ضمانت ہے، لہٰذا طلبہ کو چاہیے کہ وہ روزانہ مطالعہ اور تحریر کی مشق کریں۔",
  },
  {
    code: "id",
    native: "Bahasa Indonesia",
    arabicName: "الإندونيسية",
    examBody: "UKBI",
    domains: ["السوابق الفعلية me-/di- والتفريق الرسمي (UKBI)", "الاستماع الإداري والإخباري الإندونيسي", "القراءة والكتابة التحليلية (UKBI)"],
    vocab: [
      { term: "meskipun", reading: "mes-ki-pun", arabic: "على الرغم من أن", collocation: "meskipun demikian", sentence: "Meskipun jadwalnya padat, ia selalu menyelesaikan tugas tepat waktu.", sentenceAr: "على الرغم من ازدحام جدوله، ينجز المهام دائماً في موعدها.", tip: "أقوى أداة تنازل رسمية في اختبار UKBI الإندونيسي." },
      { term: "oleh karena itu", reading: "o-leh ka-re-na i-tu", arabic: "ولذلك / بناءً على ذلك", collocation: "oleh karena itu perlu", sentence: "Data lapangan belum lengkap; oleh karena itu, survei tambahan diperlukan.", sentenceAr: "البيانات الميدانية غير مكتملة بعد؛ ولذلك يلزم مسح إضافي.", tip: "يُفضل استخدامها في بداية الجملة الاستنتاجية بدلاً من jadi العامية." },
      { term: "berkontribusi", reading: "ber-kon-tri-bu-si", arabic: "يُسهم في", collocation: "berkontribusi terhadap pertumbuhan", sentence: "Energi terbarukan berkontribusi besar terhadap penurunan emisi karbon.", sentenceAr: "تسهم الطاقة المتجددة بشكل كبير في خفض انبعاثات الكربون.", tip: "تتلازم مع حرف الجر terhadap أو pada." },
      { term: "signifikan", reading: "sig-ni-fi-kan", arabic: "ذو دلالة كبيرة / ملحوظ", collocation: "peningkatan yang signifikan", sentence: "Setelah pelatihan intensif, terjadi peningkatan skor yang signifikan.", sentenceAr: "بعد التدريب المكثف طرأ تحسن ملحوظ في الدرجة.", tip: "تتبع الاسم بعد رابط yang في الوصف الرسمي." },
      { term: "memperhatikan", reading: "mem-per-ha-ti-kan", arabic: "يُولي اهتماماً لـ / يراعي", collocation: "memperhatikan aspek kualitas", sentence: "Peneliti wajib memperhatikan ketepatan sumber sebelum menyusun laporan.", sentenceAr: "يجب على الباحث مراعاة دقة المصادر قبل إعداد التقرير.", tip: "لاحظ إبقاء حرف p مضافاً بعد mem-per-." },
      { term: "berkelanjutan", reading: "ber-ke-lan-ju-tan", arabic: "مستدام", collocation: "pembangunan berkelanjutan", sentence: "Kota modern menuntut perencanaan transportasi yang berkelanjutan.", sentenceAr: "تتطلب المدن الحديثة تخطيطاً مستداماً للنقل.", tip: "صفة مركبة رئيسية في نصوص البيئة والاقتصاد لـ UKBI." },
    ],
    grammar: [
      { category: "UKBI Imbuhan me- vs di-", prompt: "اختر صيغة المبني للمجهول (Pasif) الصحيحة في UKBI:", snippet: "Laporan tahunan itu telah ___ oleh panitia kemarin.", options: ["diselesaikan", "menyelesaikan", "terselesaikan akan", "penyelesaian"], answer: "diselesaikan", explanation: "وجود الفاعل المسبوق بـ oleh يتطلب الفعل المبني للمجهول di-...-kan (diselesaikan)." },
      { category: "Preposisi di vs ke", prompt: "اختر حرف الجر السليم للمكان الثابت:", snippet: "Konferensi internasional berlangsung ___ Jakarta minggu depan.", options: ["di", "ke", "dari", "pada ke"], answer: "di", explanation: "الأماكن الثابتة تأخذ حرف الجر المنفصل di (بمسافة قبل الاسم)." },
    ],
    listeningScript: "Perhatian para peserta ujian, pendaftaran ulang dibuka mulai pukul delapan pagi di aula utama lantai dua.",
    listeningQ: "أين ومتى يبدأ إعادة تسجيل المتقدمين للامتحان؟",
    listeningOpts: ["الساعة 8 صباحاً في القاعة الرئيسية بالطابق الثاني", "الساعة 5 مساءً في المكتبة", "في ساحة السيارات", "أُغلق التسجيل"],
    listeningAns: "الساعة 8 صباحاً في القاعة الرئيسية بالطابق الثاني",
    listeningHint: "استمع لـ pukul delapan pagi di aula utama lantai dua.",
    extScript: "Para pakar menjelaskan bahwa literasi digital sangat penting agar masyarakat mampu menyaring informasi yang valid di tengah arus berita cepat.",
    extQ: "لماذا تعد الثقافة الرقمية ضرورية وفق الخبراء؟",
    extOpts: ["لتمكين المجتمع من فرز المعلومات الموثوقة", "لزيادة الشائعات", "لإلغاء القراءة كلياً", "لمنع استخدام الإنترنت"],
    extAns: "لتمكين المجتمع من فرز المعلومات الموثوقة",
    readingPara: "Pengembangan transportasi umum berbasis listrik terbukti mampu menekan polusi udara perkotaan sekaligus meningkatkan efisiensi mobilitas warga.",
    readingQ: "ما الفائدتان اللتان يحققهما النقل العام الكهربائي حسب الفقرة؟",
    readingOpts: ["تقليل تلوث الهواء ورفع كفاءة تنقّل السكان", "زيادة الضجيج والازدحام", "إلغاء خطوط الحافلات", "رفع أسعار الوقود"],
    readingAns: "تقليل تلوث الهواء ورفع كفاءة تنقّل السكان",
    writingModel: "Meskipun tantangan kota besar cukup kompleks, pengembangan transportasi berkelanjutan sangat penting; oleh karena itu, pemerintah perlu memperhatikan kualitas layanan.",
  },
  {
    code: "vi",
    native: "Tiếng Việt",
    arabicName: "الفيتنامية",
    examBody: "VSTEP / NLTV",
    domains: ["النغمات الست وأدوات الزمن đã/đang/sẽ (NLTV)", "الاستماع والحوار الفيتنامي", "القراءة والإنشاء الرسمي (NLTV C1)"],
    vocab: [
      { term: "tuy nhiên", reading: "tuy nhiên", arabic: "غير أن / ومع ذلك", collocation: "tuy nhiên, cần lưu ý", sentence: "Kế hoạch này rất khả thi; tuy nhiên, chúng ta cần thêm thời gian chuẩn bị.", sentenceAr: "هذه الخطة قابلة للتنفيذ جداً؛ غير أننا بحاجة إلى وقت إضافي للتحضير.", tip: "أداة استدراك رسمية تتصدر الجملة الثانية." },
      { term: "do đó", reading: "do đó", arabic: "ولهذا السبب / بناءً عليه", collocation: "do đó, việc học", sentence: "Thị trường thay đổi nhanh chóng; do đó, doanh nghiệp phải liên tục đổi mới.", sentenceAr: "يتغير السوق بسرعة؛ ولذلك يجب على الشركات الابتكار باستمرار.", tip: "من أعلى روابط النتيجة شيوعاً في اختبارات NLTV." },
      { term: "mặc dù", reading: "mặc dù", arabic: "على الرغم من أن", collocation: "mặc dù gặp khó khăn", sentence: "Mặc dù thời tiết không thuận lợi, buổi hội thảo vẫn diễn ra thành công.", sentenceAr: "على الرغم من عدم ملاءمة الطقس، عُقدت الندوة بنجاح.", tip: "تقترن غالباً مع nhưng أو vẫn." },
      { term: "hiệu quả", reading: "hiệu quả", arabic: "فعّال / كفاءة", collocation: "nâng cao hiệu quả", sentence: "Phương pháp học chủ động giúp nâng cao hiệu quả ghi nhớ từ vựng.", sentenceAr: "تساعد طريقة التعلم النشط على رفع كفاءة تذكّر المفردات.", tip: "انتبه للنغمتين الثقيلتين (nặng + hỏi) في الكلمة." },
      { term: "phát triển", reading: "phát triển", arabic: "ينمو / يطوّر", collocation: "phát triển bền vững", sentence: "Giáo dục đóng vai trò then chốt trong sự phát triển bền vững của xã hội.", sentenceAr: "يؤدي التعليم دوراً محورياً في التنمية المستدامة للمجتمع.", tip: "صيغة أساسية في موضوعات المجتمع والاقتصاد." },
      { term: "quan trọng", reading: "quan trọng", arabic: "مهم / جوهري", collocation: "đóng vai trò quan trọng", sentence: "Kỹ năng nghe hiểu đóng vai trò vô cùng quan trọng trong giao tiếp.", sentenceAr: "تؤدي مهارة الاستماع دوراً بالغ الأهمية في التواصل.", tip: "المتلازمة الذهبية: đóng vai trò quan trọng." },
    ],
    grammar: [
      { category: "NLTV Thời gian (đã / đang / sẽ)", prompt: "اختر أداة الزمن الدالة على المستقبل:", snippet: "Ngày mai đoàn đại biểu ___ đến Hà Nội lúc tám giờ.", options: ["sẽ", "đã", "vừa mới", "đang"], answer: "sẽ", explanation: "الظرف Ngày mai (غداً) يستوجب أداة المستقبل sẽ." },
      { category: "Loại từ (Classifiers)", prompt: "اختر أداة التصنيف الصحيحة للكتب:", snippet: "Trên bàn có ba ___ sách tiếng Việt mới.", options: ["quyển", "con", "chiếc", "cái"], answer: "quyển", explanation: "الكتب والمجلات تأخذ أداة التصنيف quyển أو cuốn." },
    ],
    listeningScript: "Xin thông báo: thư viện trường sẽ mở cửa đến chín giờ tối trong suốt tuần thi học kỳ.",
    listeningQ: "حتى متى تفتح مكتبة الجامعة خلال أسبوع الامتحانات؟",
    listeningOpts: ["التاسعة مساءً (chín giờ tối)", "الرابعة عصراً", "مغلقة يومياً", "الواحدة ظهراً"],
    listeningAns: "التاسعة مساءً (chín giờ tối)",
    listeningHint: "انتبه لعبارة đến chín giờ tối.",
    extScript: "Các chuyên gia giáo dục nhấn mạnh rằng đọc sách mỗi ngày không chỉ mở rộng vốn từ mà còn rèn luyện tư duy phản biện cho sinh viên.",
    extQ: "ما الفائدة المزدوجة للقراءة اليومية وفق الخبراء؟",
    extOpts: ["توسيع الحصيلة اللغوية وتنمية التفكير النقدي", "تقليل سرعة الفهم", "إهمال الاستماع", "تضييع وقت الدراسة"],
    extAns: "توسيع الحصيلة اللغوية وتنمية التفكير النقدي",
    readingPara: "Việc ứng dụng công nghệ xanh trong giao thông đô thị đang góp phần giảm ô nhiễm không khí và cải thiện chất lượng sống của người dân.",
    readingQ: "كيف تسهم التقنية الخضراء في النقل الحضري؟",
    readingOpts: ["تقلل تلوث الهواء وتحسّن جودة الحياة", "ترفع تكاليف الوقود", "تزيد الازدحام فقط", "تمنع التنقل"],
    readingAns: "تقلل تلوث الهواء وتحسّن جودة الحياة",
    writingModel: "Mặc dù việc học thanh điệu đòi hỏi sự kiên trì, phương pháp luyện nghe đều đặn mang lại hiệu quả cao; do đó, người học cần duy trì thói quen mỗi ngày.",
  },
  {
    code: "th",
    native: "ไทย",
    arabicName: "التايلاندية",
    examBody: "CU-TFL",
    domains: ["النغمات الخمس وأدوات التصنيف (CU-TFL)", "الاستماع الرسمي والأخبار التايلاندية", "القراءة والكتابة الأكاديمية (CU-TFL)"],
    vocab: [
      { term: "อย่างไรก็ตาม", reading: "yàang-rai-gôr-dtaam", arabic: "ومع ذلك / على أي حال", collocation: "อย่างไรก็ตาม ควรพิจารณา", sentence: "โครงการนี้มีค่าใช้จ่ายสูง อย่างไรก็ตาม ผลลัพธ์ในระยะยาวคุ้มค่ามาก", sentenceAr: "هذا المشروع مرتفع التكلفة، ومع ذلك فإن نتائجه طويلة الأمد مجدية جداً.", tip: "أهم رابط استدراك رسمي في امتحان CU-TFL التايلاندي." },
      { term: "ดังนั้น", reading: "dang-nán", arabic: "ولذلك / بناءً عليه", collocation: "ดังนั้น จึงควร", sentence: "ข้อมูลยังไม่ครบถ้วน ดังนั้น เราจึงต้องตรวจสอบเพิ่มเติม", sentenceAr: "البيانات غير مكتملة بعد، ولذلك يجب علينا التحقق الإضافي.", tip: "تقترن غالباً مع จึง قبل الفعل." },
      { term: "แม้ว่า", reading: "máe-wâa", arabic: "على الرغم من أن", collocation: "แม้ว่าฝนจะตก", sentence: "แม้ว่าอากาศจะร้อนมาก แต่ทุกคนก็ยังตั้งใจทำงาน", sentenceAr: "على الرغم من شدة الحر، لا يزال الجميع مجتهدين في العمل.", tip: "تتبعها عادةً كلمة แต่ في الشق الثاني." },
      { term: "ประสิทธิภาพ", reading: "bprà-sìt-thí-phâap", arabic: "الكفاءة والفاعلية", collocation: "เพิ่มประสิทธิภาพการทำงาน", sentence: "การจัดลำดับความสำคัญช่วยเพิ่มประสิทธิภาพในการทำงานอย่างชัดเจน", sentenceAr: "يساعد ترتيب الأولويات في رفع كفاءة العمل بوضوح.", tip: "تُقرأ th-ph بدقة في النصوص الإدارية." },
      { term: "พัฒนา", reading: "phát-thá-naa", arabic: "يطوّر / ينمّي", collocation: "พัฒนาอย่างยั่งยืน", sentence: "การอ่านทุกวันช่วยพัฒนาทักษะการเขียนได้เป็นอย่างดี", sentenceAr: "تساعد القراءة اليومية على تطوير مهارة الكتابة جيداً.", tip: "لاحظ نطق المقاطع الوسطى thá." },
      { term: "สำคัญ", reading: "sǎm-khan", arabic: "مهم / جوهري", collocation: "บทบาทสำคัญ", sentence: "การฟังอย่างตั้งใจเป็นพื้นฐานสำคัญของการสื่อสาร", sentenceAr: "الاستماع المركز أساس مهم للتواصل.", tip: "صفة سابقة بالاسم لا تحتاج فعلاً مساعداً." },
    ],
    grammar: [
      { category: "CU-TFL ลักษณนาม (Classifiers)", prompt: "اختر أداة التصنيف الصحيحة للكتب (หนังสือ):", snippet: "ฉันซื้อหนังสือภาษาไทยสอง ___", options: ["เล่ม", "ตัว", "ใบ", "คัน"], answer: "เล่ม", explanation: "الكتب والدفاتر في التايلاندية تأخذ أداة التصنيف เล่ม." },
      { category: "กาลเวลา (จะ / กำลัง / แล้ว)", prompt: "اختر كلمة الدلالة على الفعل الماضي المنتهي:", snippet: "นักเรียนส่งรายงานเสร็จ ___ เมื่อวานนี้", options: ["แล้ว", "กำลัง", "จะ", "ยังไม่"], answer: "แล้ว", explanation: "عند وجود เมื่อวานนี้ (أمس) لإتمام المهمة تُستخدم แล้ว." },
    ],
    listeningScript: "ประกาศสำคัญ ห้องสมุดกลางจะเปิดให้บริการจนถึงเวลาสามทุ่มตลอดสัปดาห์สอบ",
    listeningQ: "إلى أي ساعة ستبقى المكتبة مفتوحة خلال أسبوع الامتحانات؟",
    listeningOpts: ["التاسعة ليلاً (สามทุ่ม)", "الظهيرة", "مغلقة تماماً", "الخامسة فجراً"],
    listeningAns: "التاسعة ليلاً (สามทุ่ม)",
    listeningHint: "ในระบบเวลา 6 ساعات التايلاندي تعني สามทุ่ม الساعة 21:00.",
    extScript: "นักวิจัยระบุว่าการใช้ระบบขนส่งสาธารณะพลังงานสะอาดช่วยลดมลพิษทางอากาศและประหยัดเวลาในการเดินทางได้อย่างมีประสิทธิภาพ",
    extQ: "ما فائدة النقل العام النظيف وفق الباحثين؟",
    extOpts: ["خفض تلوث الهواء وتوفير وقت التنقل بكفاءة", "زيادة الزحام", "إلغاء الحافلات", "رفع التلوث"],
    extAns: "خفض تلوث الهواء وتوفير وقت التنقل بكفاءة",
    readingPara: "การเรียนรู้ภาษาต่างประเทศอย่างสม่ำเสมอไม่เพียงช่วยเปิดโลกทัศน์ทางวัฒนธรรม แต่ยังเพิ่มโอกาสในการทำงานระดับนานาชาติอีกด้วย",
    readingQ: "ما الفائدة المزدوجة لتعلّم اللغات الأجنبية بانتظام؟",
    readingOpts: ["توسيع الأفق الثقافي وزيادة فرص العمل الدولية", "صعوبة القراءة", "تقليل التواصل", "الانعزال المهني"],
    readingAns: "توسيع الأفق الثقافي وزيادة فرص العمل الدولية",
    writingModel: "แม้ว่าการฝึกวรรณยุกต์จะไม่ง่าย แต่การฟังทุกวันช่วยพัฒนาทักษะได้อย่างรวดเร็ว ดังนั้นผู้เรียนจึงควรฝึกฝนอย่างสม่ำเสมอ",
  },
  {
    code: "sw",
    native: "Kiswahili",
    arabicName: "السواحيلية",
    examBody: "BAKITA",
    domains: ["طبقات الأسماء في السواحيلية (Ngeli M-/Wa- / Ki-/Vi-)", "الاستماع والحوار الاجتماعي السواحيلي", "القراءة والكتابة الرسمية (BAKITA)"],
    vocab: [
      { term: "hata hivyo", reading: "ha-ta hi-vyo", arabic: "ومع ذلك / بيد أن", collocation: "hata hivyo, ni muhimu", sentence: "Safari ilikuwa ndefu; hata hivyo, tulifika kwa wakati uliopangwa.", sentenceAr: "كانت الرحلة طويلة؛ ومع ذلك وصلنا في الوقت المقرر.", tip: "أهم رابط استدراك في كتابات BAKITA الرسمية." },
      { term: "kwa hiyo", reading: "kwa hi-yo", arabic: "ولذلك / بناءً عليه", collocation: "kwa hiyo tunapendekeza", sentence: "Muda ni mchache; kwa hiyo, tuanze mkutano sasa hivi.", sentenceAr: "الوقت ضيق؛ ولذلك لنبدأ الاجتماع الآن.", tip: "يستخدم للربط السببي المباشر في الخطاب." },
      { term: "ingawa", reading: "i-nga-wa", arabic: "على الرغم من أن", collocation: "ingawa kulinyesha", sentence: "Ingawa mvua ilinyesha sana, wanafunzi wote walihudhuria darasa.", sentenceAr: "رغم هطول المطر بغزارة، حضر جميع الطلبة الدرس.", tip: "أداة تنازل تتصدر الجملة الأولى." },
      { term: "mafanikio", reading: "ma-fa-ni-ki-o", arabic: "النجاح / الإنجاز", collocation: "kupata mafanikio makubwa", sentence: "Bidii na nidhamu ni msingi wa mafanikio katika mitihani.", sentenceAr: "الاجتهاد والانضباط هما أساس النجاح في الامتحانات.", tip: "ينتمي لطبقة Ma- (الصفة تأخذ ma-)." },
      { term: "maendeleo", reading: "ma-en-de-le-o", arabic: "التقدّم / التنمية", collocation: "maendeleo endelevu", sentence: "Elimu bora huchochea maendeleo ya jamii nzima.", sentenceAr: "التعليم الجيد يحفّز تقدّم المجتمع بأسره.", tip: "اسم جمع دائم في طبقة ma-." },
      { term: "kujifunza", reading: "ku-ji-fun-za", arabic: "يتعلّم", collocation: "kujifunza kwa bidii", sentence: "Kujifunza lugha mpya hufungua milango ya ushirikiano wa kimataifa.", sentenceAr: "تعلّم لغة جديدة يفتح أبواب التعاون الدولي.", tip: "انتبه للمقطع الانعكاسي -ji- في الفعل." },
    ],
    grammar: [
      { category: "Ngeli za Majina (M-/Wa-)", prompt: "اختر السابقة الصحيحة للفعل مع الفاعل الجمع Wanafunzi:", snippet: "Wanafunzi wote ___ Kiswahili darasani sasa.", options: ["wanasoma", "anasoma", "kinasoma", "vinasoma"], answer: "wanasoma", explanation: "الجمع العاقل Wanafunzi (طبقة Wa-) يأخذ سابقة الفاعل wa-." },
      { category: "Ngeli ya Ki-/Vi-", prompt: "اختر مطابقة الصفة لـ Vitabu (جمع كتاب):", snippet: "Nimenunua vitabu ___ vya sarufi.", options: ["vipya", "kipya", "wapya", "mipya"], answer: "vipya", explanation: "الجمع vitabu (طبقة Vi-) يأخذ سابقة الصفة vi-." },
    ],
    listeningScript: "Tangazo muhimu: maktaba ya chuo itakuwa wazi hadi saa tatu usiku wakati wa wiki ya mitihani.",
    listeningQ: "إلى متى ستبقى مكتبة الجامعة مفتوحة خلال أسبوع الامتحانات؟",
    listeningOpts: ["الساعة التاسعة ليلاً (saa tatu usiku)", "الساعة الثالثة عصراً", "مغلقة تماماً", "الصباح الباكر فقط"],
    listeningAns: "الساعة التاسعة ليلاً (saa tatu usiku)",
    listeningHint: "في التوقيت السواحيلي saa tatu usiku تعادل الساعة 9 مساءً (21:00).",
    extScript: "Wataalamu wanasema usafiri wa umma unaotumia nishati safi hupunguza uchafuzi wa hewa na kuboresha afya ya wakazi wa mijini.",
    extQ: "ما أثر النقل العام النظيف وفق الخبراء؟",
    extOpts: ["يقلل تلوث الهواء ويحسّن صحة سكان المدن", "يزيد التلوث", "يلغي المدارس", "يرفع الأسعار بلا فائدة"],
    extAns: "يقلل تلوث الهواء ويحسّن صحة سكان المدن",
    readingPara: "Matumizi ya maktaba za kidijitali yanawawezesha wanafunzi wa vijijini kupata vitabu na tafiti za kisasa kwa urahisi mkubwa.",
    readingQ: "ما الفائدة الرئيسية للمكتبات الرقمية لطلبة الأرياف؟",
    readingOpts: ["الوصول بسهولة إلى الكتب والأبحاث الحديثة", "إغلاق الجامعات", "منع القراءة", "زيادة كلفة السفر"],
    readingAns: "الوصول بسهولة إلى الكتب والأبحاث الحديثة",
    writingModel: "Ingawa mitihani inahitaji maandalizi ya kina, kujifunza kila siku huleta mafanikio; kwa hiyo, ni muhimu kusoma na kusikiliza kwa bidii.",
  },
  {
    code: "bn",
    native: "বাংলা",
    arabicName: "البنغالية",
    examBody: "Bangla Academy",
    domains: ["الصرف والروابط البنغالية (Bangla Academy)", "الاستماع والحوار الثقافي البنغالي", "القراءة والكتابة الرسمية البنغالية"],
    vocab: [
      { term: "তবে", reading: "tôbe", arabic: "إلا أنّ / غير أن", collocation: "তবে মনে রাখা দরকার", sentence: "কাজটি কঠিন ছিল; তবে সবার চেষ্টায় তা সময়মতো শেষ হয়েছে।", sentenceAr: "كان العمل صعباً؛ غير أنه انتهى في وقته بجهود الجميع.", tip: "أهم رابط استدراك في النثر البنغالي الفصيح." },
      { term: "অতএব", reading: "ôtoeb", arabic: "ولذلك / إذن", collocation: "অতএব বলা যায়", sentence: "সময়ের মূল্য অপরিসীম; অতএব প্রতিদিন নিয়মিত অনুশীলন করা উচিত।", sentenceAr: "قيمة الوقت عظيمة؛ ولذلك ينبغي التدرب بانتظام يومياً.", tip: "رابط استنتاج أكاديمي في كتابة المقال." },
      { term: "যদিও", reading: "jodio", arabic: "على الرغم من أن", collocation: "যদিও বৃষ্টি হচ্ছিল", sentence: "যদিও আবহাওয়া খারাপ ছিল, তবুও অনুষ্ঠানটি সুন্দরভাবে সম্পন্ন হয়েছে।", sentenceAr: "على الرغم من سوء الطقس، أُقيمت الفعالية بنجاح جميل.", tip: "تقترن مع তবুও أو তথাপি." },
      { term: "গুরুত্বপূর্ণ", reading: "guruttopurno", arabic: "مهم / ذو وزن", collocation: "গুরুত্বপূর্ণ ভূমিকা", sentence: "গবেষণায় নির্ভরযোগ্য উৎস যাচাই করা অত্যন্ত গুরুত্বপূর্ণ।", sentenceAr: "التحقق من المصادر الموثوقة أمر بالغ الأهمية في البحث.", tip: "صفة سنسكريتية فصيحة في بنغالية الامتحانات." },
      { term: "উন্নতি", reading: "unnoti", arabic: "التقدّم والتحسن", collocation: "দ্রুত উন্নতি করা", sentence: "নিয়মিত শ্রবণ অনুশীলনে ভাষার দক্ষতায় দ্রুত উন্নতি হয়।", sentenceAr: "بالتدرب المنتظم على الاستماع يتحقق تقدم سريع في اللغة.", tip: "الاسم الدال على التطور المستمر." },
      { term: "সাফল্য", reading: "saphollo", arabic: "النجاح", collocation: "সাফল্য অর্জন করা", sentence: "পরিকল্পিত প্রস্তুতি ও ধৈর্যই পরীক্ষায় সাফল্যের চাবিকাঠি।", sentenceAr: "التحضير المخطط والصبر هما مفتاح النجاح في الامتحان.", tip: "يتلازم مع الفعل অর্জন করা." },
    ],
    grammar: [
      { category: "সাধু ও চলিত রীতি", prompt: "اختر الصيغة المعاصرة (চলিত) للفعل:", snippet: "আমরা প্রতিদিন নতুন বাংলা শব্দ ___।", options: ["শিখি", "শিখিতেছি পুরনো", "শেখা হয় নাই", "শিখিবেন তুমি"], answer: "শিখি", explanation: "مع الضمير আমরা في المضارع المعتاد نستخدم চলিত রীতি: শিখি." },
      { category: "বিভক্তি (কে / র)", prompt: "اختر لاحقة الإضافة المناسبة للمفرد:", snippet: "বিশ্ববিদ্যালয়___ কেন্দ্রীয় গ্রন্থাগারটি খুবই সমৃদ্ধ।", options: ["ের", "কে", "তে", "দিয়ে"], answer: "ের", explanation: "المضاف إليه يأخذ علامة الإضافة -এর." },
    ],
    listeningScript: "জরুরি ঘোষণা: পরীক্ষার সপ্তাহে বিশ্ববিদ্যালয়ের কেন্দ্রীয় গ্রন্থাগার রাত নয়টা পর্যন্ত খোলা থাকবে।",
    listeningQ: "إلى أي وقت ستبقى المكتبة مفتوحة خلال أسبوع الامتحانات؟",
    listeningOpts: ["التاسعة ليلاً (রাত নয়টা)", "الظهيرة", "مغلقة بالكامل", "الثامنة صباحاً فقط"],
    listeningAns: "التاسعة ليلاً (রাত নয়টা)",
    listeningHint: "استمع لعبارة রাত নয়টা পর্যন্ত.",
    extScript: "বিশেষজ্ঞদের মতে পরিবেশবান্ধব গণপরিবহন শহরের বায়ুদূষণ কমাতে এবং নাগরিকদের যাতায়াত সহজ করতে বড় ভূমিকা রাখে।",
    extQ: "ما دور النقل العام الصديق للبيئة؟",
    extOpts: ["خفض تلوث الهواء وتسهيل تنقل المواطنين", "زيادة الزحام", "إلغاء التعليم", "رفع الضوضاء"],
    extAns: "خفض تلوث الهواء وتسهيل تنقل المواطنين",
    readingPara: "ডিজিটাল লাইব্রেরির প্রসারের ফলে দূরবর্তী অঞ্চলের শিক্ষার্থীরাও এখন সহজে আধুনিক গবেষণা ও বই পড়তে পারছে।",
    readingQ: "ما فائدة انتشار المكتبات الرقمية للطلبة في المناطق البعيدة؟",
    readingOpts: ["قراءة الكتب والأبحاث الحديثة بسهولة", "إغلاق المدارس", "منع الدراسة", "زيادة الكلفة"],
    readingAns: "قراءة الكتب والأبحاث الحديثة بسهولة",
    writingModel: "যদিও বাংলা উচ্চারণে অনুশীলন প্রয়োজন, তবুও নিয়মিত পাঠের মাধ্যমে দ্রুত উন্নতি সম্ভব; অতএব প্রতিদিন চর্চা করা উচিত।",
  },
];

interface SeedLangProfile {
  code: string;
  native: string;
  arabicName: string;
  examBody: string;
  sampleConnector: string;
  sampleVerb: string;
  words: Array<[string, string, string]>; // [term, reading, arabic]
}

const EXTRA_PROFILES: SeedLangProfile[] = [
  { code: "tl", native: "Tagalog / Filipino", arabicName: "التاغالوغ", examBody: "KWF Filipino", sampleConnector: "gayunpaman", sampleVerb: "mag-aral", words: [["gayunpaman", "ga-yun-pa-man", "ومع ذلك"], ["samakatuwid", "sa-ma-ka-tu-wid", "وبالتالي"], ["kahit na", "ka-hit na", "على الرغم من"], ["mahalaga", "ma-ha-la-ga", "مهم وأساسي"], ["kasanayan", "ka-sa-na-yan", "مهارة متقنة"], ["pag-unlad", "pag-un-lad", "تقدّم ونمو"], ["tagumpay", "ta-gum-pay", "نجاح"], ["pananaliksik", "pa-na-na-lik-sik", "بحث علمي"]] },
  { code: "no", native: "Norsk", arabicName: "النرويجية", examBody: "Norskprøven", sampleConnector: "imidlertid", sampleVerb: "utvikle", words: [["imidlertid", "i-mid-ler-tid", "غير أن / ومع ذلك"], ["derfor", "der-for", "ولذلك"], ["selv om", "selv om", "على الرغم من أن"], ["avgjørende", "av-gjø-ren-de", "حاسم / جوهري"], ["bærekraftig", "bæ-re-kraf-tig", "مستدام"], ["samfunn", "sam-funn", "مجتمع"], ["utdanning", "ut-dan-ning", "تعليم"], ["forskning", "forsk-ning", "بحث علمي"]] },
  { code: "da", native: "Dansk", arabicName: "الدنماركية", examBody: "Prøve i Dansk", sampleConnector: "imidlertid", sampleVerb: "udvikle", words: [["imidlertid", "i-mid-ler-tid", "ومع ذلك"], ["derfor", "der-for", "ولذلك"], ["selvom", "selv-om", "على الرغم من أن"], ["afgørende", "af-gø-ren-de", "حاسم"], ["bæredygtig", "bæ-re-dyg-tig", "مستدام"], ["samfund", "sam-fund", "مجتمع"], ["uddannelse", "ud-dan-nel-se", "تعليم"], ["forskning", "forsk-ning", "بحث علمي"]] },
  { code: "fi", native: "Suomi", arabicName: "الفنلندية", examBody: "YKI Suomi", sampleConnector: "kuitenkin", sampleVerb: "kehittää", words: [["kuitenkin", "kui-ten-kin", "ومع ذلك"], ["siksi", "sik-si", "ولذلك"], ["vaikka", "vaik-ka", "على الرغم من أن"], ["tärkeä", "tär-ke-ä", "مهم"], ["kestävä", "kes-tä-vä", "مستدام"], ["yhteiskunta", "yh-teis-kun-ta", "مجتمع"], ["koulutus", "kou-lu-tus", "تعليم"], ["tutkimus", "tut-ki-mus", "بحث علمي"]] },
  { code: "cs", native: "Čeština", arabicName: "التشيكية", examBody: "CCE Čeština", sampleConnector: "nicméně", sampleVerb: "rozvíjet", words: [["nicméně", "nic-mé-ně", "ومع ذلك"], ["proto", "pro-to", "ولذلك"], ["přestože", "přes-to-že", "على الرغم من أن"], ["zásadní", "zá-sad-ní", "جوهري"], ["udržitelný", "u-dr-ži-tel-ný", "مستدام"], ["společnost", "spo-leč-nost", "مجتمع"], ["vzdělání", "vzdě-lá-ní", "تعليم"], ["výzkum", "vý-zkum", "بحث علمي"]] },
  { code: "hu", native: "Magyar", arabicName: "المجرية", examBody: "ECL Magyar", sampleConnector: "azonban", sampleVerb: "fejleszteni", words: [["azonban", "a-zon-ban", "غير أن / ومع ذلك"], ["ezért", "e-zért", "ولذلك"], ["bár", "bár", "على الرغم من أن"], ["alapvető", "a-lap-ve-tő", "أساسي"], ["fenntartható", "fenn-tart-ha-tó", "مستدام"], ["társadalom", "tár-sa-da-lom", "مجتمع"], ["oktatás", "ok-ta-tás", "تعليم"], ["kutatás", "ku-ta-tás", "بحث علمي"]] },
  { code: "ro", native: "Română", arabicName: "الرومانية", examBody: "ECL Română", sampleConnector: "totuși", sampleVerb: "dezvolta", words: [["totuși", "to-tuși", "ومع ذلك"], ["prin urmare", "prin ur-ma-re", "وبالتالي"], ["deși", "de-și", "على الرغم من أن"], ["esențial", "e-sen-țial", "جوهري"], ["durabil", "du-ra-bil", "مستدام"], ["societate", "so-cie-ta-te", "مجتمع"], ["educație", "e-du-ca-ție", "تعليم"], ["cercetare", "cer-ce-ta-re", "بحث علمي"]] },
  { code: "uk", native: "Українська", arabicName: "الأوكرانية", examBody: "УМО Українська", sampleConnector: "проте", sampleVerb: "розвивати", words: [["проте", "pro-te", "غير أن / ومع ذلك"], ["отже", "ot-zhe", "وبالتالي / إذن"], ["незважаючи на", "nez-va-zha-yu-chy", "على الرغم من"], ["вирішальний", "vy-ri-shal-nyy", "حاسم"], ["сталий", "sta-lyy", "مستدام"], ["суспільство", "sus-pil-stvo", "مجتمع"], ["освіта", "os-vi-ta", "تعليم"], ["дослідження", "dos-lid-zhen-nya", "بحث علمي"]] },
  { code: "ms", native: "Bahasa Melayu", arabicName: "الماليزية", examBody: "SKBM Melayu", sampleConnector: "namun begitu", sampleVerb: "membangunkan", words: [["namun begitu", "na-mun be-gi-tu", "ومع ذلك"], ["oleh itu", "o-leh i-tu", "ولذلك"], ["walaupun", "wa-lau-pun", "على الرغم من أن"], ["penting", "pen-ting", "مهم"], ["mampan", "mam-pan", "مستدام"], ["masyarakat", "ma-sya-ra-kat", "مجتمع"], ["pendidikan", "pen-di-di-kan", "تعليم"], ["penyelidikan", "pe-nye-li-di-kan", "بحث علمي"]] },
  { code: "az", native: "Azərbaycan", arabicName: "الأذربيجانية", examBody: "DİM Azərbaycan", sampleConnector: "lakin", sampleVerb: "inkişaf etdirmək", words: [["lakin", "la-kin", "لكن / غير أن"], ["buna görə də", "bu-na gö-rə", "ولذلك"], ["baxmayaraq ki", "bax-ma-ya-raq", "على الرغم من أن"], ["əhəmiyyətli", "ə-hə-miy-yət-li", "مهم"], ["davamlı", "da-vam-lı", "مستدام"], ["cəmiyyət", "cə-miy-yət", "مجتمع"], ["təhsil", "təh-sil", "تعليم"], ["tədqiqat", "təd-qi-qat", "بحث علمي"]] },
  { code: "uz", native: "Oʻzbek", arabicName: "الأوزبكية", examBody: "CEFR Oʻzbek", sampleConnector: "biroq", sampleVerb: "rivojlantirmoq", words: [["biroq", "bi-roq", "غير أن / بيد أن"], ["shu sababli", "shu sa-bab-li", "ولهذا السبب"], ["garchi", "gar-chi", "على الرغم من أن"], ["muhim", "mu-him", "مهم"], ["barqaror", "bar-qa-ror", "مستدام"], ["jamiyat", "ja-mi-yat", "مجتمع"], ["taʼlim", "ta-lim", "تعليم"], ["tadqiqot", "tad-qi-qot", "بحث علمي"]] },
  { code: "kk", native: "Қазақша", arabicName: "الكازاخية", examBody: "ҚАЗТЕСТ", sampleConnector: "алайда", sampleVerb: "дамыту", words: [["алайда", "a-lay-da", "ومع ذلك"], ["сондықтан", "son-dyq-tan", "ولذلك"], ["қарамастан", "qa-ra-mas-tan", "على الرغم من"], ["маңызды", "ma-ngyz-dy", "مهم"], ["тұрақты", "tu-raq-ty", "مستدام"], ["қоғам", "qo-gham", "مجتمع"], ["білім", "bi-lim", "تعليم"], ["зерттеу", "zert-teu", "بحث علمي"]] },
  { code: "ps", native: "پښتو", arabicName: "البشتوية", examBody: "Pashto C1", sampleConnector: "خو بیا هم", sampleVerb: "وده ورکول", words: [["خو بیا هم", "kho byā ham", "ومع ذلك"], ["له همدې امله", "la hamdē amala", "ولذلك"], ["سره له دې چې", "sara la dē chē", "على الرغم من أن"], ["مهم", "muhim", "مهم"], ["دوامداره", "dawāmdāra", "مستدام"], ["ټولنه", "ṭolana", "مجتمع"], ["زده کړه", "zda kṛa", "تعليم"], ["څېړنه", "tsēṛana", "بحث علمي"]] },
  { code: "am", native: "አማርኛ", arabicName: "الأمهرية", examBody: "Amharic C1", sampleConnector: "ሆኖም ግን", sampleVerb: "ማሳደግ", words: [["ሆኖም ግን", "honom gin", "ومع ذلك"], ["ስለዚህ", "silezih", "ولذلك"], ["ቢሆንም", "bihonim", "على الرغم من ذلك"], ["አስፈላጊ", "asfelagi", "ضروري ومهم"], ["ዘላቂ", "zelaqi", "مستدام"], ["ማኅበረሰብ", "mahbereseb", "مجتمع"], ["ትምህርት", "timhirt", "تعليم"], ["ጥናት", "tinat", "بحث ودراسة"]] },
  { code: "ta", native: "தமிழ்", arabicName: "التاميلية", examBody: "TVA தமிழ்", sampleConnector: "இருப்பினும்", sampleVerb: "மேம்படுத்துதல்", words: [["இருப்பினும்", "iruppinum", "ومع ذلك"], ["எனவே", "enave", "ولذلك"], ["ஆயினும்", "ayinum", "على الرغم من"], ["முக்கியமான", "mukkiyamana", "مهم"], ["நிலையான", "nilaiyana", "مستدام"], ["சமூகம்", "samugam", "مجتمع"], ["கல்வி", "kalvi", "تعليم"], ["ஆய்வு", "ayvu", "بحث علمي"]] },
  { code: "mr", native: "मराठी", arabicName: "المراثية", examBody: "Marathi C1", sampleConnector: "तथापि", sampleVerb: "विकसित करणे", words: [["तथापि", "tathāpi", "ومع ذلك"], ["म्हणूनच", "mhaṇūnac", "ولذلك"], ["तरीही", "tarīhī", "على الرغم من ذلك"], ["महत्त्वाचे", "mahattvāce", "مهم"], ["शाश्वत", "śāśvat", "مستدام"], ["समाज", "samāj", "مجتمع"], ["शिक्षण", "śikṣaṇ", "تعليم"], ["संशोधन", "saṁśodhan", "بحث علمي"]] },
  { code: "te", native: "తెలుగు", arabicName: "التيلوغو", examBody: "Telugu C1", sampleConnector: "అయినప్పటికీ", sampleVerb: "అభివృద్ధి చేయడం", words: [["అయినప్పటికీ", "ayinappatiki", "ومع ذلك"], ["అందువల్ల", "anduvalla", "ولذلك"], ["అయితే", "ayite", "بيد أن"], ["ముఖ్యమైన", "mukhyamaina", "مهم"], ["సుస్థిరమైన", "susthiramaina", "مستدام"], ["సమాజం", "samajam", "مجتمع"], ["విద్య", "vidya", "تعليم"], ["పరిశోధన", "parishodhana", "بحث علمي"]] },
  { code: "ne", native: "नेपाली", arabicName: "النيبالية", examBody: "Nepali C1", sampleConnector: "तर पनि", sampleVerb: "विकास गर्नु", words: [["तर पनि", "tara pani", "ومع ذلك"], ["त्यसैले", "tyasaile", "ولذلك"], ["यद्यपि", "yadyapi", "على الرغم من أن"], ["महत्त्वपूर्ण", "mahattvapūrṇa", "مهم"], ["दिगो", "digo", "مستدام"], ["समाज", "samāj", "مجتمع"], ["शिक्षा", "śikṣā", "تعليم"], ["अनुसन्धान", "anusandhān", "بحث علمي"]] },
  { code: "zu", native: "isiZulu", arabicName: "الزولو", examBody: "isiZulu C1", sampleConnector: "nokho", sampleVerb: "ukuthuthukisa", words: [["nokho", "no-kho", "ومع ذلك"], ["ngakho-ke", "nga-kho-ke", "ولذلك"], ["nakuba", "na-ku-ba", "على الرغم من أن"], ["kubalulekile", "ku-ba-lu-le-ki-le", "مهم جداً"], ["okusimeme", "o-ku-si-me-me", "مستدام"], ["umphakathi", "um-pha-ka-thi", "مجتمع"], ["imfundo", "im-fun-do", "تعليم"], ["ucwaningo", "u-cwa-ni-ngo", "بحث علمي"]] },
  { code: "so", native: "Soomaali", arabicName: "الصومالية", examBody: "Af-Soomaali C1", sampleConnector: "hase yeeshee", sampleVerb: "horumarin", words: [["hase yeeshee", "ha-se yee-shee", "ومع ذلك / غير أن"], ["sidaas darteed", "si-daas dar-teed", "ولذلك"], ["inkastoo", "in-kas-too", "على الرغم من أن"], ["muhiim", "mu-hiim", "مهم"], ["waara", "waa-ra", "مستدام"], ["bulsho", "bul-sho", "مجتمع"], ["waxbarasho", "wax-ba-ra-sho", "تعليم"], ["cilmi-baaris", "cil-mi-baa-ris", "بحث علمي"]] },
  { code: "af", native: "Afrikaans", arabicName: "الأفريقانية", examBody: "Afrikaans C1", sampleConnector: "egter", sampleVerb: "ontwikkel", words: [["egter", "eg-ter", "غير أن / ومع ذلك"], ["daarom", "daa-rom", "ولذلك"], ["hoewel", "hoe-wel", "على الرغم من أن"], ["noodsaaklik", "nood-saak-lik", "ضروري"], ["volhoubaar", "vol-hou-baar", "مستدام"], ["samelewing", "sa-me-le-wing", "مجتمع"], ["onderwys", "on-der-wys", "تعليم"], ["navorsing", "na-vor-sing", "بحث علمي"]] },
  { code: "sr", native: "Српски", arabicName: "الصربية", examBody: "Српски C1", sampleConnector: "међутим", sampleVerb: "развијати", words: [["међутим", "me-đu-tim", "ومع ذلك"], ["стога", "sto-ga", "ولذلك"], ["иако", "i-a-ko", "على الرغم من أن"], ["кључан", "klju-čan", "جوهري"], ["одржив", "o-dr-živ", "مستدام"], ["друштво", "dru-štvo", "مجتمع"], ["образовање", "ob-ra-zo-va-nje", "تعليم"], ["истраживање", "is-tra-ži-va-nje", "بحث علمي"]] },
  { code: "bg", native: "Български", arabicName: "البلغارية", examBody: "Български C1", sampleConnector: "обаче", sampleVerb: "развивам", words: [["обаче", "o-ba-che", "ولكن / ومع ذلك"], ["следователно", "sle-do-va-tel-no", "وبالتالي"], ["въпреки че", "vap-re-ki che", "على الرغم من أن"], ["съществен", "sa-shtes-tven", "أساسي"], ["устойчив", "us-toy-chiv", "مستدام"], ["общество", "ob-shte-stvo", "مجتمع"], ["образование", "ob-ra-zo-va-ni-e", "تعليم"], ["изследване", "iz-sled-va-ne", "بحث علمي"]] },
  { code: "sq", native: "Shqip", arabicName: "الألبانية", examBody: "Shqip C1", sampleConnector: "megjithatë", sampleVerb: "zhvilluar", words: [["megjithatë", "me-gji-tha-të", "ومع ذلك"], ["prandaj", "pran-daj", "ولذلك"], ["ndonëse", "ndo-në-se", "على الرغم من أن"], ["thelbësor", "thel-bë-sor", "جوهري"], ["i qëndrueshëm", "i qën-drue-shëm", "مستدام"], ["shoqëri", "sho-që-ri", "مجتمع"], ["arsim", "ar-sim", "تعليم"], ["kërkim", "kër-kim", "بحث علمي"]] },
  { code: "sk", native: "Slovenčina", arabicName: "السلوفاكية", examBody: "CCE Slovenčina", sampleConnector: "avšak", sampleVerb: "rozvíjať", words: [["avšak", "av-šak", "غير أن / ومع ذلك"], ["preto", "pre-to", "ولذلك"], ["hoci", "ho-ci", "على الرغم من أن"], ["kľúčový", "kľu-čo-vý", "رئيسي"], ["udržateľný", "u-dr-ža-teľ-ný", "مستدام"], ["spoločnosť", "spo-loč-nosť", "مجتمع"], ["vzdelanie", "vzde-la-nie", "تعليم"], ["výskum", "vý-skum", "بحث علمي"]] },
  { code: "ka", native: "ქართული", arabicName: "الجورجية", examBody: "NAEC ქართული", sampleConnector: "თუმცა", sampleVerb: "განვითარება", words: [["თუმცა", "tum-tsa", "ومع ذلك"], ["ამიტომ", "a-mi-tom", "ولذلك"], ["მიუხედავად იმისა", "mi-u-khe-da-vad", "على الرغم من"], ["მნიშვნელოვანი", "mnish-vne-lo-va-ni", "مهم"], ["მდგრადი", "md-gra-di", "مستدام"], ["საზოგადოება", "sa-zo-ga-do-e-ba", "مجتمع"], ["განათლება", "ga-nat-le-ba", "تعليم"], ["კვლევა", "kvle-va", "بحث علمي"]] },
  { code: "gu", native: "ગુજરાતી", arabicName: "الغوجاراتية", examBody: "Gujarati C1", sampleConnector: "તેમ છતાં", sampleVerb: "વિકસાવવું", words: [["તેમ છતાં", "tem chhatāṁ", "ومع ذلك"], ["તેથી", "tethī", "ولذلك"], ["જોકે", "joke", "على الرغم من"], ["મહત્વપૂર્ણ", "mahatvapūrṇa", "مهم"], ["ટકાઉ", "ṭakāu", "مستدام"], ["સમાજ", "samāj", "مجتمع"], ["શિક્ષણ", "śikṣaṇ", "تعليم"], ["સંશોધન", "saṁśodhan", "بحث علمي"]] },
  { code: "kn", native: "ಕನ್ನಡ", arabicName: "الكنادية", examBody: "Kannada C1", sampleConnector: "ಆದರೂ", sampleVerb: "ಅಭಿವೃದ್ಧಿಪಡಿಸು", words: [["ಆದರೂ", "ādarū", "ومع ذلك"], ["ಆದ್ದರಿಂದ", "āddarinda", "ولذلك"], ["ಆದಾಗ್ಯೂ", "ādāgyū", "على الرغم من ذلك"], ["ಪ್ರಮುಖ", "pramukha", "مهم ورئيسي"], ["ಸುಸ್ಥಿರ", "susthira", "مستدام"], ["ಸಮಾಜ", "samāja", "مجتمع"], ["ಶಿಕ್ಷಣ", "śikṣaṇa", "تعليم"], ["ಸಂಶೋಧನೆ", "saṁśōdhane", "بحث علمي"]] },
  { code: "my", native: "မြန်မာဘာသာ", arabicName: "البورمية", examBody: "Myanmar C1", sampleConnector: "သို့သော်", sampleVerb: "တိုးတက်", words: [["သို့သော်", "tho-thaw", "ومع ذلك"], ["ထို့ကြောင့်", "hto-kyaunt", "ولذلك"], ["သော်လည်း", "thaw-lee", "على الرغم من"], ["အရေးကြီးသော", "a-yay-kyi-thaw", "مهم"], ["ရေရှည်တည်တံ့သော", "yay-shay", "مستدام"], ["လူ့အဖွဲ့အစည်း", "lu-a-phwae", "مجتمع"], ["ပညာရေး", "pyin-nya-yay", "تعليم"], ["သုတေသန", "thu-tay-tha-na", "بحث علمي"]] },
  { code: "ml", native: "മലയാളം", arabicName: "المالايالامية", examBody: "Malayalam C1", sampleConnector: "എന്നിരുന്നാലും", sampleVerb: "വികസിപ്പിക്കുക", words: [["എന്നിരുന്നാലും", "ennirunnālum", "ومع ذلك"], ["അതിനാൽ", "atināl", "ولذلك"], ["എങ്കിലും", "eṅkilum", "على الرغم من"], ["പ്രധാനപ്പെട്ട", "pradhānappeṭṭa", "مهم"], ["സുസ്ഥിരമായ", "susthiramāya", "مستدام"], ["സമൂഹം", "samūhaṁ", "مجتمع"], ["വിദ്യാഭ്യാസം", "vidyābhyāsaṁ", "تعليم"], ["ഗവേഷണം", "gavēṣaṇaṁ", "بحث علمي"]] },
  { code: "km", native: "ខ្មែរ", arabicName: "الخميرية", examBody: "Khmer C1", sampleConnector: "ទោះជាយ៉ាងណា", sampleVerb: "អភិវឌ្ឍ", words: [["ទោះជាយ៉ាងណា", "toh chea yang na", "ومع ذلك"], ["ដូច្នេះ", "dochneh", "ولذلك"], ["ទោះបីជា", "toh bei chea", "على الرغم من أن"], ["សំខាន់", "samkhan", "مهم"], ["ចីរភាព", "cheirapheap", "مستدام"], ["សង្គម", "sangkum", "مجتمع"], ["ការអប់រំ", "kar obrum", "تعليم"], ["ការស្រាវជ្រាវ", "kar sravchreav", "بحث علمي"]] },
  { code: "si", native: "සිංහල", arabicName: "السنهالية", examBody: "Sinhala C1", sampleConnector: "කෙසේ වෙතත්", sampleVerb: "සංවර්ධනය", words: [["කෙසේ වෙතත්", "kesē vetat", "ومع ذلك"], ["එබැවින්", "ebævin", "ولذلك"], ["වුවද", "vuvada", "على الرغم من"], ["වැදගත්", "vædagat", "مهم"], ["තිරසාර", "tirasāra", "مستدام"], ["සමාජය", "samājaya", "مجتمع"], ["අධ්‍යාපනය", "adhyāpanaya", "تعليم"], ["පර්යේෂණ", "paryēṣaṇa", "بحث علمي"]] },
  { code: "hr", native: "Hrvatski", arabicName: "الكرواتية", examBody: "Croatian C1", sampleConnector: "međutim", sampleVerb: "razvijati", words: [["međutim", "me-đu-tim", "ومع ذلك"], ["stoga", "sto-ga", "ولذلك"], ["iako", "i-a-ko", "على الرغم من أن"], ["ključno", "klju-čno", "جوهري"], ["održivo", "o-dr-ži-vo", "مستدام"], ["društvo", "dru-štvo", "مجتمع"], ["obrazovanje", "ob-ra-zo-va-nje", "تعليم"], ["istraživanje", "is-tra-ži-va-nje", "بحث علمي"]] },
  { code: "yue", native: "廣東話", arabicName: "الكانتونية", examBody: "HK Cantonese LPAT", sampleConnector: "不過", sampleVerb: "提升", words: [["不過", "bat1 gwo3", "ومع ذلك"], ["所以", "so2 ji5", "ولذلك"], ["雖然", "seoi1 jin4", "على الرغم من"], ["重要", "zung6 jiu3", "مهم"], ["可持續", "ho2 ci4 zuk6", "مستدام"], ["社會", "se5 wui2", "مجتمع"], ["教育", "gaau3 juk6", "تعليم"], ["研究", "jin4 gau3", "بحث علمي"]] },
  { code: "pcm", native: "Naijá", arabicName: "البدجينية النيجيرية", examBody: "WAEC / Naijá C1", sampleConnector: "bot stil", sampleVerb: "divelop", words: [["bot stil", "bot-stil", "ومع ذلك"], ["so diafo", "so-dia-fo", "ولذلك"], ["even do", "i-ven-do", "على الرغم من أن"], ["impotant", "im-po-tant", "مهم"], ["sostenebul", "sos-te-ne-bul", "مستدام"], ["sosaiti", "so-sai-ti", "مجتمع"], ["edukeshon", "e-du-ke-shon", "تعليم"], ["risach", "ri-sach", "بحث علمي"]] },
];

function buildProfileBank(p: SeedLangProfile): FamilyExamBank {
  const w0 = p.words[0];
  const w1 = p.words[1];
  const w2 = p.words[2];
  const w3 = p.words[3];
  const w4 = p.words[4];
  const w5 = p.words[5];
  const w6 = p.words[6];
  const w7 = p.words[7];

  return compileWorldBank({
    code: p.code,
    native: p.native,
    arabicName: p.arabicName,
    examBody: p.examBody,
    domains: [
      `المفردات والصوتيات المعتمدة في ${p.arabicName}`,
      `الاستماع والحوارات الأكاديمية (${p.examBody})`,
      `القراءة الاستدلالية والكتابة الرسمية بـ${p.arabicName}`,
    ],
    vocab: [
      { term: w0[0], reading: w0[1], arabic: w0[2], collocation: `${w0[0]} · ${w6[0]}`, sentence: `${w6[0]} — ${w0[0]} ${w7[0]}.`, sentenceAr: `${w6[2]} — ${w0[2]} ${w7[2]}.`, tip: `رابط رئيسي في كتابة المقال الرسمي لاختبار ${p.examBody}.` },
      { term: w1[0], reading: w1[1], arabic: w1[2], collocation: `${w1[0]} · ${w4[0]}`, sentence: `${w1[0]} ${w4[0]} ${w5[0]}.`, sentenceAr: `${w1[2]} ${w4[2]} ${w5[2]}.`, tip: `يُستخدم لاستنتاج النتيجة في ${p.arabicName}.` },
      { term: w2[0], reading: w2[1], arabic: w2[2], collocation: `${w2[0]} · ${w3[0]}`, sentence: `${w2[0]} ${w3[0]} ${w6[0]}.`, sentenceAr: `${w2[2]} ${w3[2]} ${w6[2]}.`, tip: `كثير التكرار في أسئلة التناقض والتنازل في ${p.examBody}.` },
      { term: w3[0], reading: w3[1], arabic: w3[2], collocation: `${w3[0]} ${w6[0]}`, sentence: `${w6[0]} ${w3[0]} ${w5[0]}.`, sentenceAr: `${w6[2]} ${w3[2]} ${w5[2]}.`, tip: `صفة محورية في نصوص القراءة في ${p.arabicName}.` },
      { term: w4[0], reading: w4[1], arabic: w4[2], collocation: `${w4[0]} ${w5[0]}`, sentence: `${w4[0]} ${w5[0]} ${w7[0]}.`, sentenceAr: `${w4[2]} ${w5[2]} ${w7[2]}.`, tip: `مصطلح أساسي في نصوص التنمية والبيئة في ${p.examBody}.` },
      { term: w5[0], reading: w5[1], arabic: w5[2], collocation: `${w5[0]} · ${w6[0]}`, sentence: `${w6[0]} ${w5[0]} ${w3[0]}.`, sentenceAr: `${w6[2]} ${w5[2]} ${w3[2]}.`, tip: `مفردة مجتمعية أساسية في ${p.arabicName}.` },
      { term: w6[0], reading: w6[1], arabic: w6[2], collocation: `${w6[0]} ${w7[0]}`, sentence: `${w6[0]} ${w7[0]} ${w4[0]}.`, sentenceAr: `${w6[2]} ${w7[2]} ${w4[2]}.`, tip: `ركيزة في الحوارات الأكاديمية.` },
      { term: w7[0], reading: w7[1], arabic: w7[2], collocation: `${w7[0]} ${w6[0]}`, sentence: `${w7[0]} ${w6[0]} ${w3[0]}.`, sentenceAr: `${w7[2]} ${w6[2]} ${w3[2]}.`, tip: `مفردة رئيسية في النصوص العلمية.` },
    ],
    grammar: [
      {
        category: `${p.examBody} · أدوات الربط الرسمية`,
        prompt: `أي أداة تعبّر عن الاستدراك («${w0[2]}») في أسلوب ${p.arabicName} الرسمي؟`,
        snippet: `___ ${w7[0]} ${w3[0]} ${w5[0]}`,
        options: [w0[0], w1[0], w6[0], w7[0]],
        answer: w0[0],
        explanation: `«${w0[0]}» (${w0[1]}) تعني «${w0[2]}» وهي أداة الربط المناسبة هنا.`,
      },
      {
        category: `${p.examBody} · التمييز بين الاستنتاج والسبب`,
        prompt: `ما الأداة الدالة على النتيجة («${w1[2]}») باللغة ${p.arabicName}؟`,
        snippet: `${w6[0]} ${w3[0]}، ___ ${w5[0]} ${w4[0]}`,
        options: [w1[0], w2[0], w3[0], w5[0]],
        answer: w1[0],
        explanation: `«${w1[0]}» (${w1[1]}) تستخدم لاستنتاج النتيجة المنطقية.`,
      },
    ],
    listeningScript: `${w6[0]}: ${w7[0]} ${w3[0]} ${w5[0]}. ${w1[0]} ${w4[0]} ${w6[0]}.`,
    listeningQ: `استناداً إلى المقطع المسموع بـ${p.arabicName}، أي مفردة تعبّر عن «${w6[2]}»؟`,
    listeningOpts: [w6[0], w4[0], w2[0], w0[0]],
    listeningAns: w6[0],
    listeningHint: `انتبه لنطق: ${w6[1]}`,
    extScript: `${w2[0]} ${w7[0]}، ${w0[0]} ${w6[0]} ${w3[0]} ${w5[0]}. ${w1[0]} ${w4[0]}.`,
    extQ: `وفق التسجيل، أي عبارة تقابل «${w7[2]}» باللغة ${p.arabicName}؟`,
    extOpts: [w7[0], w5[0], w1[0], w2[0]],
    extAns: w7[0],
    readingPara: `${w6[0]} ${w3[0]} ${w5[0]}. ${w0[0]} ${w7[0]} ${w4[0]}. ${w1[0]} ${p.sampleVerb} ${w6[0]}.`,
    readingQ: `في الفقرة A، أي كلمة تشير إلى مفهوم «${w4[2]}»؟`,
    readingOpts: [w4[0], w0[0], w2[0], w6[0]],
    readingAns: w4[0],
    writingModel: `${w2[0]} ${w7[0]}، ${w0[0]} ${w6[0]} ${w3[0]} ${w5[0]}. ${w1[0]} ${w4[0]}.`,
  });
}

const WORLD_BANK_MAP: Record<string, FamilyExamBank> = {};
for (const spec of WORLD_LANG_SPECS) {
  WORLD_BANK_MAP[spec.code] = compileWorldBank(spec);
}
for (const profile of EXTRA_PROFILES) {
  WORLD_BANK_MAP[profile.code] = buildProfileBank(profile);
}

export function getWorldLangBank(lang: string): FamilyExamBank | null {
  return WORLD_BANK_MAP[lang] ?? null;
}

export function getCoveredWorldLangCodes(): string[] {
  return Object.keys(WORLD_BANK_MAP);
}
