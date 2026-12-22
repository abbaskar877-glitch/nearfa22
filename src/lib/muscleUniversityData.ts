import { MUSCLE_BY_ID } from "./muscleData";
import { resolveMuscleMeshAnatomy } from "./muscleMeshMap";
import {
  TEXTBOOK_MYOLOGY_REFS,
  type UniversityMuscleDetail,
} from "./muscleUniversityTypes";
import { MUSCLE_UNI_HEAD_NECK } from "./muscleUniHeadNeck";
import { MUSCLE_UNI_TRUNK_BACK } from "./muscleUniTrunkBack";
import { MUSCLE_UNI_UPPER_LIMB } from "./muscleUniUpperLimb";
import { MUSCLE_UNI_LOWER_LIMB } from "./muscleUniLowerLimb";

export type { UniversityMuscleDetail } from "./muscleUniversityTypes";

/**
 * Complete 177-mesh university myology textbook dictionary covering 100% of
 * BodyParts3D meshes in /models/muscles.glb.
 */
export const MUSCLE_UNI_BY_MESH: Record<string, UniversityMuscleDetail> = {
  ...MUSCLE_UNI_HEAD_NECK,
  ...MUSCLE_UNI_TRUNK_BACK,
  ...MUSCLE_UNI_UPPER_LIMB,
  ...MUSCLE_UNI_LOWER_LIMB,
};

/**
 * Representative primary mesh key for every canonical muscle group in ANATOMY_MUSCLES
 * so search, URL selection, or group selection always loads full university lectures.
 */
export const MUSCLE_ID_DEFAULT_MESH: Record<string, string> = {
  frontalis_temporalis: "frontalis",
  orbicularis_facial: "orbicularis-oculi",
  orbicularis_oris_perioral: "orbicularis-oris",
  masseter: "masseter",
  pterygoids: "lateral-pterygoid",
  sternocleidomastoid: "sternocleidomastoid",
  suprahyoid_infrahyoid: "digastric",
  scalenes_prevertebral: "scalenus-anterior",
  suboccipital_group: "rectus-capitis-posterior-major",
  pectoralis_major: "pectoralis-major",
  pectoralis_minor_subclavius: "pectoralis-minor",
  serratus_anterior: "serratus-anterior",
  intercostals_thoracic_wall: "external-intercostals",
  diaphragm: "diaphragm",
  rectus_abdominis: "rectus-abdominis",
  external_oblique: "external-oblique",
  internal_transversus_abdominis: "internal-oblique",
  pelvic_floor_group: "puborectalis",
  trapezius: "trapezius",
  latissimus_dorsi: "latissimus-dorsi",
  rhomboids_levator_scapulae: "rhomboid-major",
  erector_spinae_deep: "longissimus",
  deltoid: "deltoid",
  rotator_cuff: "supraspinatus",
  biceps_brachii: "biceps-brachii",
  triceps_brachii: "triceps-brachii",
  forearm_flexors: "flexor-digitorum-superficialis",
  forearm_extensors: "extensor-digitorum",
  hand_intrinsic_muscles: "dorsal-interossei-hand",
  gluteus_maximus: "gluteus-maximus",
  gluteus_medius_tfl: "gluteus-medius",
  deep_gluteal_rotators: "piriformis",
  sartorius_iliopsoas: "psoas-major",
  quadriceps: "rectus-femoris",
  adductors: "adductor-magnus",
  hamstrings: "biceps-femoris",
  tibialis_anterior: "tibialis-anterior",
  lateral_leg_fibularis: "fibularis-longus",
  triceps_surae: "gastrocnemius",
  deep_posterior_leg: "tibialis-posterior",
  foot_intrinsic_muscles: "abductor-hallucis",
};

export function getUniversityMuscleDetail(
  muscleId: string,
  meshName?: string,
): UniversityMuscleDetail {
  if (meshName) {
    const cleanName = meshName.trim();
    const direct = MUSCLE_UNI_BY_MESH[cleanName];
    if (direct) return direct;

    const resolved = resolveMuscleMeshAnatomy(cleanName);
    const byResolvedId =
      MUSCLE_UNI_BY_MESH[MUSCLE_ID_DEFAULT_MESH[resolved.muscleId] ?? ""];
    if (byResolvedId) return byResolvedId;
  }

  const defaultMesh = MUSCLE_ID_DEFAULT_MESH[muscleId];
  if (defaultMesh && MUSCLE_UNI_BY_MESH[defaultMesh]) {
    return MUSCLE_UNI_BY_MESH[defaultMesh];
  }

  const rec = MUSCLE_BY_ID[muscleId];
  return {
    architectureAndFiberTypeAr:
      rec?.summaryAr || "بنية عضلية هيكلية مخططة متكيفة مع وظيفتها التشريحية.",
    biomechanicsAndLeverAr:
      rec?.actionAr || "تولد عزماً حركياً متزناً عبر مفاصلها الموافقة.",
    embryologyMyotomeAr: "تشتق من الأديم المتوسط المجاور للمحور (البضعات الجنينية).",
    examPearlsAr: [rec?.clinicalNotesAr || "مراجعة العلاقات الوعائية والعصبية المجاورة."],
    originExactAr: rec?.originAr || "مواضع المنشأ العظمية واللفافية الخاصة بالعضلة.",
    insertionExactAr: rec?.insertionAr || "مواضع الارتكاز الوترية والعظمية الخاصة بالعضلة.",
    relationsAr: "تجاور الحزم الوعائية العصبية واللفافات العميقة في مسكنها التشريحي.",
    primaryActionsAr: rec?.actionAr || "الحركة الأساسية عبر المفاصل المجاورة.",
    synergistsAndAntagonistsAr: "تعمل بالتآزر والتضاد مع عضلات المسكن المقابل.",
    functionalTestAr: "تقييم القوة العضلية السريرية (MRC 0–5) ضد مقاومة متدرجة.",
    motorInnervationAr: rec?.innervationEnAr || "التعصيب الحركي الطرفي الخاص بها.",
    myotomeAndReflexAr: "تقييم القطع النخاعية والمنعكسات الوترية المرتبطة.",
    arterialSupplyAr: "الفروع العضلية للشريان المحوري الرئيسي للمنطقة.",
    venousLymphaticAr: "الأوردة المرافقة العميقة والعقد اللمفية الإقليمية.",
    clinicalCoreAr: rec?.clinicalNotesAr || "الارتباط السريري والجراحي.",
    clinicalSyndromesAr: [rec?.clinicalNotesAr || "متلازمات الانضغاط أو التمزق الوتري."],
    references: TEXTBOOK_MYOLOGY_REFS,
  };
}
