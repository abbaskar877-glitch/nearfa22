import type {
  ExamGrammarDrill,
  ExamListeningBlock,
  ExamReadingPassage,
  ExamSentenceBuildSpec,
  ExamSpeakingCue,
  ExamVocabItem,
  ExamWritingPrompt,
} from "../types";

export const JLPT_DOMAINS: Array<{ title: string; arabic: string }> = [
  { title: "Kana, Kanji & Daily Living (N5–N4)", arabic: "الهيراغانا والكانجي الأساسي والحياة اليومية" },
  { title: "Society, Media & Nuance (N3)", arabic: "المجتمع والإعلام والروابط الواقعية" },
  { title: "Business Keigo & Honorifics (BJT/N2)", arabic: "لغة التواضع والتعظيم وبيئة الشركات اليابانية" },
  { title: "Academic Prose & Critique (N1/EJU)", arabic: "النصوص البحثية والاستنتاج النقدي الأعلى" },
];

export const TOPIK_DOMAINS: Array<{ title: string; arabic: string }> = [
  { title: "Hangul, Numbers & Daily Dialogues (1–2급)", arabic: "الهانغول والأرقام والمحادثات اليومية" },
  { title: "Reports, Culture & Indirect Speech (3–4급)", arabic: "التقارير والثقافة ونقل الكلام غير المباشر" },
  { title: "Hanja Lexis, Policy & Research (5–6급)", arabic: "المفردات المتقدمة وتحليل البيانات و한다체" },
];

/* ============================================================================
   JAPANESE (JLPT N5–N1, BJT, EJU, J.TEST, NAT-TEST) AUTHENTIC CONTENT BANK
   ============================================================================ */

type TaggedJlptVocab = Omit<ExamVocabItem, "id"> & { minRank: number }; // 5=N5 .. 1=N1

const JLPT_TAGGED_POOL: TaggedJlptVocab[] = [
  {
    minRank: 5,
    term: "準備する",
    reading: "じゅんびする (junbi suru)",
    toneOrTag: "JLPT N5–N4 · Suru-Verb",
    arabic: "يستعدّ / يُحضّر مسبقاً",
    collocation: "試験の準備をする",
    contextSentence: "来週の面接に備えて、今からしっかり準備しておきます。",
    contextArabic: "استعداداً لمقابلة الأسبوع القادم، سأتحضر جيداً منذ الآن.",
    examTip: "تركيب ~ておく يعني التحضير المسبق للغد — قاعدة أساسية في N4.",
  },
  {
    minRank: 5,
    term: "約束",
    reading: "やくそく (yakusoku)",
    toneOrTag: "JLPT N4 · Noun / Verb",
    arabic: "وعد / موعد متفق عليه",
    collocation: "約束を守る",
    contextSentence: "友達と三時に駅の前で会う約束をしました。",
    contextArabic: "تواعدت مع صديقي على اللقاء الساعة الثالثة أمام المحطة.",
    examTip: "يُستخدم مع 守る (يفي بالوعد) و 破る (يخلف الوعد).",
  },
  {
    minRank: 4,
    term: "必要",
    reading: "ひつよう (hitsuyou)",
    toneOrTag: "JLPT N4 · Na-Adj / Noun",
    arabic: "ضروري / لازم",
    collocation: "手続きに必要な書類",
    contextSentence: "ビザの更新には、在学証明書とパスポートが必要です。",
    contextArabic: "لتجديد التأشيرة يلزم وجود شهادة القيد الدراسي وجواز السفر.",
    examTip: "أساسي في حوارات المكاتب والبلدية في NAT-TEST و JLPT N4.",
  },
  {
    minRank: 3,
    term: "改善する",
    reading: "かいぜんする (kaizen suru)",
    toneOrTag: "JLPT N3 · Suru-Verb",
    arabic: "يُحسّن / يُصلح للأفضل",
    collocation: "労働環境を改善する",
    contextSentence: "住民の意見を取り入れて、バス路線の利便性を大きく改善した。",
    contextArabic: "تم تبني آراء السكان وتحسين ملاءمة خطوط الحافلات بشكل كبير.",
    examTip: "كلمة أساسية في JLPT N3–N1 و BJT للأعمال.",
  },
  {
    minRank: 3,
    term: "次第に",
    reading: "しだいに (shidaini)",
    toneOrTag: "JLPT N3 · Adverb",
    arabic: "تدريجياً مع مرور الوقت",
    collocation: "次第に回復する",
    contextSentence: "新しい生活に慣れるにつれて、緊張も次第に和らいでいった。",
    contextArabic: "مع الاعتياد على الحياة الجديدة، خفّ التوتر تدريجياً.",
    examTip: "مرادف رسمي لـ だんだん يُستخدم بكثرة مع 〜につれて.",
  },
  {
    minRank: 3,
    term: "傾向",
    reading: "けいこう (keikou)",
    toneOrTag: "JLPT N3 · Noun",
    arabic: "نزعة / اتجاه ملحوظ",
    collocation: "増加する傾向にある",
    contextSentence: "近年、都市部では自転車で通勤する人が増加する傾向にある。",
    contextArabic: "في السنوات الأخيرة، يميل عدد المتجهين للعمل بالدراجة في المدن إلى الازدياد.",
    examTip: "التعبير الثابت في EJU & JLPT: 〜傾向にある.",
  },
  {
    minRank: 2,
    term: "にもかかわらず",
    reading: "ni mo kakawarazu",
    toneOrTag: "JLPT N2 · Grammar",
    arabic: "على الرغم من ذلك (أسلوب رسمي)",
    collocation: "悪天候にもかかわらず",
    contextSentence: "激しい雨が降っていたにもかかわらず、会場は多くの参加者で埋まった。",
    contextArabic: "على الرغم من هطول الأمطار الغزيرة، امتلأت القاعة بالعديد من المشاركين.",
    examTip: "يوضع مباشرة بعد الاسم أو الصفة-نا دون だ، وبعد الفعل مباشرة.",
  },
  {
    minRank: 2,
    term: "拝見する",
    reading: "はいけんする (haiken suru)",
    toneOrTag: "BJT / N2 · Humble Keigo",
    arabic: "أتشرف بالاطلاع على (صيغة تواضع لـ 見る)",
    collocation: "資料を拝見いたしました",
    contextSentence: "先ほどお送りいただいた企画書を丁寧に拝見いたしました。",
    contextArabic: "لقد تشرفت بالاطلاع بعناية على خطة المشروع التي أرسلتموها للتو.",
    examTip: "فعل تواضع 謙譲語 خاص بأفعال المتكلم نفسه — لا يُستعمل أبداً لوصف فعل المدير!",
  },
  {
    minRank: 2,
    term: "把握する",
    reading: "はあくする (haaku suru)",
    toneOrTag: "JLPT N2 · Verb",
    arabic: "يدرك / يحيط بالوضع بدقة",
    collocation: "現状を正確に把握する",
    contextSentence: "計画を立てる前に、まずは現場の課題を正確に把握すべきだ。",
    contextArabic: "قبل وضع الخطة، ينبغي أولاً فهم تحديات الميدان بدقة.",
    examTip: "أعلى رسمية من 分かる؛ مفضلة في التقارير و BJT.",
  },
  {
    minRank: 2,
    term: "おっしゃる",
    reading: "ossharu",
    toneOrTag: "N4–N2 · Respectful Keigo",
    arabic: "يتفضّل بالقول (تعظيم لـ 言う)",
    collocation: "先生がおっしゃった通り",
    contextSentence: "部長がおっしゃる通り、納期の見直しを早急に検討いたします。",
    contextArabic: "كما تفضلتم بالقول سيادة المدير، سندرس فوراً مراجعة موعد التسليم.",
    examTip: "فعل تعظيم 尊敬語 لقول الشخص الأكبر أو العميل — لا تستعمله عن نفسك!",
  },
  {
    minRank: 2,
    term: "解消する",
    reading: "かいしょうする (kaishou suru)",
    toneOrTag: "JLPT N2 · Verb",
    arabic: "يُزيل / يحلّ (الازدحام / القلق / النقص)",
    collocation: "人手不足を解消する",
    contextSentence: "勤務時間の柔軟化によって、慢性的な人手不足がある程度解消された。",
    contextArabic: "بفضل مرونة ساعات العمل، تراجع نقص الأيدي العاملة المزمن إلى حد ما.",
    examTip: "أدق من 解決 مع كلمات مثل 不足 (نقص) و ストレス (توتر) و 誤解 (سوء فهم).",
  },
  {
    minRank: 2,
    term: "に過ぎない",
    reading: "にすぎない (ni suginai)",
    toneOrTag: "JLPT N2 · Grammar",
    arabic: "ليس إلا / مجرد (تقليل الحجم)",
    collocation: "一時的な現象に過ぎない",
    contextSentence: "その数値の低下は、季節要因による一時的な変動に過ぎない。",
    contextArabic: "هذا التراجع في الأرقام ليس سوى تقلب مؤقت ناتج عن عوامل موسمية.",
    examTip: "يعبّر عن نقد الكاتب أو تهوينه من مبالغة ما.",
  },
  {
    minRank: 1,
    term: "徹底的",
    reading: "てっていてき (tetteiteki)",
    toneOrTag: "JLPT N1 · Na-Adj",
    arabic: "شامل وجذري تماماً",
    collocation: "徹底的な見直し",
    contextSentence: "事故の再発を防ぐため、安全管理体制の徹底的な見直しが求められている。",
    contextArabic: "لمنع تكرار الحادث، يُطلب إجراء مراجعة شاملة وجذرية لمنظومة السلامة.",
    examTip: "تأتي غالباً قبل に行う أو 見直す في نصوص الصحف JLPT N1.",
  },
  {
    minRank: 1,
    term: "不可欠",
    reading: "ふかけつ (fukaketsu)",
    toneOrTag: "JLPT N1 · Na-Adj",
    arabic: "لا غنى عنه / أساسي حتمي",
    collocation: "発展に不可欠な要素",
    contextSentence: "多様な視点からの議論は、健全な社会を築く上で不可欠な要素である。",
    contextArabic: "النقاش من زوايا متعددة عنصر لا غنى عنه في بناء مجتمع سليم.",
    examTip: "يتبعه الحرف に غالباً: A は B に不可欠だ.",
  },
  {
    minRank: 1,
    term: "妥当",
    reading: "だとう (datou)",
    toneOrTag: "JLPT N1 · Na-Adj",
    arabic: "معقول ومناسب ومنطقي",
    collocation: "妥当な判断を下す",
    contextSentence: "予算規模を考慮すれば、今回の提案は極めて妥当だと言える。",
    contextArabic: "إذا أخذنا حجم الميزانية بعين الاعتبار، يمكن القول إن هذا المقترح منطقي للغاية.",
    examTip: "يظهر باستمرار في أسئلة استنتاج موقف الكاتب في JLPT N1.",
  },
  {
    minRank: 1,
    term: "余儀なくされる",
    reading: "よぎなくされる (yoginaku sareru)",
    toneOrTag: "JLPT N1 · Grammar",
    arabic: "يُضطَرّ مكرَهاً على (فعل/قرار)",
    collocation: "計画の変更を余儀なくされる",
    contextSentence: "悪天候により、野外イベントは予定より早い中止を余儀なくされた。",
    contextArabic: "بسبب سوء الأحوال الجوية، اضطر المنظمون مكرهين لإلغاء الفعالية باكراً.",
    examTip: "تركيب N1 رسمي جداً يسبق دائماً بالاسم + を.",
  },
];

export const JLPT_VOCAB_POOL: Omit<ExamVocabItem, "id">[] = JLPT_TAGGED_POOL.map(
  ({ minRank: _omit, ...rest }) => rest,
);

export function getJlptVocabForStage(stageNumber: number): Omit<ExamVocabItem, "id">[] {
  const tierIdx = Math.floor((Math.max(1, stageNumber) - 1) / 50); // 0=N5..4=N1
  const currentRank = Math.max(1, 5 - tierIdx);
  const filtered = JLPT_TAGGED_POOL.filter(
    (w) => w.minRank <= Math.min(5, currentRank + 1) && w.minRank >= Math.max(1, currentRank - 2),
  );
  const pool = filtered.length >= 8 ? filtered : JLPT_TAGGED_POOL;
  return pool.map(({ minRank: _omit, ...rest }) => rest);
}

export const JLPT_GRAMMAR_DRILLS: ExamGrammarDrill[] = [
  {
    category: "JLPT Particle Precision (に vs で)",
    prompt: "اختر الأداة الصحيحة التي تحدد «مكان تنفيذ الحدث/الفعل» (في المكتبة أدرس):",
    snippet: "毎日、大学の図書館____二時間勉強しています。",
    options: ["で", "に", "へ", "を"],
    answer: "で",
    explanation: "أداة مكان حدوث الفعل الحركي أو الدراسي هي で، بينما に للوجود الساكن (ある/いる) أو الوجهة.",
  },
  {
    category: "JLPT Particle Precision (助詞 が)",
    prompt: "اختر الأداة النحوية الصحيحة لمعنى «أثمرت الجهود الطويلة»:",
    snippet: "長年の努力____実を結び、ついに国際大会で優勝した。",
    options: ["が", "を", "に", "で"],
    answer: "が",
    explanation: "المتلازمة الفاعلية الصحيحة هي 努力が実を結ぶ (الجهد يثمر)، لذا يأخذ الفاعل أداة الرفع が.",
  },
  {
    category: "BJT & N2 Keigo Switch",
    prompt: "المتحدّث يخاطب عميلاً مهماً حول «رؤية المستند»: أي فعل يصف فعل المتحدّث بتواضع صحيح؟",
    snippet: "いただいた資料は、すでに____。",
    options: ["拝見いたしました", "ご覧になりました", "おっしゃいました", "召し上がりました"],
    answer: "拝見いたしました",
    explanation: "拝見いたします = أتشرف بالاطلاع (فعل تواضع المتكلم). أما ご覧になる فهو تعظيم لفعل العميل نفسه!",
  },
  {
    category: "JLPT N1 Contrast Grammar",
    prompt: "اختر التركيب المطابق لمعنى «على الرغم من صعوبة المشروع، أتمه الفريق»:",
    snippet: "困難な条件____、担当チームは予定通り完成させた。",
    options: ["にもかかわらず", "のおかげで", "ばかりに", "どころか"],
    answer: "にもかかわらず",
    explanation: "にもかかわらず تفيد التنازل المباشر (رغم أن)، بينما おかげで للإيجاب والفضل.",
  },
  {
    category: "Transitive vs Intransitive (自他動詞)",
    prompt: "أكمل الجملة بالصيغة اللازمة التي تصف «انفتاح الباب تلقائياً» مع الأداة が:",
    snippet: "強い風で窓____突然開いた。",
    options: ["が (自動詞)", "を (自動詞)", "に (使役)", "へ (方向)"],
    answer: "が (自動詞)",
    explanation: "الفعل اللازم 開く (ينفتح من تلقاء نفسه) يأخذ دائماً الأداة が.",
  },
  {
    category: "JLPT N1 Inevitable Outcome (〜を余儀なくされる)",
    prompt: "أكمل الجملة بمعنى «اضطررنا لتغيير الجدول بسبب العاصفة» بأسلوب N1:",
    snippet: "台風の影響で、日程の変更を____。",
    options: ["余儀なくされた", "に過ぎなかった", "ばかりだった", "かねない"],
    answer: "余儀なくされた",
    explanation: "を余儀なくされる تعني الاضطرار القسري أمام ظروف خارجة عن الإرادة.",
  },
];

export const JLPT_SENTENCE_BUILDS: ExamSentenceBuildSpec[] = [
  {
    arabicMeaning: "استعداداً لامتحان الأسبوع المقبل، أذاكر في المكتبة كل يوم.",
    grammarPoint: "〜に備えて / で (JLPT N4–N3)",
    tokens: ["来週の", "試験に", "備えて、", "毎日", "図書館で", "勉強して", "います。"],
  },
  {
    arabicMeaning: "على الرغم من هطول المطر، حضر جميع المشاركين الاجتماع.",
    grammarPoint: "〜にもかかわらず (JLPT N2)",
    tokens: ["激しい", "雨", "にもかかわらず、", "参加者", "全員が", "会場に", "集まった。"],
  },
  {
    arabicMeaning: "كلما ازدادت الخبرة، أصبحت القرارات أكثر موضوعية.",
    grammarPoint: "〜につれて (JLPT N3–N2)",
    tokens: ["経験を", "積む", "につれて、", "判断が", "より", "客観的に", "なる。"],
  },
  {
    arabicMeaning: "أتشرف بمراجعة التقرير وإرسال ملاحظاتي غداً.",
    grammarPoint: "BJT Keigo (拝見する)",
    tokens: ["報告書を", "拝見し、", "明日", "ご返信", "いたし", "ます。"],
  },
];

const JA_LISTENING_POOL: ExamListeningBlock[] = [
  {
    title: "JLPT・BJT 聴解実践 (1) · تغيير موقع محطة الحافلات",
    durationLabel: "1:35 Japanese Audio",
    keywords: ["改善", "にもかかわらず", "把握", "拝見"],
    script:
      "男：佐藤さん、来週の地方交通会議で発表する資料を先ほどお送りしましたが、もうご覧になりましたか。\n" +
      "女：はい、ただいま丁寧に拝見いたしました。とても分かりやすいですが、一点だけ確認があります。当初の案では駅前のバス停を北口に移す予定でしたが、今朝の協議で工事の都合により東口へ変更することになりました。\n" +
      "男：承知いたしました。急な変更にもかかわらず、図表をすぐ修正して明日の午前十時までに再提出いたします。\n" +
      "女：助かります。それと、コスト面だけでなく利用者の利便性改善についても数字を把握して説明できるようにしてください。",
    questions: [
      {
        id: "ja-l1-q1",
        subKind: "mcq",
        prompt: "変更後、駅前のバス停はどこに移ることになりましたか。",
        options: ["東口", "北口", "南口", "西口"],
        answer: "東口",
        hint: "今朝の協議で…",
        explanation: "الخطة الأولى كانت المخرج الشمالي 北口، ثم تعدّلت صباح اليوم إلى المخرج الشرقي 東口.",
      },
      {
        id: "ja-l1-q2",
        subKind: "dictation",
        prompt: "聴解で登場した「أتشرف بالاطلاع」を意味する謙譲語を漢字で書いてください：",
        dictationText: "拝見",
        answer: "拝見",
        acceptedAnswers: ["拝見", "はいけん", "拝見いたしました"],
        hint: "はいけん (حرفان كانجي)",
        explanation: "拝見 (はいけん) هي الصيغة المتواضعة الصحيحة.",
      },
      {
        id: "ja-l1-q3",
        subKind: "tf",
        prompt: "正誤問題：修正した資料の提出期限は明日の午後五時です。",
        options: ["正しい (TRUE)", "誤り (FALSE)"],
        answer: "誤り (FALSE)",
        hint: "انتبه للساعة المذكورة بدقة",
        explanation: "الموعد النهائي المذكور هو العاشرة صباح الغد 午前十時.",
      },
    ],
  },
  {
    title: "JLPT N4–N3 留学生窓口 · إجراءات السكن والتأشيرة في الجامعة",
    durationLabel: "1:20 Japanese Audio",
    keywords: ["必要", "準備", "約束", "水曜日"],
    script:
      "女：すみません、来月から学生寮に入りたいのですが、申請に必要な書類は何ですか。\n" +
      "男：入寮申込書と、在学証明書、それからパスポートのコピーが必要になります。提出期限は今週の水曜日午後四時までですので、お忘れなく。\n" +
      "女：分かりました。写真も二枚準備したほうがいいでしょうか。\n" +
      "男：いいえ、写真はオンライン登録のときにアップロードするので、紙で持ってくる必要はありませんよ。",
    questions: [
      {
        id: "ja-l2-q1",
        subKind: "mcq",
        prompt: "留学生は窓口に何を持っていく必要がありますか。",
        options: [
          "申込書・在学証明書・パスポートのコピー",
          "証明写真二枚と成績証明書だけ",
          "卒業証明書と銀行カード",
          "来週の木曜日に写真三枚",
        ],
        answer: "申込書・在学証明書・パスポートのコピー",
        hint: "الصور الشخصية تُرفع إلكترونياً فقط",
        explanation: "يُشترط تقديم الاستمارة وإثبات القيد وصورة الجواز قبل الأربعاء.",
      },
      {
        id: "ja-l2-q2",
        subKind: "fill",
        prompt: "書類の提出期限は今週の水曜日午後 ____ 時までです。（أدخل الرقم）",
        answer: "4",
        acceptedAnswers: ["4", "四", "よじ"],
        hint: "水曜日午後...",
        explanation: "الموعد النهائي هو الرابعة مساءً (午後四時).",
      },
    ],
  },
  {
    title: "EJU・JLPT N1 大学講義 · محاضرة عن إعادة تدوير البلاستيك الحيوي",
    durationLabel: "1:55 Japanese Audio",
    keywords: ["不可欠", "妥当", "解消", "余儀なくされる"],
    script:
      "教授：本日は生分解性プラスチックの普及と課題について考えます。一見すると環境に優しい素材に思えますが、専用の堆肥化施設が不足している地域では、通常のプラスチックと混ざってしまい、かえってリサイクル効率を下げる場合もあります。したがって、素材の開発だけでなく、回収ルートの整備と市民への正確な周知が不可欠なのです。",
    questions: [
      {
        id: "ja-l3-q1",
        subKind: "mcq",
        prompt: "教授によると、生分解性プラスチックがリサイクル効率を下げてしまう原因は何ですか。",
        options: [
          "専用施設が不足し通常プラスチックと混ざるため",
          "製造価格が紙より百倍高いため",
          "太陽光に当たるとすぐ消えてしまうため",
          "法律で使用が全面禁止されたため",
        ],
        answer: "専用施設が不足し通常プラスチックと混ざるため",
        hint: "専用の堆肥化施設が不足している地域...",
        explanation: "اختلاط المواد بسبب نقص منشآت المعالجة المتخصصة يقلص كفاءة التدوير.",
      },
    ],
  },
];

const JA_READING_POOL: ExamReadingPassage[] = [
  {
    title: "JLPT N2–N1 読解問題 (1) · العمل المرن والتواصل",
    subtitle: "Japanese Academic & Critical Reading",
    paragraphs: [
      {
        label: "A",
        text: "近年、都市部における働き方の多様化に伴い、テレワークを導入する企業が急増している。通勤時間の削減という大きな利点がある一方で、社員同士の偶発的なコミュニケーションが減少する傾向にあることも指摘されている。",
      },
      {
        label: "B",
        text: "したがって、単に在宅勤務を全面的に義務化するのではなく、業務の性質や現場の課題を正確に把握した上で、対面とオンラインを柔軟に組み合わせる取り組みが不可欠となっている。",
      },
    ],
    questions: [
      {
        id: "ja-r1-q1",
        subKind: "mcq",
        prompt: "筆者が B 段落で最も重視している働き方の工夫は何ですか。",
        options: [
          "現場の課題を踏まえ、対面とオンラインを柔軟に組み合わせること",
          "すべての企業で対面出社を完全に禁止すること",
          "通勤時間を増やして社員同士の会話を強制すること",
          "オンライン会議ソフトウェアの使用を停止すること",
        ],
        answer: "現場の課題を踏まえ、対面とオンラインを柔軟に組み合わせること",
        paragraphLabel: "B",
        evidenceSentence: "対面とオンラインを柔軟に組み合わせる取り組みが不可欠となっている。",
        explanation: "ترى الفقرة B ضرورة المزج المرن بين الحضوري والرقمي بناءً على طبيعة العمل.",
      },
      {
        id: "ja-r1-q2",
        subKind: "fill",
        prompt: "本文からの抜き出し：対面の会話が減ることについて、筆者は「減少する____にある」と述べています。",
        answer: "傾向",
        acceptedAnswers: ["傾向", "けいこう"],
        paragraphLabel: "A",
        evidenceSentence: "偶発的なコミュニケーションが減少する傾向にあることも指摘されている。",
        explanation: "النص يستخدم التركيب 減少する傾向にある.",
      },
    ],
  },
  {
    title: "JLPT N1 評論文 (2) · القراءة التحليلية للثقافة والبيانات",
    subtitle: "EJU & JLPT N1 Inference & Author Stance",
    paragraphs: [
      {
        label: "A",
        text: "デジタル技術の進展により、あらゆる行動が数値化され、効率を基準に評価される社会になりつつある。確かに、客観的なデータに基づく判断は、主観的な思い込みを排し妥当な結論を導く上で有効だ。",
      },
      {
        label: "B",
        text: "しかし、数値に表れない人間的な信頼関係や長い時間をかけて育まれる創造性まで切り捨ててしまえば、組織の活力は次第に失われかねない。数字はあくまで判断を助ける道具に過ぎないのである。",
      },
    ],
    questions: [
      {
        id: "ja-r2-q1",
        subKind: "mcq",
        prompt: "「数字はあくまで判断を助ける道具に過ぎない」と述べる筆者の意図に最も近いものはどれですか。",
        options: [
          "数値データに頼り切り、数値化できない価値を見落としてはならない",
          "現代社会ではデータを集めること自体が無意味である",
          "組織の活力を高めるために数学教育を廃止すべきだ",
          "主観的な思い込みだけで重要な決定を下すほうがよい",
        ],
        answer: "数値データに頼り切り、数値化できない価値を見落としてはならない",
        paragraphLabel: "B",
        evidenceSentence: "数字はあくまで判断を助ける道具に過ぎないのである。",
        explanation: "〜に過ぎない يقلل من إطلاقية الأرقام لتأكيد أنها أداة مساعدة فقط وليست بديلاً عن الثقة والإبداع.",
      },
    ],
  },
];

/* ============================================================================
   KOREAN (TOPIK I & II Grades 1–6, KLAT, KIIP, EPS-TOPIK) AUTHENTIC CONTENT BANK
   ============================================================================ */

type TaggedTopikVocab = Omit<ExamVocabItem, "id"> & { minGrade: number };

const TOPIK_TAGGED_POOL: TaggedTopikVocab[] = [
  {
    minGrade: 1,
    term: "준비하다",
    reading: "junbihada",
    toneOrTag: "TOPIK I (1급) · Verb",
    arabic: "يستعدّ / يُجهّز",
    collocation: "시험을 열심히 준비하다",
    contextSentence: "한국 유학을 가기 위해 매일 한국어를 준비하고 있어요.",
    contextArabic: "للالتحاق بالدراسة في كوريا، أستعد باللغة الكورية كل يوم.",
    examTip: "فعل أساسي في TOPIK I و EPS-TOPIK.",
  },
  {
    minGrade: 1,
    term: "안전",
    reading: "anjeon",
    toneOrTag: "EPS-TOPIK / 1–2급 · Noun",
    arabic: "السلامة والأمان",
    collocation: "안전 수칙을 지키다",
    contextSentence: "작업장에서는 항상 안전모와 안전화를 착용해야 합니다.",
    contextArabic: "في موقع العمل يجب ارتداء خوذة السلامة وحذاء السلامة دائماً.",
    examTip: "مفردة إلزامية في اختبارات العمل الكوري EPS-TOPIK.",
  },
  {
    minGrade: 2,
    term: "덕분에",
    reading: "deokbune",
    toneOrTag: "TOPIK 2–3급 · Expression",
    arabic: "بفضلِ (تستخدم للنتيجة الإيجابية)",
    collocation: "선생님 덕분에 합격하다",
    contextSentence: "꾸준히 도와주신 선생님 덕분에 장학금을 받을 수 있었습니다.",
    contextArabic: "بفضل الأستاذ الذي ساعدني باستمرار، تمكنت من الحصول على المنحة.",
    examTip: "فخ شهير في TOPIK: 덕분에 للإيجاب فقط، بينما 때문에 للسبب العام/السلبي.",
  },
  {
    minGrade: 3,
    term: "효율성",
    reading: "hyoyulseong",
    toneOrTag: "TOPIK II · Noun (效率性)",
    arabic: "الكفاءة والفاعلية",
    collocation: "업무 효율성을 높이다",
    contextSentence: "새로운 협업 도구를 도입한 후 업무 효율성이 크게 향상되었다.",
    contextArabic: "بعد اعتماد أداة التعاون الجديدة، ارتفعت كفاءة العمل بدرجة كبيرة.",
    examTip: "مفردة ذات جذر صيني-كوري (Hanja) تتكرر في أسئلة الرسوم البيانية Q53.",
  },
  {
    minGrade: 3,
    term: "그럼에도 불구하고",
    reading: "geureomedo bulguhago",
    toneOrTag: "TOPIK II · Connective",
    arabic: "وعلى الرغم من ذلك كله",
    collocation: "초기 비용에도 불구하고",
    contextSentence: "초기 예산이 부족했다. 그럼에도 불구하고 연구진은 실험을 포기하지 않았다.",
    contextArabic: "كانت الميزانية الأولية شحيحة، ومع ذلك لم يتخلَّ الباحثون عن التجربة.",
    examTip: "أداة ربط رئيسية في أسئلة ملء الفراغ المنطقي Q13–15 في TOPIK II.",
  },
  {
    minGrade: 3,
    term: "극복하다",
    reading: "geukbokada",
    toneOrTag: "TOPIK II · Verb",
    arabic: "يتغلّب على (عائق / أزمة)",
    collocation: "위기를 슬기롭게 극복하다",
    contextSentence: "꾸준한 훈련을 통해 그는 언어 장벽을 성공적으로 극복했다.",
    contextArabic: "من خلال التدريب المستمر، تغلب بنجاح على حاجز اللغة.",
    examTip: "يتلازم مع 한계 (حدود)، 위기 (أزمة)، 어려움 (صعوبة).",
  },
  {
    minGrade: 4,
    term: "추세",
    reading: "chuse",
    toneOrTag: "TOPIK 4–6 · Noun",
    arabic: "اتجاه متصاعد / ميل إحصائي عام",
    collocation: "증가하는 추세다",
    contextSentence: "최근 친환경 제품 소비가 꾸준히 늘어나는 추세를 보이고 있다.",
    contextArabic: "في الآونة الأخيرة، يُظهر استهلاك المنتجات الصديقة للبيئة اتجاهاً متزايداً باستمرار.",
    examTip: "عبارة ذهبية لسؤال الكتابة TOPIK #53 لوصف المخططات البيانية.",
  },
  {
    minGrade: 3,
    term: "반면에",
    reading: "banmyeone",
    toneOrTag: "TOPIK 3–5 · Connective",
    arabic: "في المقابل / على النقيض",
    collocation: "A인 반면에 B이다",
    contextSentence: "온라인 강의는 시간 활용이 자유로운 반면에 자기 관리가 필수적이다.",
    contextArabic: "الدروس الرقمية مرنة في توقيتها، وفي المقابل تتطلب انضباطاً ذاتياً أساسياً.",
    examTip: "أداة التوازن الحاسمة في مقال الرأي TOPIK #54.",
  },
  {
    minGrade: 4,
    term: "필수적",
    reading: "pilsujeok",
    toneOrTag: "TOPIK 4–6 · Noun/Adj",
    arabic: "ضروري لا غنى عنه",
    collocation: "필수적인 조건",
    contextSentence: "정확한 통계 분석은 합리적인 정책 수립에 필수적인 요소이다.",
    contextArabic: "التحليل الإحصائي الدقيق عنصر أساسي لا غنى عنه في صياغة السياسات الرشيدة.",
    examTip: "نطق خاص بالتشديد: pil-ssu-jeok.",
  },
  {
    minGrade: 4,
    term: "완화하다",
    reading: "wanhwahada",
    toneOrTag: "TOPIK 5–6 · Verb",
    arabic: "يُخفف من حدة (الازدحام / التوتر / القوانين)",
    collocation: "교통 혼잡을 완화하다",
    contextSentence: "심야 버스 노선 확충은 출퇴근 시간대의 혼잡을 크게 완화했다.",
    contextArabic: "أسهم توسيع خطوط الحافلات الليلية بشكل كبير في تخفيف ازدحام ساعات التنقل.",
    examTip: "يعادل reduce/mitigate في القراءة الصحفية الكورية.",
  },
  {
    minGrade: 4,
    term: "주목하다",
    reading: "jumokada",
    toneOrTag: "TOPIK 4–6 · Verb",
    arabic: "يركّز الانتباه على / يسلط الضوء على",
    collocation: "변화에 주목할 필요가 있다",
    contextSentence: "전문가들은 인공지능 기술이 노동 시장에 미칠 변화에 주목하고 있다.",
    contextArabic: "يركز الخبراء أنظارهم على التغييرات التي سيحدثها الذكاء الاصطناعي في سوق العمل.",
    examTip: "يأخذ دائماً الأداة 에 (에 주목하다).",
  },
  {
    minGrade: 4,
    term: "객관적",
    reading: "gaekgwanjeok",
    toneOrTag: "TOPIK 4–6 · Noun/Adj",
    arabic: "موضوعي محايد",
    collocation: "객관적인 시각",
    contextSentence: "사회 문제를 다룰 때는 객관적인 근거를 제시해야 설득력이 높아진다.",
    contextArabic: "عند تناول القضايا الاجتماعية، يزداد الإقناع بتقديم أدلة موضوعية.",
    examTip: "عكسه 주관적 (ذاتي/شخصي).",
  },
  {
    minGrade: 5,
    term: "도모하다",
    reading: "domohada",
    toneOrTag: "TOPIK 6 · Verb",
    arabic: "يسعى لتحقيق / يعزز (النمو / التعايش)",
    collocation: "상호 발전을 도모하다",
    contextSentence: "두 기관은 공동 연구를 통해 기술 혁신과 상생을 도모하기로 했다.",
    contextArabic: "قررت المؤسستان تعزيز الابتكار التقني والمنفعة المتبادلة عبر البحث المشترك.",
    examTip: "كلمة مفضلة في خاتمات مقالات المستوى السادس TOPIK 6급.",
  },
  {
    minGrade: 5,
    term: "비롯해",
    reading: "birothe",
    toneOrTag: "TOPIK II · Expression",
    arabic: "بدءاً من / وعلى رأسها",
    collocation: "서울을 비롯해 전국에서",
    contextSentence: "청년층을 비롯해 전 세대에서 디지털 학습 수요가 빠르게 늘고 있다.",
    contextArabic: "يتزايد الطلب على التعلم الرقمي سريعاً لدى جميع الأجيال، وفي مقدمتها فئة الشباب.",
    examTip: "يسبق الاسم المفعول به 을/를: A을/를 비롯해(서).",
  },
  {
    minGrade: 5,
    term: "근본적",
    reading: "geunbonjeok",
    toneOrTag: "TOPIK 5–6 · Noun/Adj",
    arabic: "جذري / أساسي من الجذور",
    collocation: "근본적인 해결책",
    contextSentence: "단기 처방보다는 근본적인 원인을 찾아 해결하는 것이 중요하다.",
    contextArabic: "الأهم من الحلول المؤقتة هو كشف الأسباب الجذرية ومعالجتها.",
    examTip: "تتلازم مع 원인 (سبب) أو 해결책 (حل).",
  },
];

export const TOPIK_VOCAB_POOL: Omit<ExamVocabItem, "id">[] = TOPIK_TAGGED_POOL.map(
  ({ minGrade: _omit, ...rest }) => rest,
);

export function getTopikVocabForStage(stageNumber: number): Omit<ExamVocabItem, "id">[] {
  const tierIdx = Math.floor((Math.max(1, stageNumber) - 1) / 40); // 0=1급..5=6급
  const currentGrade = Math.min(6, tierIdx + 1);
  const filtered = TOPIK_TAGGED_POOL.filter(
    (w) => w.minGrade <= Math.min(6, currentGrade + 1) && w.minGrade >= Math.max(1, currentGrade - 2),
  );
  const pool = filtered.length >= 8 ? filtered : TOPIK_TAGGED_POOL;
  return pool.map(({ minGrade: _omit, ...rest }) => rest);
}

export const TOPIK_GRAMMAR_DRILLS: ExamGrammarDrill[] = [
  {
    category: "TOPIK I Positive Reason (덕분에 vs 때문에)",
    prompt: "اختر التعبير الصحيح للامتنان عند تحقق نتيجة إيجابية (نجحتُ بفضل مساعدة الأستاذ):",
    snippet: "선생님께서 잘 가르쳐 주신 ____ 시험에 합격했습니다.",
    options: ["덕분에", "바람에", "탓에", "마당에"],
    answer: "덕분에",
    explanation: "تُستخدم 덕분에 مع النتائج الإيجابية والامتنان، بينما 바람에 و 탓에 للنتائج غير المرغوبة.",
  },
  {
    category: "TOPIK II Reason vs Negative Cause (-느라고 vs -기 때문에)",
    prompt: "اختر الصيغة الصحيحة لتعليل نتيجة غير متوقعة في الحاضر/الماضي «بسبب الانشغال بالتحضير، لم أنم»:",
    snippet: "발표 자료를 준비하____ 어젯밤 한숨도 자지 못했어요.",
    options: ["느라고", "기 위해서", "는 편이라", "더라도"],
    answer: "느라고",
    explanation: "-느라고 تدل على أن نفس الفاعل انشغل بفعلٍ ما فنتج عنه أثر سلبي أو تعب.",
  },
  {
    category: "Formal Written Plain Style (한다체 - Q53/Q54)",
    prompt: "أي نهاية فعل مطلوبة إلزامياً في مقالات الكتابة الرسمية TOPIK #53 و #54؟",
    snippet: "기술의 발전은 생활의 편의를 ____.",
    options: ["가져왔다", "가져왔어요", "가져왔습니다요", "가져왔군요"],
    answer: "가져왔다",
    explanation: "كتابة TOPIK الأكاديمية تفرض صيغة 한다체 (-다 / -았다) بدلاً من الصيغة المحكية -어요/습니다.",
  },
  {
    category: "Concessive Linker (-음에도 불구하고)",
    prompt: "أكمل الجملة بتعبير التنازل الرسمي بعد الاسم «التكلفة العالية»:",
    snippet: "높은 비용____ 많은 시민들이 친환경 교통을 선택했다.",
    options: ["에도 불구하고", "덕분에", "뿐만 아니라", "에 따라서"],
    answer: "에도 불구하고",
    explanation: "الاسم + 에도 불구하고 = على الرغم من [الاسم].",
  },
  {
    category: "Indirect Quotation (-다고 하다)",
    prompt: "اختر النقل الصحيح لصفة «النتائج مرضية» في أسلوب التقرير الصحفي:",
    snippet: "설문 조사 결과 응답자의 80%가 만족한____ 나타났다.",
    options: ["다고", "라고", "자고", "냐고"],
    answer: "다고",
    explanation: "نقل الفعل في الحاضر يأخذ -(ㄴ/는)다고 في الجمل الخبرية غير المباشرة.",
  },
];

export const TOPIK_SENTENCE_BUILDS: ExamSentenceBuildSpec[] = [
  {
    arabicMeaning: "بفضل مساعدة الأستاذ، تمكنت من النجاح في الاختبار.",
    grammarPoint: "덕분에 (TOPIK I–II)",
    tokens: ["선생님의", "도움", "덕분에", "이번", "시험에", "합격할 수", "있었습니다."],
  },
  {
    arabicMeaning: "على الرغم من الصعوبات الأولية، حقق المشروع نجاحاً كبيراً.",
    grammarPoint: "에도 불구하고 (TOPIK II)",
    tokens: ["초기의", "어려움", "에도", "불구하고", "이번", "사업은", "성공을", "거두었다."],
  },
  {
    arabicMeaning: "يتزايد استخدام النقل النظيف تدريجياً في المدن الكبرى.",
    grammarPoint: "-는 추세이다 (TOPIK #53)",
    tokens: ["대도시에서", "친환경", "교통", "이용이", "점차", "늘어나는", "추세이다."],
  },
  {
    arabicMeaning: "من المهم تقديم أدلة موضوعية لدعم الرأي.",
    grammarPoint: "객관적 근거 + -는 것이 중요하다",
    tokens: ["주장을", "뒷받침할", "객관적인", "근거를", "제시하는", "것이", "중요하다."],
  },
];

const KO_LISTENING_POOL: ExamListeningBlock[] = [
  {
    title: "TOPIK II 듣기 실전 대화 (1) · استطلاع مسارات الدراجات",
    durationLabel: "1:35 Korean Audio",
    keywords: ["효율성", "완화하다", "주목하다", "객관적"],
    script:
      "남자: 김 팀장님, 이번 달 도심 자전거 도로 확장 계획에 대한 시민 설문 결과를 정리해 보았습니다.\n" +
      "여자: 고생 많았어요. 처음에는 상가 앞 주차를 줄이면 반대가 많을 줄 알았는데, 결과는 어떤가요?\n" +
      "남자: 의외로 응답자의 칠십 퍼센트 이상이 출퇴근 혼잡 완화와 환경 개선을 이유로 찬성했습니다. 다만, 야간 조명 시설 부족은 반드시 개선해야 할 점으로 꼽혔습니다.\n" +
      "여자: 그렇군요. 그럼 다음 주 화요일 보고서에는 찬성 비율뿐 아니라 객관적인 안전 대책도 꼭 함께 포함해 주세요.",
    questions: [
      {
        id: "ko-l1-q1",
        subKind: "mcq",
        prompt: "시민들이 개선이 필요하다고 지적한 핵심 사항은 무엇입니까?",
        options: [
          "야간 조명 시설의 확충",
          "자전거 도로 전면 폐쇄",
          "상가 주차 요금의 세 배 인상",
          "주말 버스 운행 중단",
        ],
        answer: "야간 조명 시설의 확충",
        hint: "반드시 개선해야 할 점",
        explanation: "حدد المواطنون نقص الإضاءة الليلية (야간 조명 시설 부족) كنقطة يجب تحسينها.",
      },
      {
        id: "ko-l1-q2",
        subKind: "fill",
        prompt: "설문 응답자 중 확장에 찬성한 비율은 약 ____% 이상입니다.",
        answer: "70",
        acceptedAnswers: ["70", "칠십"],
        hint: "칠십 퍼센트 이상",
        explanation: "النسبة المذكورة هي أكثر من سبعين بالمئة (칠십 퍼센트).",
      },
    ],
  },
  {
    title: "TOPIK I / KIIP 생활 안내 (2) · إرشادات السلامة في مركز الثقافة والمصنع",
    durationLabel: "1:20 Korean Audio",
    keywords: ["안전", "준비하다", "덕분에", "토요일"],
    script:
      "안내 방송: 외국인 근로자와 유학생 여러분께 알려 드립니다. 이번 주 토요일 오전 열 시부터 문화 센터 이층 강당에서 무료 건강 검진과 안전 교육이 진행됩니다. 참가하실 분들은 신분증을 꼭 준비해 오시고, 점심 식사는 주최 측에서 무료로 제공할 예정입니다.",
    questions: [
      {
        id: "ko-l2-q1",
        subKind: "mcq",
        prompt: "이 안내 방송을 듣고 참가자가 반드시 챙겨야 하는 것은 무엇입니까?",
        options: ["신분증", "직접 만든 점심 도시락", "교재 구입비", "개인 노트북"],
        answer: "신분증",
        hint: "꼭 준비해 오시고...",
        explanation: "تؤكد الإذاعة على إحضار الهوية الشخصية فقط بينما الغداء مجاني.",
      },
    ],
  },
];

const KO_READING_POOL: ExamReadingPassage[] = [
  {
    title: "TOPIK II 심화 독해 (1) · التوازن مع التعليم الرقمي",
    subtitle: "TOPIK Grades 4–6 Passage Analysis",
    paragraphs: [
      {
        label: "가",
        text: "최근 인공지능을 활용한 맞춤형 학습 프로그램이 빠르게 확산되고 있다. 학습자의 취약 영역을 즉시 분석해 준다는 점에서 학습 효율성을 높이는 데 큰 역할을 하고 있다.",
      },
      {
        label: "나",
        text: "그러나 이러한 편의성에도 불구하고 스스로 문제를 끝까지 고민하는 능력이 약화될 수 있다는 우려도 적지 않다. 따라서 기술의 장점을 활용하는 반면에 비판적 사고 훈련을 병행하는 균형 잡힌 접근이 필수적이다.",
      },
    ],
    questions: [
      {
        id: "ko-r1-q1",
        subKind: "mcq",
        prompt: "글쓴이가 (나) 문단에서 주장하는 핵심 내용은 무엇입니까?",
        options: [
          "기술의 장점 활용과 비판적 사고 훈련을 함께 균형 있게 병행해야 한다",
          "모든 디지털 학습 도구를 즉시 사용 중단해야 한다",
          "기초 사고력 훈련은 현대 교육에서 더 이상 필요하지 않다",
          "학생들에게 점수 평가를 완전히 없애야 한다",
        ],
        answer: "기술의 장점 활용과 비판적 사고 훈련을 함께 균형 있게 병행해야 한다",
        paragraphLabel: "나",
        evidenceSentence: "비판적 사고 훈련을 병행하는 균형 잡힌 접근이 필수적이다.",
        explanation: "الفقرة تدعو للجمع المتوازن بين التقنية وتدريب التفكير النقدي.",
      },
      {
        id: "ko-r1-q2",
        subKind: "fill",
        prompt: "빈칸 채우기: 인공지능 학습 도구는 취약점을 바로 찾아내어 학습 ____을 높여 줍니다.",
        answer: "효율성",
        acceptedAnswers: ["효율성"],
        paragraphLabel: "가",
        evidenceSentence: "학습 효율성을 높이는 데 큰 역할을 하고 있다.",
        explanation: "الكلمة النصية هي 효율성 (الكفاءة).",
      },
    ],
  },
  {
    title: "TOPIK II 고득점 사설 (2) · التغير الديموغرافي والعمل المستدام",
    subtitle: "TOPIK 5–6급 News Editorial Analysis",
    paragraphs: [
      {
        label: "가",
        text: "청년층을 비롯해 전 세대에서 삶의 질을 중시하는 가치가 확산되면서, 단순 임금 수준보다 근무 환경의 유연성을 선택하는 경향이 두드러지고 있다.",
      },
      {
        label: "나",
        text: "이에 기업들도 단기 인력 충원에만 매달리기보다는, 근로자의 장기적 성장과 복지를 함께 도모하는 근본적인 제도 개편에 나서고 있다.",
      },
    ],
    questions: [
      {
        id: "ko-r2-q1",
        subKind: "mcq",
        prompt: "최근 기업들이 인사 제도를 개편하는 배경으로 알맞은 것은 무엇입니까?",
        options: [
          "근무 환경의 유연성과 삶의 질을 중시하는 가치 확산",
          "임금을 전면 폐지하기 위해서",
          "청년층의 해외 이주를 막기 위한 강제 명령",
          "사무실 건물을 모두 매각하기 위해서",
        ],
        answer: "근무 환경의 유연성과 삶의 질을 중시하는 가치 확산",
        paragraphLabel: "가",
        evidenceSentence: "단순 임금 수준보다 근무 환경의 유연성을 선택하는 경향이 두드러지고 있다.",
        explanation: "تربط الفقرة بين تغير أولويات العاملين وإعادة هيكلة بيئة العمل.",
      },
    ],
  },
];

export function buildJapaneseBlocks(domainArabic: string, stageNumber: number): {
  listening: ExamListeningBlock[];
  reading: ExamReadingPassage;
  speaking: ExamSpeakingCue[];
  writing: ExamWritingPrompt[];
} {
  const tierIdx = Math.floor((Math.max(1, stageNumber) - 1) / 40);
  const first = JA_LISTENING_POOL[(tierIdx + stageNumber) % JA_LISTENING_POOL.length];
  const second = JA_LISTENING_POOL[(tierIdx + stageNumber + 1) % JA_LISTENING_POOL.length];
  const reading = JA_READING_POOL[(tierIdx + stageNumber) % JA_READING_POOL.length];

  return {
    listening: [
      { ...first, title: `${first.title} · مرحلة ${stageNumber} (${domainArabic})` },
      { ...second, title: `${second.title} · مرحلة ${stageNumber}` },
    ],
    reading: { ...reading, title: `${reading.title} · مرحلة ${stageNumber}` },
    speaking: [
      {
        partLabel: "BJT / JLPT Oral Simulation",
        question: "効率的な学習や業務の進め方について、あなたの考えを敬語を使って説明してください。",
        bullets: ["現状の課題を把握する", "具体的な改善策を述べる"],
        modelAnswer:
          "まずは現状の課題を正確に把握することが不可欠だと考えております。その上で、優先順位を徹底的に見直し、無理なく続けられる仕組みへ改善することが大切です。",
        keyExpressions: ["把握する", "徹底的", "改善する", "〜ております"],
      },
    ],
    writing: [
      {
        id: "ja-w-1",
        taskLabel: "EJU / BJT Formal Email & Essay",
        targetLengthLabel: "180 – 350 Characters",
        prompt: "オンライン学習の長所と課題について、〜にもかかわらず や 〜傾向にある を使って意見をまとめなさい。",
        arabicGuide: "اكتب فقرة يابانية مترابطة توضح إيجابيات التعليم الرقمي وتحدياته بصيغة رسمية.",
        modelAnswer:
          "近年、教育現場ではデジタル教材が普及する傾向にある。時間や場所を選ばず学べるという利点があるにもかかわらず、自ら計画を立てて継続する力がいっそう求められている。したがって、主体的な学習習慣の定着が不可欠である。",
        rubricChecklist: ["توظيف أسلوب だ・である الرسمي", "ربط صحيح لـ にもかかわらず", "دقة استخدام الأدوات النحوية"],
      },
    ],
  };
}

export function buildKoreanBlocks(domainArabic: string, stageNumber: number): {
  listening: ExamListeningBlock[];
  reading: ExamReadingPassage;
  speaking: ExamSpeakingCue[];
  writing: ExamWritingPrompt[];
} {
  const tierIdx = Math.floor((Math.max(1, stageNumber) - 1) / 40);
  const first = KO_LISTENING_POOL[(tierIdx + stageNumber) % KO_LISTENING_POOL.length];
  const second = KO_LISTENING_POOL[(tierIdx + stageNumber + 1) % KO_LISTENING_POOL.length];
  const reading = KO_READING_POOL[(tierIdx + stageNumber) % KO_READING_POOL.length];

  return {
    listening: [
      { ...first, title: `${first.title} · مرحلة ${stageNumber} (${domainArabic})` },
      { ...second, title: `${second.title} · مرحلة ${stageNumber}` },
    ],
    reading: { ...reading, title: `${reading.title} · مرحلة ${stageNumber}` },
    speaking: [
      {
        partLabel: "TOPIK Speaking & KLAT Interview",
        question: "현대 사회에서 일과 삶의 균형을 유지하기 위해 어떤 노력이 필요하다고 생각합니까?",
        bullets: ["업무 효율성 개선", "휴식 시간의 보장"],
        modelAnswer:
          "무엇보다 불필요한 회의를 줄여 업무 효율성을 높이는 것이 중요합니다. 그럼에도 불구하고 일시적인 변화만으로는 부족하기 때문에, 제도와 인식의 근본적인 개선을 함께 도모해야 합니다.",
        keyExpressions: ["효율성", "그럼에도 불구하고", "근본적", "도모하다"],
      },
    ],
    writing: [
      {
        id: "ko-w-1",
        taskLabel: "TOPIK II Q53–54 Academic Essay",
        targetLengthLabel: "200 – 600자 (한다체)",
        prompt: "비대면 학습의 증가 추세와 올바른 활용 방안에 대해 한다체로 서술하시오.",
        arabicGuide: "التزم بصيغة الكتابة الأكاديمية 한다체 (-다 / -았다) وتجنب -요 تماماً.",
        modelAnswer:
          "최근 디지털 기반 비대면 학습이 꾸준히 증가하는 추세를 보이고 있다. 시간과 공간의 제약을 완화한다는 장점이 있는 반면에 자기 주도적 학습 태도가 뒷받침되지 않으면 집중력이 저하될 수 있다. 따라서 객관적인 목표 설정과 지속적인 점검이 필수적이다.",
        rubricChecklist: ["التزام تام بصيغة 한다체", "استخدام 반면에 و 필수적이다 بدقة", "ترابط فقرات واضح"],
      },
    ],
  };
}
