export type BoneRegionId =
  | "skull"
  | "spine"
  | "thorax"
  | "upper_limb"
  | "pelvis"
  | "lower_limb";

export type BoneDivision = "axial" | "appendicular";

export type BoneClassification =
  | "long"
  | "short"
  | "flat"
  | "irregular"
  | "sesamoid";

export interface BoneLandmark {
  en: string;
  ar: string;
}

export interface BoneRecord {
  id: string;
  nameEn: string;
  nameLatin: string;
  nameAr: string;
  region: BoneRegionId;
  division: BoneDivision;
  classification: BoneClassification;
  classificationAr: string;
  countInBody: number;
  countNoteAr?: string;
  paired: boolean;
  summaryAr: string;
  landmarks: BoneLandmark[];
  articulationsAr: string[];
  clinicalNotesAr: string;
  /** Default camera direction unit vector offset from bone center (e.g., front/back/oblique) */
  preferredViewOffset?: [number, number, number];
}

export const BONE_REGIONS: Array<{
  id: BoneRegionId | "all";
  labelAr: string;
  labelEn: string;
}> = [
  { id: "all", labelAr: "الهيكل الكامل", labelEn: "Full Skeleton" },
  { id: "skull", labelAr: "الجمجمة", labelEn: "Skull" },
  { id: "spine", labelAr: "العمود الفقري", labelEn: "Spine" },
  { id: "thorax", labelAr: "القفص الصدري", labelEn: "Thorax" },
  { id: "upper_limb", labelAr: "الطرف العلوي", labelEn: "Upper Limb" },
  { id: "pelvis", labelAr: "الحوض", labelEn: "Pelvis" },
  { id: "lower_limb", labelAr: "الطرف السفلي", labelEn: "Lower Limb" },
];

export const ANATOMY_BONES: BoneRecord[] = [
  // ===================== SKULL (CRANIUM & FACE) =====================
  {
    id: "frontal",
    nameEn: "Frontal Bone",
    nameLatin: "Os frontale",
    nameAr: "العظم الجبهي",
    region: "skull",
    division: "axial",
    classification: "flat",
    classificationAr: "عظم مسطح (Flat)",
    countInBody: 1,
    paired: false,
    summaryAr:
      "يشكّل الجبهة وسقف محجر العينين والجزء الأمامي من قاعدة القحف، ويحتوي على الجيوب الجبهية الهوائية.",
    landmarks: [
      { en: "Glabella", ar: "المقطب (بين الحاجبين)" },
      { en: "Supraorbital Margin & Notch", ar: "الحافة والثلمة فوق الحجاج" },
      { en: "Frontal Eminence", ar: "الحدبة الجبهية" },
      { en: "Coronal Suture", ar: "الدرز الإكليلي" },
    ],
    articulationsAr: [
      "العظمان الجداريان (Parietal)",
      "العظم الوتدي (Sphenoid)",
      "العظمان الأنفيان والوجنيان والفك العلوي",
      "العظم الغربالي (Ethmoid)",
    ],
    clinicalNotesAr:
      "تمر عبر الثلمة فوق الحجاج حزمة الأعصاب والأوعية فوق الحجاج؛ وتعد كسور الجيب الجبهي مهمة في جراحة الوجه والفكين والأعصاب.",
    preferredViewOffset: [0.18, 0.12, 1],
  },
  {
    id: "parietal",
    nameEn: "Parietal Bone",
    nameLatin: "Os parietale",
    nameAr: "العظم الجداري",
    region: "skull",
    division: "axial",
    classification: "flat",
    classificationAr: "عظم مسطح (Flat)",
    countInBody: 2,
    paired: true,
    summaryAr:
      "عظمان رباعيّا الشكل يكوّنان السقف والجوانب العليا لقبة الجمجمة لحماية الفصين الجداريين من الدماغ.",
    landmarks: [
      { en: "Sagittal Suture", ar: "الدرز السهمي (الخط الناصف)" },
      { en: "Parietal Eminence", ar: "الحدبة الجدارية" },
      { en: "Superior & Inferior Temporal Lines", ar: "الخطان الصدغيان العلوي والسفلي" },
      { en: "Pterion Junction", ar: "منطقة الجنيح (Pterion)" },
    ],
    articulationsAr: [
      "العظم الجداري المقابل (عبر الدرز السهمي)",
      "العظم الجبهي (عبر الدرز الإكليلي)",
      "العظم القذالي (عبر الدرز اللامي)",
      "العظم الصدغي والعظم الوتدي",
    ],
    clinicalNotesAr:
      "تقع منطقة الجنيح (Pterion) عند تقاطع الجداري والجبهي والصدغي والوتدي، وتحتها مباشرة الشريان السحائي الأوسط؛ إصابتها قد تسبب نزفاً فوق الجافية (Epidural Hematoma).",
    preferredViewOffset: [0.65, 0.45, 0.7],
  },
  {
    id: "occipital",
    nameEn: "Occipital Bone",
    nameLatin: "Os occipitale",
    nameAr: "العظم القذالي",
    region: "skull",
    division: "axial",
    classification: "flat",
    classificationAr: "عظم مسطح (Flat)",
    countInBody: 1,
    paired: false,
    summaryAr:
      "يشكّل الجزء الخلفي والسفلي من الجمجمة، ويحيط بالثقبة العظمى التي يمر منها النخاع المستطيل ليتصل بالحبل الشوكي.",
    landmarks: [
      { en: "Foramen Magnum", ar: "الثقبة العظمى" },
      { en: "External Occipital Protuberance (Inion)", ar: "الناشزة القذالية الظاهرة" },
      { en: "Occipital Condyles", ar: "اللقمتان القذاليتان" },
      { en: "Superior Nuchal Line", ar: "الخط القفوي العلوي" },
    ],
    articulationsAr: [
      "الفقرة العنقية الأولى الأطلس (C1 Atlas)",
      "العظمان الجداريان (عبر الدرز اللامي)",
      "العظمان الصدغيان والعظم الوتدي",
    ],
    clinicalNotesAr:
      "اللقمتان القذاليتان تتمفصلان مع الأطلس لتسمحا بحركة الإيماء (نعم) بالرأس؛ وكسور قاعدة الجمجمة الخلفية قد تؤثر على الأعصاب القحفية السفلية.",
    preferredViewOffset: [0.25, -0.05, -1],
  },
  {
    id: "temporal",
    nameEn: "Temporal Bone",
    nameLatin: "Os temporale",
    nameAr: "العظم الصدغي",
    region: "skull",
    division: "axial",
    classification: "irregular",
    classificationAr: "عظم غير منتظم (Irregular)",
    countInBody: 2,
    paired: true,
    summaryAr:
      "يقع على جانبي الجمجمة وقاعدتها، ويضم الأذن الوسطى والداخلية وعظيمات السمع الثلاث، إضافة إلى المفصل الفكي الصدغي.",
    landmarks: [
      { en: "Mastoid Process", ar: "الناتئ الخشائي (خلف الأذن)" },
      { en: "External Acoustic Meatus", ar: "الصماخ السمعي الظاهر" },
      { en: "Zygomatic Process", ar: "الناتئ الوجني" },
      { en: "Mandibular Fossa & Styloid Process", ar: "الحفرة الفكية والناتئ الإبري" },
    ],
    articulationsAr: [
      "الفك السفلي (عبر المفصل الفكي الصدغي TMJ)",
      "العظم الوجني (تكوين القوس الوجنية)",
      "الجداري والوتدي والقذالي",
    ],
    clinicalNotesAr:
      "علامة باتل (Battle's Sign — كدمة فوق الناتئ الخشائي) تشير سريرياً إلى كسر في الحفرة القحفية الوسطى؛ كما يحتوي العظم الصخري داخله على العصب الوجهي (CN VII).",
    preferredViewOffset: [1, 0.08, 0.28],
  },
  {
    id: "sphenoid",
    nameEn: "Sphenoid Bone",
    nameLatin: "Os sphenoidale",
    nameAr: "العظم الوتدي",
    region: "skull",
    division: "axial",
    classification: "irregular",
    classificationAr: "عظم غير منتظم (Irregular)",
    countInBody: 1,
    paired: false,
    summaryAr:
      "«حجر الزاوية» في قاعدة الجمجمة على شكل فراشة، يتمفصل مع جميع عظام القحف ويحتوي على السرج التركي الحاضن للغدة النخامية.",
    landmarks: [
      { en: "Sella Turcica (Hypophyseal Fossa)", ar: "السرج التركي (موضع الغدة النخامية)" },
      { en: "Greater & Lesser Wings", ar: "الجناحان الكبير والصغير" },
      { en: "Optic Canal", ar: "القناة البصرية (مرور العصب البصري)" },
      { en: "Pterygoid Processes", ar: "الناتئان الجناحيان" },
    ],
    articulationsAr: [
      "العظم الجبهي والجداريان والصدغيان والقذالي",
      "الغربالي والوجنيان والحنكيان والميكعة",
    ],
    clinicalNotesAr:
      "يتم الوصول الجراحي لأورام الغدة النخامية عبر الجيب الوتدي بالمنظار الأنفي (Transsphenoidal approach).",
    preferredViewOffset: [0.9, 0.12, 0.55],
  },
  {
    id: "zygomatic",
    nameEn: "Zygomatic Bone",
    nameLatin: "Os zygomaticum",
    nameAr: "العظم الوجني (عظم الخد)",
    region: "skull",
    division: "axial",
    classification: "irregular",
    classificationAr: "عظم غير منتظم (Irregular)",
    countInBody: 2,
    paired: true,
    summaryAr:
      "يشكّل بروز الخد والحافة السفلية الوحشية لمحجر العين، ويتحد مع الصدغي ليكوّن القوس الوجنية.",
    landmarks: [
      { en: "Zygomatic Arch", ar: "القوس الوجنية" },
      { en: "Frontal Process", ar: "الناتئ الجبهي" },
      { en: "Zygomaticofacial Foramen", ar: "الثقبة الوجنية الوجهية" },
    ],
    articulationsAr: [
      "العظم الجبهي",
      "العظم الفكي العلوي (Maxilla)",
      "العظم الصدغي والعظم الوتدي",
    ],
    clinicalNotesAr:
      "كسر المجمع الوجني الثلاثي (Tripod / ZMC Fracture) شائع في رضوض الوجه المباشرة وقد يضغط على العصب تحت الحجاج مسبباً خدر الخد.",
    preferredViewOffset: [0.72, 0.05, 0.72],
  },
  {
    id: "nasal",
    nameEn: "Nasal Bone",
    nameLatin: "Os nasale",
    nameAr: "العظم الأنفي",
    region: "skull",
    division: "axial",
    classification: "flat",
    classificationAr: "عظم مسطح صغير",
    countInBody: 2,
    paired: true,
    summaryAr:
      "عظمان صغيران مستطيلان متلاصقان في خط المنتصف يشكّلان جسر الأنف العظمي العلوي.",
    landmarks: [
      { en: "Nasion", ar: "نقطة الأنفيون (التقاء الأنفيين بالجبهي)" },
      { en: "Internasal Suture", ar: "الدرز بين الأنفيين" },
    ],
    articulationsAr: [
      "العظم الأنفي المقابل",
      "العظم الجبهي",
      "العظم الفكي العلوي والغربالي",
    ],
    clinicalNotesAr:
      "أكثر عظام الوجه تعرضاً للكسر في إصابات الرياضة والوجه؛ يُقيّم سريرياً لاستبعاد الورم الدموي في الحاجز الأنفي.",
    preferredViewOffset: [0.22, 0.06, 1],
  },
  {
    id: "maxilla",
    nameEn: "Maxilla (Upper Jaw)",
    nameLatin: "Maxilla",
    nameAr: "عظم الفك العلوي",
    region: "skull",
    division: "axial",
    classification: "irregular",
    classificationAr: "عظم غير منتظم (Irregular)",
    countInBody: 2,
    paired: true,
    summaryAr:
      "يلتحم العظمان الفكيان العلويان في الوسط لتكوين الفك العلوي، قاع الحجاج، الجدران الجانبية للأنف، ومعظم الحنك الصلب.",
    landmarks: [
      { en: "Alveolar Process", ar: "الناتئ السنخي (حامل الأسنان العلوية)" },
      { en: "Infraorbital Foramen", ar: "الثقبة تحت الحجاج" },
      { en: "Anterior Nasal Spine", ar: "الشوكة الأنفية الأمامية" },
      { en: "Maxillary Sinus", ar: "الجيب الفكي (أكبر الجيوب الأنفية)" },
    ],
    articulationsAr: [
      "الفك العلوي المقابل والعظم الجبهي والأنفي",
      "العظم الوجني والعظم الحنكي والدمعي",
    ],
    clinicalNotesAr:
      "تصنّف كسور منتصف الوجه عبر الفك العلوي بتصنيف لو فور (Le Fort I, II, III)؛ كما يمر العصب تحت الحجاج عبر ثقبته الشهيرة.",
    preferredViewOffset: [0.3, 0.02, 1],
  },
  {
    id: "mandible",
    nameEn: "Mandible (Lower Jaw)",
    nameLatin: "Mandibula",
    nameAr: "عظم الفك السفلي",
    region: "skull",
    division: "axial",
    classification: "irregular",
    classificationAr: "عظم غير منتظم (Irregular)",
    countInBody: 1,
    paired: false,
    summaryAr:
      "أكبر وأقوى عظام الوجه، وهو العظم الوحيد المتحرك في الجمجمة (عدا عظيمات السمع)، ويحمل الأسنان السفلية.",
    landmarks: [
      { en: "Condylar Process", ar: "الناتئ اللقمي (المفصل الفكي الصدغي)" },
      { en: "Coronoid Process", ar: "الناتئ المنقاري (مرتكز العضلة الصدغية)" },
      { en: "Angle & Ramus of Mandible", ar: "زاوية وفرع الفك السفلي" },
      { en: "Mental Foramen & Protuberance", ar: "الثقبة الذقنية وبروز الذقن" },
    ],
    articulationsAr: [
      "العظمان الصدغيان (المفصل الفكي الصدغي TMJ ثنائي الجانب)",
    ],
    clinicalNotesAr:
      "بسبب شكله الحلقي على هيئة U، غالباً ما يحدث كسر الفك السفلي في موضعين معاً (مثلاً زاوية الفك مع عنق اللقمة المقابلة).",
    preferredViewOffset: [0.45, -0.05, 0.9],
  },
  {
    id: "ethmoid",
    nameEn: "Ethmoid Bone",
    nameLatin: "Os ethmoidale",
    nameAr: "العظم الغربالي",
    region: "skull",
    division: "axial",
    classification: "irregular",
    classificationAr: "عظم غير منتظم إسفنجي",
    countInBody: 1,
    paired: false,
    summaryAr:
      "عظم خفيف إسفنجي يقع بين تجويف الأنف ومحجري العينين؛ يشكّل سقف التجويف الأنفي والصفيحة المصفوية التي تمر عبرها ألياف العصب الشمي.",
    landmarks: [
      { en: "Cribriform Plate & Crista Galli", ar: "الصفيحة المصفوية وعُرف الديك" },
      { en: "Perpendicular Plate", ar: "الصفيحة العمودية (أعلى الحاجز الأنفي)" },
      { en: "Ethmoidal Labyrinth & Air Cells", ar: "التيه الغربالي والجيوب الغربالية" },
    ],
    articulationsAr: [
      "العظم الجبهي والوتدي",
      "عظم الميكعة والفك العلوي والدمعي والحنكي",
    ],
    clinicalNotesAr:
      "كسر الصفيحة المصفوية في رضوض الرأس قد يسبب تسرب السائل الدماغي الشوكي من الأنف (CSF Rhinorrhea) وفقدان حاسة الشم (Anosmia).",
    preferredViewOffset: [0.35, 0.12, 0.92],
  },
  {
    id: "lacrimal",
    nameEn: "Lacrimal Bone",
    nameLatin: "Os lacrimale",
    nameAr: "العظم الدمعي",
    region: "skull",
    division: "axial",
    classification: "flat",
    classificationAr: "عظم مسطح صغير (أصغر عظام الوجه)",
    countInBody: 2,
    paired: true,
    summaryAr:
      "أصغر وأرقّ عظام الوجه؛ يقع في الجدار الأنسي لمحجر العين ويضم ثلم الكيس الدمعي الذي ينقل الدموع نحو الأنف.",
    landmarks: [
      { en: "Lacrimal Groove (Fossa for Lacrimal Sac)", ar: "التلم الدمعي (موضع كيس الدمع)" },
      { en: "Posterior Lacrimal Crest", ar: "العرف الدمعي الخلفي" },
    ],
    articulationsAr: ["العظم الجبهي", "الغربالي", "الفك العلوي والقرين الأنفي السفلي"],
    clinicalNotesAr:
      "تُجرى جراحة مفاغرة كيس الدمع بالأنف (DCR) عبر العظم الدمعي لعلاج انسداد القناة الدمعية الأنفية.",
    preferredViewOffset: [0.42, 0.08, 0.9],
  },
  {
    id: "palatine",
    nameEn: "Palatine Bone",
    nameLatin: "Os palatinum",
    nameAr: "العظم الحنكي",
    region: "skull",
    division: "axial",
    classification: "irregular",
    classificationAr: "عظم غير منتظم على شكل حرف L",
    countInBody: 2,
    paired: true,
    summaryAr:
      "عظمان على شكل حرف L يشكّلان الثلث الخلفي من الحنك الصلب، وجزءاً من الجدار الجانبي للأنف وقاع محجر العين.",
    landmarks: [
      { en: "Horizontal Plate (Posterior Hard Palate)", ar: "الصفيحة الأفقية (خلف الحنك الصلب)" },
      { en: "Greater & Lesser Palatine Foramina", ar: "الثقبتان الحنكيتان الكبرى والصغرى" },
    ],
    articulationsAr: ["الفك العلوي", "العظم الوتدي", "الغربالي والميكعة والحنكي المقابل"],
    clinicalNotesAr:
      "الثقبة الحنكية الكبرى معلم مهم لحقن التخدير الموضعي للعصب الحنكي الكبير في جراحة الأسنان والفكين.",
    preferredViewOffset: [0.25, -0.25, 0.92],
  },
  {
    id: "inferior_nasal_concha",
    nameEn: "Inferior Nasal Concha",
    nameLatin: "Concha nasalis inferior",
    nameAr: "القُرَين الأنفي السفلي",
    region: "skull",
    division: "axial",
    classification: "irregular",
    classificationAr: "عظم وجهي منحني مستقل",
    countInBody: 2,
    paired: true,
    summaryAr:
      "عظم مستقل منحني يمتد أفقياً على الجدار الوحشي لتجويف الأنف (بخلاف القرينين العلوي والأوسط التابعين للغربالي)، ويسهم في تدفئة وترطيب الهواء المستنشق.",
    landmarks: [
      { en: "Inferior Nasal Meatus", ar: "الصماخ الأنفي السفلي (مصب القناة الدمعية)" },
      { en: "Scroll-like Curved Lamina", ar: "الصفيحة اللولبية المنحنية" },
    ],
    articulationsAr: ["الفك العلوي", "العظم الدمعي", "الغربالي والحنكي"],
    clinicalNotesAr:
      "تضخم القرين الأنفي السفلي (Turbinate Hypertrophy) سبب شائع لانسداد الأنف المزمن في التهاب الأنف التحسسي.",
    preferredViewOffset: [0.18, 0.02, 0.98],
  },
  {
    id: "vomer",
    nameEn: "Vomer",
    nameLatin: "Vomer",
    nameAr: "عظم الميكعة (الحاجز الأنفي العظمي)",
    region: "skull",
    division: "axial",
    classification: "flat",
    classificationAr: "عظم مسطح مفرد",
    countInBody: 1,
    paired: false,
    summaryAr:
      "عظم رقيق مسطح يشبه سكة المحراث، يقع في خط المنتصف ويشكّل الجزء السفلي والخلفي من الحاجز الأنفي العظمي الفاصل بين المنخرين.",
    landmarks: [
      { en: "Alae of Vomer", ar: "جناحا الميكعة (أسفل العظم الوتدي)" },
      { en: "Posterior Free Margin", ar: "الحافة الخلفية الفاصلة بين المنعرين" },
    ],
    articulationsAr: ["الصفيحة العمودية للغربالي", "العظم الوتدي", "الفك العلوي والحنكي"],
    clinicalNotesAr:
      "انحراف عظم الميكعة أو نتوءاته يسبب انحراف الوتيرة الأنفية (Deviated Nasal Septum) وصعوبة التنفس الأنفي.",
    preferredViewOffset: [0.15, 0.02, 0.98],
  },
  {
    id: "hyoid",
    nameEn: "Hyoid Bone",
    nameLatin: "Os hyoideum",
    nameAr: "العظم اللامي",
    region: "skull",
    division: "axial",
    classification: "irregular",
    classificationAr: "عظم غير منتظم على شكل حدوة حصان",
    countInBody: 1,
    paired: false,
    summaryAr:
      "العظم الوحيد في جسم الإنسان الذي لا يتمفصل مع أي عظم آخر؛ يُعلَّق بالعضلات والأربطة في مقدمة الرقبة أسفل الفك السفلي لدعم اللسان والحنجرة.",
    landmarks: [
      { en: "Body of Hyoid", ar: "جسم العظم اللامي (بمستوى C3)" },
      { en: "Greater & Lesser Cornua (Horns)", ar: "القرنان الكبيران والقرنان الصغيران" },
    ],
    articulationsAr: ["لا يتمفصل مع أي عظم (يرتبط بالعضلات والرباط الإبري اللامي فقط)"],
    clinicalNotesAr:
      "يلعب دوراً محورياً في البلع والكلام وتثبيت مجرى الهواء العلوي؛ ويُفحص في الطب الشرعي في حالات اختناق العنق.",
    preferredViewOffset: [0.38, 0.05, 0.92],
  },
  {
    id: "auditory_ossicles",
    nameEn: "Auditory Ossicles (Malleus, Incus, Stapes)",
    nameLatin: "Ossicula auditus",
    nameAr: "عُظَيمات السَّمع (المطرقة والسندان والركاب)",
    region: "skull",
    division: "axial",
    classification: "irregular",
    classificationAr: "عظام غير منتظمة دقيقة (أصغر عظام الجسم)",
    countInBody: 6,
    countNoteAr: "3 عظيمات في كل أذن وسطى داخل القسم الصخري من العظم الصدغي (تُحسب ضمن الـ 206 عظمة؛ مخفية داخل العظم الصدغي بالـ GLB)",
    paired: true,
    summaryAr:
      "ثلاث عظيمات متمفصلة في كل أذن وسطى (المطرقة Malleus، السندان Incus، الركاب Stapes) تنقل الاهتزازات الصوتية من غشاء الطبل إلى النافذة البيضية بتضخيم ميكانيكي يقارب 22 ضعفاً.",
    landmarks: [
      { en: "Malleus (Handle, Head & Lateral Process)", ar: "المطرقة (تلتصق بغشاء الطبل)" },
      { en: "Incus (Body, Short & Long Crura)", ar: "السندان (الصلة الوسطى؛ والنتوء العدسي)" },
      { en: "Stapes (Head, Crura & Footplate)", ar: "الركاب (أصغر عظم في الجسم؛ يستقر على النافذة البيضية)" },
    ],
    articulationsAr: [
      "المفصل السنداني المطرقي (مفصل سرجي زليلي)",
      "المفصل السنداني الركابي (مفصل كروي حقي زليلي)",
      "قاعدة الركاب مع النافذة البيضية عبر الرباط الحلقي",
    ],
    clinicalNotesAr:
      "تصلّب الأذن (Otosclerosis) يثبّت قاعدة الركاب في النافذة البيضية مسبباً صمماً توصيلياً متدرجاً؛ كما تنكمش عضلة موترة الطبل والعضلة الركابية في المنعكس الصوتي لحماية القوقعة من الضجيج العالي.",
    preferredViewOffset: [1, 0.08, 0.25],
  },

  // ===================== VERTEBRAL COLUMN =====================
  {
    id: "cervical_vertebrae",
    nameEn: "Cervical Vertebrae (C1–C7)",
    nameLatin: "Vertebrae cervicales",
    nameAr: "الفقرات العنقية (C1–C7)",
    region: "spine",
    division: "axial",
    classification: "irregular",
    classificationAr: "عظام غير منتظمة (Irregular)",
    countInBody: 7,
    paired: false,
    summaryAr:
      "سبع فقرات في الرقبة تشكّل تقوساً أمامياً (قعساً عنقياً)، وتتميز بوجود ثقوب مستعرضة يمر عبرها الشريان الفقري (في C1–C6).",
    landmarks: [
      { en: "Atlas (C1) — No Body", ar: "الأطلس C1 (دون جسم فقري)" },
      { en: "Axis (C2) — Dens / Odontoid", ar: "المحور C2 والسن (Odontoid Process)" },
      { en: "Foramen Transversarium", ar: "الثقبة المستعرضة (مرور الشريان الفقري)" },
      { en: "Vertebra Prominens (C7)", ar: "الفقرة البارزة C7 (أطول شوكة عنقية)" },
    ],
    articulationsAr: [
      "العظم القذالي (المفصل القذالي الأطلسي)",
      "بين الفقرات عبر الأقراص بين الفقرية والمفاصل الوجيهية",
      "الفقرة الصدرية الأولى T1",
    ],
    clinicalNotesAr:
      "تشمل الكسور الحرجة كسر جيفرسون (Jefferson fracture في C1) وكسر المشنوق (Hangman's fracture في C2)، وتُعد C7 معلماً سريرياً ملموساً لعدّ الفقرات.",
    preferredViewOffset: [0.85, 0.1, 0.55],
  },
  {
    id: "thoracic_vertebrae",
    nameEn: "Thoracic Vertebrae (T1–T12)",
    nameLatin: "Vertebrae thoracicae",
    nameAr: "الفقرات الصدرية (T1–T12)",
    region: "spine",
    division: "axial",
    classification: "irregular",
    classificationAr: "عظام غير منتظمة (Irregular)",
    countInBody: 12,
    paired: false,
    summaryAr:
      "اثنتا عشرة فقرة متوسطة الحجم تشكل الحدب الصدري الخلفي، وتنفرد بوجود سطوح مفصلية للتمفصل مع رؤوس وحديبات الأضلاع.",
    landmarks: [
      { en: "Costal Facets (Demi-facets)", ar: "الوجيهات الضلعية (على الجسم والنتوءات المستعرضة)" },
      { en: "Long Sloping Spinous Process", ar: "الناتئ الشوكي الطويل المائل للأسفل" },
      { en: "Heart-shaped Vertebral Body", ar: "جسم الفقرة قلبي الشكل" },
    ],
    articulationsAr: [
      "الأضلاع 1–12 (المفاصل الضلعية الفقرية والضلعية المستعرضة)",
      "الفقرة C7 أعلى والفقرة L1 أسفل",
    ],
    clinicalNotesAr:
      "القفص الصدري يزيد من ثبات المنطقة الصدرية، لكن هشاشة العظام قد تسبب كسوراً انضغاطية إسفينية الشكل تزيد من التحدب (Kyphosis).",
    preferredViewOffset: [0.88, 0.08, -0.45],
  },
  {
    id: "lumbar_vertebrae",
    nameEn: "Lumbar Vertebrae (L1–L5)",
    nameLatin: "Vertebrae lumbales",
    nameAr: "الفقرات القطنية (L1–L5)",
    region: "spine",
    division: "axial",
    classification: "irregular",
    classificationAr: "عظام غير منتظمة (Irregular)",
    countInBody: 5,
    paired: false,
    summaryAr:
      "أكبر وأثقل الفقرات المتحركة لأنها تتحمل وزن الجزء العلوي من الجسم، وتتمتع بأجسام كلوية ضخمة ونتوءات شوكية مربعة.",
    landmarks: [
      { en: "Massive Kidney-shaped Body", ar: "الجسم الفقري الكلوي الضخم" },
      { en: "Hatchet-shaped Spinous Process", ar: "الناتئ الشوكي القصير العريض" },
      { en: "Mamillary & Accessory Processes", ar: "النتوءات الحلمية والإضافية" },
    ],
    articulationsAr: [
      "الفقرة T12 أعلى",
      "الفقرة العجزية S1 أسفل (المفصل القطني العجزي L5–S1)",
    ],
    clinicalNotesAr:
      "ينتهي الحبل الشوكي عند مستوى L1–L2 (المخروط النخاعي)، لذا يُجرى البزل القطني (Lumbar Puncture) بأمان بين L3–L4 أو L4–L5؛ وأكثر مواقع الانزلاق الغضروفي شيوعاً هي L4–L5 و L5–S1.",
    preferredViewOffset: [0.85, 0.06, -0.55],
  },
  {
    id: "intervertebral_discs",
    nameEn: "Intervertebral Discs",
    nameLatin: "Disci intervertebrales",
    nameAr: "الأقراص بين الفقرية (الغضاريف)",
    region: "spine",
    division: "axial",
    classification: "irregular",
    classificationAr: "غضروف ليفي مفصلي",
    countInBody: 23,
    countNoteAr: "تراكيب غضروفية ليفية تربط الفقرات (لا تُحسب ضمن العظام الـ 206)",
    paired: false,
    summaryAr:
      "وسائد غضروفية ليفية مرنة تفصل بين أجسام الفقرات من C2 حتى S1، وتمتص الصدمات الميكانيكية وتمنح العمود الفقري مرونته.",
    landmarks: [
      { en: "Annulus Fibrosus", ar: "الحلقة الليفية المحيطية" },
      { en: "Nucleus Pulposus", ar: "النواة اللبية الهلامية المركزية" },
    ],
    articulationsAr: ["تربط أجسام الفقرات المتجاورة كمفاصل ارتفاقية (Symphyses)"],
    clinicalNotesAr:
      "عند تمزق الحلقة الليفية تندفع النواة اللبية خلفياً جانبياً (Disc Herniation) فتضغط على جذور الأعصاب الشوكية مسببة عرق النسا (Sciatica).",
    preferredViewOffset: [0.82, 0.05, 0.65],
  },
  {
    id: "sacrum",
    nameEn: "Sacrum",
    nameLatin: "Os sacrum",
    nameAr: "العَجُز",
    region: "spine",
    division: "axial",
    classification: "irregular",
    classificationAr: "عظم غير منتظم (5 فقرات ملتحمة)",
    countInBody: 1,
    countNoteAr: "يتكون من التحام 5 فقرات عجزية (S1–S5) في سن البلوغ",
    paired: false,
    summaryAr:
      "عظم مثلثي مقوس يشكّل الجدار الخلفي للحوض، وينقل وزن العمود الفقري إلى عظمي الحوض عبر المفصلين العجزيين الحرقفيين.",
    landmarks: [
      { en: "Sacral Promontory", ar: "الطنف العجزي (S1)" },
      { en: "Anterior & Posterior Sacral Foramina", ar: "الثقوب العجزية (مرور الأعصاب العجزية)" },
      { en: "Sacral Hiatus & Canal", ar: "الفرجة العجزية والقناة العجزية" },
      { en: "Auricular Surface", ar: "السطح الصيواني للتمفصل مع الحرقفة" },
    ],
    articulationsAr: [
      "الفقرة القطنية الخامسة L5",
      "العظمان الحرقفيان (المفصلان العجزيان الحرقفيان SIJ)",
      "العصعص أسفل",
    ],
    clinicalNotesAr:
      "تُستخدم الفرجة العجزية للتخدير الذيلي (Caudal Epidural Block)؛ والتهاب المفصل العجزي الحرقفي (Sacroiliitis) علامة مميزة لالتهاب الفقار المقسط.",
    preferredViewOffset: [0.45, 0.05, -1],
  },
  {
    id: "coccyx",
    nameEn: "Coccyx (Tailbone)",
    nameLatin: "Os coccygis",
    nameAr: "العُصْعُص",
    region: "spine",
    division: "axial",
    classification: "irregular",
    classificationAr: "عظم غير منتظم (3–5 فقرات ملتحمة)",
    countInBody: 1,
    paired: false,
    summaryAr:
      "نهاية العمود الفقري أسفل العجز، ويتكون غالباً من 4 فقرات أثرية ملتحمة، ويوفر مرتكزاً لعضلات قاع الحوض والأربطة.",
    landmarks: [
      { en: "Coccygeal Cornua", ar: "القرنان العصعصيان" },
      { en: "Apex of Coccyx", ar: "قمة العصعص" },
    ],
    articulationsAr: ["قمة العجز (المفصل العجزي العصعصي)"],
    clinicalNotesAr:
      "السقوط المباشر على الأرداف قد يسبب رضّاً أو كسراً بالعصعص يُعرف بألم العصعص (Coccydynia)، وهو أكثر شيوعاً لدى الإناث.",
    preferredViewOffset: [0.35, -0.1, -1],
  },

  // ===================== THORAX =====================
  {
    id: "sternum",
    nameEn: "Sternum (Breastbone)",
    nameLatin: "Sternum",
    nameAr: "عظم القص",
    region: "thorax",
    division: "axial",
    classification: "flat",
    classificationAr: "عظم مسطح (Flat)",
    countInBody: 1,
    paired: false,
    summaryAr:
      "عظم مسطح في خط المنتصف الأمامي للصدر يتكون من ثلاثة أجزاء: قبضة القص، وجسم القص، والنتوء الرهابي، ويحمي القلب والأوعية الكبرى.",
    landmarks: [
      { en: "Jugular (Suprasternal) Notch", ar: "الثلمة الوداجية (أعلى القبضة)" },
      { en: "Sternal Angle (Angle of Louis)", ar: "الزاوية القصية (مقابلة للضلع الثاني وT4–T5)" },
      { en: "Manubrium & Body of Sternum", ar: "قبضة القص وجسم القص" },
      { en: "Xiphoid Process", ar: "النتوء الرهابي (مقابل T9)" },
    ],
    articulationsAr: [
      "الترقوتان (المفصلان القصيان الترقويان)",
      "غضاريف الأضلاع الحقيقية 1–7",
    ],
    clinicalNotesAr:
      "الزاوية القصية (Angle of Louis) أهم معلم صدري: تشير لمستوى الضلع الثاني (لعدّ الأضلاع)، وتفرع الرغامي، وبداية/نهاية قوس الأبهر؛ وموضع ضغطات الإنعاش القلبي يكون على النصف السفلي لجسم القص.",
    preferredViewOffset: [0.32, 0.08, 1],
  },
  {
    id: "true_ribs",
    nameEn: "True Ribs (Pairs 1–7)",
    nameLatin: "Costae verae (I–VII)",
    nameAr: "الأضلاع الحقيقية (1–7)",
    region: "thorax",
    division: "axial",
    classification: "flat",
    classificationAr: "عظام مسطحة مقوسة",
    countInBody: 14,
    paired: true,
    summaryAr:
      "الأزواج السبعة العليا من الأضلاع؛ تتصل كل واحدة منها مباشرة بعظم القص في الأمام عبر غضروفها الضلعي الخاص.",
    landmarks: [
      { en: "Head, Neck & Tubercle of Rib", ar: "رأس وعنق وحديبة الضلع" },
      { en: "Costal Angle", ar: "الزاوية الضلعية" },
      { en: "Costal Groove", ar: "التلم الضلعي السفلي (يأوي الحزمة العصبية الوعائية)" },
    ],
    articulationsAr: [
      "الفقرات الصدرية خلفياً (T1–T7)",
      "عظم القص أمامياً عبر الغضاريف الضلعية المباشرة",
    ],
    clinicalNotesAr:
      "تمر الحزمة الوعائية العصبية الوربية (VAN: وريد، شريان، عصب) في التلم السفلي لكل ضلع، لذلك يُدخل أنبوب الصدر أو إبرة البزل دائماً فوق الحافة العلوية للضلع لتجنب إصابتها.",
    preferredViewOffset: [0.65, 0.08, 0.85],
  },
  {
    id: "false_ribs",
    nameEn: "False Ribs (Pairs 8–10)",
    nameLatin: "Costae spuriae (VIII–X)",
    nameAr: "الأضلاع الكاذبة (8–10)",
    region: "thorax",
    division: "axial",
    classification: "flat",
    classificationAr: "عظام مسطحة مقوسة",
    countInBody: 6,
    paired: true,
    summaryAr:
      "أزواج الأضلاع الثامن والتاسع والعاشر؛ لا تصل إلى القص مباشرة بل تندمج غضاريفها صعوداً مع غضروف الضلع السابع لتشكيل الحافة الضلعية.",
    landmarks: [
      { en: "Costal Margin (Costal Arch)", ar: "الحافة الضلعية (القوس الضلعية)" },
      { en: "Costal Groove", ar: "التلم الضلعي السفلي" },
    ],
    articulationsAr: [
      "الفقرات الصدرية T8–T10 خلفياً",
      "غضروف الضلع السابع أمامياً (اتصال غير مباشر بالقص)",
    ],
    clinicalNotesAr:
      "الكسور في الأضلاع السفلية (8–10) على الجانب الأيسر قد تصيب الطحال، وعلى الجانب الأيمن قد تصيب الكبد.",
    preferredViewOffset: [0.72, 0.04, 0.78],
  },
  {
    id: "floating_ribs",
    nameEn: "Floating Ribs (Pairs 11–12)",
    nameLatin: "Costae fluctuantes (XI–XII)",
    nameAr: "الأضلاع السائبة / العائمة (11–12)",
    region: "thorax",
    division: "axial",
    classification: "flat",
    classificationAr: "عظام مسطحة قصيرة مقوسة",
    countInBody: 4,
    paired: true,
    summaryAr:
      "الزوجان الحادي عشر والثاني عشر في أسفل القفص الصدري؛ ترتبط خلفياً بالفقرتين T11 وT12 وتنتهي حرة في عضلات جدار البطن الجانبي دون اتصال أمامي بالقص.",
    landmarks: [
      { en: "Single Articular Facet on Head", ar: "وجه مفصلي مفرد على الرأس (دون حديبة)" },
      { en: "Free Anterior Cartilaginous Tip", ar: "طرف أمامي حر مغطى بغضروف" },
    ],
    articulationsAr: ["أجسام الفقرتين الصدريتين T11 و T12 فقط"],
    clinicalNotesAr:
      "الضلع الثاني عشر يشير تشريحياً إلى موضع الكليتين خلف الصفاق، ويُتخذ معلماً أثناء الجراحة الكلوية.",
    preferredViewOffset: [0.85, 0.02, -0.65],
  },
  {
    id: "costal_cartilage",
    nameEn: "Costal Cartilages",
    nameLatin: "Cartilagines costales",
    nameAr: "الغضاريف الضلعية",
    region: "thorax",
    division: "axial",
    classification: "flat",
    classificationAr: "غضروف زجاجي (Hyaline Cartilage)",
    countInBody: 20,
    countNoteAr: "غضاريف زجاجية تربط الأضلاع 1–10 بالقص (خارج عدد العظام الـ 206)",
    paired: true,
    summaryAr:
      "أشرطة من الغضروف الزجاجي المرن تصل النهايات الأمامية للأضلاع 1–10 بعظم القص أو الحافة الضلعية، وتسمح بتمدد القفص الصدري أثناء الشهيق.",
    landmarks: [
      { en: "Costochondral Junction", ar: "المفصل الضلعي الغضروفي" },
      { en: "Sternocostal Joints", ar: "المفاصل القصية الضلعية" },
    ],
    articulationsAr: ["النهايات الأمامية للأضلاع 1–10 وعظم القص"],
    clinicalNotesAr:
      "التهاب الغضروف الضلعي (Costochondritis / متلازمة تيتز) سبب شائع لألم الصدر الأمامي الموضعي الذي يشتد بالضغط ويجب تفريقه عن ألم القلب الإقفاري.",
    preferredViewOffset: [0.35, 0.08, 1],
  },

  // ===================== PECTORAL GIRDLE & UPPER LIMB =====================
  {
    id: "clavicle",
    nameEn: "Clavicle (Collarbone)",
    nameLatin: "Clavicula",
    nameAr: "عظم الترقوة",
    region: "upper_limb",
    division: "appendicular",
    classification: "long",
    classificationAr: "عظم طويل أفقي (أول عظم يتعظم)",
    countInBody: 2,
    paired: true,
    summaryAr:
      "عظم على شكل حرف S يربط الطرف العلوي بالهيكل المحوري (القص)، ويعمل كدعامة تبقي مفصل الكتف بعيداً عن القفص الصدري لحرية الحركة.",
    landmarks: [
      { en: "Sternal (Medial) End", ar: "النهاية القصية الأنسية" },
      { en: "Acromial (Lateral) End", ar: "النهاية الأخرمية الوحشية المسطحة" },
      { en: "Conoid Tubercle & Trapezoid Line", ar: "الحديبة المخروطية والخط المنحرف" },
    ],
    articulationsAr: [
      "قبضة القص (المفصل القصي الترقوي SCJ)",
      "الأخرم في لوح الكتف (المفصل الأخرمي الترقوي ACJ)",
    ],
    clinicalNotesAr:
      "أكثر عظام الجسم عرضة للكسر، وغالباً ما ينكسر في الثلث الأوسط؛ الطرف الأنسي يرتفع للأعلى بفعل العضلة القصية الترقوية الحلمية، وتمر تحته الضفيرة العضدية والأوعية تحت الترقوة.",
    preferredViewOffset: [0.35, 0.25, 1],
  },
  {
    id: "scapula",
    nameEn: "Scapula (Shoulder Blade)",
    nameLatin: "Scapula",
    nameAr: "عظم لوح الكتف",
    region: "upper_limb",
    division: "appendicular",
    classification: "flat",
    classificationAr: "عظم مسطح مثلثي",
    countInBody: 2,
    paired: true,
    summaryAr:
      "عظم مثلثي مسطح يرتكز على السطح الخلفي للقفص الصدري (بين الضلعين 2 و7)، ويوفر تجويف الحق لتمفصل رأس العضد ومرتكزاً لـ 17 عضلة.",
    landmarks: [
      { en: "Spine of Scapula & Acromion", ar: "شوكة لوح الكتف والناتئ الأخرمي" },
      { en: "Glenoid Cavity (Fossa)", ar: "التجويف الحقاني (مفصل الكتف)" },
      { en: "Coracoid Process", ar: "الناتئ الغرابي (أمامي)" },
      { en: "Supraspinous & Infraspinous Fossae", ar: "الحفرتان فوق الشوكة وتحت الشوكة" },
    ],
    articulationsAr: [
      "رأس عظم العضد (المفصل الحقاني العضدي — الكتف)",
      "الترقوة (المفصل الأخرمي الترقوي ACJ)",
    ],
    clinicalNotesAr:
      "إصابة العصب الصدري الطويل (شلل العضلة المنشارية الأمامية) تؤدي إلى «تجّنح لوح الكتف» (Winged Scapula).",
    preferredViewOffset: [0.65, 0.14, -0.88],
  },
  {
    id: "humerus",
    nameEn: "Humerus (Upper Arm Bone)",
    nameLatin: "Humerus",
    nameAr: "عظم العضد",
    region: "upper_limb",
    division: "appendicular",
    classification: "long",
    classificationAr: "عظم طويل (أكبر عظام الطرف العلوي)",
    countInBody: 2,
    paired: true,
    summaryAr:
      "العظم الوحيد في الذراع، يتمفصل أعلاه مع لوح الكتف لتشكيل مفصل الكتف، وأسفله مع الكعبرة والزند لتشكيل مفصل المرفق.",
    landmarks: [
      { en: "Head & Anatomical/Surgical Neck", ar: "الرأس والعنق التشريحي والجراحي" },
      { en: "Greater & Lesser Tubercles", ar: "الحديبة الكبرى والصغرى" },
      { en: "Deltoid Tuberosity & Radial Groove", ar: "الأحدوبة الدالية والتلم الكعبري" },
      { en: "Trochlea, Capitulum & Epicondyles", ar: "البكرة والرؤيس واللقمتان الأنسية والوحشية" },
    ],
    articulationsAr: [
      "التجويف الحقاني للوح الكتف (مفصل الكتف)",
      "الزند والكعبرة في الأسفل (مفصل المرفق)",
    ],
    clinicalNotesAr:
      "ثلاثة أعصاب تلاصق العضد وتتعرض للإصابة مع كسوره: العصب الإبطي (العنق الجراحي)، العصب الكعبري (التلم الكعبري بمنتصف الجسم)، والعصب الزندي (خلف اللقيمة الأنسية).",
    preferredViewOffset: [0.55, 0.08, 0.88],
  },
  {
    id: "radius",
    nameEn: "Radius (Lateral Forearm)",
    nameLatin: "Radius",
    nameAr: "عظم الكُعْبُرة",
    region: "upper_limb",
    division: "appendicular",
    classification: "long",
    classificationAr: "عظم طويل",
    countInBody: 2,
    paired: true,
    summaryAr:
      "العظم الوحشي (جهة الإبهام) في الساعد؛ رأسه القرصي يدور عند المرفق، ونهايته السفلية العريضة تتمفصل مع الرسغ لتمنح اليد حركة الكب والاستلقاء.",
    landmarks: [
      { en: "Radial Head & Neck", ar: "رأس الكعبرة القرصي وعنقها" },
      { en: "Radial Tuberosity", ar: "الأحدوبة الكعبرية (مرتكز العضلة ذات الرأسين)" },
      { en: "Radial Styloid Process", ar: "الناتئ الإبري الكعبري (جهة الإبهام)" },
      { en: "Lister's Dorsal Tubercle", ar: "حديبة ليستر الظهرية" },
    ],
    articulationsAr: [
      "رؤيس العضد (Capitulum)",
      "الزند (المفصلان الكعبريان الزنديان القريب والبعيد)",
      "عظما الرسغ القارب والهلالي (مفصل المعصم)",
    ],
    clinicalNotesAr:
      "كسر كوليز (Colles' Fracture — انحراف النهاية البعيدة للكعبرة خلفياً كشكل الشوكة) هو الأشيع عند السقوط على يد ممدودة (FOOSH).",
    preferredViewOffset: [0.55, 0.05, 0.88],
  },
  {
    id: "ulna",
    nameEn: "Ulna (Medial Forearm)",
    nameLatin: "Ulna",
    nameAr: "عظم الزَّنْد",
    region: "upper_limb",
    division: "appendicular",
    classification: "long",
    classificationAr: "عظم طويل",
    countInBody: 2,
    paired: true,
    summaryAr:
      "العظم الأنسي (جهة الخنصر) والمثبِّت الرئيسي لمفصل المرفق؛ يلتف ناتئه الزجي حول بكرة العضد كملقط مفصلي.",
    landmarks: [
      { en: "Olecranon Process", ar: "الناتئ الزُّجّي (مرفق اليد البارز)" },
      { en: "Trochlear Notch & Coronoid Process", ar: "الثلمة البكرية والناتئ الإكليلاني" },
      { en: "Head & Ulnar Styloid Process", ar: "رأس الزند البعيد والناتئ الإبري الزندي" },
    ],
    articulationsAr: [
      "بكرة العضد (المفصل العضدي الزندي)",
      "الكعبرة (المفصل الكعبري الزندي القريب والبعيد)",
    ],
    clinicalNotesAr:
      "كسر مونتاجيا (Monteggia Fracture) يجمع بين كسر الثلث القريب للزند وخلع رأس الكعبرة؛ وكسر العصا (Nightstick Fracture) يصيب جسم الزند أثناء الدفاع بالذراع.",
    preferredViewOffset: [0.35, 0.06, 0.94],
  },
  {
    id: "carpals",
    nameEn: "Carpal Bones (Wrist)",
    nameLatin: "Ossa carpi",
    nameAr: "عظام الرُّسْغ (8 عظام)",
    region: "upper_limb",
    division: "appendicular",
    classification: "short",
    classificationAr: "عظام قصيرة (8 عظام لكل معصم)",
    countInBody: 16,
    paired: true,
    summaryAr:
      "ثمانية عظام قصيرة مرتبة في صفين (قريب: القارب، الهلالي، المثلثي، الحمصي؛ بعيد: المربعي، شبه المنحرف، الكبير، الكلابي) تكوّن النفق الرسغي.",
    landmarks: [
      { en: "Scaphoid & Anatomical Snuffbox", ar: "العظم القارب (في منشقة المشرحين)" },
      { en: "Pisiform & Hook of Hamate", ar: "العظم الحمصي وخطاف العظم الكلابي" },
      { en: "Carpal Tunnel", ar: "النفق الرسغي (مرور العصب المتوسط)" },
    ],
    articulationsAr: [
      "النهاية السفلية للكعبرة (مفصل المعصم)",
      "بين عظام الرسغ وعظام المشط الخمسة",
    ],
    clinicalNotesAr:
      "العظم القارب (Scaphoid) هو أكثر عظام الرسغ كسراً، وترويته الدموية راجعة من البعيد للقريب مما يعرض القطب القريب للنخر اللاوعائي (AVN) إن لم يُشخَّص باكراً.",
    preferredViewOffset: [0.35, 0.08, 0.95],
  },
  {
    id: "metacarpals",
    nameEn: "Metacarpals (Palm I–V)",
    nameLatin: "Ossa metacarpi",
    nameAr: "عظام مِشْط اليد (1–5)",
    region: "upper_limb",
    division: "appendicular",
    classification: "long",
    classificationAr: "عظام طويلة صغيرة (5 لكل يد)",
    countInBody: 10,
    paired: true,
    summaryAr:
      "خمسة عظام مرقمة من الوحشي (الإبهام 1) إلى الأنسي (الخنصر 5) تشكّل الهيكل العظمي لراحة اليد، وتكوّن رؤوسها البعيدة «مفاصل البراجم» (Knuckles).",
    landmarks: [
      { en: "Base, Shaft & Head", ar: "القاعدة والجسم والرأس البعيد" },
      { en: "1st Metacarpal Saddle Joint", ar: "المفصل السرجي للمشط الأول (مرونة الإبهام)" },
    ],
    articulationsAr: [
      "الصف البعيد لعظام الرسغ (المفاصل الرسغية المشطية)",
      "السلاميات القريبة للأصابع (MCP Joints)",
    ],
    clinicalNotesAr:
      "كسر الملاكم (Boxer's Fracture) هو كسر في عنق عظم المشط الخامس غالباً؛ أما كسر بينيت (Bennett's Fracture) فيصيب قاعدة المشط الأول.",
    preferredViewOffset: [0.3, 0.06, 0.96],
  },
  {
    id: "hand_phalanges",
    nameEn: "Phalanges of the Hand",
    nameLatin: "Ossa digitorum manus",
    nameAr: "سُلاميات أصابع اليد (14 لكل يد)",
    region: "upper_limb",
    division: "appendicular",
    classification: "long",
    classificationAr: "عظام طويلة مصغرة (14 لكل يد)",
    countInBody: 28,
    paired: true,
    summaryAr:
      "أربع عشرة سلامية في كل يد: اثنتان في الإبهام (قريبة وبعيدة)، وثلاث في كل من الأصابع الأربعة الأخرى (قريبة، وسطى، بعيدة).",
    landmarks: [
      { en: "Proximal, Middle & Distal Phalanges", ar: "السلامية القريبة والوسطى والبعيدة" },
      { en: "Distal Ungual Tuberosity", ar: "الأحدوبة الظفرية في طرف السلامية البعيدة" },
    ],
    articulationsAr: [
      "عظام مشط اليد (المفاصل السنعية السلامية MCP)",
      "المفاصل بين السلاميات (PIP و DIP)",
    ],
    clinicalNotesAr:
      "تمزق الوتر الباسط عند السلامية البعيدة يسبب تشوه «إصبع المطرقة» (Mallet Finger)؛ وحبس وتر المثنية يسبب الإصبع الزنادية.",
    preferredViewOffset: [0.28, 0.05, 0.96],
  },

  // ===================== PELVIC GIRDLE =====================
  {
    id: "pelvic_bone",
    nameEn: "Coxal (Hip / Pelvic) Bone",
    nameLatin: "Os coxae (Ilium, Ischium, Pubis)",
    nameAr: "عظم الورك / الحوض (الحرقفة والإسك والعانة)",
    region: "pelvis",
    division: "appendicular",
    classification: "irregular",
    classificationAr: "عظم غير منتظم (التحام 3 عظام)",
    countInBody: 2,
    countNoteAr: "يتألف كل عظم ورك بالغ من التحام الحرقفة والإسك والعانة عند الحق",
    paired: true,
    summaryAr:
      "عظم ضخم يتكون من التحام الحرقفة (Ilium) في الأعلى، والإسك (Ischium) في الخلف والأسفل، والعانة (Pubis) في الأمام، ويجتمع ثلاثتها لتكوين التجويف الحقي (Acetabulum).",
    landmarks: [
      { en: "Iliac Crest & ASIS / PSIS", ar: "العرف الحرقفي والشوكتان الحرقفيتان الأمامية والخلفية" },
      { en: "Acetabulum", ar: "التجويف الحُقّي (مستقر رأس الفخذ)" },
      { en: "Ischial Tuberosity & Spine", ar: "الأحدوبة الإسكية (عظم الجلوس) والشوكة الإسكية" },
      { en: "Pubic Symphysis & Obturator Foramen", ar: "الارتفاق العاني والثقبة السدادية" },
    ],
    articulationsAr: [
      "العجز خلفياً (المفصل العجزي الحرقفي SIJ)",
      "عظم الورك المقابل أمامياً (الارتفاق العاني)",
      "رأس عظم الفخذ (مفصل الورك)",
    ],
    clinicalNotesAr:
      "يشير العرف الحرقفي عند الخط الواصل بين الجانبين إلى مستوى القرص الفقري L4–L5 (معلم البزل القطني)، كما يُعد موقعاً رئيسياً لخزعة نخاع العظم؛ وكسور الحوض غير المستقرة حالة إسعافية نزفية.",
    preferredViewOffset: [0.42, 0.14, 0.92],
  },

  // ===================== LOWER LIMB =====================
  {
    id: "femur",
    nameEn: "Femur (Thigh Bone)",
    nameLatin: "Femur / Os femoris",
    nameAr: "عظم الفخذ",
    region: "lower_limb",
    division: "appendicular",
    classification: "long",
    classificationAr: "عظم طويل (أطول وأقوى عظم في الجسم)",
    countInBody: 2,
    paired: true,
    summaryAr:
      "أطول وأقوى عظم في الهيكل البشري؛ ينقل الوزن من الحوض إلى الساق، ويتميز بعنقه المائل بزاوية ~126° مما يبعد المدور الكبير ليعطي العضلات الألوية عزم دوران قوياً.",
    landmarks: [
      { en: "Femoral Head & Fovea Capitis", ar: "رأس الفخذ ونقرته (رباط الرأس)" },
      { en: "Femoral Neck", ar: "عنق الفخذ (زاوية ~126°)" },
      { en: "Greater & Lesser Trochanters", ar: "المدوّر الكبير والمدوّر الصغير" },
      { en: "Linea Aspera & Medial/Lateral Condyles", ar: "الخط الخشن واللقمتان الأنسية والوحشية" },
    ],
    articulationsAr: [
      "التجويف الحقي للحوض (مفصل الورك)",
      "الظنبوب والرضفة (مفصل الركبة)",
    ],
    clinicalNotesAr:
      "كسور عنق الفخذ شائعة لدى كبار السن المصابين بهشاشة العظام (يقصر الطرف ويدور للخارج)، وتهدد الشرايين المنعطفة الفخذية الأنسية مما يرفع خطر نخر رأس الفخذ اللاوعائي.",
    preferredViewOffset: [0.45, 0.06, 0.92],
  },
  {
    id: "patella",
    nameEn: "Patella (Kneecap)",
    nameLatin: "Patella",
    nameAr: "عظم الرَّضْفة (صابونة الركبة)",
    region: "lower_limb",
    division: "appendicular",
    classification: "sesamoid",
    classificationAr: "عظم سمسماني (أكبر عظم سمسماني بالجسم)",
    countInBody: 2,
    paired: true,
    summaryAr:
      "عظم مثلثي سميك يتوضع داخل وتر العضلة رباعية الرؤوس الفخذية أمام مفصل الركبة؛ يزيد الذراع الرافعة للعضلة بنسبة ~30% ويحمي الوجه الأمامي للركبة.",
    landmarks: [
      { en: "Base (Superior) & Apex (Inferior)", ar: "القاعدة العلوية والقمة السفلية" },
      { en: "Medial & Lateral Articular Facets", ar: "السطحان المفصليان الخلفيان للبكرة الفخذية" },
    ],
    articulationsAr: ["البكرة الفخذية أسفل عظم الفخذ (المفصل الرضفي الفخذي)"],
    clinicalNotesAr:
      "عادة ما ينخلع عظم الرضفة نحو الجهة الوحشية عند ثني الركبة المبكر بسبب اتجاه سحب العضلة رباعية الرؤوس (زاوية Q).",
    preferredViewOffset: [0.35, 0.08, 0.95],
  },
  {
    id: "tibia",
    nameEn: "Tibia (Shinbone)",
    nameLatin: "Tibia",
    nameAr: "عظم الظُّنْبوب (قصبة الساق)",
    region: "lower_limb",
    division: "appendicular",
    classification: "long",
    classificationAr: "عظم طويل (العظم الحامل للوزن بالساق)",
    countInBody: 2,
    paired: true,
    summaryAr:
      "العظم الأنسي والأكبر في الساق، يتحمل قرابة 85–90% من وزن الجسم المنقول من الفخذ إلى الكاحل، وحافته الأمامية تقع مباشرة تحت الجلد.",
    landmarks: [
      { en: "Tibial Plateau (Medial & Lateral Condyles)", ar: "الهضبة الظنبوبية واللقمتان" },
      { en: "Tibial Tuberosity", ar: "الأحدوبة الظنبوبية (مرتكز الرباط الرضفي)" },
      { en: "Anterior Crest (Shin)", ar: "الحافة الأمامية الحادة تحت الجلد" },
      { en: "Medial Malleolus", ar: "الكعب الأنسي (النتوء الداخلي للكاحل)" },
    ],
    articulationsAr: [
      "لقمتا الفخذ (مفصل الركبة)",
      "الشظية (المفصل الظنبوبي الشظوي القريب والبعيد)",
      "عظم القعب في الكاحل (Talus)",
    ],
    clinicalNotesAr:
      "التضخم المؤلم في الأحدوبة الظنبوبية لدى المراهقين الرياضيين يُعرف بداء أوزغود-شلاتر (Osgood-Schlatter)؛ كما أن كسور جسم الظنبوب عرضة لمتلازمة الحيز الحادة (Compartment Syndrome).",
    preferredViewOffset: [0.36, 0.05, 0.95],
  },
  {
    id: "fibula",
    nameEn: "Fibula (Lateral Lower Leg)",
    nameLatin: "Fibula",
    nameAr: "عظم الشَّظيّة",
    region: "lower_limb",
    division: "appendicular",
    classification: "long",
    classificationAr: "عظم طويل نحيل",
    countInBody: 2,
    paired: true,
    summaryAr:
      "العظم الوحشي النحيل في الساق؛ لا يشارك في مفصل الركبة ولا يحمل الوزن الرئيسي، لكنه يوفر مرتكزاً لعضلات الساق ويكوّن الجدار الوحشي الثابت لمفصل الكاحل.",
    landmarks: [
      { en: "Head & Neck of Fibula", ar: "رأس الشظية وعنقها" },
      { en: "Interosseous Border", ar: "الحافة بين العظمين" },
      { en: "Lateral Malleolus", ar: "الكعب الوحشي (يمتد أسفل من الكعب الأنسي)" },
    ],
    articulationsAr: [
      "الظنبوب في الأعلى والأسفل (لا يتمفصل مع الفخذ)",
      "عظم القعب في الكاحل (مفصل الكاحل)",
    ],
    clinicalNotesAr:
      "يلتف العصب الشظوي العام (Common Fibular / Peroneal Nerve) سطحياً حول عنق الشظية؛ إصابة هذا العصب أو ضغطه تسبب «سقوط القدم» (Foot Drop) وفقدان عطف الظهر.",
    preferredViewOffset: [0.88, 0.05, 0.45],
  },
  {
    id: "tarsals",
    nameEn: "Tarsal Bones (Talus, Calcaneus & Arch)",
    nameLatin: "Ossa tarsi",
    nameAr: "عظام رُصْغ القدم (7 عظام)",
    region: "lower_limb",
    division: "appendicular",
    classification: "short",
    classificationAr: "عظام قصيرة متينة (7 لكل قدم)",
    countInBody: 14,
    paired: true,
    summaryAr:
      "سبعة عظام قصيرة في مؤخر ومنتصف القدم تتحمل وزن الوقوف والمشي: القعب (Talus)، العقب (Calcaneus — الكعب)، الزورقي، النردي، وثلاثة عظام إسفينية.",
    landmarks: [
      { en: "Calcaneus & Achilles Tendon Insertion", ar: "عظم العقب (مرتكز وتر أخيل)" },
      { en: "Trochlea of Talus", ar: "بكرة القعب (مفصل الكاحل)" },
      { en: "Sustentaculum Tali", ar: "معلاق القعب" },
      { en: "Navicular, Cuboid & 3 Cuneiforms", ar: "الزورقي والنردي والإسفينية الثلاثة" },
    ],
    articulationsAr: [
      "الظنبوب والشظية (المفصل الكاحلي الساقي)",
      "عظام مشط القدم الخمسة",
    ],
    clinicalNotesAr:
      "يمر النبض الظنبوبي الخلفي خلف الكعب الأنسي فوق عظم القعب والعقب؛ وعظم العقب هو أكثر عظام الرصغ كسراً عند السقوط من ارتفاع على القدمين.",
    preferredViewOffset: [0.75, 0.25, 0.65],
  },
  {
    id: "metatarsals",
    nameEn: "Metatarsals (Foot I–V)",
    nameLatin: "Ossa metatarsi",
    nameAr: "عظام مِشْط القدم (1–5)",
    region: "lower_limb",
    division: "appendicular",
    classification: "long",
    classificationAr: "عظام طويلة مصغرة (5 لكل قدم)",
    countInBody: 10,
    paired: true,
    summaryAr:
      "خمسة عظام تشكل قوس ومقدمة القدم بين الرصغ وأصابع القدم؛ المشط الأول هو الأسمك والأقصر لحمل الجزء الأكبر من دفع المشي.",
    landmarks: [
      { en: "1st Metatarsal Head & Sesamoids", ar: "رأس المشط الأول (يدعم كرة القدم)" },
      { en: "Styloid Process of 5th Metatarsal", ar: "أحدوبة المشط الخامس (مرتكز الشظوية القصيرة)" },
    ],
    articulationsAr: [
      "عظام الإسفينية والنردي (مفصل ليسفرانك)",
      "السلاميات القريبة لأصابع القدم (MTP Joints)",
    ],
    clinicalNotesAr:
      "كسر جونز (Jones Fracture) يصيب منطقة ضعف التروية في قاعدة المشط الخامس؛ كما تشيع كسور الإجهاد (March Fracture) في المشط الثاني أو الثالث لدى العدائين.",
    preferredViewOffset: [0.55, 0.45, 0.72],
  },
  {
    id: "foot_phalanges",
    nameEn: "Phalanges of the Foot",
    nameLatin: "Ossa digitorum pedis",
    nameAr: "سُلاميات أصابع القدم (14 لكل قدم)",
    region: "lower_limb",
    division: "appendicular",
    classification: "long",
    classificationAr: "عظام طويلة مصغرة (14 لكل قدم)",
    countInBody: 28,
    paired: true,
    summaryAr:
      "أربع عشرة سلامية في كل قدم: اثنتان في الإصبع الكبير (Hallux) وثلاث في كل من الأصابع الأربعة الأخرى، وتمنح القدم التوازن والدفع النهائي أثناء المشي.",
    landmarks: [
      { en: "Hallux (Great Toe) Phalanges", ar: "سلاميتا إبهام القدم الكبير" },
      { en: "Proximal, Middle & Distal Phalanges", ar: "السلاميات القريبة والوسطى والبعيدة" },
    ],
    articulationsAr: [
      "رؤوس عظام مشط القدم (MTP Joints)",
      "المفاصل بين السلاميات (PIP و DIP)",
    ],
    clinicalNotesAr:
      "تُختبر المنعكسات العصبية (علامة بابينسكي) بالمسح على أخمص القدم بمراقبة انبساط/انثناء إصبع القدم الكبير؛ كما يتركز النقرس كلاسيكياً في المفصل الأول MTP (Podagra).",
    preferredViewOffset: [0.42, 0.35, 0.85],
  },
  {
    id: "foot_sesamoids",
    nameEn: "Sesamoid Bones of the Foot",
    nameLatin: "Ossa sesamoidea pedis",
    nameAr: "العظمان السمسمانيان في القدم",
    region: "lower_limb",
    division: "appendicular",
    classification: "sesamoid",
    classificationAr: "عظام سمسمانية صغيرة",
    countInBody: 4,
    countNoteAr: "عظمان سمسمانيان (إنسي ووحشي) تحت رأس المشط الأول في كل قدم",
    paired: true,
    summaryAr:
      "عظمان صغيران بيضويان مغروسان داخل وتر العضلة المثنية القصيرة لإبهام القدم أسفل رأس عظم المشط الأول، يمتصان الصدمات ويسهّلان دفع القدم.",
    landmarks: [
      { en: "Medial (Tibial) Sesamoid", ar: "العظم السمسماني الإنسي" },
      { en: "Lateral (Fibular) Sesamoid", ar: "العظم السمسماني الوحشي" },
    ],
    articulationsAr: ["السطح الأخمصي لرأس عظم المشط الأول"],
    clinicalNotesAr:
      "التهاب العظام السمسمانية (Sesamoiditis) أو كسرها الإجهادي شائع لدى العدائين والراقصين ويسبب ألماً حاداً تحت كرة إبهام القدم.",
    preferredViewOffset: [0.45, -0.25, 0.85],
  },
];

export const BONE_BY_ID: Record<string, BoneRecord> = Object.fromEntries(
  ANATOMY_BONES.map((bone) => [bone.id, bone]),
);

/**
 * Axial + Appendicular summary verifying the 206 adult bones:
 * - Cranium (8): Frontal(1), Parietal(2), Occipital(1), Temporal(2), Sphenoid(1), Ethmoid(1 - internal)
 * - Face (14): Zygomatic(2), Nasal(2), Maxilla(2), Mandible(1), Lacrimal(2), Palatine(2), Inf. Nasal Conchae(2), Vomer(1)
 * - Auditory Ossicles (6) + Hyoid (1) = 7
 * - Spine (26): Cervical(7) + Thoracic(12) + Lumbar(5) + Sacrum(1) + Coccyx(1)
 * - Thorax (25): Sternum(1) + Ribs(24: 14 true + 6 false + 4 floating)
 *   => Total Axial = 80 bones
 * - Pectoral girdle & Upper Limbs (64): Clavicle(2) + Scapula(2) + Humerus(2) + Radius(2) + Ulna(2) + Carpals(16) + Metacarpals(10) + Phalanges(28)
 * - Pelvic girdle & Lower Limbs (62): Pelvic/Coxal(2) + Femur(2) + Patella(2) + Tibia(2) + Fibula(2) + Tarsals(14) + Metatarsals(10) + Phalanges(28)
 *   => Total Appendicular = 126 bones
 *   => Grand Total = 206 bones.
 */
export const SKELETON_STATS = {
  totalBones: 206,
  axialBones: 80,
  appendicularBones: 126,
  interactiveRegionsCount: 6,
};
