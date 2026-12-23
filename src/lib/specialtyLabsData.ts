export interface ClinicalMarker {
  id: string;
  en: string;
  abbr: string;
  ar: string;
  normalRange: string;
  sampleValue: string;
  unit: string;
  highMeaningAr: string;
  lowMeaningAr: string;
  phraseEn: string;
}

export interface LabRangeDef {
  id: string;
  ar: string;
  unit: string;
  low: number;
  high: number;
  def: number;
  lowAr: string;
  highAr: string;
}

export interface MedicalFieldCase {
  id: string;
  titleAr: string;
  scenarioAr: string;
  options: string[];
  correctIdx: number;
  explanationAr: string;
  keyPhraseEn: string;
  keyPhraseAr: string;
}

export interface MedicalFormulaRef {
  nameAr: string;
  formula: string;
  en: string;
  noteAr: string;
}

export interface LocalizedClinicalMarker extends ClinicalMarker {
  targetName: string;
  targetPhrase: string;
  pron: string;
  phrasePron: string;
  meaning: string;
  highMeaning: string;
  lowMeaning: string;
}

export interface LocalizedLabRange extends LabRangeDef {
  label: string;
  lowLabel: string;
  highLabel: string;
}

export interface LocalizedMedicalCase extends MedicalFieldCase {
  title: string;
  scenario: string;
  explanation: string;
  targetKeyPhrase: string;
  keyPhrasePron: string;
  keyPhraseMeaning: string;
}

export interface LocalizedMedicalFormula extends MedicalFormulaRef {
  name: string;
  targetName: string;
  pron: string;
  note: string;
}

export interface SpecialtyLabPayload {
  lang: string;
  uiLang: string;
  markers: LocalizedClinicalMarker[];
  labRanges: LocalizedLabRange[];
  cases: LocalizedMedicalCase[];
  formulas: LocalizedMedicalFormula[];
  infusionBanner: {
    targetPhrase: string;
    pron: string;
    meaning: string;
  };
}

export const INFUSION_BANNER_BASE = {
  phraseEn: "Intravenous Infusion Rate and Reference Range",
  meaningAr: "معدل التسريب الوريدي والمدى المرجعي",
};

export const CLINICAL_LAB_MARKERS: ClinicalMarker[] = [
  {
    id: "bp",
    en: "Blood Pressure",
    abbr: "BP",
    ar: "ضغط الدم الشرياني",
    normalRange: "90/60 – 120/80",
    sampleValue: "118/76",
    unit: "mmHg",
    highMeaningAr: "ارتفاع ضغط الدم (Hypertension) يزيد عبء القلب والأوعية.",
    lowMeaningAr: "هبوط الضغط (Hypotension) قد يسبب دواراً ونقص تروية.",
    phraseEn: "Your blood pressure is stable at one eighteen over seventy-six.",
  },
  {
    id: "spo2",
    en: "Oxygen Saturation",
    abbr: "SpO2",
    ar: "تشبّع الأكسجين بالدم",
    normalRange: "95 – 100",
    sampleValue: "98",
    unit: "%",
    highMeaningAr: "مستوى طبيعي ممتاز للأكسجة التنفسية.",
    lowMeaningAr: "نقص الأكسجة (Hypoxemia) يستدعي تقييماً تنفسياً فورياً.",
    phraseEn: "Check pulse oximetry and maintain SpO2 above ninety-four percent.",
  },
  {
    id: "hb",
    en: "Hemoglobin",
    abbr: "Hb",
    ar: "الهيموغلوبين (خضاب الدم)",
    normalRange: "12.0 – 17.5",
    sampleValue: "14.2",
    unit: "g/dL",
    highMeaningAr: "قد يرتبط بالجفاف أو كثرة الحمر (Polycythemia).",
    lowMeaningAr: "مؤشر رئيسي لفقر الدم (Anemia) ونقص نقل الأكسجين.",
    phraseEn: "Order a complete blood count to evaluate hemoglobin and hematocrit.",
  },
  {
    id: "wbc",
    en: "White Blood Cell Count",
    abbr: "WBC",
    ar: "تعداد كريات الدم البيضاء",
    normalRange: "4.0 – 11.0",
    sampleValue: "7.4",
    unit: "×10³/µL",
    highMeaningAr: "ارتفاعها (Leukocytosis) يشير غالباً لعدوى بكتيرية أو التهاب.",
    lowMeaningAr: "انخفاضها (Leukopenia) يضعف المناعة ضد العدوى.",
    phraseEn: "Elevated white blood cells suggest an acute bacterial infection.",
  },
  {
    id: "hba1c",
    en: "Glycated Hemoglobin",
    abbr: "HbA1c",
    ar: "السكر التراكمي (3 أشهر)",
    normalRange: "< 5.7",
    sampleValue: "5.4",
    unit: "%",
    highMeaningAr: "6.5% فأكثر يشخّص داء السكري ويستدعي ضبط الخطة العلاجية.",
    lowMeaningAr: "يعكس انضباطاً جيداً لمتوسط سكر الدم خلال الأشهر الثلاثة.",
    phraseEn: "HbA1c reflects average blood glucose over the past three months.",
  },
  {
    id: "egfr",
    en: "Estimated Glomerular Filtration Rate",
    abbr: "eGFR",
    ar: "معدل الترشيح الكبيبي للكلى",
    normalRange: "> 90",
    sampleValue: "102",
    unit: "mL/min",
    highMeaningAr: "كفاءة ترشيح كلوية طبيعية وسليمة.",
    lowMeaningAr: "انخفاضه المستمر تحت 60 يشير لقصور كلوي مزمن (CKD).",
    phraseEn: "Review serum creatinine and eGFR before administering IV contrast.",
  },
  {
    id: "troponin",
    en: "High-Sensitivity Troponin I",
    abbr: "hs-cTnI",
    ar: "إنزيم التروبونين القلبي",
    normalRange: "< 14",
    sampleValue: "4",
    unit: "ng/L",
    highMeaningAr: "علامة حيوية حاسمة لأذية عضلة القلب أو الجلطة القلبية الحادة.",
    lowMeaningAr: "يساعد على استبعاد احتشاء عضلة القلب الحاد مع تخطيط ECG.",
    phraseEn: "Serial troponin measurements and a 12-lead ECG are indicated for chest pain.",
  },
];

export const LAB_RANGES: LabRangeDef[] = [
  {
    id: "hb",
    ar: "الهيموغلوبين (Hb)",
    unit: "g/dL",
    low: 12.0,
    high: 17.5,
    def: 14.0,
    lowAr: "فقر دم محتمل (Anemia)",
    highAr: "ارتفاع خضاب الدم (Polycythemia)",
  },
  {
    id: "glucose",
    ar: "السكر الصائم (FBS)",
    unit: "mg/dL",
    low: 70,
    high: 99,
    def: 92,
    lowAr: "هبوط سكر الدم (Hypoglycemia)",
    highAr: "ارتفاع سكر الدم — فحص سكري مطلوب",
  },
  {
    id: "k",
    ar: "البوتاسيوم (Serum K⁺)",
    unit: "mEq/L",
    low: 3.5,
    high: 5.1,
    def: 4.2,
    lowAr: "نقص البوتاسيوم (Hypokalemia)",
    highAr: "فرط البوتاسيوم — خطر قلبي (Hyperkalemia)",
  },
  {
    id: "wbc",
    ar: "كريات الدم البيضاء (WBC)",
    unit: "×10³/µL",
    low: 4.0,
    high: 11.0,
    def: 7.4,
    lowAr: "نقص الكريات البيض (Leukopenia)",
    highAr: "ارتفاع يشير لالتهاب/عدوى (Leukocytosis)",
  },
];

export const MEDICAL_CASES: MedicalFieldCase[] = [
  {
    id: "med-1",
    titleAr: "موقف طوارئ: هبوط الأكسجين المفاجئ",
    scenarioAr:
      "مريض في الردهة هبط تشبع الأكسجين لديه (SpO₂) فجأة إلى 86% مع تسارع تنفس 28 نفس/دقيقة. ما الإجراء الأول الأهم فوراً؟",
    options: [
      "إعطاء مسكّن ألم فموي والانتظار 30 دقيقة",
      "تأمين مجرى الهواء وبدء أكسجين علاجي مع رفع رأس السرير وإبلاغ الطبيب",
      "إيقاف جميع المحاليل الوريدية فوراً دون فحص",
    ],
    correctIdx: 1,
    explanationAr:
      "وفق بروتوكول ABCDE السريري، تأمين مجرى الهواء والتنفس وتصحيح نقص الأكسجة (Hypoxemia) يتقدّم على أي إجراء ثانوي.",
    keyPhraseEn: "Assess airway patency and administer supplemental oxygen immediately.",
    keyPhraseAr: "قيّم سالكية مجرى الهواء وأعطِ أكسجيناً إضافياً فوراً.",
  },
  {
    id: "med-2",
    titleAr: "سلامة الدواء: التحقق قبل الحقن",
    scenarioAr:
      "قبل إعطاء مضاد حيوي وريدي من عائلة البنسلين لمريض جديد، ما الخطوة الإلزامية لتجنّب صدمة تحسسية قاتلة؟",
    options: [
      "التحقق من تاريخ الحساسية الدوائية وإجراء فحص التحسس والتأكد من الهوية والجرعة",
      "حقن الدواء بسرعة عالية لتقليل الألم الموضعي",
      "مضاعفة الجرعة الأولى تلقائياً لجميع البالغين",
    ],
    correctIdx: 0,
    explanationAr:
      "قواعد الإعطاء الآمن (Five Rights) وسؤال المريض عن الحساسية الدوائية تمنع الصدمة التأقية (Anaphylactic Shock).",
    keyPhraseEn: "Verify patient drug allergies before administering intravenous antibiotics.",
    keyPhraseAr: "تحقق من حساسية المريض للأدوية قبل إعطاء المضادات الحيوية الوريدية.",
  },
  {
    id: "med-3",
    titleAr: "ضبط العدوى في المختبر والعيادة",
    scenarioAr:
      "عند التعامل مع عينة دم أو جرح مفتوح، ما المعيار العالمي الصحيح للوقاية (Standard Precautions)؟",
    options: [
      "الاكتفاء بغسل اليدين في نهاية الدوام فقط",
      "ارتداء القفازات الطبية ونظافة اليدين قبل وبعد كل مريض والتخلص الآمن من الإبر في صندوق حاد",
      "إعادة تغطية الإبرة المستعملة باليدين قبل رميها",
    ],
    correctIdx: 1,
    explanationAr:
      "إعادة تغطية الإبر (Recapping) سبب رئيسي لوخز الإبر ونقل العدوى؛ يجب التخلص منها مباشرة في صندوق Sharps Box.",
    keyPhraseEn: "Dispose of used needles immediately in a puncture-resistant sharps container.",
    keyPhraseAr: "تخلّص من الإبر المستعملة فوراً في حاوية الأدوات الحادة المقاومة للثقب.",
  },
];

export const MEDICAL_FORMULAS: MedicalFormulaRef[] = [
  {
    nameAr: "متوسط الضغط الشرياني (MAP)",
    formula: "MAP = (SBP + 2 × DBP) / 3",
    en: "Mean Arterial Pressure",
    noteAr: "الطبيعي 70–100 mmHg؛ أقل من 65 يشير لنقص تروية الأعضاء.",
  },
  {
    nameAr: "معدل التقطير الوريدي (IV Drip)",
    formula: "gtt/min = (Volume mL × Drop Factor) / Time (min)",
    en: "Intravenous Drip Rate",
    noteAr: "لحساب عدد القطرات بالدقيقة في ردهات الطوارئ والعناية.",
  },
  {
    nameAr: "مؤشر كتلة الجسم (BMI)",
    formula: "BMI = Weight (kg) / Height (m)²",
    en: "Body Mass Index",
    noteAr: "الوزن الصحي للبالغين 18.5 – 24.9 kg/m².",
  },
  {
    nameAr: "تصفية الكرياتينين (Cockcroft-Gault)",
    formula: "CrCl = ((140 - Age) × Wt) / (72 × SCr) [× 0.85 F]",
    en: "Creatinine Clearance",
    noteAr: "يُستخدم لتعديل جرعات الأدوية لدى مرضى الكلى.",
  },
];

export function buildDefaultSpecialtyLabPayload(lang = "en", uiLang = "ar"): SpecialtyLabPayload {
  return {
    lang,
    uiLang,
    markers: CLINICAL_LAB_MARKERS.map((m) => ({
      ...m,
      targetName: m.en,
      targetPhrase: m.phraseEn,
      pron: "",
      phrasePron: "",
      meaning: m.ar,
      highMeaning: m.highMeaningAr,
      lowMeaning: m.lowMeaningAr,
    })),
    labRanges: LAB_RANGES.map((r) => ({
      ...r,
      label: r.ar,
      lowLabel: r.lowAr,
      highLabel: r.highAr,
    })),
    cases: MEDICAL_CASES.map((c) => ({
      ...c,
      title: c.titleAr,
      scenario: c.scenarioAr,
      explanation: c.explanationAr,
      targetKeyPhrase: c.keyPhraseEn,
      keyPhrasePron: "",
      keyPhraseMeaning: c.keyPhraseAr,
    })),
    formulas: MEDICAL_FORMULAS.map((f) => ({
      ...f,
      name: f.nameAr,
      targetName: f.en,
      pron: "",
      note: f.noteAr,
    })),
    infusionBanner: {
      targetPhrase: INFUSION_BANNER_BASE.phraseEn,
      pron: "",
      meaning: INFUSION_BANNER_BASE.meaningAr,
    },
  };
}
