import { NERVE_BY_ID } from "./nerveData";
import { NERVE_UNI_CNS } from "./nerveUniCns";
import { NERVE_UNI_CRANIAL } from "./nerveUniCranial";
import { NERVE_UNI_PERIPHERAL } from "./nerveUniPeripheral";
import {
  TEXTBOOK_NEURO_REFS,
  type UniversityNerveDetail,
} from "./nerveUniversityTypes";

export type { UniversityNerveDetail } from "./nerveUniversityTypes";
export { TEXTBOOK_NEURO_REFS } from "./nerveUniversityTypes";

export const NERVE_UNIVERSITY_DATA: Record<string, UniversityNerveDetail> = {
  ...NERVE_UNI_CNS,
  ...NERVE_UNI_CRANIAL,
  ...NERVE_UNI_PERIPHERAL,
};

const MESH_SPECIFIC_ANNOTATIONS: Record<
  string,
  { overviewPrefixAr?: string; originPrefixAr?: string }
> = {
  "left-lateral-ventricle": {
    overviewPrefixAr:
      "البطين الجانبي الأيسر (Left Lateral Ventricle): تجويف على شكل حرف C يلتف حول النواة الذنبية والمهاد ضمن نصف الكرة المخي الأيسر، ويصب عبر ثقبة مونرو اليسرى في البطين الثالث.",
  },
  "right-lateral-ventricle": {
    overviewPrefixAr:
      "البطين الجانبي الأيمن (Right Lateral Ventricle): تجويف على شكل حرف C يضم قرناً جبهياً وجسماً ومثلثاً وقرناً قذالياً وقرناً صدغياً أيمن، وتبطنه الضفيرة المشيمية المنتجة للسائل CSF.",
  },
  "third-ventricle": {
    overviewPrefixAr:
      "البطين الثالث (Third Ventricle): تجويف شقي ناصف يقع بين المهادين والوطاء في الدماغ البيني، وتخترقه الالتصاقات بين المهادين (Interthalamic Adhesion).",
  },
  "cerebral-aqueduct": {
    overviewPrefixAr:
      "المسال المخي / مسال سيلفيوس (Cerebral Aqueduct): القناة الأضيق في الجهاز البطيني (~1.5 ملم) تعبر الدماغ المتوسط محاطة بالسنجابية المحيطة بالمسال (PAG)، وتعد الموقع الأكثر شيوعاً للانسداد الخلقي.",
  },
  "fourth-ventricle": {
    overviewPrefixAr:
      "البطين الرابع (Fourth Ventricle): تجويف معيني الشكل بين الجسر والنخاع المستطيل أماماً والمخيخ خلفاً؛ يفتح نحو الحيز تحت العنكبوتية عبر ثقبتي لوشكا الجانبيتين وثقبة ماجندي الناصفة.",
  },
  "cauda-equina": {
    originPrefixAr:
      "ذيل الفرس (Cauda Equina): حزمة الجذور العصبية الشوكية السفلية (L2–Co1) التي تنحدر عمودياً داخل الصهريج القطني بعد انتهاء المخروط النخاعي عند مستوى L1–L2، وتسبح حرة داخل السائل الدماغي الشوكي.",
  },
  "spinal-nerve-roots": {
    originPrefixAr:
      "جذور الأعصاب الشوكية (31 زوجاً): تتألف عند كل مستوى نخاعي من جذرين ظهريين حسيين (مع عقدة الجذر الظهري DRG) وجذرين بطنيين حركيين يتحدان عند الثقبة بين الفقرات.",
  },
  "thoracodorsal-nerves": {
    originPrefixAr:
      "العصب الصدري الظهري (Thoracodorsal Nerve — C6, C7, C8): الفرع الأوسط من الفروع الثلاثة للحبل الخلفي، يسير برفقة الشريان الصدري الظهري على الجدار الخلفي للإبط لتعصيب العضلة العريضة الظهرية.",
  },
  "subscapular-nerves": {
    originPrefixAr:
      "الأعصاب تحت الكتف العلوي والسفلي (Upper & Lower Subscapular Nerves — C5, C6): ينشآن من الحبل الخلفي لتعصيب العضلة تحت الكتف والمدورة الكبرى (الفرع السفلي).",
  },
};

export function getUniversityNerveDetail(
  nerveId: string,
  meshName?: string,
): UniversityNerveDetail | null {
  const base = NERVE_UNIVERSITY_DATA[nerveId];
  const note = meshName ? MESH_SPECIFIC_ANNOTATIONS[meshName] : undefined;

  if (base) {
    if (!note) return base;
    return {
      ...base,
      overviewAndArchitectureAr: note.overviewPrefixAr
        ? `${note.overviewPrefixAr}\n\n${base.overviewAndArchitectureAr}`
        : base.overviewAndArchitectureAr,
      originAndRootsAr: note.originPrefixAr
        ? `${note.originPrefixAr}\n\n${base.originAndRootsAr}`
        : base.originAndRootsAr,
    };
  }

  const record = NERVE_BY_ID[nerveId];
  if (!record) return null;

  return {
    overviewAndArchitectureAr: `${record.nameAr} (${record.nameLatin}) — ${record.summaryAr}`,
    pathwaysAndTractsAr: `التصنيف التشريحي: ${record.divisionAr}. الجذور أو المنشأ: ${record.rootsOrOriginEn}.`,
    embryologyNeuralTubeAr:
      "ينشأ من الأنبوب العصبي والعرف العصبي أثناء التكون الجنيني المبكر للجهاز العصبي.",
    examPearlsAr: [
      `${record.nameEn}: ${record.rootsOrOriginEn}`,
      record.summaryAr,
    ],
    originAndRootsAr: record.rootsOrOriginEn,
    courseAndForaminaAr: "يرتبط تشريحياً بالثقوب والأنسجة المجاورة في منطقته.",
    branchesAndTargetsAr: record.summaryAr,
    modalitiesAndReflexesAr: "ألياف عصبية متخصصة حسب القسم (حسية/حركية/ذاتية).",
    bedsideNeuroExamAr: "يُفحص سريرياً بتقييم القوة العضلية والإحساس والمنعكسات الموافقة.",
    arterialSupplyAr: "تروية وعائية شريانية دماغية أو أوعية عصبية قطاعية (Vasa nervorum).",
    venousCsfDrainageAr: "التصريف الوريدي الموافق والتدفق اللمفي/السائل الدماغي الشوكي.",
    clinicalCoreAr: record.summaryAr,
    clinicalSyndromesAr: [
      `تؤثر آفات ${record.nameAr} على المسار العصبي المتصل بجذوره (${record.rootsOrOriginEn}).`,
    ],
    references: TEXTBOOK_NEURO_REFS,
  };
}
