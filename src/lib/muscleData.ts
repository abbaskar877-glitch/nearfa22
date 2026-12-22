export type MuscleRegionId =
  | "head_neck"
  | "thorax_abdomen"
  | "back_shoulder"
  | "upper_limb"
  | "pelvis_thigh"
  | "leg_foot";

export interface MuscleRecord {
  id: string;
  nameEn: string;
  nameLatin: string;
  nameAr: string;
  region: MuscleRegionId;
  paired: boolean;
  summaryAr: string;
  originAr: string;
  insertionAr: string;
  innervationEnAr: string;
  actionAr: string;
  clinicalNotesAr: string;
  preferredViewOffset?: [number, number, number];
}

export const MUSCLE_REGIONS: Array<{
  id: MuscleRegionId | "all";
  labelAr: string;
}> = [
  { id: "all", labelAr: "الجسم الكامل" },
  { id: "head_neck", labelAr: "الرأس والعنق" },
  { id: "thorax_abdomen", labelAr: "الصدر والبطن" },
  { id: "back_shoulder", labelAr: "الظهر والكتف" },
  { id: "upper_limb", labelAr: "الطرف العلوي" },
  { id: "pelvis_thigh", labelAr: "الحوض والفخذ" },
  { id: "leg_foot", labelAr: "الساق والقدم" },
];

export const ANATOMY_MUSCLES: MuscleRecord[] = [
  // ===================== HEAD & NECK =====================
  {
    id: "frontalis_temporalis",
    nameEn: "Occipitofrontalis & Epicranial Aponeurosis",
    nameLatin: "M. occipitofrontalis & Galea aponeurotica",
    nameAr: "العضلة القذالية الجبهية والخوذة السفاقية",
    region: "head_neck",
    paired: true,
    summaryAr:
      "تشمل البطن الجبهي والبطن القذالي المرتبطين عبر الخوذة السفاقية (Galea Aponeurotica) لرفع الحاجبين وتحريك فروة الرأس.",
    originAr:
      "الجبهية: الخوذة السفاقية؛ القذالية: الثلثان الوحشيان للخط القفوي العلوي والناتئ الخشائي.",
    insertionAr: "أدمة الحاجبين والخط القفوي الأعلى والخوذة السفاقية.",
    innervationEnAr: "العصب الوجهي (CN VII — الفروع الصدغية والأذنية الخلفية)",
    actionAr: "رفع الحاجبين، تجعيد الجبهة أفقياً، وسحب فروة الرأس للخلف.",
    clinicalNotesAr:
      "شلل بيل (LMN CN VII) يفقد المريض القدرة على تجعيد الجبهة بالجانب المصاب على عكس الآفة القشرية المركزية (UMN)؛ وتمزق الخوذة السفاقية يباعد جروح الفروة بشدة.",
    preferredViewOffset: [0.42, 0.14, 0.90],
  },
  {
    id: "orbicularis_facial",
    nameEn: "Orbicularis Oculi & Upper Facial Muscles",
    nameLatin: "M. orbicularis oculi, corrugator & procerus",
    nameAr: "العضلة الدويرية العينية وعضلات الحاجب والأنف",
    region: "head_neck",
    paired: true,
    summaryAr:
      "مجموعة عضلات التعبير الوجهي العلوية: الدويرية العينية لإغلاق الجفون وعصر الدمع، ومغضنة الحاجب والناحلة والأنفية.",
    originAr: "الرباط الجفني الأنسي، القوس فوق الحجاج، والعظم الأنفي.",
    insertionAr: "أدمة الجفون والقطب وجلد الأنف.",
    innervationEnAr: "العصب الوجهي (CN VII — الفروع الصدغية والوجنية)",
    actionAr: "إغلاق الجفون (طرف العين والغمز القوي)، تقطيب الحاجبين، وتوسيع أو تضييق المنخرين.",
    clinicalNotesAr:
      "إصابة العصب السابع تسبب «عين الأرنب» (Lagophthalmos) وغياب منعكس القرنية (الطرف الصادر Efferent Limb).",
    preferredViewOffset: [0.22, 0.05, 0.98],
  },
  {
    id: "orbicularis_oris_perioral",
    nameEn: "Orbicularis Oris, Zygomaticus & Buccinator",
    nameLatin: "M. orbicularis oris, zygomaticus & buccinator",
    nameAr: "الدويرية الفموية والوجنية والمبوقة",
    region: "head_neck",
    paired: false,
    summaryAr:
      "عضلات الفم والوجنة المسؤولة عن الابتسام، ضم الشفتين، النطق، وتثبيت الطعام بين الأسنان أثناء المضغ (المبوقة).",
    originAr: "العظم الوجني، الفك العلوي، الرفاء الجناحي الفكي السفلي، وزاوية الفم (Modiolus).",
    insertionAr: "أدمة الشفتين العليا والسفلى ومرتكز زاوية الفم.",
    innervationEnAr: "العصب الوجهي (CN VII — الفروع الوجنية والشدقية والفكية السفلية)",
    actionAr: "ضم الشفتين وبروزهما، سحب زاويتي الفم بالابتسام، وضغط الخدين ضد الأسنان.",
    clinicalNotesAr:
      "شلل المبوقة يؤدي لتجمع الطعام في دهليز الفم؛ وتثقب القناة النكفية (Stensen) المبوقة مقابل الرحى العلوية الثانية.",
    preferredViewOffset: [0.26, 0.04, 0.96],
  },
  {
    id: "masseter",
    nameEn: "Masseter & Temporalis (Mastication)",
    nameLatin: "M. masseter & M. temporalis",
    nameAr: "العضلة الماضغة والصدغية",
    region: "head_neck",
    paired: true,
    summaryAr:
      "أقوى عضلتين رافعتين للفك السفلي: الماضغة الرباعية السميكة والصدغية المروحية؛ تغلقان الفك بقوة هائلة.",
    originAr: "الماضغة: القوس الوجنية؛ الصدغية: الحفرة الصدغية واللفافة الصدغية.",
    insertionAr: "فرع وزاوية الفك السفلي (الماضغة) والناتئ المنقاري (الصدغية).",
    innervationEnAr: "العصب الفكي السفلي — الفرع الثالث لثلاثي التوائم (CN V3)",
    actionAr: "رفع الفك السفلي وإغلاق الفم بقوة، وسحب الفك للخلف (ألياف الصدغية الخلفية).",
    clinicalNotesAr:
      "تختبر بنقره بالذقن (Jaw Jerk Reflex — CN V3 الحسي والحركي)؛ وتجتاز القناة النكفية السطح الوحشي للماضغة.",
    preferredViewOffset: [0.76, 0.04, 0.65],
  },
  {
    id: "pterygoids",
    nameEn: "Medial & Lateral Pterygoid Muscles",
    nameLatin: "Mm. pterygoidei medialis et lateralis",
    nameAr: "العضلتان الجناحيتان الأنسية والوحشية",
    region: "head_neck",
    paired: true,
    summaryAr:
      "العضلتان العميقتان للمضغ في الحفرة تحت الصدغية؛ الجناحية الوحشية هي العضلة الوحيدة التي تفتح الفك بسحب اللقمة للأمام.",
    originAr: "الصفيحة الجناحية الوحشية، الجناح الكبير للوتدي، وحدبة الفك العلوي.",
    insertionAr: "عنقة الفك السفلي والقرص المفصلي للمفصل الفكي الصدغي (الوحشية)؛ السطح الأنسي للزاوية (الأنسية).",
    innervationEnAr: "العصب الفكي السفلي (CN V3 — الجذع الأمامي والجذع الرئيسي)",
    actionAr: "تقديم الفك وفتح الفم والطحن الجانبي (الوحشية)؛ رفع الفك (الأنسية).",
    clinicalNotesAr:
      "عند إصابة CN V3 ينحرف الفك عند فتحه نحو الجانب المصاب بسبب دفع الجناحية الوحشية السليمة في الجهة المقابلة.",
    preferredViewOffset: [0.68, 0.04, 0.72],
  },
  {
    id: "sternocleidomastoid",
    nameEn: "Sternocleidomastoid & Platysma",
    nameLatin: "M. sternocleidomastoideus & Platysma",
    nameAr: "العضلة القصية الترقوية الحلمية والمبطحة",
    region: "head_neck",
    paired: true,
    summaryAr:
      "معلم تشريحي بارز يقسم العنق إلى مثلث أمامي ومثلث خلفي، وتمتد مائلة من قبضة القص والترقوة إلى الناتئ الخشائي خلف الأذن.",
    originAr: "رأس قصي من قبضة القص، ورأس ترقوي من الثلث الأنسي للترقوة.",
    insertionAr: "الناتئ الخشائي للعظم الصدغي والنصف الوحشي للخط القفوي العلوي.",
    innervationEnAr: "العصب الإضافي الشوكي (CN XI) + حسي C2–C3 (والمبطحة CN VII)",
    actionAr:
      "انقباض جانب واحد يثني العنق لنفس الجهة ويدير الذقن للجهة المقابلة؛ انقباض الجانبين يعطف العنق للأمام.",
    clinicalNotesAr:
      "تقلصها يسبب «الصعر» (Torticollis)؛ والمثلث بين رأسيها السفليين (مثلث سيديلوت) مدخل قثطرة الوريد الوداجي الباطن.",
    preferredViewOffset: [0.55, 0.06, 0.85],
  },
  {
    id: "suprahyoid_infrahyoid",
    nameEn: "Suprahyoid & Infrahyoid Strap Muscles",
    nameLatin: "Mm. suprahyoidei et infrahyoidei",
    nameAr: "العضلات فوق اللامية وتحت اللامية",
    region: "head_neck",
    paired: true,
    summaryAr:
      "تشمل ذات البطنين والضرسية اللامية والذقنية اللامية والإبرية اللامية (فوق اللامي)، والقصية اللامية والدرقية اللامية والكتفية اللامية (تحت اللامي).",
    originAr: "الفك السفلي، الناتئ الإبري، قبضة القص، والكتف.",
    insertionAr: "جسم وقرنا العظم اللامي والغضروف الدرقي.",
    innervationEnAr: "العروة الرقبية (Ansa Cervicalis C1–C3) + CN V3 / VII / XII لفوق اللامي",
    actionAr: "تثبيت العظم اللامي ورفعه وخفضه خلال البلع والكلام وفتح الفك السفلي.",
    clinicalNotesAr:
      "تُفصل العضلات تحت اللامية في خط المنتصف أثناء بضع الرغامى وجراحة الغدة الدرقية؛ وعضلة الضرسية اللامية تشكل أرضية الفم.",
    preferredViewOffset: [0.30, 0.04, 0.95],
  },
  {
    id: "scalenes_prevertebral",
    nameEn: "Scalene & Prevertebral Neck Muscles",
    nameLatin: "Mm. scaleni (anterior, medius, posterior) & M. longus colli",
    nameAr: "العضلات الأخمعية وأمام الفقار الرقبية",
    region: "head_neck",
    paired: true,
    summaryAr:
      "الأخمعية الأمامية والوسطى والخلفية مع طويلة العنق وطويلة الرأس؛ تشكل الحيز الأخمعي الذي يمر عبره الضفيرة العضدية والشريان تحت الترقوة.",
    originAr: "النواتئ المستعرضة للفقرات العنقية C2–C7.",
    insertionAr: "الضلع الأول (الأمامية والوسطى) والضلع الثاني (الخلفية) وأجسام الفقرات العنقية.",
    innervationEnAr: "الفروع الأمامية للأعصاب الرقبية (C3–C8)",
    actionAr: "رفع الضلعين الأول والثاني في الشهيق القسري وعطف العنق للأمام والجانب.",
    clinicalNotesAr:
      "تضخمها أو وجود ضلع رقبي يسبب «متلازمة مخرج الصدر» (Thoracic Outlet Syndrome)؛ ويمر العصب الحجابي أمام الأخمعية الأمامية.",
    preferredViewOffset: [0.65, 0.06, 0.76],
  },
  {
    id: "suboccipital_group",
    nameEn: "Suboccipital & Splenius Muscles",
    nameLatin: "Mm. suboccipitales & Mm. splenii",
    nameAr: "العضلات تحت القذالية والطحالية",
    region: "head_neck",
    paired: true,
    summaryAr:
      "المستقيمة الرأسية الخلفية الكبرى والصغرى والمائلتان العليا والسفلى؛ تشكل المثلث تحت القذالي المحتوي على الشريان الفقري.",
    originAr: "الأطلس (C1) والمحور (C2) والرباط القفوي والنواتئ الشوكية العنقية/الصدرية.",
    insertionAr: "العظم القذالي أسفل الخط القفوي السفلي، الناتئ الخشائي، ومستعرض C1.",
    innervationEnAr: "العصب تحت القذالي (Suboccipital Nerve — الفرع الظهري C1)",
    actionAr: "الضبط الدقيق لتمديد الرأس وتدوير الأطلس حول سن المحور.",
    clinicalNotesAr:
      "تحتوي على أعلى كثافة مغازل عضلية للتحكم الوضعي، وتوترها يرتبط بصداع التوتر العنقي وانضغاط العصب القذالي الكبير (C2).",
    preferredViewOffset: [0.22, 0.12, -0.96],
  },

  // ===================== THORAX & ABDOMEN =====================
  {
    id: "pectoralis_major",
    nameEn: "Pectoralis Major",
    nameLatin: "M. pectoralis major",
    nameAr: "العضلة الصدرية الكبرى",
    region: "thorax_abdomen",
    paired: true,
    summaryAr:
      "عضلة مروحية سميكة تغطي الجزء العلوي الأمامي من الصدر، وتجمع أليافها الترقوية والقصية الضلعية في وتر عريض مزدوج الطبقة.",
    originAr: "النصف الأنسي للترقوة، الوجه الأمامي للقص، وغضاريف الأضلاع 1–6.",
    insertionAr: "الشفة الوحشية للثلم بين الحديبتين في عظم العضد.",
    innervationEnAr: "العصبان الصدريان الوحشي والأنسي (C5–T1)",
    actionAr: "تقريب العضد وتدويره أنسياً وعطف الكتف (الرأس الترقوي).",
    clinicalNotesAr:
      "غيابها الخلقي يشكل متلازمة بولاند؛ وحدودها مع الدالية تشكل «الثلم الدالي الصدري» المحتوي على الوريد الرأسي.",
    preferredViewOffset: [0.35, 0.12, 0.94],
  },
  {
    id: "pectoralis_minor_subclavius",
    nameEn: "Pectoralis Minor & Subclavius",
    nameLatin: "M. pectoralis minor & M. subclavius",
    nameAr: "العضلة الصدرية الصغرى وتحت الترقوة",
    region: "thorax_abdomen",
    paired: true,
    summaryAr:
      "الصدرية الصغرى تتوضع عميقاً تحت الكبرى كمعلم يقسم الشريان الإبطي لثلاثة أجزاء؛ وتحت الترقوة تحمي الأوعية عند كسر الترقوة.",
    originAr: "الأضلاع 3–5 (الصغرى) والضلع الأول عند الموصل الضلعي الغضروفي (تحت الترقوة).",
    insertionAr: "الناتئ الغرابي للوح الكتف (الصغرى) والسطح السفلي للترقوة.",
    innervationEnAr: "العصب الصدري الأنسي (C8–T1) وعصب تحت الترقوة (C5–C6)",
    actionAr: "تثبيت لوح الكتف وسحبه للأمام والأسفل؛ تثبيت الترقوة في المفصل القصي الترقوي.",
    clinicalNotesAr:
      "قصر الصدرية الصغرى يضغط الضفيرة العضدية والأوعية تحتها (متلازمة الصدرية الصغرى).",
    preferredViewOffset: [0.42, 0.10, 0.90],
  },
  {
    id: "serratus_anterior",
    nameEn: "Serratus Anterior",
    nameLatin: "M. serratus anterior",
    nameAr: "العضلة المنشارية الأمامية",
    region: "thorax_abdomen",
    paired: true,
    summaryAr:
      "تتوضع على الجدار الجانبي للقفص الصدري بألسنة عضلية تشبه أسنان المنشار، وتثبت لوح الكتف ملتصقاً بالأضلاع.",
    originAr: "السطوح الوحشية للأضلاع 1–8 (أو 9).",
    insertionAr: "الحافة الأنسية للوجه الأمامي للوح الكتف (خاصة الزاوية السفلية).",
    innervationEnAr: "العصب الصدري الطويل (Long Thoracic Nerve — C5, C6, C7)",
    actionAr: "تقديم لوح الكتف للأمام (Protraction كاللكم) وتدويره للأعلى لرفع الذراع فوق 90°.",
    clinicalNotesAr:
      "تُتلف في جراحة استئصال العقد الإبطية أو كيس الصدر مما يسبب «تجنّح لوح الكتف» (Winged Scapula).",
    preferredViewOffset: [0.85, 0.05, 0.52],
  },
  {
    id: "intercostals_thoracic_wall",
    nameEn: "Intercostals & Transversus Thoracis",
    nameLatin: "Mm. intercostales (externi, interni, intimi) & transversus thoracis",
    nameAr: "العضلات الوربية والمستعرضة الصدرية",
    region: "thorax_abdomen",
    paired: true,
    summaryAr:
      "ثلاث طبقات عضلية تملأ الأحياز الوربية؛ الوربية الظاهرة للشهيق والباطنة والعميقة للزفير القسري، ويمر الحزمة الوعائية العصبية بين الباطنة والعميقة.",
    originAr: "الحافة السفلية والعلوية للأضلاع والسطح الخلفي للقص.",
    insertionAr: "الضلع التالي وغضاريف الأضلاع 2–6.",
    innervationEnAr: "الأعصاب الوربية (Intercostal Nerves T1–T11)",
    actionAr: "رفع وخفض الأضلاع لتغيير القطرين الأمامي الخلفي والمعترض للقفص الصدري أثناء التنفس.",
    clinicalNotesAr:
      "عند بزل الصدر أو إدخال أنبوب صدري، يُدخل الإبرة مباشرة فوق الحافة العلوية للضلع السفلي لتفادي الحزمة الوعائية العصبية (VAN) في الثلم الضلعي.",
    preferredViewOffset: [0.60, 0.08, 0.80],
  },
  {
    id: "diaphragm",
    nameEn: "Thoracic Diaphragm",
    nameLatin: "Diaphragma",
    nameAr: "الحجاب الحاجز",
    region: "thorax_abdomen",
    paired: false,
    summaryAr:
      "الحاجز العضلي الليفي الرئيسي للتنفس؛ يفصل الجوف الصدري عن البطني بقبتين ووتر مركزي وبفتحات الثلاث الكبرى (الأجوف، المريء، الأبهر).",
    originAr: "الناتئ الرهابي، الأضلاع السفلية الستة (7–12)، والأقواس الوترية والساقان القطنيتان (L1–L3).",
    insertionAr: "الوتر المركزي للحجاب الحاجز (Central Tendon).",
    innervationEnAr: "العصب الحجابي (Phrenic Nerve — C3, C4, C5 keeps the diaphragm alive)",
    actionAr: "عضلة الشهيق الأساسية: هبوط القبة يزيد السعة الصدرية عمودياً ويقلل الضغط داخل الصدر.",
    clinicalNotesAr:
      "مستويات الفتحات: الأجوف السفلي عند T8، المريء عند T10، الأبهر عند T12؛ وتهيجه يحيل الألم للكتف (Dermatome C4).",
    preferredViewOffset: [0.25, 0.16, 0.95],
  },
  {
    id: "rectus_abdominis",
    nameEn: "Rectus Abdominis, Pyramidalis & Linea Alba",
    nameLatin: "M. rectus abdominis, M. pyramidalis & Linea alba",
    nameAr: "العضلة البطنية المستقيمة والهرمية والخط الأبيض",
    region: "thorax_abdomen",
    paired: true,
    summaryAr:
      "عضلة شريطية عمودية مقسمة بتقاطعات وترية وملتحمة بالخط الأبيض (Linea Alba) في خط المنتصف داخل غمد المستقيمة.",
    originAr: "الارتفاق العاني والعرف العاني.",
    insertionAr: "النتوء الرهابي وغضاريف الأضلاع 5–7.",
    innervationEnAr: "الأعصاب الصدرية البطنية (T7–T11) والعصب تحت الضلعي (T12)",
    actionAr: "عطف الجذع للأمام، ضغط أحشاء البطن، وتثبيت الحوض.",
    clinicalNotesAr:
      "تصعد الأوعية الشرسوفية السفلية على وجهها الخلفي أسفل الخط المقوس؛ والخط الهلالي (Linea Semilunaris) موقع فتق سبيغل.",
    preferredViewOffset: [0.22, 0.06, 0.98],
  },
  {
    id: "external_oblique",
    nameEn: "External Abdominal Oblique",
    nameLatin: "M. obliquus externus abdominis",
    nameAr: "العضلة المائلة البطنية الظاهرة",
    region: "thorax_abdomen",
    paired: true,
    summaryAr:
      "أكبر وأسطح عضلات البطن الجانبية؛ تمتد أليافها للأمام والأسفل (باتجاه إدخال اليد في الجيب)، ويشكل سفاقها السفلي الرباط الأربي.",
    originAr: "السطوح الخارجية للأضلاع السفلية (5–12).",
    insertionAr: "الخط الأبيض، الحديبة العانية، والنصف الأمامي للعرف الحرقفي.",
    innervationEnAr: "الأعصاب الوربية السفلية T7–T11 والعصب تحت الضلعي T12",
    actionAr: "ضغط البطن، عطف الجذع، وثنيه جانبياً مع تدويره للجهة المقابلة.",
    clinicalNotesAr:
      "يفتح سفاقها الحلقة الأربية السطحية، وتطوى حافته السفلية لتشكل الرباط الأربي الممتد من ASIS إلى الحديبة العانية.",
    preferredViewOffset: [0.74, 0.04, 0.68],
  },
  {
    id: "internal_transversus_abdominis",
    nameEn: "Internal Oblique, Transversus Abdominis & QL",
    nameLatin: "M. obliquus internus, transversus abdominis & quadratus lumborum",
    nameAr: "المائلة الباطنة والمستعرضة البطنية والمربعة القطنية",
    region: "thorax_abdomen",
    paired: true,
    summaryAr:
      "الطبقات العميقة لجدار البطن التي تشكل قوس الوتر الموحد (Conjoint Tendon) والعضلة المشمرة، إضافة للمربعة القطنية في الجدار الخلفي.",
    originAr: "العرف الحرقفي، الرباط الأربي الوحشي، الغضاريف الضلعية 7–12، واللفافة الصدرية القطنية.",
    insertionAr: "الخط الأبيض، غمد المستقيمة، الأضلاع السفلية، وعرف العانة.",
    innervationEnAr: "T7–L1 (الحرقفي الخثلي والحرقفي الأربي L1) + T12–L4 للمربعة القطنية",
    actionAr: "شد جدار البطن كالحزام، الزفير القسري، وتثبيت الضلع الثاني عشر أثناء الشهيق.",
    clinicalNotesAr:
      "بين المائلة الباطنة والمستعرضة البطنية يسير المستوى الوعائي العصبي TAP (المستهدف في تخدير TAP Block الجراحي).",
    preferredViewOffset: [0.68, 0.04, 0.72],
  },
  {
    id: "pelvic_floor_group",
    nameEn: "Levator Ani, Coccygeus & Anal Sphincter",
    nameLatin: "M. levator ani (puborectalis, pubococcygeus, iliococcygeus) & sphincter ani",
    nameAr: "عضلات قاع الحوض (رافعة الشرج والمصرة الشرجية)",
    region: "thorax_abdomen",
    paired: true,
    summaryAr:
      "الحجاب الحوضي الداعم لأحشاء الحوض: العانية المستقيمية (المشكلة للزاوية الشرجية المستقيمية للتحكم بالبراز)، والعانية العصعصية والحرقفية العصعصية والعضلة العصعصية.",
    originAr: "جسم العانة، الشوكة الإسكية، والقوس الوترية لرافعة الشرج.",
    insertionAr: "الجسم العجاني، الرباط الشرجي العصعصي، والعصعص.",
    innervationEnAr: "العصب الرافعي (S3–S4) والعصب الفرجي (Pudendal Nerve S2–S4)",
    actionAr: "دعم أحشاء الحوض، مقاومة ارتفاع الضغط البطني، والتحكم بالإخراج.",
    clinicalNotesAr:
      "تأذي أليافها أثناء الولادة يهيّئ لسلس الإجهاد أو تدلي أعضاء الحوض؛ وحلقة العانية المستقيمية تحفظ الاستمساك الشرجي.",
    preferredViewOffset: [0.35, -0.35, 0.86],
  },

  // ===================== BACK & SHOULDER =====================
  {
    id: "trapezius",
    nameEn: "Trapezius",
    nameLatin: "M. trapezius",
    nameAr: "العضلة شبه المنحرفة",
    region: "back_shoulder",
    paired: true,
    summaryAr:
      "عضلة مثلثة واسعة تغطي أعلى الظهر ومؤخرة العنق؛ أليافها العلوية ترفع الكتف، والوسطى تقرّب لوحي الكتف، والسفلية تخفضهما.",
    originAr: "الخط القفوي العلوي، الرباط القفوي، والنواتئ الشوكية C7–T12.",
    insertionAr: "الثلث الوحشي للترقوة، الأخرم، وشوكة لوح الكتف.",
    innervationEnAr: "العصب الإضافي الشوكي (CN XI) + حسياً C3–C4",
    actionAr: "رفع وخفض وسحب وتدوير لوح الكتف للأعلى وتمديد الرأس.",
    clinicalNotesAr:
      "إصابة CN XI في المثلث الخلفي للعنق تسبب تدلي الكتف وصعوبة تبعيد الذراع فوق 90°.",
    preferredViewOffset: [0.35, 0.14, -0.94],
  },
  {
    id: "latissimus_dorsi",
    nameEn: "Latissimus Dorsi",
    nameLatin: "M. latissimus dorsi",
    nameAr: "العضلة العريضة الظهرية",
    region: "back_shoulder",
    paired: true,
    summaryAr:
      "أعرض عضلة في جسم الإنسان؛ تغطي أسفل الظهر عبر اللفافة الصدرية القطنية وتلتف لتندخل في الطية الإبطية الخلفية للعضد.",
    originAr: "النواتئ الشوكية T7–L5، اللفافة الصدرية القطنية، العرف الحرقفي، والأضلاع السفلية.",
    insertionAr: "قاع الثلم بين الحديبتين في عظم العضد (Lady between two majors).",
    innervationEnAr: "العصب الصدري الظهري (Thoracodorsal Nerve — C6, C7, C8)",
    actionAr: "تمديد الذراع، تقريبها، وتدويرها أنسياً (التسلق والسباحة والرفع على العكازات).",
    clinicalNotesAr:
      "تُستخدم كسديلة جراحية لإعادة بناء الثدي، وتشكل الحد الإنسي لمثلث التسمع وقاعدة المثلث القطني السفلي (Petit).",
    preferredViewOffset: [0.48, 0.08, -0.88],
  },
  {
    id: "rhomboids_levator_scapulae",
    nameEn: "Rhomboids & Levator Scapulae",
    nameLatin: "Mm. rhomboidei major/minor & M. levator scapulae",
    nameAr: "العضلات المعينية ورافعة الكتف",
    region: "back_shoulder",
    paired: true,
    summaryAr:
      "تتوضع عميقاً تحت شبه المنحرفة وتصل الحافة الأنسية للوح الكتف بالعمود الفقري لتقريب اللوحين وتثبيتهما ورفعهما.",
    originAr: "النواتئ المستعرضة C1–C4 (رافعة الكتف) والرباط القفوي وC7–T5 (المعينية).",
    insertionAr: "الحافة الأنسية للوح الكتف من الزاوية العلوية إلى السفلية.",
    innervationEnAr: "العصب الكتفي الظهري (Dorsal Scapular Nerve — C5)",
    actionAr: "سحب لوح الكتف للداخل ورفعه وتدويره للأسفل (تخفيض الجوف الحقاني).",
    clinicalNotesAr:
      "يخترق العصب الكتفي الظهري الأخمعية الوسطى ليغذي هذه العضلات؛ وضعفها يبرز الحافة الأنسية للوح الكتف.",
    preferredViewOffset: [0.28, 0.10, -0.95],
  },
  {
    id: "erector_spinae_deep",
    nameEn: "Erector Spinae, Transversospinales & Serratus Posterior",
    nameLatin: "M. erector spinae, Mm. transversospinales & serrati posteriores",
    nameAr: "الناصبة للفقار والعضلات الشوكية العميقة",
    region: "back_shoulder",
    paired: true,
    summaryAr:
      "الأعمدة الثلاثة للناصبة للفقار (الحرقفية الضلعية، الطولى، الشوكية) بالإضافة للعضلات العميقة (نصف الشوكية، عديدة الفلوح، المدورة) المثبتة للفقرات.",
    originAr: "العرف الحرقفي، السطح الخلفي للعجز، والنواتئ الشوكية والمستعرضة.",
    insertionAr: "الأضلاع، النواتئ المستعرضة والشوكية العليا، والعظم القذالي.",
    innervationEnAr: "الفروع الظهرية للأعصاب الشوكية (Dorsal Rami) على طول العمود",
    actionAr: "بسط العمود الفقري والحفاظ على الانتصاب وثني الجذع وتدويره واستقرار الفقرات المفردة.",
    clinicalNotesAr:
      "تغطيها اللفافة الصدرية القطنية المشدودة؛ وحقن التخدير «حصار مستوى الناصبة للفقار ESP» يستعمل في جراحات الصدر والبطن.",
    preferredViewOffset: [0.35, 0.08, -0.94],
  },
  {
    id: "deltoid",
    nameEn: "Deltoid Muscle",
    nameLatin: "M. deltoideus",
    nameAr: "العضلة الدالية (الكتف)",
    region: "back_shoulder",
    paired: true,
    summaryAr:
      "عضلة سميكة مثلثة الشكل تحيط بمفصل الكتف وتمنحه استدارته، وتنقسم لثلاث حزم: ترقوية (عطف)، أخرمية متعددة الريش (تبعيد)، وشوكية (بسط).",
    originAr: "الثلث الوحشي للترقوة، الأخرم، وشوكة لوح الكتف.",
    insertionAr: "الأحدوبة الدالية في منتصف السطح الوحشي لعظم العضد.",
    innervationEnAr: "العصب الإبطي (Axillary Nerve — C5, C6)",
    actionAr: "المُبعِّد الرئيسي للذراع من زاوية 15° حتى 90°؛ الألياف الأمامية تعطف وتدور أنسياً والخلفية تبسط وتدور وحشياً.",
    clinicalNotesAr:
      "كسر العنق الجراحي للعضد أو خلع الكتف السفلي يؤذي العصب الإبطي فيسبب ضمورها وتسطح الكتف وفقدان حس بقعة الشارة العسكرية.",
    preferredViewOffset: [0.85, 0.14, 0.52],
  },
  {
    id: "rotator_cuff",
    nameEn: "Rotator Cuff & Teres Major",
    nameLatin: "SITS (Supraspinatus, Infraspinatus, Teres minor, Subscapularis) & Teres major",
    nameAr: "عضلات الكفة المدورة والمدورة الكبرى",
    region: "back_shoulder",
    paired: true,
    summaryAr:
      "العضلات الأربع المثبتة لرأس العضد داخل الحق: فوق الشوكة وتحت الشوكة والمدورة الصغرى وتحت الكتف، مع المدورة الكبرى بالأسفل.",
    originAr: "حفر لوح الكتف (فوق وتحت الشوكة، وتحت الكتف) والحافة الوحشية للوح.",
    insertionAr: "الحديبة الكبرى للعضد (SIT) والحديبة الصغرى (Subscapularis) وشفة الثلم (Teres major).",
    innervationEnAr: "فوق الكتفي C5–C6 (فوق وتحت الشوكة)، الإبطي C5–C6 (الصغرى)، تحت الكتفي (تحت الكتف والكبرى)",
    actionAr: "تثبيت رأس العضد ديناميكياً في الجوف الحقاني، بدء التبعيد (0–15°)، التدوير الوحشي والأنسي.",
    clinicalNotesAr:
      "وتر فوق الشوكة هو الأكثر تمزقاً وانحشاراً في الحيز تحت الأخرم (اختبار Jobe Empty Can و Neer/Hawkins).",
    preferredViewOffset: [0.50, 0.10, -0.86],
  },

  // ===================== UPPER LIMB =====================
  {
    id: "biceps_brachii",
    nameEn: "Biceps Brachii, Brachialis & Coracobrachialis",
    nameLatin: "M. biceps brachii, M. brachialis & M. coracobrachialis",
    nameAr: "ذات الرأسين والعضدية والغرابية العضدية",
    region: "upper_limb",
    paired: true,
    summaryAr:
      "المسكن الأمامي للذراع؛ العضدية هي القابض الحقيقي الأقوى للمرفق، وذات الرأسين أقوى باسطة استلقاء للساعد عند عطف المرفق، والغرابية العضدية يخترقها العصب العضلي الجلدي.",
    originAr: "الحديبة فوق الحقانية والناتئ الغرابي والوجه الأمامي لنصف العضد السفلي.",
    insertionAr: "الأحدوبة الكعبرية (ذات الرأسين)، الناتئ الإكليلاني للزند (العضدية)، ومنتصف العضد (الغرابية).",
    innervationEnAr: "العصب العضلي الجلدي (Musculocutaneous Nerve — C5, C6, C7)",
    actionAr: "استلقاء الساعد بقوة، عطف المرفق بكل وضعيات الساعد، وعطف وتقريب الكتف.",
    clinicalNotesAr:
      "تمزق وتر الرأس الطويل يسبب «علامة بوباي» (Popeye Sign)؛ ومنعكسها يفحص الجذر C5–C6.",
    preferredViewOffset: [0.45, 0.06, 0.90],
  },
  {
    id: "triceps_brachii",
    nameEn: "Triceps Brachii & Anconeus",
    nameLatin: "M. triceps brachii & M. anconeus",
    nameAr: "ثلاثية الرؤوس العضدية والمرفقية",
    region: "upper_limb",
    paired: true,
    summaryAr:
      "المسكن الخلفي للذراع؛ تتكون من ثلاثة رؤوس (طويل، وحشي، وأنسي) وتنتهي بوتر عريض على الناتئ الزجي مع العضلة المرفقية الصغيرة.",
    originAr: "الحديبة تحت الحقانية (الطويل) والوجه الخلفي للعضد (الوحشي والأنسي) واللقيمة الوحشية.",
    insertionAr: "الناتئ الزجي لعظم الزند (Olecranon Process).",
    innervationEnAr: "العصب الكعبري (Radial Nerve — C6, C7, C8)",
    actionAr: "الباسطة الرئيسية لمفصل المرفق، وتثبيت رأس العضد والرأس الطويل يمدد الكتف.",
    clinicalNotesAr:
      "منعكس ثلاثية الرؤوس يفحص C7؛ وتحد الرؤوس مع المدورتين والعضد المساحات الإبطية المربعة والمثلثة.",
    preferredViewOffset: [0.55, 0.08, -0.84],
  },
  {
    id: "forearm_flexors",
    nameEn: "Forearm Flexors & Pronators",
    nameLatin: "Mm. flexores & pronatores antebrachii",
    nameAr: "العضلات القابضة والكابة للساعد",
    region: "upper_limb",
    paired: true,
    summaryAr:
      "المسكن الأمامي للساعد في 3 طبقات: السطحية (الكابة المدورة، قابضة الرسغ الكعبرية والزندية، الراحية الطويلة)، الوسطى (قابضة الأصابع السطحية)، والعميقة (العميقة، قابضة الإبهام، الكابة المربعة).",
    originAr: "اللقيمة الأنسية للعضد والزند والكعبرة والغشاء بين العظمين.",
    insertionAr: "الكعبرة، الحمصي والمشط 2–3 و5، والسلاميات الوسطى والبعيدة.",
    innervationEnAr: "العصب المتوسط + AIN (ما عدا FCU والنصف الأنسي لـ FDP عبر العصب الزندي)",
    actionAr: "عطف المعصم والأصابع والإبهام وكب الساعد.",
    clinicalNotesAr:
      "التهاب منشأ اللقيمة الأنسية هو «مرفق لاعب الغولف»؛ ومتلازمة النفق الرسغي تضغط العصب المتوسط مع أوتار FDS/FDP/FPL التسعة.",
    preferredViewOffset: [0.45, 0.04, 0.90],
  },
  {
    id: "forearm_extensors",
    nameEn: "Forearm Extensors, Brachioradialis & Supinator",
    nameLatin: "Mm. extensores antebrachii, brachioradialis & supinator",
    nameAr: "العضلات الباسطة والاستلقائية والعضدية الكعبرية",
    region: "upper_limb",
    paired: true,
    summaryAr:
      "المسكن الخلفي للساعد: الكاسرة المتنقلة (العضدية الكعبرية + باسطتا الرسغ الكعبرية الطويلة والقصيرة)، وباسطات الأصابع والرسغ الزندية والاستلقائية والعضلات العميقة للإبهام والسبابة.",
    originAr: "العرف فوق اللقيمي الوحشي واللقيمة الوحشية للعضد والزند والغشاء بين العظمين.",
    insertionAr: "الناتئ الإبري للكعبرة، قواعد أمشاط اليد، والقلنسوة الباسطة للأصابع.",
    innervationEnAr: "العصب الكعبري والعصب بين العظمين الخلفي (PIN — C5–C8)",
    actionAr: "بسط المعصم والأصابع، استلقاء الساعد، إبعاد وبسط الإبهام، وعطف المرفق بوضعية المصافحة.",
    clinicalNotesAr:
      "التهاب ECRB عند اللقيمة الوحشية هو «مرفق التنس»؛ وإصابة الكعبري تسبب «سقوط المعصم»؛ وتكوين أوتار الإبهام «منشقة المشرحين» (Anatomical Snuffbox).",
    preferredViewOffset: [0.55, 0.04, -0.85],
  },
  {
    id: "hand_intrinsic_muscles",
    nameEn: "Intrinsic Hand Muscles (Thenar, Hypothenar, Lumbricals & Interossei)",
    nameLatin: "Mm. thenar, hypothenar, lumbricales et interossei",
    nameAr: "العضلات الداخلية لليد (الرانفة والضرة والخراطينية وبين العظمين)",
    region: "upper_limb",
    paired: true,
    summaryAr:
      "العضلات الدقيقة المسؤولة عن مقابلة الإبهام وبراعة الأصابع: عضلات الرانفة (APB/FPB/Opponens)، مقربة الإبهام، عضلات الضرة، 4 خراطينيات، و7 عضلات بين العظمين (DAB و PAD).",
    originAr: "قيد المثنيات، العظام الرسغية، وأمشاط اليد.",
    insertionAr: "السلاميات القريبة والقلنسوات الباسطة للأصابع.",
    innervationEnAr: "العصب المتوسط (الرانفة وL1–2) والعصب الزندي العميق (الضرة والمقربة وبين العظمين وL3–4)",
    actionAr: "مقابلة الإبهام، تقريب وتبعيد الأصابع، وعطف الـ MCP مع بسط الـ IP (وضعية الإمساك بالقلم).",
    clinicalNotesAr:
      "إصابة الزندي تسبب «اليد المخلبية الزندية» وضمور العضلة بين العظمين الظهرية الأولى واختبار فرومنت الإيجابي.",
    preferredViewOffset: [0.35, 0.04, 0.94],
  },

  // ===================== PELVIS & THIGH =====================
  {
    id: "gluteus_maximus",
    nameEn: "Gluteus Maximus",
    nameLatin: "M. gluteus maximus",
    nameAr: "العضلة الألوية الكبرى",
    region: "pelvis_thigh",
    paired: true,
    summaryAr:
      "أضخم وأثقل عضلة في جسم الإنسان؛ تمنح الإلية استدارتها وتولّد القوة القصوى لصعود السلالم والنهوض من الجلوس والركض.",
    originAr: "الوجه الخلفي للحرقفة (خلف الخط الألوي الخلفي)، العجز، العصعص، والرباط العجزي الحدبي.",
    insertionAr: "الشريط الحرقفي الظنبوبي (75%) والأحدوبة الألوية لعظم الفخذ (25%).",
    innervationEnAr: "العصب الألوي السفلي (Inferior Gluteal Nerve — L5, S1, S2)",
    actionAr: "بسط مفصل الورك بقوة وتدويره وحشياً وتثبيت الركبة.",
    clinicalNotesAr:
      "للحقن العضلي الآمن يجب اختيار الربع العلوي الوحشي لتفادي العصب الوركي؛ وضعفها يسبب «مشية التمايل للخلف» (Lurching Gait).",
    preferredViewOffset: [0.42, 0.06, -0.92],
  },
  {
    id: "gluteus_medius_tfl",
    nameEn: "Gluteus Medius, Minimus & Tensor Fasciae Latae",
    nameLatin: "M. gluteus medius, minimus & tensor fasciae latae",
    nameAr: "الألوية الوسطى والصغرى وموترة اللفافة العريضة",
    region: "pelvis_thigh",
    paired: true,
    summaryAr:
      "مثبتات الحوض الجانبية الأساسية أثناء الوقوف على قدم واحدة وطور التأرجح بالمشي، وموترة اللفافة تشد الشريط الحرقفي الظنبوبي.",
    originAr: "الوجه الوحشي للحرقفة بين الخطوط الألوية وASIS.",
    insertionAr: "المدوّر الكبير للفخذ (الوسطى والصغرى) وحديبة جيردي بالظنبوب عبر الشريط الحرقفي الظنبوبي.",
    innervationEnAr: "العصب الألوي العلوي (Superior Gluteal Nerve — L4, L5, S1)",
    actionAr: "تبعيد الفخذ والتدوير الأنسي ومنع هبوط الحوض للجهة المقابلة أثناء المشي.",
    clinicalNotesAr:
      "إصابتها تسبب «علامة تريندلينبورغ الإيجابية» ومشية التهادى (Waddling Gait)؛ والاختطاف الألوي الآمن بالربع العلوي الوحشي يقع فوقها.",
    preferredViewOffset: [0.92, 0.06, 0.35],
  },
  {
    id: "deep_gluteal_rotators",
    nameEn: "Deep Lateral Rotators (Piriformis, Obturators, Gemelli, QF)",
    nameLatin: "M. piriformis, obturator internus/externus, gemelli & quadratus femoris",
    nameAr: "العضلات المدورة الوحشية العميقة للورك (الكمثرية وأخواتها)",
    region: "pelvis_thigh",
    paired: true,
    summaryAr:
      "ست عضلات عميقة تحت الألوية الكبرى تثبت رأس الفخذ في الحق كـ«كفة مدورة للورك»؛ وتقسم الكمثرية الثقبة الإسكية الكبرى.",
    originAr: "السطح الحوضي للعجز، الغشاء السدادي، الشوكة والحدبة الإسكيتان.",
    insertionAr: "القمة والحفرة المدورية للمدوّر الكبير والعرف بين المدوّرين.",
    innervationEnAr: "الضفيرة العجزية (عصب الكمثرية S1–S2، السدادية الباطنة، والمربعة الفخذية) + السدادي للخارجية",
    actionAr: "التدوير الوحشي القوي للفخذ الممدود وتبعيده عند العطف وتثبيت الورك.",
    clinicalNotesAr:
      "يخرج العصب الوركي عادة أسفل العضلة الكمثرية مباشرة؛ وانقباضها أو تشنجها يسبب «متلازمة الكمثرية».",
    preferredViewOffset: [0.40, 0.04, -0.92],
  },
  {
    id: "sartorius_iliopsoas",
    nameEn: "Iliopsoas & Sartorius",
    nameLatin: "M. psoas major, M. iliacus & M. sartorius",
    nameAr: "العضلة الحرقفية القطنية والخياطية",
    region: "pelvis_thigh",
    paired: true,
    summaryAr:
      "الحرقفية القطنية هي أقوى عاطفة لمفصل الورك، بينما الخياطية أطول عضلة شريطية بالجسم تعبر الفخذ مائلة وتغطي قناة المقربات.",
    originAr: "الفقرات T12–L5 والحفرة الحرقفية (الحرقفية القطنية)؛ وASIS (الخياطية).",
    insertionAr: "المدوّر الصغير للفخذ (الحرقفية القطنية) والوجه الأنسي للظنبوب (قدم الإوزة — الخياطية).",
    innervationEnAr: "القطنية الكبرى L1–L3 · الحرقفية والخياطية: العصب الفخذي (L2–L4)",
    actionAr: "عطف الورك بقوة (النهوض والجري) ووضعية جلوس الخياط (عطف وتبعيد وتدوير وحشي للورك مع عطف الركبة).",
    clinicalNotesAr:
      "ينتشر خراج العمود الفقري (مرض بوت السلّي) داخل غمد القطنية الكبرى ليظهر كتلةً في المثلث الفخذي تحت الرباط الأربي (علامة البسواس إيجابية بالزائدة).",
    preferredViewOffset: [0.42, 0.08, 0.92],
  },
  {
    id: "quadriceps",
    nameEn: "Quadriceps Femoris",
    nameLatin: "M. rectus femoris, vastus lateralis, medialis & intermedius",
    nameAr: "العضلة رباعية الرؤوس الفخذية",
    region: "pelvis_thigh",
    paired: true,
    summaryAr:
      "مجموعة أمام الفخذ بأربعة رؤوس (المستقيمة الفخذية والواسعات الثلاث) تجتمع في وتر يحيط بالرضفة ويمتد للأحدوبة الظنبوبية.",
    originAr: "AIIS (المستقيمة) والخط الخشن وجسم الفخذ (الواسعات).",
    insertionAr: "قاعدة الرضفة ثم الأحدوبة الظنبوبية عبر الرباط الرضفي.",
    innervationEnAr: "العصب الفخذي (Femoral Nerve — L2, L3, L4)",
    actionAr: "أقوى باسطة لمفصل الركبة؛ والمستقيمة الفخذية تعطف الورك أيضاً.",
    clinicalNotesAr:
      "منعكس الرضفة يختبر L3–L4؛ وضعف الواسعة الأنسية المائلة (VMO) يهيّئ لانخلاع الرضفة وحشياً؛ والواسعة الوحشية موقع آمن للحقن العضلي عند الأطفال.",
    preferredViewOffset: [0.34, 0.06, 0.94],
  },
  {
    id: "adductors",
    nameEn: "Adductor Group (Pectineus, Longus, Brevis, Magnus, Gracilis)",
    nameLatin: "Mm. adductores femoris, M. pectineus & M. gracilis",
    nameAr: "مجموعة العضلات المقربة للفخذ والتمشيطية والرشيقة",
    region: "pelvis_thigh",
    paired: true,
    summaryAr:
      "المسكن الأنسي للفخذ: العانية والطويلة والقصيرة والكبرى والصغرى والرشيقة؛ تشكل المقربة الكبرى حلقةً مزدوجة المنشأ والتعصيب.",
    originAr: "جسم وفرعا العانة والحدبة الإسكية.",
    insertionAr: "الخط الخشن لعظم الفخذ، الحديبة المقربة، وقدم الإوزة بالظنبوب (الرشيقة).",
    innervationEnAr: "العصب السدادي (L2–L4) + الفخذي للعانية + الظنبوبي للجزء الإسكي من الكبرى",
    actionAr: "تقريب الفخذ، تثبيت الحوض، وبسط الورك بالجزء الإسكي من المقربة الكبرى.",
    clinicalNotesAr:
      "تشكل المقربة الكبرى «فرجة المقربة» (Adductor Hiatus) حيث يتحول الشريان الفخذي إلى مأبضي؛ والرشيقة تُستحصل كثيراً كطعم وتري لترميم ACL.",
    preferredViewOffset: [0.24, 0.05, 0.97],
  },
  {
    id: "hamstrings",
    nameEn: "Hamstrings (Biceps Femoris, Semitendinosus, Semimembranosus)",
    nameLatin: "Mm. ischiocrurales (Hamstrings)",
    nameAr: "العضلات المأبضية الخلفية للفخذ",
    region: "pelvis_thigh",
    paired: true,
    summaryAr:
      "ثلاث عضلات في المسكن الخلفي للفخذ: ذات الرأسين الفخذية (وحشياً) ونصف الوترية ونصف الغشائية (أنسياً)، تعبر مفصلي الورك والركبة.",
    originAr: "الأحدوبة الإسكية (باستثناء الرأس القصير لذات الرأسين الفخذية من الخط الخشن).",
    insertionAr: "رأس الشظية (وحشياً) والظنبوب القريب الأنسي (أنسياً).",
    innervationEnAr: "القسم الظنبوبي للوركي (L5–S2)؛ والشظوي المشترك للرأس القصير",
    actionAr: "بسط مفصل الورك وعطف الركبة وتدوير الساق (وحشياً أو أنسياً).",
    clinicalNotesAr:
      "تمزق المأبضيات شائع عند العدائين؛ وحدودها العلوية ترسم الجدران العليا للحفرة المأبضية.",
    preferredViewOffset: [0.38, 0.06, -0.92],
  },

  // ===================== LEG & FOOT =====================
  {
    id: "tibialis_anterior",
    nameEn: "Anterior Leg (Tibialis Anterior, EHL, EDL & Fibularis Tertius)",
    nameLatin: "M. tibialis anterior, EHL, EDL & fibularis tertius",
    nameAr: "عضلات المسكن الأمامي للساق (الظنبوبية الأمامية والباسطات)",
    region: "leg_foot",
    paired: true,
    summaryAr:
      "المسكن الأمامي للساق؛ ترفع القدم للأعلى وتقلبها داخلياً/خارجياً وتمنع ارتطام الأصابع بالأرض أثناء المشي.",
    originAr: "السطح الوحشي للظنبوب والغشاء بين العظمين والشظية.",
    insertionAr: "الإسفيني الأنسي والمشط 1 و5 والسلاميات البعيدة الظهرية للأصابع.",
    innervationEnAr: "العصب الشظوي العميق (Deep Fibular Nerve — L4, L5)",
    actionAr: "عطف ظهر القدم (Dorsiflexion)، قلب القدم (Inversion/Eversion)، وبسط الأصابع.",
    clinicalNotesAr:
      "شلل العصب الشظوي المشترك أو العميق يسبب «سقوط القدم» ومشية الخطو العالي؛ وهذا المسكن الأشهر لمتلازمة الحيز الحادة بالساق.",
    preferredViewOffset: [0.55, 0.08, 0.85],
  },
  {
    id: "lateral_leg_fibularis",
    nameEn: "Lateral Leg (Fibularis Longus & Brevis)",
    nameLatin: "M. fibularis (peroneus) longus et brevis",
    nameAr: "عضلتا المسكن الوحشي للساق (الشظوية الطويلة والقصيرة)",
    region: "leg_foot",
    paired: true,
    summaryAr:
      "تشغلان الحيز الوحشي للساق؛ يمر وتراهما خلف الكعب الوحشي ويلتف وتر الطويلة تحت أخمص القدم لدعم القوس المعترض.",
    originAr: "رأس السطح الوحشي للشظية (الطويلة في الأعلى، القصيرة بالأسفل).",
    insertionAr: "حديبة المشط الخامس (القصيرة)؛ والمشط الأول والإسفيني الأنسي من الأخمص (الطويلة).",
    innervationEnAr: "العصب الشظوي السطحي (Superficial Fibular Nerve — L5, S1, S2)",
    actionAr: "الشتر/القلب الوحشي للقدم (Eversion) والعطف الأخمصي الضعيف ودعم القوس العرضي.",
    clinicalNotesAr:
      "التواء الكاحل الانعكاسي يشد وتر الشظوية القصيرة مسبباً كسر قلع في قاعدة المشط الخامس (Pseudo-Jones Fracture).",
    preferredViewOffset: [0.90, 0.06, 0.42],
  },
  {
    id: "triceps_surae",
    nameEn: "Gastrocnemius, Soleus, Plantaris & Calcaneal Tendon",
    nameLatin: "M. triceps surae, M. plantaris & Tendo calcaneus",
    nameAr: "عضلة الساق (التوأمية والنعلية والأخمصية) ووتر أخيل",
    region: "leg_foot",
    paired: true,
    summaryAr:
      "المسكن الخلفي السطحي للساق؛ تشكل التوأمية السطحية ثنائية الرأس والنعلية العميقة معاً عضلة بطة الساق وتجتمعان في وتر العقب (أخيل).",
    originAr: "اللقمتان الفخذيتان (التوأمية والأخمصية) والخط النعلي للظنبوب ورأس الشظية (النعلية).",
    insertionAr: "السطح الخلفي لعظم العقب عبر وتر أخيل.",
    innervationEnAr: "العصب الظنبوبي (Tibial Nerve — S1, S2)",
    actionAr: "العطف الأخمصي القوي للقدم ودفع الجسم للأمام؛ والنعلية تعمل كمضخة وريدية صامتة («القلب المحيطي»).",
    clinicalNotesAr:
      "منعكس الكاحل يفحص S1–S2؛ وعند تمزق وتر أخيل تصبح «علامة طومسون» إيجابية (عصر الساق لا يعطف القدم أخمصياً).",
    preferredViewOffset: [0.42, 0.08, -0.92],
  },
  {
    id: "deep_posterior_leg",
    nameEn: "Deep Posterior Leg (Popliteus, Tibialis Posterior, FDL & FHL)",
    nameLatin: "M. popliteus, M. tibialis posterior, FDL & FHL",
    nameAr: "المسكن الخلفي العميق للساق (المأبضية والظنبوبية الخلفية وقابضات الأصابع)",
    region: "leg_foot",
    paired: true,
    summaryAr:
      "تشمل المأبضية «مفتاح فتح قفل الركبة»، والظنبوبية الخلفية الداعم الأساسي لقوس القدم الطولي، وقابضة الأصابع الطويلة وقابضة الإبهام الطويلة.",
    originAr: "اللقمة الوحشية للفخذ (المأبضية) والغشاء بين العظمين والظنبوب والشظية الخلفية.",
    insertionAr: "خلف الظنبوب (المأبضية)؛ العظم الزورقي وعظام الرسغ (الظنبوبية الخلفية)؛ السلاميات البعيدة للأصابع.",
    innervationEnAr: "العصب الظنبوبي (Tibial Nerve — L4–S3)",
    actionAr: "فتح قفل الركبة، دعم القوس الطولي للقدم والقلب الأنسي، وعطف الأصابع ودفع الإبهام الكبير.",
    clinicalNotesAr:
      "تُرتب البنى خلف الكعب الأنسي بقاعدة «Tom, Dick And Very Nervous Harry» (TP، FDL، الشريان/الوريد/العصب الظنبوبي، FHL) داخل نفق الرصغ.",
    preferredViewOffset: [0.45, 0.05, -0.90],
  },
  {
    id: "foot_intrinsic_muscles",
    nameEn: "Intrinsic Foot Muscles (Dorsal & Plantar Layers)",
    nameLatin: "Mm. dorsi pedis (EDB/EHB) & Mm. plantae pedis (4 layers)",
    nameAr: "العضلات الداخلية للقدم (الظهرية وأربع طبقات أخمصية)",
    region: "leg_foot",
    paired: true,
    summaryAr:
      "تشمل الباسطتين القصيرتين على ظهر القدم، و4 طبقات أخمصية تحفظ أقواس القدم أثناء الوقوف والمشي وتمنع انبساط الأصابع.",
    originAr: "عظم العقب، عظام رصغ القدم، وأمشاط القدم.",
    insertionAr: "السلاميات القريبة والوسطى والبعيدة لأصابع القدم.",
    innervationEnAr: "العصبان الأخمصيان الأنسي والوحشي (من الظنبوبي) + الشظوي العميق لـ EDB/EHB",
    actionAr: "عطف وتبعيد وتقريب أصابع القدم وتدعيم الأقواس الطولية والعرضية للقدم.",
    clinicalNotesAr:
      "تحفظ الصفيحة السفاقية الأخمصية مع الطبقات الأربع قوس القدم؛ وتأذي العصبية الأخمصية يحدث في متلازمة النفق الرصغي.",
    preferredViewOffset: [0.35, 0.16, 0.90],
  },
];

export const MUSCLE_BY_ID: Record<string, MuscleRecord> = Object.fromEntries(
  ANATOMY_MUSCLES.map((m) => [m.id, m]),
);
