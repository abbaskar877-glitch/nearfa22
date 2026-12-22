import type { AnatomicalSide } from "./skeleton3d";
import type { VisceralSystemId } from "./visceralSystemsData";

export type VisceralSourceModel =
  | "heart"
  | "vessels"
  | "nose"
  | "larynx"
  | "lungs"
  | "muscles_diaphragm"
  | "kidneys"
  | "bladder"
  | "brain_endo"
  | "thyroid"
  | "adrenals"
  | "pancreas"
  | "thymus"
  | "spleen"
  | "lymph_node"
  | "skeleton_marrow"
  | "reproductive_female"
  | "prostate_male"
  | "skin";

export interface VisceralMeshMapping {
  visceralId: string;
  nameAr: string;
  nameEn: string;
  fmaId?: string;
  side?: AnatomicalSide;
  bilateral?: boolean;
  dimContext?: boolean;
  explodeDir?: [number, number, number];
  /** Optional color override only when source GLB uses neutral color and needs contrast */
  colorOverride?: string;
}

type ModelNodeDict = Record<string, VisceralMeshMapping>;

// ---------------------------------------------------------------------------
// 1. CARDIOVASCULAR: heart.glb + vessels.glb
// ---------------------------------------------------------------------------
const HEART_MAP: ModelNodeDict = {
  "right-atrium": {
    visceralId: "cv-heart",
    nameAr: "الأذين الأيمن",
    nameEn: "Right Atrium",
    fmaId: "FMA:9457",
    side: "right",
    explodeDir: [-0.05, 0.02, 0.08],
  },
  "left-atrium": {
    visceralId: "cv-heart",
    nameAr: "الأذين الأيسر",
    nameEn: "Left Atrium",
    fmaId: "FMA:9531",
    side: "left",
    explodeDir: [0.05, 0.03, -0.04],
  },
  "ventricular-wall": {
    visceralId: "cv-heart",
    nameAr: "الجدار العضلي للبطينين (عضلة القلب)",
    nameEn: "Ventricular Myocardium & Wall",
    fmaId: "FMA:13884",
    side: "midline",
    explodeDir: [0.01, -0.02, 0.08],
  },
  "right-ventricle": {
    visceralId: "cv-heart",
    nameAr: "البطين الأيمن",
    nameEn: "Right Ventricle",
    fmaId: "FMA:9291",
    side: "right",
    explodeDir: [-0.04, -0.02, 0.09],
  },
  "left-ventricle": {
    visceralId: "cv-heart",
    nameAr: "البطين الأيسر وقمة القلب",
    nameEn: "Left Ventricle & Apex",
    fmaId: "FMA:9466",
    side: "left",
    explodeDir: [0.05, -0.03, 0.09],
  },
  "ascending-aorta": {
    visceralId: "cv-aorta",
    nameAr: "الأبهر الصاعد",
    nameEn: "Ascending Aorta",
    fmaId: "FMA:3736",
    side: "midline",
    explodeDir: [0.0, 0.05, 0.04],
  },
  "aortic-arch": {
    visceralId: "cv-aorta",
    nameAr: "قوس الأبهر",
    nameEn: "Aortic Arch",
    fmaId: "FMA:3768",
    side: "midline",
    explodeDir: [0.0, 0.06, 0.02],
  },
  "pulmonary-trunk": {
    visceralId: "cv-pulmonary-vessels",
    nameAr: "الجذع الرئوي",
    nameEn: "Pulmonary Trunk",
    fmaId: "FMA:8612",
    side: "midline",
    explodeDir: [0.02, 0.04, 0.07],
  },
  "superior-vena-cava": {
    visceralId: "cv-venae-cavae",
    nameAr: "الوريد الأجوف العلوي",
    nameEn: "Superior Vena Cava",
    fmaId: "FMA:4720",
    side: "right",
    explodeDir: [-0.05, 0.04, 0.05],
  },
  "left-coronary": {
    visceralId: "cv-coronary",
    nameAr: "الشريان التاجي الأيسر (LAD & LCx)",
    nameEn: "Left Coronary Artery",
    fmaId: "FMA:50040",
    side: "left",
    explodeDir: [0.06, 0.01, 0.12],
  },
  "right-coronary": {
    visceralId: "cv-coronary",
    nameAr: "الشريان التاجي الأيمن (RCA)",
    nameEn: "Right Coronary Artery",
    fmaId: "FMA:50039",
    side: "right",
    explodeDir: [-0.05, 0.0, 0.12],
  },
};

const VESSELS_CV_MAP: ModelNodeDict = {
  // Overlapping stubs in vessels.glb skipped when loaded alongside heart.glb:
  // ascending-aorta, aortic-arch, pulmonary-trunk, superior-vena-cava
  "thoracic-aorta": { visceralId: "cv-aorta", nameAr: "الأبهر الصدري النازل", nameEn: "Thoracic Aorta", fmaId: "FMA:87217", side: "midline", explodeDir: [0, 0.02, -0.05] },
  "abdominal-aorta": { visceralId: "cv-aorta", nameAr: "الأبهر البطني", nameEn: "Abdominal Aorta", fmaId: "FMA:3789", side: "midline", explodeDir: [0, 0, -0.04] },
  "brachiocephalic-trunk": { visceralId: "cv-aorta", nameAr: "الجذع العضدي الرأسي", nameEn: "Brachiocephalic Trunk", fmaId: "FMA:69316", side: "right", explodeDir: [-0.02, 0.04, 0.03] },
  "internal-thoracic-arteries": { visceralId: "cv-aorta", nameAr: "الشريانان الصدريان الباطنان", nameEn: "Internal Thoracic Arteries", fmaId: "FMA:76302", bilateral: true, explodeDir: [0, 0.02, 0.07] },
  "celiac-trunk": { visceralId: "cv-aorta", nameAr: "الجذع الزلاقي", nameEn: "Celiac Trunk", fmaId: "FMA:14812", side: "midline", explodeDir: [0, 0, 0.05] },
  "hepatic-artery": { visceralId: "cv-aorta", nameAr: "الشريان الكبدي المشترك", nameEn: "Common Hepatic Artery", fmaId: "FMA:14767", side: "right", explodeDir: [-0.03, 0, 0.05] },
  "splenic-artery": { visceralId: "cv-aorta", nameAr: "الشريان الطحالي", nameEn: "Splenic Artery", fmaId: "FMA:14773", side: "left", explodeDir: [0.04, 0, 0.04] },
  "superior-mesenteric-artery": { visceralId: "cv-aorta", nameAr: "الشريان المساريقي العلوي", nameEn: "Superior Mesenteric Artery", fmaId: "FMA:66358", side: "midline", explodeDir: [0, -0.01, 0.06] },
  "inferior-mesenteric-artery": { visceralId: "cv-aorta", nameAr: "الشريان المساريقي السفلي", nameEn: "Inferior Mesenteric Artery", fmaId: "FMA:66359", side: "midline", explodeDir: [0.02, -0.02, 0.05] },
  "renal-arteries": { visceralId: "cv-aorta", nameAr: "الشريانان الكلويان", nameEn: "Renal Arteries", fmaId: "FMA:66363", bilateral: true, explodeDir: [0, 0, 0.02] },
  "common-iliac-arteries": { visceralId: "cv-aorta", nameAr: "الشريانان الحرقفيان المشتركان", nameEn: "Common Iliac Arteries", fmaId: "FMA:69382", bilateral: true, explodeDir: [0, -0.03, 0.03] },

  "pulmonary-arteries": { visceralId: "cv-pulmonary-vessels", nameAr: "الشريانان الرئويان الأيمن والأيسر", nameEn: "Left & Right Pulmonary Arteries", fmaId: "FMA:8615", bilateral: true, explodeDir: [0, 0.03, 0.03] },
  "pulmonary-veins": { visceralId: "cv-pulmonary-vessels", nameAr: "الأوردة الرئوية الأربع", nameEn: "Pulmonary Veins", fmaId: "FMA:8648", bilateral: true, explodeDir: [0, 0.02, 0.02] },

  "brachiocephalic-veins": { visceralId: "cv-venae-cavae", nameAr: "الوريدان العضديان الرأسيان", nameEn: "Brachiocephalic Veins", fmaId: "FMA:66647", bilateral: true, explodeDir: [0, 0.04, 0.04] },
  "azygos-system": { visceralId: "cv-venae-cavae", nameAr: "جهاز وريد الفرد (Azygos)", nameEn: "Azygos Venous System", fmaId: "FMA:4838", side: "right", explodeDir: [-0.03, 0.01, -0.05] },
  "inferior-vena-cava": { visceralId: "cv-venae-cavae", nameAr: "الوريد الأجوف السفلي", nameEn: "Inferior Vena Cava", fmaId: "FMA:10951", side: "right", explodeDir: [-0.03, -0.01, 0.02] },
  "renal-veins": { visceralId: "cv-venae-cavae", nameAr: "الوريدان الكلويان", nameEn: "Renal Veins", fmaId: "FMA:14334", bilateral: true, explodeDir: [-0.01, 0, 0.03] },
  "common-iliac-veins": { visceralId: "cv-venae-cavae", nameAr: "الوريدان الحرقفيان المشتركان", nameEn: "Common Iliac Veins", fmaId: "FMA:14333", bilateral: true, explodeDir: [0, -0.03, 0.02] },

  "carotid-arteries": { visceralId: "cv-carotid-jugular", nameAr: "الشرايين السباتية (المشترك والباطن والظاهر)", nameEn: "Carotid Arteries", fmaId: "FMA:69325", bilateral: true, explodeDir: [0, 0.07, 0.03] },
  "vertebral-arteries": { visceralId: "cv-carotid-jugular", nameAr: "الشريانان الفقريان", nameEn: "Vertebral Arteries", fmaId: "FMA:76260", bilateral: true, explodeDir: [0, 0.07, -0.04] },
  "jugular-veins": { visceralId: "cv-carotid-jugular", nameAr: "الأوردة الوداجية الباطنة والظاهرة", nameEn: "Internal & External Jugular Veins", fmaId: "FMA:50818", bilateral: true, explodeDir: [0, 0.07, 0.04] },

  "portal-vein": { visceralId: "cv-portal-hepatic", nameAr: "الوريد البابي الكبدي", nameEn: "Hepatic Portal Vein", fmaId: "FMA:71904", side: "right", explodeDir: [-0.02, 0.01, 0.08] },
  "splenic-mesenteric-veins": { visceralId: "cv-portal-hepatic", nameAr: "الوريد الطحالي والأوردة المساريقية", nameEn: "Splenic & Mesenteric Veins", fmaId: "FMA:50736", side: "midline", explodeDir: [0.02, 0, 0.08] },

  "subclavian-arteries": { visceralId: "cv-peripheral-vessels", nameAr: "الشريانان تحت الترقوة", nameEn: "Subclavian Arteries", fmaId: "FMA:69317", bilateral: true, explodeDir: [0, 0.04, 0.02] },
  "axillary-arteries": { visceralId: "cv-peripheral-vessels", nameAr: "الشريانان الإبطيان", nameEn: "Axillary Arteries", fmaId: "FMA:22654", bilateral: true, explodeDir: [0, 0.03, 0.02] },
  "brachial-arteries": { visceralId: "cv-peripheral-vessels", nameAr: "الشريانان العضديان", nameEn: "Brachial Arteries", fmaId: "FMA:22689", bilateral: true, explodeDir: [0, 0.01, 0.03] },
  "radial-arteries": { visceralId: "cv-peripheral-vessels", nameAr: "الشريانان الكعبريان", nameEn: "Radial Arteries", fmaId: "FMA:66621", bilateral: true, explodeDir: [0, -0.01, 0.04] },
  "ulnar-arteries": { visceralId: "cv-peripheral-vessels", nameAr: "الشريانان الزنديان", nameEn: "Ulnar Arteries", fmaId: "FMA:66622", bilateral: true, explodeDir: [0, -0.01, 0.04] },
  "palmar-arches": { visceralId: "cv-peripheral-vessels", nameAr: "الأقواس الراحية اليدوية", nameEn: "Palmar Arterial Arches", fmaId: "FMA:22838", bilateral: true, explodeDir: [0, -0.02, 0.05] },
  "subclavian-veins": { visceralId: "cv-peripheral-vessels", nameAr: "الوريدان تحت الترقوة", nameEn: "Subclavian Veins", fmaId: "FMA:4725", bilateral: true, explodeDir: [0, 0.04, 0.03] },
  "axillary-veins": { visceralId: "cv-peripheral-vessels", nameAr: "الوريدان الإبطيان", nameEn: "Axillary Veins", fmaId: "FMA:13329", bilateral: true, explodeDir: [0, 0.03, 0.03] },
  "cephalic-veins": { visceralId: "cv-peripheral-vessels", nameAr: "الوريدان الرأسيان", nameEn: "Cephalic Veins", fmaId: "FMA:13324", bilateral: true, explodeDir: [0, 0, 0.04] },
  "basilic-veins": { visceralId: "cv-peripheral-vessels", nameAr: "الوريدان الباسيليان", nameEn: "Basilic Veins", fmaId: "FMA:22908", bilateral: true, explodeDir: [0, 0, 0.04] },
  "internal-iliac-arteries": { visceralId: "cv-peripheral-vessels", nameAr: "الشريانان الحرقفيان الباطنان", nameEn: "Internal Iliac Arteries", fmaId: "FMA:18809", bilateral: true, explodeDir: [0, -0.04, 0.02] },
  "external-iliac-arteries": { visceralId: "cv-peripheral-vessels", nameAr: "الشريانان الحرقفيان الظاهران", nameEn: "External Iliac Arteries", fmaId: "FMA:69389", bilateral: true, explodeDir: [0, -0.04, 0.03] },
  "internal-iliac-veins": { visceralId: "cv-peripheral-vessels", nameAr: "الوريدان الحرقفيان الباطنان", nameEn: "Internal Iliac Veins", fmaId: "FMA:18884", bilateral: true, explodeDir: [0, -0.04, 0.01] },
  "external-iliac-veins": { visceralId: "cv-peripheral-vessels", nameAr: "الوريدان الحرقفيان الظاهران", nameEn: "External Iliac Veins", fmaId: "FMA:18883", bilateral: true, explodeDir: [0, -0.04, 0.03] },
  "femoral-arteries": { visceralId: "cv-peripheral-vessels", nameAr: "الشريانان الفخذيان", nameEn: "Femoral Arteries", fmaId: "FMA:20730", bilateral: true, explodeDir: [0, -0.06, 0.03] },
  "deep-femoral-arteries": { visceralId: "cv-peripheral-vessels", nameAr: "الشريانان الفخذيان العميقان", nameEn: "Deep Femoral Arteries", fmaId: "FMA:20741", bilateral: true, explodeDir: [0, -0.06, 0.02] },
  "popliteal-arteries": { visceralId: "cv-peripheral-vessels", nameAr: "الشريانان المأبضيان", nameEn: "Popliteal Arteries", fmaId: "FMA:77155", bilateral: true, explodeDir: [0, -0.08, -0.03] },
  "anterior-tibial-arteries": { visceralId: "cv-peripheral-vessels", nameAr: "الشريانان الظنبوبيان الأماميان", nameEn: "Anterior Tibial Arteries", fmaId: "FMA:66420", bilateral: true, explodeDir: [0, -0.10, 0.03] },
  "posterior-tibial-arteries": { visceralId: "cv-peripheral-vessels", nameAr: "الشريانان الظنبوبيان الخلفيان", nameEn: "Posterior Tibial Arteries", fmaId: "FMA:66421", bilateral: true, explodeDir: [0, -0.10, -0.02] },
  "fibular-arteries": { visceralId: "cv-peripheral-vessels", nameAr: "الشريانان الشظويان", nameEn: "Fibular (Peroneal) Arteries", fmaId: "FMA:43921", bilateral: true, explodeDir: [0, -0.10, -0.02] },
  "foot-arteries": { visceralId: "cv-peripheral-vessels", nameAr: "شرايين القدم والظهراني للقدم", nameEn: "Pedal & Dorsalis Pedis Arteries", fmaId: "FMA:43916", bilateral: true, explodeDir: [0, -0.12, 0.04] },
  "femoral-veins": { visceralId: "cv-peripheral-vessels", nameAr: "الوريدان الفخذيان", nameEn: "Femoral Veins", fmaId: "FMA:21185", bilateral: true, explodeDir: [0, -0.06, 0.03] },
  "popliteal-veins": { visceralId: "cv-peripheral-vessels", nameAr: "الوريدان المأبضيان", nameEn: "Popliteal Veins", fmaId: "FMA:44327", bilateral: true, explodeDir: [0, -0.08, -0.02] },
  "great-saphenous-veins": { visceralId: "cv-peripheral-vessels", nameAr: "الوريدان الصافنان الكبيران", nameEn: "Great Saphenous Veins", fmaId: "FMA:21376", bilateral: true, explodeDir: [0, -0.08, 0.04] },
  "small-saphenous-veins": { visceralId: "cv-peripheral-vessels", nameAr: "الوريدان الصافنان الصغيران", nameEn: "Small Saphenous Veins", fmaId: "FMA:44333", bilateral: true, explodeDir: [0, -0.10, -0.03] },
};

// ---------------------------------------------------------------------------
// 2. RESPIRATORY: nose.glb + larynx.glb + lungs.glb + muscles.glb(diaphragm)
// ---------------------------------------------------------------------------
const NOSE_RESP_MAP: ModelNodeDict = {
  "nasal-bones": { visceralId: "resp-nasal-pharynx", nameAr: "عظما الأنف", nameEn: "Nasal Bones", fmaId: "FMA:52745", bilateral: true, explodeDir: [0, 0.06, 0.07] },
  "lateral-cartilages": { visceralId: "resp-nasal-pharynx", nameAr: "الغضاريف الأنفية الوحشية", nameEn: "Lateral Nasal Cartilages", fmaId: "FMA:59509", bilateral: true, explodeDir: [0, 0.06, 0.08] },
  "alar-cartilages": { visceralId: "resp-nasal-pharynx", nameAr: "الغضاريف الجناحية الكبيرة", nameEn: "Greater Alar Cartilages", fmaId: "FMA:59514", bilateral: true, explodeDir: [0, 0.06, 0.09] },
  "septal-cartilage": { visceralId: "resp-nasal-pharynx", nameAr: "الغضروف الحاجزي للأنف", nameEn: "Nasal Septal Cartilage", fmaId: "FMA:59506", side: "midline", explodeDir: [0, 0.06, 0.08] },
  vomer: { visceralId: "resp-nasal-pharynx", nameAr: "عظم الميكعة (الحاجز العظمي)", nameEn: "Vomer", fmaId: "FMA:52748", side: "midline", explodeDir: [0, 0.06, 0.06] },
  "nasal-cavity": { visceralId: "resp-nasal-pharynx", nameAr: "التجويف الأنفي والغشاء المخاطي", nameEn: "Nasal Cavity", fmaId: "FMA:54378", side: "midline", explodeDir: [0, 0.06, 0.06] },
  "inferior-conchae": { visceralId: "resp-nasal-pharynx", nameAr: "المحارتان الأنفيتان السفليتان", nameEn: "Inferior Nasal Conchae", fmaId: "FMA:52747", bilateral: true, explodeDir: [0, 0.06, 0.06] },
  "olfactory-nerves": { visceralId: "resp-nasal-pharynx", nameAr: "الخيوط العصبية الشمية (CN I)", nameEn: "Olfactory Nerves & Mucosa", fmaId: "FMA:46787", bilateral: true, explodeDir: [0, 0.07, 0.05] },
  "frontal-sinuses": { visceralId: "resp-nasal-pharynx", nameAr: "الجيبان الجبهيان", nameEn: "Frontal Sinuses", fmaId: "FMA:57416", bilateral: true, explodeDir: [0, 0.08, 0.07] },
  "anterior-ethmoid-cells": { visceralId: "resp-nasal-pharynx", nameAr: "الخلايا الغربالية الأمامية", nameEn: "Anterior Ethmoidal Air Cells", fmaId: "FMA:57723", bilateral: true, explodeDir: [0, 0.07, 0.06] },
  "middle-ethmoid-cells": { visceralId: "resp-nasal-pharynx", nameAr: "الخلايا الغربالية الوسطى", nameEn: "Middle Ethmoidal Air Cells", fmaId: "FMA:57724", bilateral: true, explodeDir: [0, 0.07, 0.05] },
  "posterior-ethmoid-cells": { visceralId: "resp-nasal-pharynx", nameAr: "الخلايا الغربالية الخلفية", nameEn: "Posterior Ethmoidal Air Cells", fmaId: "FMA:57725", bilateral: true, explodeDir: [0, 0.07, 0.04] },
  "maxillary-sinuses": { visceralId: "resp-nasal-pharynx", nameAr: "الجيبان الفكيان", nameEn: "Maxillary Sinuses", fmaId: "FMA:57728", bilateral: true, explodeDir: [0, 0.06, 0.06] },
  "sphenoid-sinus": { visceralId: "resp-nasal-pharynx", nameAr: "الجيب الوتدي", nameEn: "Sphenoid Sinus", fmaId: "FMA:57729", side: "midline", explodeDir: [0, 0.07, 0.03] },
  nasopharynx: { visceralId: "resp-nasal-pharynx", nameAr: "البلعوم الأنفي", nameEn: "Nasopharynx", fmaId: "FMA:54878", side: "midline", explodeDir: [0, 0.05, 0.02] },
  // Translucent skull context bones around nasal cavity
  "palatine-bones": { visceralId: "resp-nasal-pharynx", nameAr: "العظمان الحنكيان", nameEn: "Palatine Bones", dimContext: true },
  "lacrimal-bones": { visceralId: "resp-nasal-pharynx", nameAr: "العظمان الدمعيان", nameEn: "Lacrimal Bones", dimContext: true },
  "frontal-bone": { visceralId: "resp-nasal-pharynx", nameAr: "العظم الجبهي", nameEn: "Frontal Bone", dimContext: true },
  ethmoid: { visceralId: "resp-nasal-pharynx", nameAr: "العظم الغربالي", nameEn: "Ethmoid Bone", dimContext: true },
  maxillae: { visceralId: "resp-nasal-pharynx", nameAr: "عظم الفك العلوي", nameEn: "Maxillae", dimContext: true },
  "sphenoid-bone": { visceralId: "resp-nasal-pharynx", nameAr: "العظم الوتدي", nameEn: "Sphenoid Bone", dimContext: true },
};

const LARYNX_RESP_MAP: ModelNodeDict = {
  "hyoid-bone": { visceralId: "resp-larynx", nameAr: "العظم اللامي", nameEn: "Hyoid Bone", fmaId: "FMA:52749", side: "midline", explodeDir: [0, 0.06, 0.05] },
  "thyroid-cartilage": { visceralId: "resp-larynx", nameAr: "الغضروف الدرقي (تفاحة آدم)", nameEn: "Thyroid Cartilage", fmaId: "FMA:55099", side: "midline", explodeDir: [0, 0.04, 0.07] },
  "cricoid-cartilage": { visceralId: "resp-larynx", nameAr: "الغضروف الحلقي", nameEn: "Cricoid Cartilage", fmaId: "FMA:9615", side: "midline", explodeDir: [0, 0.03, 0.06] },
  epiglottis: { visceralId: "resp-larynx", nameAr: "غضروف لسان المزمار", nameEn: "Epiglottis", fmaId: "FMA:55130", side: "midline", explodeDir: [0, 0.05, 0.04] },
  "arytenoid-cartilages": { visceralId: "resp-larynx", nameAr: "الغضروفان الطرجهاليان", nameEn: "Arytenoid Cartilages", fmaId: "FMA:55113", bilateral: true, explodeDir: [0, 0.04, 0.03] },
  "corniculate-cuneiform-cartilages": { visceralId: "resp-larynx", nameAr: "الغضاريف القرنية والإسفينية", nameEn: "Corniculate & Cuneiform Cartilages", fmaId: "FMA:55115", bilateral: true, explodeDir: [0, 0.04, 0.03] },
  "thyrohyoid-membrane": { visceralId: "resp-larynx", nameAr: "الغشاء الدرقي اللامي", nameEn: "Thyrohyoid Membrane", fmaId: "FMA:55134", side: "midline", explodeDir: [0, 0.05, 0.06] },
  "cricothyroid-ligament": { visceralId: "resp-larynx", nameAr: "الرباط والغشاء الحلقي الدرقي", nameEn: "Cricothyroid Ligament", fmaId: "FMA:55237", side: "midline", explodeDir: [0, 0.03, 0.07] },
  "conus-elasticus": { visceralId: "resp-larynx", nameAr: "المخروط المرن الحنجري", nameEn: "Conus Elasticus", fmaId: "FMA:55251", side: "midline", explodeDir: [0, 0.04, 0.05] },
  "vocal-ligaments": { visceralId: "resp-larynx", nameAr: "الأربطة والطيات الصوتية الحقيقية", nameEn: "Vocal Ligaments (True Vocal Cords)", fmaId: "FMA:55245", bilateral: true, explodeDir: [0, 0.04, 0.05] },
  "epiglottic-ligaments": { visceralId: "resp-larynx", nameAr: "الأربطة المزمارية", nameEn: "Epiglottic Ligaments", fmaId: "FMA:55227", side: "midline", explodeDir: [0, 0.05, 0.04] },
  "cricothyroid-muscle": { visceralId: "resp-larynx", nameAr: "العضلة الحلقية الدرقية", nameEn: "Cricothyroid Muscle", fmaId: "FMA:46611", bilateral: true, explodeDir: [0, 0.03, 0.07] },
  "posterior-crico-arytenoid": { visceralId: "resp-larynx", nameAr: "العضلة الحلقية الطرجهالية الخلفية (المبعّدة الوحيدة)", nameEn: "Posterior Cricoarytenoid Muscle", fmaId: "FMA:46577", bilateral: true, explodeDir: [0, 0.04, 0.02] },
  "lateral-crico-arytenoid": { visceralId: "resp-larynx", nameAr: "العضلة الحلقية الطرجهالية الوحشية", nameEn: "Lateral Cricoarytenoid Muscle", fmaId: "FMA:46580", bilateral: true, explodeDir: [0, 0.04, 0.04] },
  "arytenoid-muscles": { visceralId: "resp-larynx", nameAr: "العضلات الطرجهالية المستعرضة والمائلة", nameEn: "Arytenoid Muscles", fmaId: "FMA:46582", side: "midline", explodeDir: [0, 0.04, 0.02] },
  "thyro-arytenoid": { visceralId: "resp-larynx", nameAr: "العضلة الدرقية الطرجهالية", nameEn: "Thyroarytenoid Muscle", fmaId: "FMA:46589", bilateral: true, explodeDir: [0, 0.04, 0.05] },
  vocalis: { visceralId: "resp-larynx", nameAr: "العضلة الصوتية", nameEn: "Vocalis Muscle", fmaId: "FMA:46592", bilateral: true, explodeDir: [0, 0.04, 0.05] },
  "aryepiglottic-muscle": { visceralId: "resp-larynx", nameAr: "العضلة الطرجهالية اللسانمزمارية", nameEn: "Aryepiglottic Muscle", fmaId: "FMA:46604", bilateral: true, explodeDir: [0, 0.05, 0.04] },
};

const LUNGS_RESP_MAP: ModelNodeDict = {
  FMA7394: { visceralId: "resp-trachea-carina", nameAr: "الرُّغامى (القصبة الهوائية) والمهماز", nameEn: "Trachea & Carina", fmaId: "FMA:7394", side: "midline", explodeDir: [0, 0.04, 0.06] },
  FMA26661: { visceralId: "resp-bronchial-tree", nameAr: "الشجرة القصبية اليمنى (الرئيسية والفصية والقطعية)", nameEn: "Right Bronchial Tree", fmaId: "FMA:26661", side: "right", explodeDir: [-0.04, 0.02, 0.06] },
  FMA26662: { visceralId: "resp-bronchial-tree", nameAr: "الشجرة القصبية اليسرى (الرئيسية والفصية والقطعية)", nameEn: "Left Bronchial Tree", fmaId: "FMA:26662", side: "left", explodeDir: [0.04, 0.02, 0.06] },

  // Right lung bronchopulmonary segments (Superior, Middle, Inferior lobes)
  FMA7338: { visceralId: "resp-right-lung", nameAr: "الرئة اليمنى · الفص العلوي (القطعة القمية S1)", nameEn: "Right Superior Lobe — Apical Segment (S1)", fmaId: "FMA:7338", side: "right", explodeDir: [-0.14, 0.06, 0.02] },
  FMA7339: { visceralId: "resp-right-lung", nameAr: "الرئة اليمنى · الفص العلوي (القطعة الخلفية S2)", nameEn: "Right Superior Lobe — Posterior Segment (S2)", fmaId: "FMA:7339", side: "right", explodeDir: [-0.14, 0.05, -0.04] },
  FMA7359: { visceralId: "resp-right-lung", nameAr: "الرئة اليمنى · الفص العلوي (القطعة الأمامية S3)", nameEn: "Right Superior Lobe — Anterior Segment (S3)", fmaId: "FMA:7359", side: "right", explodeDir: [-0.14, 0.04, 0.06] },
  FMA7361: { visceralId: "resp-right-lung", nameAr: "الرئة اليمنى · الفص الأوسط (القطعة الوحشية S4)", nameEn: "Right Middle Lobe — Lateral Segment (S4)", fmaId: "FMA:7361", side: "right", explodeDir: [-0.15, 0.0, 0.06] },
  FMA7360: { visceralId: "resp-right-lung", nameAr: "الرئة اليمنى · الفص الأوسط (القطعة الإنسية S5)", nameEn: "Right Middle Lobe — Medial Segment (S5)", fmaId: "FMA:7360", side: "right", explodeDir: [-0.13, 0.0, 0.08] },
  FMA7366: { visceralId: "resp-right-lung", nameAr: "الرئة اليمنى · الفص السفلي (القطعة العلوية S6)", nameEn: "Right Inferior Lobe — Superior Segment (S6)", fmaId: "FMA:7366", side: "right", explodeDir: [-0.14, -0.02, -0.04] },
  FMA7364: { visceralId: "resp-right-lung", nameAr: "الرئة اليمنى · الفص السفلي (القاعدية الأمامية/الإنسية S7-S8)", nameEn: "Right Inferior Lobe — Anterior/Medial Basal", fmaId: "FMA:7364", side: "right", explodeDir: [-0.14, -0.05, 0.04] },
  FMA7363: { visceralId: "resp-right-lung", nameAr: "الرئة اليمنى · الفص السفلي (القاعدية الوحشية S9)", nameEn: "Right Inferior Lobe — Lateral Basal Segment (S9)", fmaId: "FMA:7363", side: "right", explodeDir: [-0.15, -0.05, 0.0] },
  FMA7362: { visceralId: "resp-right-lung", nameAr: "الرئة اليمنى · الفص السفلي (القاعدية الخلفية S10)", nameEn: "Right Inferior Lobe — Posterior Basal Segment (S10)", fmaId: "FMA:7362", side: "right", explodeDir: [-0.14, -0.05, -0.05] },

  // Left lung bronchopulmonary segments (Superior + Lingula + Inferior lobes)
  FMA7372: { visceralId: "resp-left-lung", nameAr: "الرئة اليسرى · الفص العلوي (القمية الخلفية S1+2)", nameEn: "Left Superior Lobe — Apicoposterior Segment", fmaId: "FMA:7372", side: "left", explodeDir: [0.14, 0.06, -0.01] },
  FMA7373: { visceralId: "resp-left-lung", nameAr: "الرئة اليسرى · الفص العلوي (القطعة الأمامية S3)", nameEn: "Left Superior Lobe — Anterior Segment (S3)", fmaId: "FMA:7373", side: "left", explodeDir: [0.14, 0.04, 0.06] },
  FMA7374: { visceralId: "resp-left-lung", nameAr: "الرئة اليسرى · اللسين العلوي (S4)", nameEn: "Left Superior Lobe — Superior Lingular (S4)", fmaId: "FMA:7374", side: "left", explodeDir: [0.15, 0.0, 0.06] },
  FMA7375: { visceralId: "resp-left-lung", nameAr: "الرئة اليسرى · اللسين السفلي (S5)", nameEn: "Left Superior Lobe — Inferior Lingular (S5)", fmaId: "FMA:7375", side: "left", explodeDir: [0.14, -0.02, 0.07] },
  FMA7376: { visceralId: "resp-left-lung", nameAr: "الرئة اليسرى · الفص السفلي (القطعة العلوية S6)", nameEn: "Left Inferior Lobe — Superior Segment (S6)", fmaId: "FMA:7376", side: "left", explodeDir: [0.14, -0.02, -0.04] },
  FMA7378: { visceralId: "resp-left-lung", nameAr: "الرئة اليسرى · الفص السفلي (القاعدية الإنسية الأمامية S7+8)", nameEn: "Left Inferior Lobe — Anteromedial Basal", fmaId: "FMA:7378", side: "left", explodeDir: [0.14, -0.05, 0.04] },
  FMA7379: { visceralId: "resp-left-lung", nameAr: "الرئة اليسرى · الفص السفلي (القاعدية الوحشية S9)", nameEn: "Left Inferior Lobe — Lateral Basal Segment (S9)", fmaId: "FMA:7379", side: "left", explodeDir: [0.15, -0.05, 0.0] },
  FMA7380: { visceralId: "resp-left-lung", nameAr: "الرئة اليسرى · الفص السفلي (القاعدية الخلفية S10)", nameEn: "Left Inferior Lobe — Posterior Basal Segment (S10)", fmaId: "FMA:7380", side: "left", explodeDir: [0.14, -0.05, -0.05] },
};

const DIAPHRAGM_RESP_MAP: ModelNodeDict = {
  diaphragm: {
    visceralId: "resp-pleura-diaphragm",
    nameAr: "الحجاب الحاجز الصدري (وقبتاه اليمنى واليسرى)",
    nameEn: "Respiratory Diaphragm",
    fmaId: "FMA:13295",
    side: "midline",
    explodeDir: [0, -0.10, 0.04],
    colorOverride: "#c25967",
  },
};

// ---------------------------------------------------------------------------
// 3. URINARY: kidneys.glb + bladder.glb
// ---------------------------------------------------------------------------
const KIDNEYS_URIN_MAP: ModelNodeDict = {
  "right-kidney": { visceralId: "urin-right-kidney", nameAr: "الكلية اليمنى", nameEn: "Right Kidney", fmaId: "FMA:7204", side: "right", explodeDir: [-0.08, 0.01, 0.04] },
  "left-kidney": { visceralId: "urin-left-kidney", nameAr: "الكلية اليسرى", nameEn: "Left Kidney", fmaId: "FMA:7205", side: "left", explodeDir: [0.08, 0.02, 0.04] },
  "right-ureter": { visceralId: "urin-ureter", nameAr: "الحالب الأيمن (القسم البطني العلوي)", nameEn: "Right Ureter (Abdominal)", fmaId: "FMA:15571", side: "right", explodeDir: [-0.04, 0, 0.05] },
  "left-ureter": { visceralId: "urin-ureter", nameAr: "الحالب الأيسر (القسم البطني العلوي)", nameEn: "Left Ureter (Abdominal)", fmaId: "FMA:15572", side: "left", explodeDir: [0.04, 0, 0.05] },
  "right-renal-artery": { visceralId: "urin-right-kidney", nameAr: "الشريان الكلوي الأيمن (السرة)", nameEn: "Right Renal Artery", fmaId: "FMA:14752", side: "right", explodeDir: [-0.05, 0.01, 0.04] },
  "left-renal-artery": { visceralId: "urin-left-kidney", nameAr: "الشريان الكلوي الأيسر (السرة)", nameEn: "Left Renal Artery", fmaId: "FMA:14753", side: "left", explodeDir: [0.05, 0.02, 0.04] },
};

const BLADDER_URIN_MAP: ModelNodeDict = {
  "urinary-bladder": { visceralId: "urin-bladder", nameAr: "المثانة البولية والمثلث المثاني", nameEn: "Urinary Bladder", fmaId: "FMA:15900", side: "midline", explodeDir: [0, -0.02, 0.09] },
  "right-ureter": { visceralId: "urin-ureter", nameAr: "الحالب الأيمن (القسم الحوضي والـ UVJ)", nameEn: "Right Pelvic Ureter", fmaId: "FMA:15571", side: "right", explodeDir: [-0.04, 0, 0.06] },
  "left-ureter": { visceralId: "urin-ureter", nameAr: "الحالب الأيسر (القسم الحوضي والـ UVJ)", nameEn: "Left Pelvic Ureter", fmaId: "FMA:15572", side: "left", explodeDir: [0.04, 0, 0.06] },
  urethra: { visceralId: "urin-urethra", nameAr: "الإحليل", nameEn: "Urethra", fmaId: "FMA:19667", side: "midline", explodeDir: [0, -0.06, 0.09] },
  // Pelvic floor & neighboring structures as subtle translucent context
  "right-pubococcygeus": { visceralId: "urin-bladder", nameAr: "العضلة العانية العصعصية اليمنى (قاع الحوض)", nameEn: "Right Pubococcygeus", dimContext: true },
  "left-pubococcygeus": { visceralId: "urin-bladder", nameAr: "العضلة العانية العصعصية اليسرى (قاع الحوض)", nameEn: "Left Pubococcygeus", dimContext: true },
  "right-puborectalis": { visceralId: "urin-bladder", nameAr: "العضلة العانية المستقيمية اليمنى", nameEn: "Right Puborectalis", dimContext: true },
  "left-puborectalis": { visceralId: "urin-bladder", nameAr: "العضلة العانية المستقيمية اليسرى", nameEn: "Left Puborectalis", dimContext: true },
  rectum: { visceralId: "urin-bladder", nameAr: "المستقيم (علاقة تشريحية خلفية)", nameEn: "Rectum (Posterior Context)", dimContext: true },
};

// ---------------------------------------------------------------------------
// 4. ENDOCRINE: nose.glb(pituitary) + brain.glb(3rd ventricle) + thyroid.glb + adrenals.glb + pancreas.glb
// ---------------------------------------------------------------------------
const NOSE_ENDO_MAP: ModelNodeDict = {
  pituitary: { visceralId: "endo-pituitary", nameAr: "الغدة النخامية (في السرج التركي)", nameEn: "Pituitary Gland (Hypophysis)", fmaId: "FMA:13889", side: "midline", explodeDir: [0, 0.04, 0.08], colorOverride: "#a855f7" },
  "sphenoid-bone": { visceralId: "endo-pituitary", nameAr: "العظم الوتدي والسرج التركي", nameEn: "Sphenoid Bone (Sella Turcica)", dimContext: true },
};

const BRAIN_ENDO_MAP: ModelNodeDict = {
  "third-ventricle": { visceralId: "endo-hypothalamus", nameAr: "الوطاء (تحت المهاد وجدار البطين الثالث)", nameEn: "Hypothalamus (Third Ventricle Region)", fmaId: "FMA:62008", side: "midline", explodeDir: [0, 0.07, 0.04], colorOverride: "#7c3aed" },
  midbrain: { visceralId: "endo-hypothalamus", nameAr: "الدماغ المتوسط (سياق دماغي)", nameEn: "Midbrain Context", dimContext: true },
  pons: { visceralId: "endo-hypothalamus", nameAr: "الجسر (سياق دماغي)", nameEn: "Pons Context", dimContext: true },
};

const THYROID_ENDO_MAP: ModelNodeDict = {
  "right-lobe": { visceralId: "endo-thyroid", nameAr: "الفص الأيمن للغدة الدرقية", nameEn: "Right Thyroid Lobe", fmaId: "FMA:13368", side: "right", explodeDir: [-0.04, 0.02, 0.07] },
  "left-lobe": { visceralId: "endo-thyroid", nameAr: "الفص الأيسر للغدة الدرقية", nameEn: "Left Thyroid Lobe", fmaId: "FMA:13369", side: "left", explodeDir: [0.04, 0.02, 0.07] },
  isthmus: { visceralId: "endo-thyroid", nameAr: "برزخ الغدة الدرقية", nameEn: "Thyroid Isthmus", fmaId: "FMA:49178", side: "midline", explodeDir: [0, 0.02, 0.09] },
  "right-superior-parathyroid": { visceralId: "endo-parathyroid", nameAr: "الغدة جارة الدرقية العلوية اليمنى", nameEn: "Right Superior Parathyroid Gland", fmaId: "FMA:55560", side: "right", explodeDir: [-0.06, 0.02, -0.04] },
  "right-inferior-parathyroid": { visceralId: "endo-parathyroid", nameAr: "الغدة جارة الدرقية السفلية اليمنى", nameEn: "Right Inferior Parathyroid Gland", fmaId: "FMA:55562", side: "right", explodeDir: [-0.06, -0.01, -0.04] },
  "left-superior-parathyroid": { visceralId: "endo-parathyroid", nameAr: "الغدة جارة الدرقية العلوية اليسرى", nameEn: "Left Superior Parathyroid Gland", fmaId: "FMA:55561", side: "left", explodeDir: [0.06, 0.02, -0.04] },
  "left-inferior-parathyroid": { visceralId: "endo-parathyroid", nameAr: "الغدة جارة الدرقية السفلية اليسرى", nameEn: "Left Inferior Parathyroid Gland", fmaId: "FMA:55563", side: "left", explodeDir: [0.06, -0.01, -0.04] },
  // Surgical & anatomical landmark context around thyroid
  "hyoid-bone": { visceralId: "endo-thyroid", nameAr: "العظم اللامي", nameEn: "Hyoid Bone", dimContext: true },
  "thyroid-cartilage": { visceralId: "endo-thyroid", nameAr: "الغضروف الدرقي", nameEn: "Thyroid Cartilage", dimContext: true },
  "cricoid-cartilage": { visceralId: "endo-thyroid", nameAr: "الغضروف الحلقي", nameEn: "Cricoid Cartilage", dimContext: true },
  trachea: { visceralId: "endo-thyroid", nameAr: "القصبة الهوائية", nameEn: "Trachea", dimContext: true },
  "common-carotid-artery": { visceralId: "endo-thyroid", nameAr: "الشريان السباتي المشترك", nameEn: "Common Carotid Artery", dimContext: true },
  "superior-thyroid-artery": { visceralId: "endo-thyroid", nameAr: "الشريان الدرقي العلوي", nameEn: "Superior Thyroid Artery", dimContext: true },
  "superior-thyroid-vein": { visceralId: "endo-thyroid", nameAr: "الوريد الدرقي العلوي", nameEn: "Superior Thyroid Vein", dimContext: true },
  "middle-thyroid-vein": { visceralId: "endo-thyroid", nameAr: "الوريد الدرقي الأوسط", nameEn: "Middle Thyroid Vein", dimContext: true },
  "inferior-thyroid-veins": { visceralId: "endo-thyroid", nameAr: "الأوردة الدرقية السفلية", nameEn: "Inferior Thyroid Veins", dimContext: true },
  "right-recurrent-laryngeal-nerve": { visceralId: "endo-thyroid", nameAr: "العصب الحنجري الراجع الأيمن", nameEn: "Right Recurrent Laryngeal Nerve", dimContext: true },
  "left-recurrent-laryngeal-nerve": { visceralId: "endo-thyroid", nameAr: "العصب الحنجري الراجع الأيسر", nameEn: "Left Recurrent Laryngeal Nerve", dimContext: true },
};

const ADRENALS_ENDO_MAP: ModelNodeDict = {
  "right-adrenal-gland": { visceralId: "endo-adrenal", nameAr: "الغدة الكظرية اليمنى (الهرمية)", nameEn: "Right Adrenal Gland", fmaId: "FMA:15629", side: "right", explodeDir: [-0.07, 0.04, 0.05] },
  "left-adrenal-gland": { visceralId: "endo-adrenal", nameAr: "الغدة الكظرية اليسرى (الهلالية)", nameEn: "Left Adrenal Gland", fmaId: "FMA:15630", side: "left", explodeDir: [0.07, 0.04, 0.05] },
  "right-kidney": { visceralId: "endo-adrenal", nameAr: "الكلية اليمنى (سياق تشريحي)", nameEn: "Right Kidney Context", dimContext: true },
  "left-kidney": { visceralId: "endo-adrenal", nameAr: "الكلية اليسرى (سياق تشريحي)", nameEn: "Left Kidney Context", dimContext: true },
  aorta: { visceralId: "endo-adrenal", nameAr: "الأبهر البطني", nameEn: "Abdominal Aorta Context", dimContext: true },
  "inferior-vena-cava": { visceralId: "endo-adrenal", nameAr: "الوريد الأجوف السفلي", nameEn: "Inferior Vena Cava Context", dimContext: true },
  "middle-suprarenal-arteries": { visceralId: "endo-adrenal", nameAr: "الشريانان الكظريان الأوسطان", nameEn: "Middle Suprarenal Arteries", dimContext: true },
  "inferior-suprarenal-arteries": { visceralId: "endo-adrenal", nameAr: "الشريانان الكظريان السفليان", nameEn: "Inferior Suprarenal Arteries", dimContext: true },
  "right-suprarenal-vein": { visceralId: "endo-adrenal", nameAr: "الوريد الكظري الأيمن", nameEn: "Right Suprarenal Vein", dimContext: true },
  "left-suprarenal-vein": { visceralId: "endo-adrenal", nameAr: "الوريد الكظري الأيسر", nameEn: "Left Suprarenal Vein", dimContext: true },
};

const PANCREAS_ENDO_MAP: ModelNodeDict = {
  "pancreatic-head": { visceralId: "endo-pancreas-islets", nameAr: "رأس البنكرياس والعقدة الشصية", nameEn: "Pancreatic Head & Islets", fmaId: "FMA:10468", side: "right", explodeDir: [-0.01, -0.02, 0.08] },
  "pancreatic-body-and-tail": { visceralId: "endo-pancreas-islets", nameAr: "جسم وذيل البنكرياس (كثافة جزر لانغرهانس)", nameEn: "Pancreatic Body & Tail (Islets of Langerhans)", fmaId: "FMA:14518", side: "left", explodeDir: [0.03, -0.01, 0.08] },
  "pancreatic-duct": { visceralId: "endo-pancreas-islets", nameAr: "القناة البنكرياسية الرئيسة (ويرسونغ)", nameEn: "Main Pancreatic Duct", fmaId: "FMA:63103", side: "midline", explodeDir: [0.01, -0.01, 0.09] },
  duodenum: { visceralId: "endo-pancreas-islets", nameAr: "الاثنا عشر (سياق تشريحي)", nameEn: "Duodenum Context", dimContext: true },
  "celiac-trunk": { visceralId: "endo-pancreas-islets", nameAr: "الجذع الزلاقي", nameEn: "Celiac Trunk", dimContext: true },
  "common-hepatic-artery": { visceralId: "endo-pancreas-islets", nameAr: "الشريان الكبدي المشترك", nameEn: "Common Hepatic Artery", dimContext: true },
  "gastroduodenal-artery": { visceralId: "endo-pancreas-islets", nameAr: "الشريان المعدي الاثني عشري", nameEn: "Gastroduodenal Artery", dimContext: true },
  "pancreaticoduodenal-arteries": { visceralId: "endo-pancreas-islets", nameAr: "الشرايين البنكرياسية الاثني عشرية", nameEn: "Pancreaticoduodenal Arteries", dimContext: true },
  "splenic-artery": { visceralId: "endo-pancreas-islets", nameAr: "الشريان الطحالي", nameEn: "Splenic Artery", dimContext: true },
  "pancreatic-arteries": { visceralId: "endo-pancreas-islets", nameAr: "الشرايين البنكرياسية", nameEn: "Pancreatic Arteries", dimContext: true },
  "superior-mesenteric-artery": { visceralId: "endo-pancreas-islets", nameAr: "الشريان المساريقي العلوي", nameEn: "Superior Mesenteric Artery", dimContext: true },
  "splenic-vein": { visceralId: "endo-pancreas-islets", nameAr: "الوريد الطحالي", nameEn: "Splenic Vein", dimContext: true },
  "superior-mesenteric-vein": { visceralId: "endo-pancreas-islets", nameAr: "الوريد المساريقي العلوي", nameEn: "Superior Mesenteric Vein", dimContext: true },
  "portal-vein": { visceralId: "endo-pancreas-islets", nameAr: "الوريد البابي", nameEn: "Portal Vein", dimContext: true },
  "pancreaticoduodenal-veins": { visceralId: "endo-pancreas-islets", nameAr: "الأوردة البنكرياسية الاثني عشرية", nameEn: "Pancreaticoduodenal Veins", dimContext: true },
};

// ---------------------------------------------------------------------------
// 5. LYMPHATIC & IMMUNE: thymus.glb + spleen.glb + lymph-node.glb + skeleton(marrow) + vessels(duct context)
// ---------------------------------------------------------------------------
const THYMUS_LYMPH_MAP: ModelNodeDict = {
  "right-lobe": { visceralId: "lymph-thymus", nameAr: "الفص الأيمن للغدة الزعترية (التيموس)", nameEn: "Right Lobe of Thymus", fmaId: "FMA:71194", side: "right", explodeDir: [-0.03, 0.04, 0.10] },
  "left-lobe": { visceralId: "lymph-thymus", nameAr: "الفص الأيسر للغدة الزعترية (التيموس)", nameEn: "Left Lobe of Thymus", fmaId: "FMA:71195", side: "left", explodeDir: [0.03, 0.04, 0.10] },
  "ascending-aorta": { visceralId: "lymph-thymus", nameAr: "الأبهر الصاعد", nameEn: "Ascending Aorta Context", dimContext: true },
  "aortic-arch": { visceralId: "lymph-thymus", nameAr: "قوس الأبهر", nameEn: "Aortic Arch Context", dimContext: true },
  "brachiocephalic-trunk": { visceralId: "lymph-thymus", nameAr: "الجذع العضدي الرأسي", nameEn: "Brachiocephalic Trunk Context", dimContext: true },
  "left-common-carotid": { visceralId: "lymph-thymus", nameAr: "السباتي المشترك الأيسر", nameEn: "Left Common Carotid Context", dimContext: true },
  "left-subclavian": { visceralId: "lymph-thymus", nameAr: "تحت الترقوة الأيسر", nameEn: "Left Subclavian Context", dimContext: true },
  "superior-vena-cava": { visceralId: "lymph-thymus", nameAr: "الأجوف العلوي", nameEn: "SVC Context", dimContext: true },
  "right-brachiocephalic-vein": { visceralId: "lymph-thymus", nameAr: "العضدي الرأسي الوريدي الأيمن", nameEn: "Right Brachiocephalic Vein", dimContext: true },
  "left-brachiocephalic-vein": { visceralId: "lymph-thymus", nameAr: "العضدي الرأسي الوريدي الأيسر", nameEn: "Left Brachiocephalic Vein", dimContext: true },
  trachea: { visceralId: "lymph-thymus", nameAr: "الرغامى", nameEn: "Trachea Context", dimContext: true },
};

const SPLEEN_LYMPH_MAP: ModelNodeDict = {
  spleen: { visceralId: "lymph-spleen", nameAr: "الطحال (اللب الأبيض واللب الأحمر)", nameEn: "Spleen", fmaId: "FMA:7196", side: "left", explodeDir: [0.10, 0.02, 0.04] },
  "splenic-artery": { visceralId: "lymph-spleen", nameAr: "الشريان الطحالي", nameEn: "Splenic Artery", fmaId: "FMA:14773", side: "left", explodeDir: [0.06, 0.02, 0.05] },
  "splenic-vein": { visceralId: "lymph-spleen", nameAr: "الوريد الطحالي", nameEn: "Splenic Vein", fmaId: "FMA:14331", side: "left", explodeDir: [0.06, 0.01, 0.05] },
  "celiac-trunk": { visceralId: "lymph-spleen", nameAr: "الجذع الزلاقي", nameEn: "Celiac Trunk Context", dimContext: true },
  "superior-mesenteric-vein": { visceralId: "lymph-spleen", nameAr: "الوريد المساريقي العلوي", nameEn: "SMV Context", dimContext: true },
  stomach: { visceralId: "lymph-spleen", nameAr: "المعدة (مجاورة أمامية للطحال)", nameEn: "Stomach Context", dimContext: true },
  "left-kidney": { visceralId: "lymph-spleen", nameAr: "الكلية اليسرى", nameEn: "Left Kidney Context", dimContext: true },
  "left-adrenal": { visceralId: "lymph-spleen", nameAr: "الكظرية اليسرى", nameEn: "Left Adrenal Context", dimContext: true },
};

const LYMPH_NODE_MAP: ModelNodeDict = {
  capsule: { visceralId: "lymph-nodes", nameAr: "محفظة العقدة اللمفاوية والحويجزات", nameEn: "Lymph Node Fibrous Capsule", fmaId: "FMA:66249", side: "left", explodeDir: [0.04, 0.03, -0.04] },
  follicles: { visceralId: "lymph-nodes", nameAr: "القشرة والجريبات اللمفاوية (خلايا B)", nameEn: "Cortical Lymphoid Follicles (B-Zone)", fmaId: "FMA:62845", side: "left", explodeDir: [0.05, 0.02, 0.04] },
  paracortex: { visceralId: "lymph-nodes", nameAr: "جنيب القشرة (منطقة الخلايا التائية T & HEVs)", nameEn: "Paracortex (T-Cell Zone & HEVs)", fmaId: "FMA:62846", side: "left", explodeDir: [0.05, 0.0, 0.06] },
  medulla: { visceralId: "lymph-nodes", nameAr: "اللب اللمفاوي (الحبال والجيوب اللبية)", nameEn: "Medulla (Medullary Cords & Sinuses)", fmaId: "FMA:62847", side: "left", explodeDir: [0.05, -0.02, 0.04] },
  "afferent-vessels": { visceralId: "lymph-nodes", nameAr: "الأوعية اللمفاوية الواردة ذات الصمامات", nameEn: "Afferent Lymphatic Vessels", fmaId: "FMA:66251", side: "left", explodeDir: [0.07, 0.04, 0.03] },
  "efferent-vessel": { visceralId: "lymph-nodes", nameAr: "الوعاء اللمفاوي الصادر (عند السرة)", nameEn: "Efferent Lymphatic Vessel (Hilum)", fmaId: "FMA:66252", side: "left", explodeDir: [0.03, -0.04, 0.04] },
  "blood-vessels": { visceralId: "lymph-nodes", nameAr: "الأوعية الدموية السرية للمناعة", nameEn: "Hilar Blood Vessels", fmaId: "UBERON:0004536", side: "left", explodeDir: [0.03, -0.02, 0.05] },
};

const MARROW_LYMPH_MAP: ModelNodeDict = {
  "manubrium-of-sternum": { visceralId: "lymph-bone-marrow", nameAr: "قبضة القص (نقي عظم أحمر منتج)", nameEn: "Manubrium of Sternum (Red Marrow)", fmaId: "FMA:7486", side: "midline", explodeDir: [0, 0.02, 0.08], colorOverride: "#9f3644" },
  "body-of-sternum": { visceralId: "lymph-bone-marrow", nameAr: "جسم عظم القص (موقع بزل النقي)", nameEn: "Body of Sternum (Red Marrow)", fmaId: "FMA:7487", side: "midline", explodeDir: [0, 0.01, 0.09], colorOverride: "#9f3644" },
  "left-ilium": { visceralId: "lymph-bone-marrow", nameAr: "العظم الحرقفي الأيسر (نقي عرف الحرقفة)", nameEn: "Left Ilium (Iliac Crest Marrow)", fmaId: "FMA:16590", side: "left", explodeDir: [0.07, -0.02, 0.02], colorOverride: "#9f3644" },
  "right-ilium": { visceralId: "lymph-bone-marrow", nameAr: "العظم الحرقفي الأيمن (نقي عرف الحرقفة)", nameEn: "Right Ilium (Iliac Crest Marrow)", fmaId: "FMA:16589", side: "right", explodeDir: [-0.07, -0.02, 0.02], colorOverride: "#9f3644" },
};

const VESSELS_LYMPH_MAP: ModelNodeDict = {
  "azygos-system": { visceralId: "lymph-thoracic-duct", nameAr: "مسار القناة الصدرية (بمحاذاة وريد الفرد T12–T5)", nameEn: "Thoracic Duct Pathway (Posterior Mediastinum)", fmaId: "FMA:5031", side: "midline", explodeDir: [0, 0.02, -0.04], colorOverride: "#10b981" },
  "brachiocephalic-veins": { visceralId: "lymph-thoracic-duct", nameAr: "الوريدان العضديان الرأسيان (الزاوية الوريدية)", nameEn: "Venous Angle Drainage Context", dimContext: true },
  "jugular-veins": { visceralId: "lymph-thoracic-duct", nameAr: "الأوردة الوداجية", nameEn: "Jugular Veins Context", dimContext: true },
  "subclavian-veins": { visceralId: "lymph-thoracic-duct", nameAr: "الأوردة تحت الترقوة (مصب اللمف)", nameEn: "Subclavian Veins Context", dimContext: true },
  "thoracic-aorta": { visceralId: "lymph-thoracic-duct", nameAr: "الأبهر الصدري", nameEn: "Thoracic Aorta Context", dimContext: true },
  "inferior-vena-cava": { visceralId: "lymph-thoracic-duct", nameAr: "الوريد الأجوف السفلي", nameEn: "IVC Context", dimContext: true },
};

// ---------------------------------------------------------------------------
// 6. REPRODUCTIVE: reproductive.glb (HuBMAP Female 27 meshes) + prostate.glb (Male 13 meshes)
// ---------------------------------------------------------------------------
const REPRODUCTIVE_FEMALE_MAP: ModelNodeDict = {
  fundus: { visceralId: "repro-uterus-cervix", nameAr: "قاع الرحم", nameEn: "Uterine Fundus", fmaId: "FMA:17561", side: "midline", explodeDir: [0, 0.05, 0.02] },
  body: { visceralId: "repro-uterus-cervix", nameAr: "جسم الرحم", nameEn: "Body of Uterus", fmaId: "UBERON:0009853", side: "midline", explodeDir: [0, 0.02, 0.03] },
  cornua: { visceralId: "repro-uterus-cervix", nameAr: "قرنا الرحم", nameEn: "Uterine Cornua", fmaId: "FMA:17558", side: "midline", explodeDir: [0, 0.04, 0.02] },
  "tubal-ostia": { visceralId: "repro-fallopian", nameAr: "الفوهات البوقية للأنبوبين الرحميين", nameEn: "Tubal Ostia", fmaId: "FMA:77049", bilateral: true, explodeDir: [0, 0.04, 0.03] },
  "lower-segment": { visceralId: "repro-uterus-cervix", nameAr: "الشدفة السفلية للرحم", nameEn: "Lower Uterine Segment", fmaId: "FMA:17752", side: "midline", explodeDir: [0, -0.01, 0.03] },
  cervix: { visceralId: "repro-uterus-cervix", nameAr: "عنق الرحم", nameEn: "Cervix Uteri", fmaId: "UBERON:0000002", side: "midline", explodeDir: [0, -0.03, 0.03] },
  "internal-os": { visceralId: "repro-uterus-cervix", nameAr: "الفوهة العنقية الباطنة", nameEn: "Internal Cervical Os", fmaId: "UBERON:0013759", side: "midline", explodeDir: [0, -0.02, 0.04] },
  "external-os": { visceralId: "repro-uterus-cervix", nameAr: "الفوهة العنقية الظاهرة (منطقة التحول)", nameEn: "External Cervical Os", fmaId: "UBERON:0013760", side: "midline", explodeDir: [0, -0.04, 0.04] },
  vagina: { visceralId: "repro-vagina-mammary", nameAr: "المهبل", nameEn: "Vagina", fmaId: "UBERON:0000996", side: "midline", explodeDir: [0, -0.06, 0.04] },
  "cervicovaginal-junction": { visceralId: "repro-vagina-mammary", nameAr: "الردود المهبلية والوصل العنقي المهبلي", nameEn: "Cervicovaginal Junction & Fornices", fmaId: "FMA:19949", side: "midline", explodeDir: [0, -0.05, 0.04] },

  isthmus: { visceralId: "repro-fallopian", nameAr: "برزخ قناة فالوب", nameEn: "Isthmus of Fallopian Tube", fmaId: "FMA:18493", bilateral: true, explodeDir: [0, 0.05, 0.02] },
  ampulla: { visceralId: "repro-fallopian", nameAr: "أمبولة قناة فالوب (موضع الإخصاب)", nameEn: "Ampulla of Uterine Tube", fmaId: "FMA:18491", bilateral: true, explodeDir: [0, 0.06, 0.01] },
  infundibulum: { visceralId: "repro-fallopian", nameAr: "قمع قناة فالوب", nameEn: "Infundibulum of Uterine Tube", fmaId: "FMA:18489", bilateral: true, explodeDir: [0, 0.05, -0.02] },
  fimbriae: { visceralId: "repro-fallopian", nameAr: "خملات قناة فالوب", nameEn: "Fimbriae of Uterine Tube", fmaId: "FMA:18497", bilateral: true, explodeDir: [0, 0.04, -0.03] },

  "left-ovary": { visceralId: "repro-ovaries", nameAr: "المبيض الأيسر", nameEn: "Left Ovary", fmaId: "FMA:7214", side: "left", explodeDir: [0.06, 0.02, -0.02] },
  "right-ovary": { visceralId: "repro-ovaries", nameAr: "المبيض الأيمن", nameEn: "Right Ovary", fmaId: "FMA:7213", side: "right", explodeDir: [-0.06, 0.02, -0.02] },
  "ovarian-ligaments": { visceralId: "repro-ovaries", nameAr: "الرباطان المبيضيّان المخصوصان", nameEn: "Ovarian Ligaments", fmaId: "FMA:55423", bilateral: true, explodeDir: [0, 0.02, -0.01] },
  "suspensory-ligaments": { visceralId: "repro-ovaries", nameAr: "الرباطان المعلّقان للمبيض (يحويان الأوعية المبيضية)", nameEn: "Suspensory Ligaments of Ovary", fmaId: "FMA:19823", bilateral: true, explodeDir: [0, 0.04, -0.03] },

  "broad-ligament": { visceralId: "repro-uterus-cervix", nameAr: "الرباط العريض للرحم", nameEn: "Broad Ligament of Uterus", fmaId: "UBERON:0012332", dimContext: true },
  mesosalpinx: { visceralId: "repro-fallopian", nameAr: "مساريقا البوق (Mesosalpinx)", nameEn: "Mesosalpinx", fmaId: "FMA:19809", dimContext: true },
  mesovarium: { visceralId: "repro-ovaries", nameAr: "مساريقا المبيض (Mesovarium)", nameEn: "Mesovarium", fmaId: "FMA:19817", dimContext: true },
  "round-ligaments": { visceralId: "repro-uterus-cervix", nameAr: "الرباطان المدوران للرحم", nameEn: "Round Ligaments of Uterus", fmaId: "FMA:57789", bilateral: true, explodeDir: [0, 0.01, 0.06] },
  "cardinal-ligaments": { visceralId: "repro-uterus-cervix", nameAr: "الرباطان الأساسيان (ماكنرودت)", nameEn: "Cardinal (Transverse Cervical) Ligaments", fmaId: "FMA:77064", bilateral: true, explodeDir: [0, -0.02, 0.02] },
  "uterosacral-ligaments": { visceralId: "repro-uterus-cervix", nameAr: "الرباطان الرحميان العجزيان", nameEn: "Uterosacral Ligaments", fmaId: "FMA:19119", bilateral: true, explodeDir: [0, -0.02, -0.04] },
  "uterine-arteries": { visceralId: "repro-uterus-cervix", nameAr: "الشريانان الرحميان (فوق الحالب)", nameEn: "Uterine Arteries", fmaId: "FMA:18830", bilateral: true, explodeDir: [0, -0.02, 0.03] },
  "uterine-veins": { visceralId: "repro-uterus-cervix", nameAr: "الأوردة والضفيرة الرحمية", nameEn: "Uterine Veins", fmaId: "FMA:18897", bilateral: true, explodeDir: [0, -0.02, 0.02] },
  bladder: { visceralId: "repro-uterus-cervix", nameAr: "المثانة البولية (علاقة تشريحية أمامية)", nameEn: "Urinary Bladder Context", dimContext: true },
};

const PROSTATE_MALE_MAP: ModelNodeDict = {
  prostate: { visceralId: "repro-prostate", nameAr: "غدة البروستات", nameEn: "Prostate Gland", fmaId: "FMA:9600", side: "midline", explodeDir: [0, -0.01, 0.07] },
  "seminal-vesicles": { visceralId: "repro-epididymis-vas", nameAr: "الحويصلتان المنويتان", nameEn: "Seminal Vesicles", fmaId: "FMA:19387", bilateral: true, explodeDir: [0, 0.02, -0.05] },
  testes: { visceralId: "repro-testes", nameAr: "الخصيتان", nameEn: "Testes", fmaId: "FMA:7211", bilateral: true, explodeDir: [0, -0.06, 0.06] },
  epididymides: { visceralId: "repro-epididymis-vas", nameAr: "البربخان (الرأس والجسم والذيل)", nameEn: "Epididymides", fmaId: "FMA:18256", bilateral: true, explodeDir: [0, -0.04, 0.06] },
  "deferent-ducts": { visceralId: "repro-epididymis-vas", nameAr: "الأسهران (القناتان الناقلتان للمني)", nameEn: "Ductus (Vas) Deferens", fmaId: "FMA:19235", bilateral: true, explodeDir: [0, 0.03, 0.05] },
  "corpora-cavernosa": { visceralId: "repro-penis-scrotum", nameAr: "الجسمان الكهفيان", nameEn: "Corpora Cavernosa", fmaId: "FMA:19618", side: "midline", explodeDir: [0, -0.03, 0.09] },
  "corpus-spongiosum": { visceralId: "repro-penis-scrotum", nameAr: "الجسم الإسفنجي", nameEn: "Corpus Spongiosum", fmaId: "FMA:19617", side: "midline", explodeDir: [0, -0.04, 0.09] },
  "glans-penis": { visceralId: "repro-penis-scrotum", nameAr: "حشفة القضيب", nameEn: "Glans Penis", fmaId: "FMA:18247", side: "midline", explodeDir: [0, -0.05, 0.11] },
  urethra: { visceralId: "repro-penis-scrotum", nameAr: "الإحليل الذكري (البروستاتي والغشائي والإسفنجي)", nameEn: "Male Urethra", fmaId: "FMA:19667", side: "midline", explodeDir: [0, -0.03, 0.08] },
  "dorsal-arteries": { visceralId: "repro-penis-scrotum", nameAr: "الشرايين الظهرية والعصب الوعائي", nameEn: "Dorsal Penile Arteries", fmaId: "FMA:20818", side: "midline", explodeDir: [0, -0.02, 0.10] },
  "dorsal-veins": { visceralId: "repro-penis-scrotum", nameAr: "الوريدان الظهريان السطحي والعميق", nameEn: "Dorsal Penile Veins", fmaId: "FMA:21354", side: "midline", explodeDir: [0, -0.02, 0.10] },
  "urinary-bladder": { visceralId: "repro-prostate", nameAr: "المثانة البولية (علاقة تشريحية)", nameEn: "Urinary Bladder Context", dimContext: true },
  rectum: { visceralId: "repro-prostate", nameAr: "المستقيم (علاقة خلفية للبروستات)", nameEn: "Rectum Context", dimContext: true },
};

// ---------------------------------------------------------------------------
// 7. INTEGUMENTARY: skin.glb (OrganUI 13-mesh 3D Skin Histology Specimen)
// ---------------------------------------------------------------------------
const SKIN_MAP: ModelNodeDict = {
  epidermis: { visceralId: "integ-epidermis", nameAr: "البشرة وطبقاتها الخمس (CLGSB)", nameEn: "Epidermis", fmaId: "FMA:70596", side: "midline", explodeDir: [0, 0.11, 0] },
  "papillary-dermis": { visceralId: "integ-dermis-papillary", nameAr: "الأدمة الحليمية والحليمات الأدمية", nameEn: "Papillary Dermis", fmaId: "FMA:67818", side: "midline", explodeDir: [0, 0.05, 0] },
  "reticular-dermis": { visceralId: "integ-dermis-reticular", nameAr: "الأدمة الشبكية (حزم الكولاجين والإيلاستين)", nameEn: "Reticular Dermis", fmaId: "FMA:67819", side: "midline", explodeDir: [0, -0.01, 0] },
  hypodermis: { visceralId: "integ-hypodermis", nameAr: "النسيج تحت الجلد (تحت الأدمة الشحمي)", nameEn: "Hypodermis (Subcutaneous Fat)", fmaId: "FMA:24728", side: "midline", explodeDir: [0, -0.09, 0] },
  "hair-shaft": { visceralId: "integ-sebaceous-hair", nameAr: "ساق الشعرة", nameEn: "Hair Shaft", fmaId: "FMA:70752", side: "midline", explodeDir: [0, 0.13, 0.04] },
  "hair-follicle": { visceralId: "integ-sebaceous-hair", nameAr: "جريب وبصيلة الشعرة", nameEn: "Hair Follicle & Bulb", fmaId: "FMA:70752", side: "midline", explodeDir: [0, 0.03, 0.05] },
  "sebaceous-gland": { visceralId: "integ-sebaceous-hair", nameAr: "الغدة الزهمية (الدهنية)", nameEn: "Sebaceous Gland", fmaId: "FMA:59153", side: "midline", explodeDir: [-0.04, 0.04, 0.06] },
  "arrector-pili": { visceralId: "integ-sebaceous-hair", nameAr: "العضلة ناصبة الشعرة (ملساء)", nameEn: "Arrector Pili Muscle", fmaId: "FMA:70757", side: "midline", explodeDir: [0.04, 0.04, 0.06] },
  "sweat-gland": { visceralId: "integ-sweat-glands", nameAr: "الغدة العرقية الناتحة الملتفة وقناتها", nameEn: "Eccrine Sweat Gland & Duct", fmaId: "FMA:59152", side: "midline", explodeDir: [0.06, 0.02, 0.06] },
  arteries: { visceralId: "integ-dermis-papillary", nameAr: "الضفائر الشريانية الأدمية وتحت الحليمية", nameEn: "Cutaneous Arterial Plexus", fmaId: "FMA:67818", side: "midline", explodeDir: [0, -0.02, 0.07] },
  veins: { visceralId: "integ-dermis-papillary", nameAr: "الضفائر الوريدية الجلدية", nameEn: "Cutaneous Venous Plexus", fmaId: "FMA:67818", side: "midline", explodeDir: [0, -0.03, 0.07] },
  nerve: { visceralId: "integ-dermis-reticular", nameAr: "الألياف العصبية الجلدية الحسية والذاتية", nameEn: "Cutaneous Nerve Fibers", fmaId: "FMA:67819", side: "midline", explodeDir: [-0.05, -0.02, 0.07] },
  "lamellar-corpuscle": { visceralId: "integ-dermis-reticular", nameAr: "جسيم باشيني المصفّح (الضغط والاهتزاز العميق)", nameEn: "Pacinian (Lamellar) Corpuscle", fmaId: "FMA:83735", side: "midline", explodeDir: [-0.06, -0.03, 0.08] },
};

const MAPS_BY_SYSTEM_MODEL: Partial<
  Record<VisceralSystemId, Partial<Record<VisceralSourceModel, ModelNodeDict>>>
> = {
  cardiovascular: {
    heart: HEART_MAP,
    vessels: VESSELS_CV_MAP,
  },
  respiratory: {
    nose: NOSE_RESP_MAP,
    larynx: LARYNX_RESP_MAP,
    lungs: LUNGS_RESP_MAP,
    muscles_diaphragm: DIAPHRAGM_RESP_MAP,
  },
  urinary: {
    kidneys: KIDNEYS_URIN_MAP,
    bladder: BLADDER_URIN_MAP,
  },
  endocrine: {
    nose: NOSE_ENDO_MAP,
    brain_endo: BRAIN_ENDO_MAP,
    thyroid: THYROID_ENDO_MAP,
    adrenals: ADRENALS_ENDO_MAP,
    pancreas: PANCREAS_ENDO_MAP,
  },
  lymphatic: {
    thymus: THYMUS_LYMPH_MAP,
    spleen: SPLEEN_LYMPH_MAP,
    lymph_node: LYMPH_NODE_MAP,
    skeleton_marrow: MARROW_LYMPH_MAP,
    vessels: VESSELS_LYMPH_MAP,
  },
  reproductive: {
    reproductive_female: REPRODUCTIVE_FEMALE_MAP,
    prostate_male: PROSTATE_MALE_MAP,
  },
  integumentary: {
    skin: SKIN_MAP,
  },
};

export function resolveVisceralMeshAnatomy(
  systemId: VisceralSystemId,
  sourceModel: VisceralSourceModel,
  rawMeshName: string,
): VisceralMeshMapping | null {
  const dict = MAPS_BY_SYSTEM_MODEL[systemId]?.[sourceModel];
  if (!dict) return null;
  if (dict[rawMeshName]) return dict[rawMeshName];
  const lower = rawMeshName.toLowerCase();
  if (dict[lower]) return dict[lower];
  return null;
}
