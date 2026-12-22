import { useEffect, useMemo, useState } from "react";
import { BookOpen, Microscope, ZoomIn, X } from "lucide-react";
import type { UniversityAtlasImage } from "../lib/anatomyAtlasImages";
import { cn } from "../lib/utils";

export type CutawaySystemKind =
  | "bone_long"
  | "bone_flat"
  | "muscle"
  | "nervous_cns"
  | "nervous_peripheral"
  | "cardiovascular"
  | "respiratory"
  | "urinary"
  | "endocrine"
  | "lymphatic"
  | "reproductive"
  | "integumentary";

export interface CutawayCalloutPart {
  id: string;
  num: number;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  group: "macro" | "micro";
}

interface AnatomyCutawayPlateProps {
  kind: CutawaySystemKind;
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleEn: string;
  bodyZone?:
    | "head"
    | "thorax"
    | "spine"
    | "upper"
    | "pelvis"
    | "lower"
    | "abdomen"
    | "systemic"
    | "skin";
  showAr: boolean;
  showTr: boolean;
  isRtl: boolean;
  lightPaper: boolean;
  translatedOverrides?: Record<string, string>;
  atlasImages?: UniversityAtlasImage[];
}

const BONE_LONG_PARTS: CutawayCalloutPart[] = [
  {
    id: "articular_cartilage",
    num: 1,
    titleAr: "الغضروف المفصلي",
    titleEn: "Articular Cartilage",
    descAr: "طبقة زجاجية ملساء تغطي نهايات العظم لتقليل الاحتكاك وامتصاص الصدمات داخل المفصل.",
    descEn: "Smooth hyaline layer covering the joint surfaces to reduce friction and absorb shock.",
    group: "macro",
  },
  {
    id: "spongy_bone",
    num: 2,
    titleAr: "العظم الإسفنجي (المسامي)",
    titleEn: "Spongy (Cancellous) Bone",
    descAr: "بنية شبكية مسامية من الترابيق تخفف وزن العظم وتحتضن نخاع العظم الأحمر لإنتاج الدم.",
    descEn: "Porous trabecular lattice inside the epiphyses that reduces weight and houses red marrow.",
    group: "macro",
  },
  {
    id: "epiphyseal_plate",
    num: 3,
    titleAr: "صفيحة النمو (الخط المشاشي)",
    titleEn: "Epiphyseal Plate / Line",
    descAr: "غضروف النمو المسؤول عن إطالة العظم في الطفولة ويتحول إلى خط عظمي عند البلوغ.",
    descEn: "Growth cartilage enabling longitudinal bone growth in youth; fuses into an epiphyseal line in adults.",
    group: "macro",
  },
  {
    id: "compact_bone",
    num: 4,
    titleAr: "العظم القشري الكثيف",
    titleEn: "Compact (Cortical) Bone",
    descAr: "الطبقة الخارجية الصلبة الكثيفة التي تمنح العظم صلابته وقدرته على تحمّل الأحمال.",
    descEn: "Dense, solid outer cortex arranged in osteons that provides strength, rigidity, and protection.",
    group: "macro",
  },
  {
    id: "medullary_marrow",
    num: 5,
    titleAr: "جوف النخاع والنقي الأصفر",
    titleEn: "Medullary Cavity & Marrow",
    descAr: "التجويف الداخلي لجسم العظم، يبطّنه سِمحاق داخلي (Endosteum) ويحوي النخاع الشحمي وخلايا الدم.",
    descEn: "Central hollow shaft lined by endosteum containing adipose yellow marrow and hematopoietic reserves.",
    group: "macro",
  },
  {
    id: "periosteum",
    num: 6,
    titleAr: "السِّمحاق الخارجي",
    titleEn: "Periosteum",
    descAr: "غشاء ليفي متين غني بالأعصاب والأوعية يغلّف العظم ويسهم في التئام الكسور ومغرز الأوتار.",
    descEn: "Tough fibrous outer membrane rich in vessels and sensory nerves; essential for fracture repair.",
    group: "macro",
  },
  {
    id: "nutrient_vessels",
    num: 7,
    titleAr: "الثقب المغذي والأوعية الدموية",
    titleEn: "Nutrient Foramen & Vessels",
    descAr: "ممر مائل تدخل عبره الشرايين والأوردة المغذية لإمداد النخاع والعظم القشري بالأكسجين.",
    descEn: "Oblique channel transmitting the nutrient artery and vein to nourish marrow and cortical bone.",
    group: "macro",
  },
  {
    id: "osteon_canal",
    num: 8,
    titleAr: "وحدة العظمون وقناة هافرس",
    titleEn: "Osteon & Central (Haversian) Canal",
    descAr: "الوحدة البنائية للعظم الكثيف؛ قناة مركزية تحوي شرياناً ووريداً وعصباً وتتصل بقنوات فولكمان.",
    descEn: "Basic unit of compact bone; central canal carries blood vessels and nerves, linked via Volkmann canals.",
    group: "micro",
  },
  {
    id: "lamellae_lacunae",
    num: 9,
    titleAr: "الصفائح والجوبات والقنيات",
    titleEn: "Lamellae, Lacunae & Canaliculi",
    descAr: "حلقات متحدة المركز تحوي جوبات تسكنها الخلايا العظمية، وتصلها قنيات دقيقة لتبادل الغذاء.",
    descEn: "Concentric calcified rings with lacunae housing osteocytes connected by microscopic canaliculi.",
    group: "micro",
  },
];

const BONE_FLAT_PARTS: CutawayCalloutPart[] = [
  {
    id: "outer_table",
    num: 1,
    titleAr: "الصفيحة القشرية الخارجية",
    titleEn: "Outer Compact Table",
    descAr: "طبقة عظم كثيف ملساء تشكّل الدرع الخارجي الحامي وتنتظم في وحدات عظمية متراصة.",
    descEn: "Smooth outer shell of dense cortical bone providing primary impact and tensile resistance.",
    group: "macro",
  },
  {
    id: "diploe_spongy",
    num: 2,
    titleAr: "الطبقة الإسفنجية الوسطى (Diploë)",
    titleEn: "Spongy Diploë & Trabeculae",
    descAr: "شبكة عظمية مسامية بين الصفيحتين تمتص الصدمات وتخفف الوزن دون فقدان الصلابة.",
    descEn: "Honeycomb trabecular core sandwiched between cortical tables to absorb force while staying light.",
    group: "macro",
  },
  {
    id: "red_marrow",
    num: 3,
    titleAr: "نخاع العظم الأحمر",
    titleEn: "Red Bone Marrow",
    descAr: "نسيج مكون للدم يملأ فراغات الترابيق الإسفنجية وينتج الكريات الحمراء والبيضاء والصفائح.",
    descEn: "Hematopoietic tissue filling trabecular spaces; active site of lifelong blood cell production.",
    group: "macro",
  },
  {
    id: "inner_table",
    num: 4,
    titleAr: "الصفيحة القشرية الداخلية",
    titleEn: "Inner Compact Table",
    descAr: "جدار عظمي داخلي رقيق ومقوّس يحاذي الأحشاء أو السحايا ويحميها ميكانيكياً.",
    descEn: "Thin, contoured internal cortical wall shielding adjacent viscera or cranial meninges.",
    group: "macro",
  },
  {
    id: "periosteum_vessels",
    num: 5,
    titleAr: "السمحاق والأوعية المخرقة",
    titleEn: "Periosteum & Nutrient Vessels",
    descAr: "غشاء حيوي يكسو السطح وتخترقه أوعية دموية دقيقة لتغذية النخاع والخلايا العظمية.",
    descEn: "Vascular fibrous sheath sending penetrating capillaries into the cortical tables and diploë.",
    group: "macro",
  },
  {
    id: "osteon_micro",
    num: 6,
    titleAr: "العظمون وقناة هافرس",
    titleEn: "Osteon (Haversian System)",
    descAr: "الوحدة المجهرية المكونة للصفيحتين الخارجيتين؛ قناة مركزية محاطة بصفائح وجوبات وقنيات.",
    descEn: "Microscopic cylinder of concentric lamellae around a neurovascular Haversian canal.",
    group: "micro",
  },
];

const MUSCLE_PARTS: CutawayCalloutPart[] = [
  {
    id: "tendon_bone",
    num: 1,
    titleAr: "الوتر والارتكاز السمحاقي",
    titleEn: "Tendon & Bone Attachment",
    descAr: "حزم كولاجين متوازية متينة تنقل قوة الانقباض العضلي مباشرة إلى سمحاق العظم لتحريك المفصل.",
    descEn: "Dense regular collagen cords transmitting contractile force cleanly into bone periosteum.",
    group: "macro",
  },
  {
    id: "epimysium",
    num: 2,
    titleAr: "غمد العضلة الخارجي (Epimysium)",
    titleEn: "Epimysium",
    descAr: "غلاف ضام كثيف يحيط بالبطن العضلي كاملاً ويفصل العضلة عن العضلات المجاورة.",
    descEn: "Dense connective fascia enveloping the entire muscle belly and allowing smooth gliding.",
    group: "macro",
  },
  {
    id: "fascicle_perimysium",
    num: 3,
    titleAr: "الحزمة العضلية وغمدها (Perimysium)",
    titleEn: "Muscle Fascicle & Perimysium",
    descAr: "حزمة من عشرات الألياف العضلية يحيط بها غمد يعبره الشريان والوريد والعصب الحركي.",
    descEn: "Bundle of muscle fibers wrapped by perimysium carrying intramuscular arteries, veins, and nerves.",
    group: "macro",
  },
  {
    id: "muscle_fiber",
    num: 4,
    titleAr: "الليفة العضلية وغمدها (Endomysium)",
    titleEn: "Muscle Fiber & Endomysium",
    descAr: "خلية عضلية أسطوانية متعددة النوى مغلّفة بغشاء ساركوليما وشبكة إندوبلازمية لخزن الكالسيوم.",
    descEn: "Multinucleated myocyte wrapped in sarcolemma and endomysium with calcium-storing SR tubules.",
    group: "macro",
  },
  {
    id: "myofibril",
    num: 5,
    titleAr: "اللييف العضلي المخطط",
    titleEn: "Striated Myofibril",
    descAr: "حزم بروتينية طولية متكررة تمنح العضلة الهيكلية مظهرها المخطط وتولّد التوتر الميكانيكي.",
    descEn: "Rod-like intracellular contractile organelles packed with repeating sarcomere units.",
    group: "macro",
  },
  {
    id: "sarcomere_actin_myosin",
    num: 6,
    titleAr: "القسيم العضلي (Sarcomere): أكتين وميوسين",
    titleEn: "Sarcomere (Actin & Myosin)",
    descAr: "الوحدة الوظيفية للانقباض بين قرصي Z؛ تنزلق خيوط الأكتين الدقيقة فوق خيوط الميوسين السميكة.",
    descEn: "Functional unit between Z-discs where thin actin filaments slide past thick myosin heads via ATP.",
    group: "micro",
  },
  {
    id: "neuromuscular_junction",
    num: 7,
    titleAr: "الوصل العصبي العضلي (NMJ)",
    titleEn: "Neuromuscular Junction",
    descAr: "نقطة التقاء العصبون الحركي بالليفة؛ يحرر الأسيتيل كولين لإطلاق شرارة الانقباض فوراً.",
    descEn: "Synapse where alpha motor axon releases ACh across the cleft to trigger sarcolemmal depolarization.",
    group: "micro",
  },
];

const NERVOUS_CNS_PARTS: CutawayCalloutPart[] = [
  {
    id: "meninges_dura",
    num: 1,
    titleAr: "الأم الجافية والعنكبوتية والحنون",
    titleEn: "Meninges (Dura · Arachnoid · Pia)",
    descAr: "ثلاث طبقات واقية تحيط بالدماغ والحبل الشوكي، مع السائل الدماغي الشوكي في الحيز تحت العنكبوتية.",
    descEn: "Triple protective sheath enclosing brain and spinal cord with shock-absorbing CSF circulation.",
    group: "macro",
  },
  {
    id: "gray_matter",
    num: 2,
    titleAr: "المادة الرمادية (أجسام العصبونات)",
    titleEn: "Gray Matter (Soma & Synapses)",
    descAr: "القشرة الخارجية للدماغ أو القرون الداخلية للحبل الشوكي حيث تتركز أجسام الخلايا والمشابك.",
    descEn: "Outer cerebral cortex or central butterfly spinal horns housing neuronal cell bodies and processing.",
    group: "macro",
  },
  {
    id: "white_matter",
    num: 3,
    titleAr: "المادة البيضاء (المسالك الميالينية)",
    titleEn: "White Matter (Myelinated Tracts)",
    descAr: "حزم محاور عصبية مغطاة بالميالين تنقل الإشارات بسرعة عالية بين مراكز الدماغ والحبل الشوكي.",
    descEn: "High-speed myelinated axon bundles forming ascending sensory and descending motor tracts.",
    group: "macro",
  },
  {
    id: "csf_ventricles",
    num: 4,
    titleAr: "السائل الدماغي الشوكي والأوعية",
    titleEn: "CSF Space & Cerebral Vessels",
    descAr: "سائل صافٍ يطفو فيه النسيج العصبي ويحميه مع شبكة شريانية دقيقة عالية التروية.",
    descEn: "Clear buoyant fluid protecting neural tissue alongside dense nutrient pial and parenchymal vessels.",
    group: "macro",
  },
  {
    id: "neuron_soma_dendrites",
    num: 5,
    titleAr: "جسم العصبون والتغصنات",
    titleEn: "Neuron Soma & Dendrites",
    descAr: "التغصنات تستقبل الإشارات القادمة وتدمجها في جسم الخلية وتُطلق جهد الفعل عند هضبة المحور.",
    descEn: "Branched dendrites receive synaptic inputs integrated in the soma to fire action potentials.",
    group: "micro",
  },
  {
    id: "myelin_synapse",
    num: 6,
    titleAr: "غمد الميالين وعقد رانفييه والمشبك",
    titleEn: "Myelin Sheath, Nodes & Synapse",
    descAr: "عازل دهني يسرّع قفز السيال العصبي عبر عقد رانفييه ليصل للنهاية المشبكية ويحرر النواقل.",
    descEn: "Insulating myelin enables saltatory conduction across nodes of Ranvier to the synaptic bouton.",
    group: "micro",
  },
];

const NERVOUS_PERIPHERAL_PARTS: CutawayCalloutPart[] = [
  {
    id: "epineurium",
    num: 1,
    titleAr: "غلاف العصب الخارجي (Epineurium)",
    titleEn: "Epineurium",
    descAr: "غمد ليفي متين يجمع الحزم العصبية معاً ويحمي الجذع العصبي من الشد والانضغاط.",
    descEn: "Tough outer fibrous sheath binding nerve fascicles together and shielding against stretch.",
    group: "macro",
  },
  {
    id: "vasa_nervorum",
    num: 2,
    titleAr: "أوعية العصب المغذية (Vasa Nervorum)",
    titleEn: "Vasa Nervorum",
    descAr: "شرايين وأوردة مجهرية تسير داخل الغمد لإمداد المحاور وخلايا شوان بالأكسجين والطاقة.",
    descEn: "Microvascular network running within connective sheaths to sustain axons and Schwann cells.",
    group: "macro",
  },
  {
    id: "fascicle_perineurium",
    num: 3,
    titleAr: "الحزمة العصبية والغلاف الحزمي (Perineurium)",
    titleEn: "Nerve Fascicle & Perineurium",
    descAr: "غلاف حاجزي دقيق يضم مجموعة محاور مترابطة ويحافظ على البيئة الأيونية الداخلية للعصب.",
    descEn: "Barrier-forming sleeve enclosing fascicles and maintaining the blood-nerve ionic barrier.",
    group: "macro",
  },
  {
    id: "axon_endoneurium",
    num: 4,
    titleAr: "المحور العصبي والغمد الداخلي (Endoneurium)",
    titleEn: "Axon & Endoneurium",
    descAr: "طبقة رقيقة تحيط بكل محور عصبي مفرد داخل الحزمة لنقل الإشارة الحسية أو الحركية بدقة.",
    descEn: "Delicate connective tube cradling each individual sensory or motor axon inside a fascicle.",
    group: "macro",
  },
  {
    id: "schwann_myelin",
    num: 5,
    titleAr: "خلية شوان وغمد الميالين",
    titleEn: "Schwann Cell & Myelin Sheath",
    descAr: "تلتف خلية شوان حول المحور لتكوين طبقات الميالين العازلة وتسريع النقل العصبي الطرفي.",
    descEn: "Schwann cell wraps spirally around peripheral axons to form insulating myelin segments.",
    group: "micro",
  },
  {
    id: "node_ranvier",
    num: 6,
    titleAr: "عقدة رانفييه والنقل القفزي",
    titleEn: "Node of Ranvier (Saltatory Conduction)",
    descAr: "فجوة مكشوفة غنية بقنوات الصوديوم تقفز عبرها النبضة بسرعة تصل إلى 120 م/ث.",
    descEn: "Unmyelinated gap packed with voltage-gated Na+ channels where impulses leap at high speed.",
    group: "micro",
  },
];

const CARDIOVASCULAR_PARTS: CutawayCalloutPart[] = [
  {
    id: "cv_pericardium",
    num: 1,
    titleAr: "التامور الليفي والمصلي (Pericardium)",
    titleEn: "Fibrous & Serous Pericardium",
    descAr: "كيس ثنائي الطبقات يحمي القلب، يمنع تمدده المفرط، ويقلل الاحتكاك أثناء الانقباض عبر السائل التاموري.",
    descEn: "Double-layered fibroserous sac anchoring the heart and providing frictionless lubrication via serous fluid.",
    group: "macro",
  },
  {
    id: "cv_endocardium_valves",
    num: 2,
    titleAr: "الشغاف والصمامات الأربع والأوتار الحبلية",
    titleEn: "Endocardium, Valves & Chordae Tendineae",
    descAr: "بطانة غشائية ملساء تمنع التخثر وتشكّل وريقات الصمامات (ثلاثي الشرف والتاجي والأبهري والرئوي).",
    descEn: "Simple squamous endothelium lining chambers and forming avascular leaflets anchored by papillary muscles.",
    group: "macro",
  },
  {
    id: "cv_tunica_intima_media",
    num: 3,
    titleAr: "طبقات الوعاء الدموي (البطانة والوسطى والبرانية)",
    titleEn: "Vascular Tunics (Intima, Media, Adventitia)",
    descAr: "تتميز الشرايين بطبقة وسطى عضلية مرنة سميكة لضبط المقاومة الوعائية، بينما تحوي الأوردة صمامات أحادية الاتجاه.",
    descEn: "Arteries carry thick smooth muscle/elastic media for Windkessel recoil; veins rely on thin walls and venous valves.",
    group: "macro",
  },
  {
    id: "cv_myocardium",
    num: 4,
    titleAr: "عضلة القلب والأقراص المقحمة",
    titleEn: "Myocardium & Intercalated Discs",
    descAr: "خلايا عضلية قلبية متفرعة أحادية النواة مرتبطة بالديسموسومات والوصلات الفجوية لتعمل كملتحم وظيفي واحد.",
    descEn: "Branched striated cardiomyocytes coupled via desmosomes and gap junctions (connexin-43) for synchronized systole.",
    group: "micro",
  },
  {
    id: "cv_conduction_purkinje",
    num: 5,
    titleAr: "جهاز التوصيل الكهربائي (SA · AV · ألياف بركنجي)",
    titleEn: "Cardiac Conduction System & Purkinje Fibers",
    descAr: "ألياف قلبية متخصصة غنية بالغليكوجين تنقل النبضة من العقدة SA إلى AV وحزمة هيس وألياف بركنجي بسرعة 4 م/ث.",
    descEn: "Specialized glycogen-rich subendocardial cardiomyocytes propagating depolarization rapidly across the ventricles.",
    group: "micro",
  },
  {
    id: "cv_coronary_micro",
    num: 6,
    titleAr: "الدوران التاجي والشعيرات المستمرة",
    titleEn: "Coronary Microvasculature & Capillary Beds",
    descAr: "شرايين نهاية وظيفية تمتلئ في الانبساط لتغذية عضلة القلب الغنية بالميتوكوندريا عبر شبكة شعيرات كثيفة.",
    descEn: "Diastolic-perfused end-arterial network supplying dense myocardial capillaries (one capillary per myofiber).",
    group: "micro",
  },
];

const RESPIRATORY_PARTS: CutawayCalloutPart[] = [
  {
    id: "resp_conducting_epithelium",
    num: 1,
    titleAr: "الظهارة التنفسية المهدبة والخلايا الكأسية",
    titleEn: "Pseudostratified Ciliated Columnar Epithelium",
    descAr: "بطانة الرغامى والقصبات المسؤولة عن المصعد المخاطي الهدبي (Mucociliary escalator) لتنقية الهواء وتدفئته وترطيبه.",
    descEn: "Goblet cell mucus traps particulates while synchronized cilia sweep secretions cephalad toward the pharynx.",
    group: "micro",
  },
  {
    id: "resp_hyaline_rings",
    num: 2,
    titleAr: "الغضروف الزجاجي C-shaped وعضلة الرغامى",
    titleEn: "Hyaline Cartilage Rings & Trachealis Muscle",
    descAr: "حلقات غضروفية غير مكتملة من الخلف تحفظ مجرى الهواء مفتوحاً أثناء الشهيق وتسمح بتوسع المريء خلفها.",
    descEn: "Incomplete C-shaped hyaline rings prevent airway collapse while posterior trachealis smooth muscle permits esophageal bolus passage.",
    group: "macro",
  },
  {
    id: "resp_carina_bronchi",
    num: 3,
    titleAr: "المهماز (Carina) وتفرع القصبات",
    titleEn: "Carina & Bronchial Tree Asymmetry",
    descAr: "القصبة اليمنى أعرض وأقصر وأكثر عمودية من اليسرى، لذا تستقر فيها معظم الأجسام الغريبة المستنشقة.",
    descEn: "Right main bronchus is wider, shorter, and more vertical—the classic anatomical path for aspirated objects.",
    group: "macro",
  },
  {
    id: "resp_pleura_diaphragm",
    num: 4,
    titleAr: "غشاء الجنب والحجاب الحاجز (C3–C5)",
    titleEn: "Pleural Sacs & Respiratory Diaphragm",
    descAr: "الضغط السلبي داخل جوف الجنب يحافظ على انبساط الرئتين، ويهبط الحجاب الحاجز بالتنبه من العصب الحجابي عند الشهيق.",
    descEn: "Negative intrapleural pressure keeps alveoli inflated while phrenic-driven diaphragmatic contraction creates inspiratory vacuum.",
    group: "macro",
  },
  {
    id: "resp_club_bronchiole",
    num: 5,
    titleAr: "القصيبات الانتهائية وخلايا كلوب (Clara)",
    titleEn: "Terminal Bronchioles & Club (Clara) Cells",
    descAr: "تخلو من الغضروف وتعتمد على العضلات الملساء وجر الجدار؛ تفرز خلايا كلوب بروتينات واقية وتعمل كخلايا جذعية.",
    descEn: "Cartilage-free conducting bronchioles lined by non-ciliated cuboidal Club cells detoxifying inhaled xenobiotics.",
    group: "micro",
  },
  {
    id: "resp_alveolar_barrier",
    num: 6,
    titleAr: "الخلايا السنخية I و II والحاجز الهوائي الدموي",
    titleEn: "Type I/II Pneumocytes & Blood–Air Barrier",
    descAr: "خلايا النمط I الحرشفية لتبادل الغازات (0.5 ميكرون)، وخلايا النمط II لإفراز السورفاكتانت لمنع انخماص الأسناخ.",
    descEn: "Squamous Type I cells permit rapid O2/CO2 diffusion; cuboidal Type II cells secrete DPPC surfactant lowering surface tension.",
    group: "micro",
  },
];

const URINARY_PARTS: CutawayCalloutPart[] = [
  {
    id: "urin_capsule_cortex",
    num: 1,
    titleAr: "المحفظة الليفية والقشرة الكلوية",
    titleEn: "Renal Capsule & Cortex",
    descAr: "تحيط المحفظة المتينة بالكلية، وتحتوي القشرة على جميع الكبيبات والأنابيب الملتوية القريبة والبعيدة.",
    descEn: "Fibrous capsule encloses outer cortex housing 100% of renal corpuscles and convoluted tubules.",
    group: "macro",
  },
  {
    id: "urin_medulla_pyramids",
    num: 2,
    titleAr: "الأهرامات اللبية والحليمة الكلوية",
    titleEn: "Medullary Pyramids & Renal Papilla",
    descAr: "أهرامات مخططة تحتوي على عروات هنلي والقنوات الجامعة والأوعية المستقيمة (Vasa recta) لتركيز البول.",
    descEn: "Striated conical pyramids concentrating filtrate via countercurrent multiplier (loops of Henle and collecting ducts).",
    group: "macro",
  },
  {
    id: "urin_calyces_pelvis",
    num: 3,
    titleAr: "الكؤوس الصغرى والكبرى والحويضة",
    titleEn: "Minor/Major Calyces & Renal Pelvis",
    descAr: "مبطنة بظهارة انتقالية (Urothelium) تتمدد وتجمع البول من الحليمات لتوصيله إلى الحالب بالحركات الدودية.",
    descEn: "Urothelium-lined funnel system collecting urine from papillary ducts and propelling it via peristalsis into the ureter.",
    group: "macro",
  },
  {
    id: "urin_filtration_barrier",
    num: 4,
    titleAr: "حاجز الترشيح الكبيبي والخلايا القدمية",
    titleEn: "Glomerular Filtration Barrier & Podocytes",
    descAr: "ثلاثي الطبقات: بطانة مثقبة + غشاء قاعدي سالب الشحنة + شقوق ترشيح بين الزوائد القدمية للـ Podocytes لمنع مرور الألبومين.",
    descEn: "Fenestrated endothelium, negatively charged GBM, and podocyte slit diaphragms retaining plasma albumin.",
    group: "micro",
  },
  {
    id: "urin_pct_henle_dct",
    num: 5,
    titleAr: "النفرون: الأنبوب القريب وعروة هنلي والبعيد",
    titleEn: "PCT, Loop of Henle & DCT",
    descAr: "الأنبوب القريب يعيد امتصاص ~65% من الماء والصوديوم و100% من الغلوكوز؛ والفرع الصاعد الثخين يضخ Na+/K+/2Cl− دون نفاذية للماء.",
    descEn: "PCT microvilli reabsorb ~65% filtrate; thick ascending limb NKCC2 creates medullary hypertonicity.",
    group: "micro",
  },
  {
    id: "urin_jga_macula",
    num: 6,
    titleAr: "الجهاز المجاور للكبيبة (JGA) واللطخة الكثيفة",
    titleEn: "Juxtaglomerular Apparatus & Macula Densa",
    descAr: "يستشعر تركيز NaCl عبر اللطخة الكثيفة وتفرز الخلايا المحببة إنزيم الرينين (Renin) لضبط ضغط الدم ومعدل الترشيح GFR.",
    descEn: "Tubuloglomerular feedback sensor: macula densa detects distal NaCl and triggers JG renin release.",
    group: "micro",
  },
];

const ENDOCRINE_PARTS: CutawayCalloutPart[] = [
  {
    id: "endo_portal_axis",
    num: 1,
    titleAr: "المحور الوطائي–النخامي والأوعية البابية",
    titleEn: "Hypothalamic–Hypophyseal Portal System",
    descAr: "ينقل الهرمونات المطلقة والمثبطة مباشرة من الوطاء إلى الفص الأمامي، بينما تنحدر المحاور العصبية (ADH/Oxytocin) للفص الخلفي.",
    descEn: "Vascular portal loop controls anterior pituitary acidophils/basophils; neural tract feeds posterior neurohypophysis.",
    group: "macro",
  },
  {
    id: "endo_thyroid_follicle",
    num: 2,
    titleAr: "الجريب الدرقي والغرواني وخلايا C المجاورة",
    titleEn: "Thyroid Colloid Follicles & C-Cells",
    descAr: "خلايا ظهارية مكعبة تصنّع T3/T4 في الغرواني، بينما تفرز الخلايا الجنيبية (C-cells) هرمون الكالسيتونين الخافض للكالسيوم.",
    descEn: "Follicular epithelium iodinates thyroglobulin inside lumen; parafollicular C-cells secrete calcitonin.",
    group: "micro",
  },
  {
    id: "endo_parathyroid_chief",
    num: 3,
    titleAr: "الخلايا الرئيسية (Chief) لجارات الدرقية",
    titleEn: "Parathyroid Chief & Oxyphil Cells",
    descAr: "تستشعر انخفاض الكالسيوم عبر CaSR وتفرز PTH لرفع امتصاصه الكلوي والعظمي وتنشيط فيتامين D.",
    descEn: "Chief cells sense ionized Ca2+ and secrete PTH, stimulating bone resorption and renal 1-alpha-hydroxylase.",
    group: "micro",
  },
  {
    id: "endo_adrenal_gfr",
    num: 4,
    titleAr: "قشرة الكظر ثلاثية الطبقات (GFR)",
    titleEn: "Adrenal Cortex Zones (G-F-R)",
    descAr: "الكبيبية (ألدوستيرون)، الحزمية الفسيحة (كورتيزول)، والشبكية (أندروجينات DHEA) ذات الخلايا الغنية بالقطيرات الشحمية.",
    descEn: "Zona glomerulosa (mineralocorticoids), fasciculata (glucocorticoids), and reticularis (androgens).",
    group: "micro",
  },
  {
    id: "endo_adrenal_medulla",
    num: 5,
    titleAr: "لب الكظر والخلايا الكرومافينية",
    titleEn: "Adrenal Medulla & Chromaffin Cells",
    descAr: "عقدة ودية متحورة تستقبل أليافاً كولينية قبل عقدية مباشرة وتفرز 80% أدرينالين و20% نورأدرينالين في الدم.",
    descEn: "Modified postganglionic sympathetic neuroendocrine cells secreting epinephrine and norepinephrine directly into circulation.",
    group: "macro",
  },
  {
    id: "endo_islets_langerhans",
    num: 6,
    titleAr: "جزر لانغرهانس البنكرياسية (α · β · δ)",
    titleEn: "Pancreatic Islets (Alpha, Beta & Delta Cells)",
    descAr: "خلايا بيتا المركزية (~70% أنسولين) وألفا المحيطية (~20% غلوكاغون) ودلتا (سوماتوستاتين) محاطة بشعيرات مثقبة.",
    descEn: "Fenestrated endocrine clusters coordinating glycemia via beta-cell insulin, alpha-cell glucagon, and delta-cell somatostatin.",
    group: "micro",
  },
];

const LYMPHATIC_PARTS: CutawayCalloutPart[] = [
  {
    id: "lymph_thymus_hassall",
    num: 1,
    titleAr: "قشرة ولب التيموس وجسيمات هاسال",
    titleEn: "Thymic Cortex, Medulla & Hassall Corpuscles",
    descAr: "في القشرة يحدث الانتقاء الإيجابي للخلايا التائية (T-cells)، وفي اللب الانتقاء السلبي لمنع أمراض المناعة الذاتية.",
    descEn: "Blood–thymus barrier shields cortical T-cell maturation; medullary epithelial Hassall corpuscles guide central tolerance.",
    group: "micro",
  },
  {
    id: "lymph_node_cortex_germinal",
    num: 2,
    titleAr: "قشرة العقدة اللمفاوية والمراكز المنتشة",
    titleEn: "Lymph Node Follicles & Germinal Centers",
    descAr: "جريبات لمفاوية غنية بالخلايا البائية (B-cells) تتضخم مراكزها المنتشة عند التعرض لمستضد لإنتاج الأجسام المضادة.",
    descEn: "Outer B-cell lymphoid follicles develop active germinal centers during somatic hypermutation and class switching.",
    group: "micro",
  },
  {
    id: "lymph_paracortex_hev",
    num: 3,
    titleAr: "المنطقة جنب القشرية والأوردة عالية البطانة (HEV)",
    titleEn: "Paracortex (T-Zone) & High Endothelial Venules",
    descAr: "تستقر الخلايا التائية في المنطقة جنب القشرية وتستقبل الخلايا اللمفاوية الساذجة القادمة من الدم عبر HEV المكعبة.",
    descEn: "T-cell dependent zone traversed by cuboidal HEVs enabling L-selectin mediated lymphocyte homing from bloodstream.",
    group: "micro",
  },
  {
    id: "lymph_spleen_pulps",
    num: 4,
    titleAr: "اللب الأبيض (PALS) واللب الأحمر الطحالي",
    titleEn: "Splenic White Pulp (PALS) & Red Pulp Cords",
    descAr: "اللب الأبيض يطلق الاستجابة المناعية ضد مستضدات الدم، بينما ترشح حبال بيلروث باللب الأحمر الكريات الحمراء الهرمة.",
    descEn: "Periarteriolar lymphoid sheaths mount adaptive blood immunity while Billroth cords screen aging erythrocytes.",
    group: "macro",
  },
  {
    id: "lymph_valves_chyle",
    num: 5,
    titleAr: "الصمامات اللمفاوية والقناة الصدرية والكيلوس",
    titleEn: "Lymphatic Valves, Cisterna Chyli & Thoracic Duct",
    descAr: "تُدفع اللمفا بالكيلوس الدهني والألياف العضلية الملساء وصمامات الهلال الأحادية لتصب في الزاوية الوريدية اليسرى.",
    descEn: "Valved lymphatic vessels transport lipid-rich chyle from cisterna chyli into the left subclavian-internal jugular junction.",
    group: "macro",
  },
  {
    id: "lymph_malt_m_cells",
    num: 6,
    titleAr: "لطخات باير والخلايا M المخاطية (IgA)",
    titleEn: "Peyer's Patches, M-Cells & Mucosal IgA",
    descAr: "خلايا M المتخصصة تنقل المستضدات من لمعة اللفائفي إلى الخلايا المتغصنة لإنتاج الغلوبيولين المناعي الإفرازي IgA.",
    descEn: "Microfold (M) cells sample luminal gut antigens for underlying MALT lymphoid domes driving secretory IgA defense.",
    group: "micro",
  },
];

const REPRODUCTIVE_PARTS: CutawayCalloutPart[] = [
  {
    id: "repro_seminiferous_sertoli",
    num: 1,
    titleAr: "الأنابيب المنوية وخلايا سيرتولي والحاجز الدموي الخصوي",
    titleEn: "Seminiferous Tubules & Sertoli Cells",
    descAr: "خلايا سيرتولي الداعمة تغذي النطاف النامية وتفرز بروتين ABP وهرمون AMH وتشكّل حاجزاً مناعياً محكماً.",
    descEn: "Sertoli tight junctions build the blood–testis barrier, nourish spermatogenesis, and secrete inhibin B and ABP.",
    group: "micro",
  },
  {
    id: "repro_leydig_cells",
    num: 2,
    titleAr: "خلايا لايديغ الخلالية (تستوستيرون)",
    titleEn: "Interstitial Leydig Cells",
    descAr: "عناقيد خلوية يوزينية بين الأنابيب المنوية تُنبه بهرمون LH لإفراز التستوستيرون المنشط لتكون النطاف.",
    descEn: "LH-responsive eosinophilic interstitial endocrine cells producing intratesticular and systemic testosterone.",
    group: "micro",
  },
  {
    id: "repro_prostate_epididymis",
    num: 3,
    titleAr: "البربخ وغدة البروستات والحويصلات المنوية",
    titleEn: "Epididymis, Seminal Vesicles & Prostate",
    descAr: "تُنضج البربخ حركة النطاف، وتفرز الحويصلات الفركتوز القلوي (~65%) والبروستات إنزيم PSA لتمييع السائل المنوي.",
    descEn: "Epididymal stereocilia mature sperm; seminal vesicles provide fructose/alkalinity while prostate secretes PSA.",
    group: "macro",
  },
  {
    id: "repro_ovarian_follicles",
    num: 4,
    titleAr: "تطور الجريبات المبيضية والجسم الأصفر",
    titleEn: "Ovarian Folliculogenesis & Corpus Luteum",
    descAr: "تفرز الخلايا القرابية (Theca) الأندروجينات وتحولها الخلايا الحبيبية (Granulosa) إلى إستراديول ثم يتكون الجسم الأصفر للبروجستيرون.",
    descEn: "Two-cell, two-gonadotropin steroidogenesis transitions into progesterone-secreting corpus luteum post-ovulation.",
    group: "micro",
  },
  {
    id: "repro_uterus_endometrium",
    num: 5,
    titleAr: "بطانة الرحم (الوظيفية والقاعدية) وعضل الرحم",
    titleEn: "Endometrium (Functionalis/Basalis) & Myometrium",
    descAr: "الطبقة الوظيفية تتجدد شهرياً عبر الشرايين اللولبية استجابةً للإستروجين والبروجستيرون فوق ثلاث طبقات عضلية ملساء.",
    descEn: "Hormone-sensitive stratum functionalis sheds cyclically while stratum basalis regenerates glands above thick myometrium.",
    group: "macro",
  },
  {
    id: "repro_fallopian_cervix",
    num: 6,
    titleAr: "الأمبولة المهدبة ومنطقة التحول العنقية",
    titleEn: "Ampulla Fertilization Site & Cervical TZ",
    descAr: "يلتقي المشيجان غالباً في أمبولة قناة فالوب، بينما تشكل منطقة التحول العنقية البؤرة الأهم لاختبار مسحة عنق الرحم.",
    descEn: "Ciliated oviduct ampulla hosts fertilization; cervical squamocolumnar transformation zone is monitored clinically via Pap smear.",
    group: "macro",
  },
];

const INTEGUMENTARY_PARTS: CutawayCalloutPart[] = [
  {
    id: "integ_5_strata",
    num: 1,
    titleAr: "طبقات البشرة الخمس (CLGSB)",
    titleEn: "Five Epidermal Strata (Corneum to Basale)",
    descAr: "من القاعدية المولدة للخلايا ثم الشائكة والحبيبية والشفافة (في الراحتين والأخمصين) حتى القرنية العازلة للماء.",
    descEn: "Mitotic stratum basale keratinocytes differentiate upward through spinosum, granulosum, lucidum, and waterproof corneum.",
    group: "micro",
  },
  {
    id: "integ_melanocyte_langerhans",
    num: 2,
    titleAr: "الخلايا الصباغية وخلايا لانغرهانس المناعية",
    titleEn: "Melanocytes & Langerhans Dendritic Cells",
    descAr: "تصنع الخلايا الصباغية الميلانين لحماية DNA من الأشعة فوق البنفسجية، بينما تلتقط لانغرهانس المستضدات الميكروبية.",
    descEn: "Basal melanocytes transfer protective melanosomes to ~36 keratinocytes; spinosum Langerhans cells guard cutaneous immunity.",
    group: "micro",
  },
  {
    id: "integ_papillary_meissner",
    num: 3,
    titleAr: "الأدمة الحليمية ومستقبلات مايسنر وميركل",
    titleEn: "Papillary Dermis, Meissner & Merkel Receptors",
    descAr: "حليمات نسيجية رخوة تشبك البشرة بالأدمة وتحتضن جسيمات مايسنر للاهتزاز الخفيف وأقراص ميركل للمس الدقيق.",
    descEn: "Loose areolar dermal papillae interlock with epidermal rete ridges and house light-touch Meissner corpuscles.",
    group: "micro",
  },
  {
    id: "integ_reticular_pacinian",
    num: 4,
    titleAr: "الأدمة الشبكية وجسيمات باشيني وروفيني",
    titleEn: "Reticular Dermis, Pacinian & Ruffini Corpuscles",
    descAr: "نسيج ضام كثيف غير منتظم (كولاجين I وإيلاستين) يحدد خطوط لانغر الجراحية ويضم باشيني العميقة للاهتزاز السريع.",
    descEn: "Dense irregular collagen/elastin network defines Langer cleavage lines and embeds deep onion-lamellated Pacinian corpuscles.",
    group: "macro",
  },
  {
    id: "integ_glands_follicle",
    num: 5,
    titleAr: "جريب الشعر وناصبة الشعر والغدد العرقية والزهمية",
    titleEn: "Hair Follicle, Sebaceous & Eccrine Glands",
    descAr: "الغدد الناتحة تفرز عرقاً مائياً لتبريد الجسم، بينما تفرز الزهمية زيتاً دهنياً في جريب الشعر بدفع من عضلة ناصبة الشعر.",
    descEn: "Merocrine eccrine coils cool via evaporation; holocrine sebaceous glands lubricate hair shafts and epidermal barrier.",
    group: "macro",
  },
  {
    id: "integ_hypodermis_nails",
    num: 6,
    titleAr: "تحت الأدمة الشحمي ومطرس الظفر",
    titleEn: "Subcutaneous Hypodermis & Nail Matrix",
    descAr: "يوفر الشحم تحت الجلدي عزلاً حرارياً ومخزناً للطاقة وتمر فيه الأوعية الكبرى، بينما تنمو الصفيحة الظفرية من المطرس.",
    descEn: "Adipose superficial fascia cushions mechanics and insulates thermoregulation; nail matrix keratinizes hard distal nail plates.",
    group: "macro",
  },
];

export function getCutawayPartsForKind(kind: CutawaySystemKind): CutawayCalloutPart[] {
  switch (kind) {
    case "bone_long":
      return BONE_LONG_PARTS;
    case "bone_flat":
      return BONE_FLAT_PARTS;
    case "muscle":
      return MUSCLE_PARTS;
    case "nervous_cns":
      return NERVOUS_CNS_PARTS;
    case "nervous_peripheral":
      return NERVOUS_PERIPHERAL_PARTS;
    case "cardiovascular":
      return CARDIOVASCULAR_PARTS;
    case "respiratory":
      return RESPIRATORY_PARTS;
    case "urinary":
      return URINARY_PARTS;
    case "endocrine":
      return ENDOCRINE_PARTS;
    case "lymphatic":
      return LYMPHATIC_PARTS;
    case "reproductive":
      return REPRODUCTIVE_PARTS;
    case "integumentary":
      return INTEGUMENTARY_PARTS;
  }
}

export function AnatomyCutawayPlate({
  kind,
  titleAr,
  titleEn,
  subtitleAr,
  subtitleEn,
  bodyZone = "lower",
  showAr,
  showTr,
  isRtl,
  lightPaper,
  translatedOverrides,
  atlasImages = [],
}: AnatomyCutawayPlateProps) {
  const parts = useMemo(() => getCutawayPartsForKind(kind), [kind]);
  const [selectedPartId, setSelectedPartId] = useState<string>(parts[0]?.id ?? "");
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const imageKey = atlasImages.map((i) => i.id).join("|");
  useEffect(() => {
    setActiveImageIndex(0);
    setSelectedPartId(parts[0]?.id ?? "");
  }, [imageKey, parts]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxOpen]);

  const activePart = useMemo(
    () => parts.find((p) => p.id === selectedPartId) ?? parts[0],
    [parts, selectedPartId],
  );

  const activeImage = atlasImages[activeImageIndex] ?? atlasImages[0];

  const getPartTitle = (p: CutawayCalloutPart) => {
    const trTitle = translatedOverrides?.[`cut_${p.id}_t`];
    if (showAr && !showTr) return p.titleAr;
    if (showTr && !showAr) return trTitle || p.titleEn;
    return `${p.titleAr} · ${trTitle || p.titleEn}`;
  };

  const getPartDesc = (p: CutawayCalloutPart) => {
    const trDesc = translatedOverrides?.[`cut_${p.id}_d`];
    if (showAr && !showTr) return p.descAr;
    if (showTr && !showAr) return trDesc || p.descEn;
    return `${p.descAr} (${trDesc || p.descEn})`;
  };

  const zoneLabel =
    bodyZone === "head"
      ? showAr
        ? "الرأس والعنق"
        : "Head & Neck"
      : bodyZone === "thorax"
        ? showAr
          ? "القفص الصدري"
          : "Thorax"
        : bodyZone === "spine"
          ? showAr
            ? "العمود المحوري"
            : "Axial Spine"
          : bodyZone === "upper"
            ? showAr
              ? "الطرف العلوي"
              : "Upper Limb"
            : bodyZone === "pelvis"
              ? showAr
                ? "الحوض"
                : "Pelvis"
              : bodyZone === "abdomen"
                ? showAr
                  ? "البطن وخلف الصفاق"
                  : "Abdomen & Retroperitoneum"
                : bodyZone === "systemic"
                  ? showAr
                    ? "جهازي شامل"
                    : "Systemic"
                  : bodyZone === "skin"
                    ? showAr
                      ? "الجلد والملحقات"
                      : "Cutaneous Envelope"
                    : showAr
                      ? "الطرف السفلي"
                      : "Lower Limb";

  return (
    <section
      className={cn(
        "overflow-hidden rounded-2xl border-2 transition-colors",
        lightPaper
          ? "border-[#1e3a5f]/25 bg-[#fcfbf8] text-[#0f172a]"
          : "border-white/15 bg-[#111824] text-[#f8fafc]",
      )}
    >
      {/* University Atlas Plate Header */}
      <div
        className={cn(
          "flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-6",
          lightPaper ? "border-[#1e3a5f]/15 bg-[#f4f7fb]" : "border-white/10 bg-white/[0.03]",
        )}
      >
        <div>
          <h3 className="text-base font-extrabold tracking-tight sm:text-xl">
            {showAr && !showTr
              ? `${titleAr} — الأطلس الجامعي والصور الحقيقية`
              : showTr && !showAr
                ? `${titleEn} — University Atlas & Real Specimens`
                : `${titleAr} · ${titleEn} University Atlas`}
          </h3>
          <p
            className={cn(
              "mt-0.5 text-xs font-medium italic",
              lightPaper ? "text-[#334155]" : "text-slate-300",
            )}
          >
            {showAr && !showTr ? subtitleAr : subtitleEn}
          </p>
        </div>

        <div
          className={cn(
            "flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold",
            lightPaper
              ? "border-[#1e3a5f]/20 bg-white text-[#1e3a5f]"
              : "border-white/15 bg-white/[0.04] text-sky-300",
          )}
        >
          <BookOpen className="size-3.5 shrink-0" />
          <span>{zoneLabel}</span>
        </div>
      </div>

      {/* Real University Textbook Plates & Laboratory Specimens Viewer */}
      {atlasImages.length > 0 && activeImage && (
        <div className="p-3 sm:p-5">
          {/* Switcher Tabs across Regional Plate / Cutaway / Real Specimen / Micrograph */}
          <div className="no-scrollbar mb-3 flex items-center gap-1.5 overflow-x-auto pb-1">
            {atlasImages.map((img, idx) => {
              const isSelected = idx === activeImageIndex;
              return (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImageIndex(idx)}
                  className={cn(
                    "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs font-bold whitespace-nowrap transition-colors",
                    isSelected
                      ? lightPaper
                        ? "border-[#1e3a5f] bg-[#1e3a5f] text-white"
                        : "border-sky-400 bg-sky-500 text-slate-950"
                      : lightPaper
                        ? "border-[#cbd5e1] bg-white text-[#334155] hover:bg-[#f1f5f9]"
                        : "border-white/15 bg-white/5 text-slate-200 hover:bg-white/10",
                  )}
                >
                  {img.kind === "specimen" || img.kind === "micro" ? (
                    <Microscope className="size-3.5 shrink-0" />
                  ) : (
                    <BookOpen className="size-3.5 shrink-0" />
                  )}
                  <span>
                    {showAr && !showTr
                      ? img.badgeAr
                      : showTr && !showAr
                        ? img.badgeEn
                        : `${img.badgeAr} · ${img.badgeEn}`}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Primary Active Real University Plate / Specimen Frame */}
          <div
            className={cn(
              "relative overflow-hidden rounded-xl border",
              activeImage.darkBackdrop
                ? "border-slate-700 bg-[#0b0e14]"
                : "border-[#cbd5e1] bg-white",
            )}
          >
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="group relative block w-full cursor-zoom-in text-start"
              aria-label={showAr ? "تكبير الصورة التشريحية" : "Zoom anatomical plate"}
            >
              <img
                src={activeImage.src}
                alt={activeImage.titleEn}
                referrerPolicy="no-referrer"
                className="mx-auto max-h-[470px] w-full object-contain p-2 sm:p-4"
              />
              <span className="absolute end-3 top-3 inline-flex items-center gap-1.5 rounded-lg bg-slate-900/80 px-2.5 py-1.5 text-[11px] font-bold text-white shadow-sm backdrop-blur-xs transition group-hover:bg-slate-900">
                <ZoomIn className="size-3.5" />
                <span>{showAr && !showTr ? "تكبير للتدقيق" : "Zoom Plate"}</span>
              </span>
            </button>

            <div
              className={cn(
                "border-t px-4 py-3",
                activeImage.darkBackdrop
                  ? "border-white/10 bg-[#111622] text-slate-100"
                  : lightPaper
                    ? "border-[#e2e8f0] bg-[#f8fafc] text-[#0f172a]"
                    : "border-slate-200 bg-slate-50 text-slate-900",
              )}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h4 className="text-sm font-extrabold">
                  {showAr && !showTr
                    ? activeImage.titleAr
                    : showTr && !showAr
                      ? activeImage.titleEn
                      : `${activeImage.titleAr} — ${activeImage.titleEn}`}
                </h4>
                <span
                  className={cn(
                    "font-mono text-[11px] font-semibold",
                    activeImage.darkBackdrop ? "text-sky-300" : "text-[#1e3a5f]",
                  )}
                  dir="ltr"
                >
                  {activeImage.source}
                </span>
              </div>
              <p
                className={cn(
                  "mt-1 text-xs leading-relaxed",
                  activeImage.darkBackdrop ? "text-slate-300" : "text-[#334155]",
                )}
              >
                {showAr && !showTr
                  ? activeImage.captionAr
                  : showTr && !showAr
                    ? activeImage.captionEn
                    : `${activeImage.captionAr} (${activeImage.captionEn})`}
              </p>
            </div>
          </div>

          {/* Thumbnail Gallery Strip for Quick Comparison */}
          {atlasImages.length > 1 && (
            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {atlasImages.map((img, idx) => {
                const isSelected = idx === activeImageIndex;
                return (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setActiveImageIndex(idx)}
                    className={cn(
                      "group flex flex-col overflow-hidden rounded-xl border text-start transition",
                      isSelected
                        ? lightPaper
                          ? "border-[#1e3a5f] ring-2 ring-[#1e3a5f]/25"
                          : "border-sky-400 ring-2 ring-sky-400/25"
                        : lightPaper
                          ? "border-[#cbd5e1] hover:border-[#1e3a5f]/50"
                          : "border-white/15 hover:border-white/35",
                    )}
                  >
                    <div
                      className={cn(
                        "h-24 w-full overflow-hidden",
                        img.darkBackdrop ? "bg-[#0b0e14]" : "bg-white",
                      )}
                    >
                      <img
                        src={img.src}
                        alt={img.titleEn}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="h-full w-full object-cover object-center transition-transform duration-200 group-hover:scale-105"
                      />
                    </div>
                    <div
                      className={cn(
                        "px-2 py-1.5 text-[11px] font-bold leading-tight",
                        lightPaper
                          ? "bg-white text-[#0f172a]"
                          : "bg-[#0b1220] text-slate-200",
                      )}
                    >
                      <span className="line-clamp-1">
                        {showAr && !showTr ? img.badgeAr : img.badgeEn}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Active Selected Layer Callout Banner */}
      {activePart && (
        <div
          dir={isRtl ? "rtl" : "ltr"}
          className={cn(
            "mx-3 mb-3 rounded-xl border p-3.5 sm:mx-5",
            lightPaper
              ? "border-amber-600/35 bg-amber-50/75"
              : "border-amber-400/35 bg-amber-500/10",
          )}
        >
          <div className="flex items-start gap-2.5">
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-amber-600 text-xs font-extrabold text-white">
              {activePart.num}
            </span>
            <div className="min-w-0 flex-1">
              <h4 className="text-sm font-extrabold">{getPartTitle(activePart)}</h4>
              <p
                className={cn(
                  "mt-1 text-xs leading-relaxed",
                  lightPaper ? "text-[#334155]" : "text-slate-200",
                )}
              >
                {getPartDesc(activePart)}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Full Numbered Structural Layers Guide */}
      <div
        dir={isRtl ? "rtl" : "ltr"}
        className={cn(
          "grid gap-2.5 border-t px-3 py-4 sm:grid-cols-2 sm:px-5 lg:grid-cols-3",
          lightPaper ? "border-[#1e3a5f]/15 bg-[#f8fafc]" : "border-white/10 bg-white/[0.02]",
        )}
      >
        {parts.map((p) => {
          const isAct = p.id === activePart?.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedPartId(p.id)}
              className={cn(
                "flex items-start gap-2.5 rounded-xl border p-2.5 text-start transition-colors",
                isAct
                  ? lightPaper
                    ? "border-amber-600 bg-amber-50"
                    : "border-amber-400 bg-amber-500/15"
                  : lightPaper
                    ? "border-[#e2e8f0] bg-white hover:border-[#1e3a5f]/40"
                    : "border-white/10 bg-white/[0.03] hover:border-white/25",
              )}
            >
              <span
                className={cn(
                  "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-extrabold text-white",
                  isAct
                    ? "bg-amber-600"
                    : lightPaper
                      ? "bg-[#1e3a5f]"
                      : "bg-sky-500 text-slate-950",
                )}
              >
                {p.num}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-extrabold">{getPartTitle(p)}</p>
                <p
                  className={cn(
                    "mt-0.5 text-[11.5px] leading-relaxed",
                    lightPaper ? "text-[#475569]" : "text-slate-300",
                  )}
                >
                  {getPartDesc(p)}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Full-Resolution Zoom Lightbox */}
      {lightboxOpen && activeImage && (
        <div
          className="fixed inset-0 z-[70] flex flex-col bg-black/92 p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={activeImage.titleEn}
          onClick={() => setLightboxOpen(false)}
        >
          <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 pb-3 text-white">
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold sm:text-base">
                {showAr && !showTr ? activeImage.titleAr : activeImage.titleEn}
              </p>
              <p className="truncate text-xs text-slate-300" dir="ltr">
                {activeImage.source}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="إغلاق التكبير"
              className="grid size-10 shrink-0 place-items-center rounded-xl border border-white/20 bg-white/10 text-white hover:bg-white/20"
            >
              <X className="size-5" />
            </button>
          </div>

          <div
            className={cn(
              "mx-auto flex min-h-0 w-full max-w-6xl flex-1 items-center justify-center overflow-auto rounded-2xl p-3",
              activeImage.darkBackdrop ? "bg-[#0b0e14]" : "bg-white",
            )}
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={activeImage.src}
              alt={activeImage.titleEn}
              referrerPolicy="no-referrer"
              className="max-h-full max-w-full object-contain"
            />
          </div>
        </div>
      )}
    </section>
  );
}
