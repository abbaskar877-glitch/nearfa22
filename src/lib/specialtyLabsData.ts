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
