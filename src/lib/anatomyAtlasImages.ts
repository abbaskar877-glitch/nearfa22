import { assetUrl } from "./assetUrl";
import type { BoneRecord, BoneRegionId } from "./anatomyData";
import type { MuscleRecord, MuscleRegionId } from "./muscleData";
import type { NerveRecord, NerveRegionId } from "./nerveData";
import type { VisceralRecord, VisceralSystemId } from "./visceralSystemsData";

export type AtlasImageKind = "regional" | "cutaway" | "micro" | "specimen";

export interface UniversityAtlasImage {
  id: string;
  src: string;
  kind: AtlasImageKind;
  badgeAr: string;
  badgeEn: string;
  titleAr: string;
  titleEn: string;
  captionAr: string;
  captionEn: string;
  source: string;
  darkBackdrop?: boolean;
}

const ATLAS_LIBRARY: Record<string, UniversityAtlasImage> = {
  // ======================== SKELETAL SYSTEM ========================
  bone_long_plate: {
    id: "bone_long_plate",
    src: assetUrl("/images/anatomy/bone-long-openstax.jpg"),
    kind: "cutaway",
    badgeAr: "مقطع تشريحي",
    badgeEn: "Long Bone Cutaway",
    titleAr: "البنية التشريحية المقطعية للعظم الطويل",
    titleEn: "Anatomy of a Long Bone (OpenStax)",
    captionAr:
      "لوحة جامعية معتمدة توضح المشاشة، السمحاق، جوف النخاع، النقي الأحمر والأصفر، العظم الإسفنجي والقشري، والشريان المغذي.",
    captionEn:
      "University textbook cutaway illustrating epiphysis, diaphysis, spongy & compact bone, periosteum, endosteum, marrow cavity, and nutrient artery.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  bone_compact_plate: {
    id: "bone_compact_plate",
    src: assetUrl("/images/anatomy/bone-compact-openstax.jpg"),
    kind: "micro",
    badgeAr: "العظمون وقناة هافرس",
    badgeEn: "Compact Bone & Osteon",
    titleAr: "البنية المجهرية للعظم الكثيف (نظام هافرس)",
    titleEn: "Microscopic Structure of Compact Bone",
    captionAr:
      "تشريح العظمون (Osteon) والصفائح متحدة المركز، قناة هافرس المركزية، قنوات فولكمان المعترضة، والجوبات العظمية.",
    captionEn:
      "Detailed university plate of cortical osteons, concentric lamellae, Haversian and Volkmann canals, lacunae, and canaliculi.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  bone_spongy_plate: {
    id: "bone_spongy_plate",
    src: assetUrl("/images/anatomy/bone-spongy-openstax.jpg"),
    kind: "micro",
    badgeAr: "العظم الإسفنجي",
    badgeEn: "Spongy Trabeculae",
    titleAr: "العظم الإسفنجي والترابيق العظمية",
    titleEn: "Structure of Spongy (Cancellous) Bone",
    captionAr:
      "توزع الترابيق العظمية وفق خطوط الإجهاد الميكانيكي مع المساحات الحاضنة لنخاع العظم الأحمر.",
    captionEn:
      "Trabecular network oriented along lines of mechanical stress enclosing red bone marrow spaces.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  bone_flat_plate: {
    id: "bone_flat_plate",
    src: assetUrl("/images/anatomy/bone-flat-openstax.jpg"),
    kind: "cutaway",
    badgeAr: "مقطع العظم المسطح",
    badgeEn: "Flat Bone Diploë",
    titleAr: "مقطع العظم المسطح (الصفيحتان القشريتان والديبلوي)",
    titleEn: "Anatomy of a Flat Bone (Diploë)",
    captionAr:
      "البنية الطبقية في عظام القحف والقص والحوض: صفيحة قشرية خارجية وداخلية تحصران بينهما الطبقة الإسفنجية (Diploë).",
    captionEn:
      "Cross-section showing outer and inner compact tables sandwiching the spongy diploë layer.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  bone_skull_plate: {
    id: "bone_skull_plate",
    src: assetUrl("/images/anatomy/bone-skull-openstax.jpg"),
    kind: "regional",
    badgeAr: "أطلس الجمجمة",
    badgeEn: "Skull Plate",
    titleAr: "التشريح العظمي للجمجمة والقحف الوجهي",
    titleEn: "Anterior & Lateral Views of the Human Skull",
    captionAr:
      "توزع عظام القحف العصبي والوجهي مع الدروز، الحجاج، الجوف الأنفي، والفكين.",
    captionEn:
      "Complete labeled university plate of cranial and facial bones, sutures, orbits, and mandible.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  bone_spine_plate: {
    id: "bone_spine_plate",
    src: assetUrl("/images/anatomy/bone-spine-openstax.jpg"),
    kind: "regional",
    badgeAr: "العمود الفقري",
    badgeEn: "Vertebral Column",
    titleAr: "العمود الفقري والانحناءات الفيزيولوجية",
    titleEn: "The Vertebral Column (Regions & Curvatures)",
    captionAr:
      "أقسام العمود الفقري الخمسة: العنقية (7)، الصدرية (12)، القطنية (5)، العجز، والعصعص مع الأقراص بين الفقرات.",
    captionEn:
      "Cervical, thoracic, lumbar, sacral, and coccygeal regions showing primary and secondary spinal curves.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  bone_vertebra_plate: {
    id: "bone_vertebra_plate",
    src: assetUrl("/images/anatomy/bone-vertebra-openstax.jpg"),
    kind: "cutaway",
    badgeAr: "تشريح الفقرة",
    badgeEn: "Typical Vertebra",
    titleAr: "أجزاء الفقرة النموذجية والقوس الفقري",
    titleEn: "Structure of a Typical Vertebra",
    captionAr:
      "جسم الفقرة، السويقتان، الصفيحتان، الثقبة الفقرية، والنواتئ الشوكية والمعترضة والمفصلية.",
    captionEn:
      "Superior and posterolateral views of vertebral body, pedicles, laminae, vertebral foramen, and processes.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  bone_thorax_plate: {
    id: "bone_thorax_plate",
    src: assetUrl("/images/anatomy/bone-thorax-openstax.jpg"),
    kind: "regional",
    badgeAr: "القفص الصدري",
    badgeEn: "Thoracic Cage",
    titleAr: "القفص الصدري والقص والأضلاع",
    titleEn: "Thoracic Cage (Sternum, Ribs & Costal Cartilages)",
    captionAr:
      "قبضة القص وجسمه والناتئ الرهابي مع الأضلاع الحقيقية (1–7) والكاذبة (8–10) والسائبة (11–12).",
    captionEn:
      "Manubrium, body of sternum, xiphoid process, costal cartilages, and true/false/floating ribs.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  bone_upper_plate: {
    id: "bone_upper_plate",
    src: assetUrl("/images/anatomy/bone-upper-openstax.jpg"),
    kind: "regional",
    badgeAr: "الطرف العلوي",
    badgeEn: "Upper Limb",
    titleAr: "عظم العضد ومفصل المرفق",
    titleEn: "Humerus and Elbow Joint Anatomy",
    captionAr:
      "رأس العضد، الحديبتان الكبرى والصغرى، الأخدود العضدي، البكرة والرؤيس، واللقيمتان الإنسيّة والوحشية.",
    captionEn:
      "Proximal head, tubercles, deltoid tuberosity, trochlea, capitulum, and epicondyles articulating with radius and ulna.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  bone_pelvis_plate: {
    id: "bone_pelvis_plate",
    src: assetUrl("/images/anatomy/bone-pelvis-openstax.jpg"),
    kind: "regional",
    badgeAr: "الحوض",
    badgeEn: "Pelvic Girdle",
    titleAr: "الحزام الحوضي (الحرقفة والإسك والعانة)",
    titleEn: "Anatomy of the Pelvic Girdle",
    captionAr:
      "التحام العظام الثلاثة في الحق، العرف الحرقفي، الثقبة السدادية، والارتفاق العاني.",
    captionEn:
      "Ilium, ischium, pubis, acetabulum, sacroiliac joints, obturator foramen, and pubic symphysis.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  bone_lower_plate: {
    id: "bone_lower_plate",
    src: assetUrl("/images/anatomy/bone-lower-openstax.jpg"),
    kind: "regional",
    badgeAr: "الطرف السفلي",
    badgeEn: "Femur & Patella",
    titleAr: "عظم الفخذ والرضفة",
    titleEn: "Femur and Patella (Anterior & Posterior)",
    captionAr:
      "رأس الفخذ وعنقه، المدوران الكبير والصغير، الخط الخشن، واللقمتان الإنسية والوحشية.",
    captionEn:
      "Femoral head and neck, greater and lesser trochanters, linea aspera, condyles, and patella.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  bone_real_femur_cut: {
    id: "bone_real_femur_cut",
    src: assetUrl("/images/anatomy/bone-real-femur-cut.jpg"),
    kind: "specimen",
    badgeAr: "عينة حقيقية مقطوعة",
    badgeEn: "Real Bone Specimen",
    titleAr: "صورة حقيقية لمقطع طولي في رأس عظم الفخذ البشري",
    titleEn: "Real Sectioned Human Femur Head (Macro Specimen)",
    captionAr:
      "صورة مخبرية حقيقية لعظم فخذ بشري مقطوع طولياً تُظهر العظم الإسفنجي التربيقي والقشرة العظمية الكثيفة بوضوح تام.",
    captionEn:
      "Actual anatomical bone specimen cut longitudinally showing genuine cancellous trabeculae and thick cortical wall.",
    source: "Anatomical Osteology Specimen · Wikimedia Commons",
    darkBackdrop: true,
  },
  bone_real_skull: {
    id: "bone_real_skull",
    src: assetUrl("/images/anatomy/bone-real-skull.jpg"),
    kind: "specimen",
    badgeAr: "جمجمة حقيقية",
    badgeEn: "Real Skull Specimen",
    titleAr: "صورة حقيقية لجمجمة بشرية من مختبر التشريح",
    titleEn: "Real Human Skull Osteology Specimen",
    captionAr:
      "عينة حقيقية لجمجمة بشرية تُظهر الدروز القحفية، الحجاج، العظام الأنفية، الفك العلوي والسفلي، والثقوب العظمية.",
    captionEn:
      "Real human skull laboratory specimen displaying cranial sutures, orbits, nasal aperture, and jaw morphology.",
    source: "Osteology Lab Specimen · Wikimedia Commons",
    darkBackdrop: true,
  },
  bone_real_osteon_micro: {
    id: "bone_real_osteon_micro",
    src: assetUrl("/images/anatomy/bone-real-osteon-micro.jpg"),
    kind: "specimen",
    badgeAr: "صورة مجهرية حقيقية",
    badgeEn: "Real Osteon Micrograph",
    titleAr: "صورة مجهرية ضوئية حقيقية للعظمون (قناة هافرس)",
    titleEn: "Real Ground Compact Bone Light Micrograph (Osteon)",
    captionAr:
      "مقطع مجهري حقيقي في العظم الكثيف يظهر قناة هافرس المركزية وحولها الصفائح الدائرية والجوبات والقنيات.",
    captionEn:
      "Genuine light microscopy photograph of ground compact bone revealing central Haversian canal, concentric lamellae, and lacunae.",
    source: "Histology Micrograph · Wikimedia Commons",
  },
  bone_real_skeleton: {
    id: "bone_real_skeleton",
    src: assetUrl("/images/anatomy/bone-real-skeleton.jpg"),
    kind: "specimen",
    badgeAr: "هيكل حقيقي",
    badgeEn: "Real Skeleton Specimen",
    titleAr: "صورة متحفية حقيقية لهيكل عظمي بشري كامل",
    titleEn: "Real Articulated Human Skeleton Specimen",
    captionAr:
      "عينة حقيقية كاملة للهيكل العظمي البشري توضح النسب التشريحية الواقعية للعمود الفقري والقفص الصدري والأطراف.",
    captionEn:
      "Real museum articulated human skeleton specimen demonstrating authentic axial and appendicular proportions.",
    source: "Booth Museum Osteology Specimen · Wikimedia Commons",
  },

  // ======================== MUSCULAR SYSTEM ========================
  muscle_org_plate: {
    id: "muscle_org_plate",
    src: assetUrl("/images/anatomy/muscle-org-openstax.jpg"),
    kind: "cutaway",
    badgeAr: "الليفة والقسيم العضلي",
    badgeEn: "Fiber & Sarcomere",
    titleAr: "تنظيم الليفة العضلية والقسيم العضلي (Sarcomere)",
    titleEn: "Organization of Muscle Fiber & Sarcomere (OpenStax)",
    captionAr:
      "الغمد الليفي (Sarcolemma)، اللييفات العضلية، الحزم الداكنة A والفاتحة I، أقراص Z، وخيوط الأكتين والميوسين.",
    captionEn:
      "University histology diagram of sarcolemma, myofibrils, mitochondria, Z-discs, A/I bands, and actin/myosin filaments.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  muscle_sarcomere_plate: {
    id: "muscle_sarcomere_plate",
    src: assetUrl("/images/anatomy/muscle-sarcomere-openstax.jpg"),
    kind: "micro",
    badgeAr: "الأكتين والميوسين",
    badgeEn: "Actin & Myosin",
    titleAr: "البنية الجزيئية للخيوط العضلية السميكة والدقيقة",
    titleEn: "Thick (Myosin) and Thin (Actin) Filaments",
    captionAr:
      "رؤوس الميوسين ومواقع الارتباط على الأكتين والتروبونين والتروبوميوزين المسؤولة عن الانقباض الانزلاقي.",
    captionEn:
      "Molecular arrangement of myosin heads, actin strands, troponin complex, and tropomyosin in cross-bridge cycling.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  muscle_fibers_plate: {
    id: "muscle_fibers_plate",
    src: assetUrl("/images/anatomy/muscle-fibers-openstax.jpg"),
    kind: "cutaway",
    badgeAr: "طبقات الأغمدة العضلية",
    badgeEn: "Muscle Sheaths",
    titleAr: "طبقات العضلة الهيكلية (Epimysium · Perimysium · Endomysium)",
    titleEn: "Macroscopic to Microscopic Muscle Organization",
    captionAr:
      "تدرج البنية من بطن العضلة وغمدها الخارجي إلى الحزم العضلية فالليفة العضلية واللييفات.",
    captionEn:
      "Cutaway hierarchy from epimysium and muscle fascicles wrapped by perimysium down to individual endomysium-wrapped fibers.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  muscle_head_plate: {
    id: "muscle_head_plate",
    src: assetUrl("/images/anatomy/muscle-head-openstax.jpg"),
    kind: "regional",
    badgeAr: "عضلات الرأس والعنق",
    badgeEn: "Head & Facial Muscles",
    titleAr: "عضلات التعبير الوجهي والمضغ والعنق",
    titleEn: "Muscles of Facial Expression & Mastication",
    captionAr:
      "الجبهية، الدويرية العينية والفموية، الوجنية، المبوقة، الماضغة، والصدغية المعصّبة بالعصبين الخامس والسابع.",
    captionEn:
      "Frontalis, orbicularis oculi/oris, zygomaticus, buccinator, masseter, and temporalis muscles.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  muscle_thorax_plate: {
    id: "muscle_thorax_plate",
    src: assetUrl("/images/anatomy/muscle-thorax-openstax.jpg"),
    kind: "regional",
    badgeAr: "عضلات الصدر والبطن",
    badgeEn: "Thorax & Trunk",
    titleAr: "عضلات جدار الصدر والحجاب الحاجز والوربية",
    titleEn: "Muscles of the Thoracic Wall & Respiration",
    captionAr:
      "العضلات الوربية الظاهرة والباطنة والحجاب الحاجز والمنشارية الأمامية في المنظرين الأمامي والعميق.",
    captionEn:
      "External and internal intercostals, pectoralis minor, and respiratory musculature of the thoracic cage.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  muscle_back_plate: {
    id: "muscle_back_plate",
    src: assetUrl("/images/anatomy/muscle-back-openstax.jpg"),
    kind: "regional",
    badgeAr: "عضلات الظهر والعنق",
    badgeEn: "Back & Shoulder",
    titleAr: "عضلات الظهر السطحية والعميقة والعنق الخلفية",
    titleEn: "Muscles of the Neck and Back",
    captionAr:
      "شبه المنحرفة، العريضة الظهرية، المعينيتان، ناصبات الفقار، والعضلات القفوية العميقة.",
    captionEn:
      "Trapezius, latissimus dorsi, splenius capitis, erector spinae, and deep posterior cervical muscles.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  muscle_upper_plate: {
    id: "muscle_upper_plate",
    src: assetUrl("/images/anatomy/muscle-upper-openstax.jpg"),
    kind: "regional",
    badgeAr: "عضلات الكتف والعضد",
    badgeEn: "Shoulder & Arm",
    titleAr: "العضلات المحركة لعظم العضد وحزام الكتف",
    titleEn: "Muscles That Move the Humerus (Deltoid & Rotator Cuff)",
    captionAr:
      "الدالية، الصدرية الكبرى، عضلات الكفة المدورة (فوق وتحت الشوك، تحت الكتف، المدورة الصغيرة) والعضلة ذات الرأسين.",
    captionEn:
      "Deltoid, pectoralis major, latissimus dorsi, and rotator cuff muscles around the glenohumeral joint.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  muscle_forearm_plate: {
    id: "muscle_forearm_plate",
    src: assetUrl("/images/anatomy/muscle-forearm-openstax.jpg"),
    kind: "regional",
    badgeAr: "عضلات الساعد",
    badgeEn: "Forearm Muscles",
    titleAr: "المسكن الأمامي القابض والخلفي الباسط للساعد",
    titleEn: "Muscles That Move the Forearm & Wrist",
    captionAr:
      "قابضات وباسطات الرسغ والأصابع والكابّة المدورة والعضدية الكعبرية في طبقاتها السطحية والعميقة.",
    captionEn:
      "Anterior flexor-pronator and posterior extensor-supinator compartments of the forearm.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  muscle_thigh_plate: {
    id: "muscle_thigh_plate",
    src: assetUrl("/images/anatomy/muscle-thigh-openstax.jpg"),
    kind: "regional",
    badgeAr: "عضلات الحوض والفخذ",
    badgeEn: "Pelvis & Thigh",
    titleAr: "عضلات الفخذ (مربعة الرؤوس، المقربات، وأوتار الركبة)",
    titleEn: "Thigh Muscles (Anterior, Medial & Posterior Compartments)",
    captionAr:
      "الخياطية، المستقيمة الفخذية والمتسعات، المقربات الطويلة والكبرى، والعضلات المأبضية الخلفية.",
    captionEn:
      "Quadriceps femoris, sartorius, adductor group, and posterior hamstring compartment.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  muscle_leg_plate: {
    id: "muscle_leg_plate",
    src: assetUrl("/images/anatomy/muscle-leg-openstax.jpg"),
    kind: "regional",
    badgeAr: "عضلات الساق والقدم",
    badgeEn: "Leg & Foot",
    titleAr: "عضلات الساق الأمامية والوحشية والخلفية",
    titleEn: "Muscles of the Leg That Move the Foot and Toes",
    captionAr:
      "الظنبوبية الأمامية، الشظوية الطويلة والقصيرة، مثلثة الرؤوس الساقية (التوأمية والنعلية) ووتر أخيل.",
    captionEn:
      "Tibialis anterior, fibularis muscles, gastrocnemius, soleus, and Achilles tendon compartments.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  muscle_real_histology: {
    id: "muscle_real_histology",
    src: assetUrl("/images/anatomy/muscle-real-histology.jpg"),
    kind: "specimen",
    badgeAr: "شريحة مجهرية حقيقية",
    badgeEn: "Real Muscle Histology",
    titleAr: "صورة مجهرية حقيقية للعضلة الهيكلية المخططة (H&E)",
    titleEn: "Real Skeletal Muscle Longitudinal Histology Micrograph",
    captionAr:
      "مقطع نسيجي حقيقي مصبوغ بالهيماتوكسيلين والإيوزين يظهر التخطيط العرضي الدقيق للقسيمات العضلية والنوى المحيطية.",
    captionEn:
      "Genuine H&E stained longitudinal micrograph showing cross-striations of sarcomeres and peripheral myocyte nuclei.",
    source: "Histology Slide Micrograph · Wikimedia Commons",
  },
  muscle_real_micrograph: {
    id: "muscle_real_micrograph",
    src: assetUrl("/images/anatomy/muscle-real-micrograph.jpg"),
    kind: "specimen",
    badgeAr: "نسيج عضلي حقيقي",
    badgeEn: "Multinucleate Micrograph",
    titleAr: "صورة مجهرية للألياف العضلية متعددة النوى",
    titleEn: "Real Multinucleate Skeletal Muscle Tissue Micrograph",
    captionAr:
      "عينة مجهرية جامعية حقيقية توضح تعدد النوى المحيطية في الألياف العضلية الهيكلية الطويلة.",
    captionEn:
      "Real university histology micrograph highlighting multiple peripheral nuclei along parallel striated muscle fibers.",
    source: "OpenStax Histology Collection (CC-BY 4.0)",
  },

  // ======================== NERVOUS SYSTEM ========================
  nerve_brain_lobes_plate: {
    id: "nerve_brain_lobes_plate",
    src: assetUrl("/images/anatomy/nerve-brain-lobes-openstax.jpg"),
    kind: "regional",
    badgeAr: "فصوص المخ",
    badgeEn: "Cerebral Lobes",
    titleAr: "فصوص القشرة المخية والتلافيف الرئيسية",
    titleEn: "Lobes of the Cerebral Cortex (OpenStax)",
    captionAr:
      "الفص الجبهي، الجداري، الصدغي، والقذالي مع التلم المركزي (رولاندو) والتلم الوحشي (سيلفيوس) والمخيخ.",
    captionEn:
      "Frontal, parietal, temporal, and occipital lobes separated by central and lateral sulci.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  nerve_brainstem_plate: {
    id: "nerve_brainstem_plate",
    src: assetUrl("/images/anatomy/nerve-brainstem-openstax.jpg"),
    kind: "regional",
    badgeAr: "جذع الدماغ",
    badgeEn: "Brain Stem",
    titleAr: "الدماغ المتوسط والجسر والنخاع المستطيل",
    titleEn: "Anatomy of the Brain Stem (Midbrain, Pons & Medulla)",
    captionAr:
      "الدماغ البيني والمهاد، الدماغ المتوسط، الجسر، النخاع المستطيل، والسويقات المخيخية.",
    captionEn:
      "Diencephalon, midbrain, pons, medulla oblongata, and cranial nerve root exit zones.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  nerve_spinal_cross_plate: {
    id: "nerve_spinal_cross_plate",
    src: assetUrl("/images/anatomy/nerve-spinal-cross-openstax.jpg"),
    kind: "cutaway",
    badgeAr: "مقطع النخاع الشوكي",
    badgeEn: "Spinal Cord Cross Section",
    titleAr: "المقطع العرضي للحبل الشوكي والقرون الرمادية",
    titleEn: "Cross Section of the Spinal Cord (OpenStax)",
    captionAr:
      "المادة الرمادية (القرون الخلفية والأمامية والجانبية)، الحبال البيضاء، الجذران الظهري والبطني، وعقدة الجذر الظهري.",
    captionEn:
      "Gray horns, white funiculi, central canal, dorsal root ganglion, and spinal nerve formation.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  nerve_meninges_plate: {
    id: "nerve_meninges_plate",
    src: assetUrl("/images/anatomy/nerve-meninges-openstax.jpg"),
    kind: "cutaway",
    badgeAr: "السحايا والـ CSF",
    badgeEn: "Meningeal Layers",
    titleAr: "طبقات السحايا القحفية والحيز تحت العنكبوتية",
    titleEn: "Meningeal Layers of the Brain & Cranium (OpenStax)",
    captionAr:
      "السمحاق، الأم الجافية بطبقتيها والجيب الوريدي السهمي، الأم العنكبوتية، الزغابات العنكبوتية، والأم الحنون.",
    captionEn:
      "Dura mater (periosteal & meningeal layers), superior sagittal sinus, arachnoid granulations, subarachnoid CSF space, and pia mater.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  nerve_cranial_plate: {
    id: "nerve_cranial_plate",
    src: assetUrl("/images/anatomy/nerve-cranial-openstax.jpg"),
    kind: "regional",
    badgeAr: "الأعصاب القحفية I–XII",
    badgeEn: "Cranial Nerves I–XII",
    titleAr: "الأعصاب القحفية الاثنا عشر على السطح السفلي للدماغ",
    titleEn: "The Twelve Cranial Nerves (Base of Brain View)",
    captionAr:
      "مخارج الأعصاب القحفية من الشمي (CN I) والبصري (CN II) حتى تحت اللساني (CN XII) على جذع الدماغ.",
    captionEn:
      "Ventral brain view illustrating exit points of Cranial Nerves I through XII.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  nerve_autonomic_plate: {
    id: "nerve_autonomic_plate",
    src: assetUrl("/images/anatomy/nerve-autonomic-openstax.jpg"),
    kind: "regional",
    badgeAr: "الجهاز العصبي الذاتي",
    badgeEn: "Autonomic Chains",
    titleAr: "السلسلة الودية الصدرية القطنية والعقد الذاتية",
    titleEn: "Connections of the Sympathetic Nervous System",
    captionAr:
      "خروج الألياف قبل العقدية (T1–L2)، العقد المجاورة للفقرات وأمام الفقرات، والتوزيع الحشوي.",
    captionEn:
      "Thoracolumbar sympathetic outflow, sympathetic chain ganglia, collateral ganglia, and visceral targets.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  nerve_brachial_plate: {
    id: "nerve_brachial_plate",
    src: assetUrl("/images/anatomy/nerve-brachial-gray.png"),
    kind: "regional",
    badgeAr: "الضفيرة العضدية",
    badgeEn: "Brachial Plexus (Gray)",
    titleAr: "الضفيرة العضدية (C5–T1) من أطلس غراي التشريحي",
    titleEn: "The Brachial Plexus (Gray's Anatomy Plate)",
    captionAr:
      "الجذور (C5–T1)، الجذوع (العلوي والأوسط والسفلي)، الأقسام، الحبال، والأعصاب الانتهائية (الناصف والزندي والكعبري والإبطي).",
    captionEn:
      "Classic Gray's Anatomy schematic of roots, trunks, divisions, cords, and terminal nerves of the upper limb.",
    source: "Gray's Anatomy of the Human Body (Public Domain)",
  },
  nerve_lumbosacral_plate: {
    id: "nerve_lumbosacral_plate",
    src: assetUrl("/images/anatomy/nerve-lumbosacral-gray.png"),
    kind: "regional",
    badgeAr: "الضفيرة القطنية العجزية",
    badgeEn: "Lumbosacral Plexus",
    titleAr: "الضفيرة القطنية والعجزية من أطلس غراي التشريحي",
    titleEn: "The Lumbosacral Plexus (Gray's Anatomy Plate)",
    captionAr:
      "تشكّل العصب الفخذي والسدادي والوركي (Sciatic) والظنبوبي والشظوي المشترك من الجذور L1–S4.",
    captionEn:
      "Classic Gray's Anatomy plate of lumbar and sacral nerve roots forming femoral, obturator, and sciatic nerves.",
    source: "Gray's Anatomy of the Human Body (Public Domain)",
  },
  nerve_neuron_plate: {
    id: "nerve_neuron_plate",
    src: assetUrl("/images/anatomy/nerve-neuron-openstax.jpg"),
    kind: "micro",
    badgeAr: "العصبون والميالين",
    badgeEn: "Multipolar Neuron",
    titleAr: "تشريح العصبون متعدد الأقطاب وغمد الميالين وعقد رانفييه",
    titleEn: "Anatomy of a Multipolar Neuron (OpenStax)",
    captionAr:
      "جسم الخلية (Soma)، التغصنات المستقبلة، هضبة المحور، خلية شوان وغمد الميالين، عقد رانفييه، والنهايات المشبكية.",
    captionEn:
      "Soma, dendrites, axon hillock, Schwann cell myelin sheath, nodes of Ranvier, and axon terminals.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  nerve_trunk_plate: {
    id: "nerve_trunk_plate",
    src: assetUrl("/images/anatomy/nerve-trunk-openstax.jpg"),
    kind: "cutaway",
    badgeAr: "مقطع العصب المحيطي",
    badgeEn: "Peripheral Nerve Trunk",
    titleAr: "البنية الطبقية للعصب المحيطي (Epineurium · Perineurium · Endoneurium)",
    titleEn: "Cross-Sectional Structure of a Peripheral Nerve",
    captionAr:
      "الغلاف الخارجي للعصب، الأوعية الدموية المغذية، الحزم العصبية بغلافها الحاجزي، والمحاور العصبية الميالينية المفردة.",
    captionEn:
      "Epineurium, blood vessels (vasa nervorum), perineurium-wrapped fascicles, endoneurium, and myelinated axons.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  nerve_real_brain_sagittal: {
    id: "nerve_real_brain_sagittal",
    src: assetUrl("/images/anatomy/nerve-real-brain-sagittal.jpg"),
    kind: "specimen",
    badgeAr: "عينة دماغ حقيقية",
    badgeEn: "Real Brain Specimen",
    titleAr: "صورة حقيقية لمقطع سهمي في الرأس والدماغ البشري",
    titleEn: "Real Human Sagittal Brain & Spinal Specimen (UB Museum)",
    captionAr:
      "عينة تشريحية حقيقية من متحف التشريح العصبي في جامعة بافالو تُظهر القشرة المخية، الجسم الثفني، المخيخ، جذع الدماغ، والحبل الشوكي.",
    captionEn:
      "Authentic museum anatomical section showing cerebral gyri, corpus callosum, brainstem, cerebellum, and cervical spinal cord.",
    source: "UB Museum of Neuroanatomy, Buffalo · Wikimedia Commons",
  },
  nerve_real_peripheral_micro: {
    id: "nerve_real_peripheral_micro",
    src: assetUrl("/images/anatomy/nerve-real-peripheral-micro.jpg"),
    kind: "specimen",
    badgeAr: "شريحة عصب حقيقية",
    badgeEn: "Real Nerve Micrograph",
    titleAr: "صورة مجهرية حقيقية لمقطع عرضي في عصب محيطي (H&E)",
    titleEn: "Real Peripheral Nerve Cross-Section Histology Micrograph",
    captionAr:
      "مقطع مجهري حقيقي يظهر الحزم العصبية (Fascicles) المحاطة بغلاف Perineurium والمحاور العصبية وحلقات الميالين البيضاء.",
    captionEn:
      "Genuine histological cross-section displaying nerve fascicles, perineurium sheaths, and individual myelinated axons.",
    source: "Histology Micrograph · Wikimedia Commons",
  },
  nerve_real_spinal_micro: {
    id: "nerve_real_spinal_micro",
    src: assetUrl("/images/anatomy/nerve-real-spinal-micro.jpg"),
    kind: "specimen",
    badgeAr: "نخاع شوكي حقيقي",
    badgeEn: "Real Spinal Cord Slide",
    titleAr: "صورة مجهرية حقيقية لمقطع عرضي في الحبل الشوكي",
    titleEn: "Real Stained Spinal Cord Cross-Section Micrograph",
    captionAr:
      "مقطع مجهري حقيقي للحبل الشوكي يظهر الفراشة الرمادية المركزية والقناة المركزية والحبال البيضاء المحيطة.",
    captionEn:
      "Genuine stained micrograph showing butterfly-shaped central gray matter horns, central canal, and surrounding white columns.",
    source: "Neurohistology Micrograph · Wikimedia Commons",
  },
  nerve_tissue_micro_plate: {
    id: "nerve_tissue_micro_plate",
    src: assetUrl("/images/anatomy/nerve-tissue-micro-openstax.jpg"),
    kind: "specimen",
    badgeAr: "نسيج عصبي مجهري",
    badgeEn: "Nervous Tissue Slide",
    titleAr: "العصبون الحركي في النسيج العصبي (رسم + شريحة مجهرية حقيقية)",
    titleEn: "Nervous Tissue Histology & Light Micrograph (OpenStax)",
    captionAr:
      "لوحة جامعية تجمع بين الرسم التوضيحي للعصبون وخلايا الدبق والصورة المجهرية الحقيقية للنسيج العصبي.",
    captionEn:
      "OpenStax comparison plate pairing neuron/neuroglia diagram with an authentic light micrograph of nervous tissue.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },

  // ======================== 4. CARDIOVASCULAR SYSTEM ========================
  cv_heart_anatomy_plate: {
    id: "cv_heart_anatomy_plate",
    src: assetUrl("/images/anatomy/cv-openstax-heart-anatomy.jpg"),
    kind: "regional",
    badgeAr: "تموضع القلب والمنصف",
    badgeEn: "Heart in Thorax",
    titleAr: "القلب في المنصف الأوسط وعلاقته بالتامور والرئتين",
    titleEn: "Position of the Heart in the Thorax (OpenStax)",
    captionAr:
      "تموضع القلب المائل نحو اليسار في المنصف الأوسط بين الرئتين فوق الحجاب الحاجز ومحاطاً بكيس التامور.",
    captionEn:
      "University textbook plate of the heart inside the pericardial sac in the middle mediastinum.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  cv_heart_internal_plate: {
    id: "cv_heart_internal_plate",
    src: assetUrl("/images/anatomy/cv-openstax-heart-internal.jpg"),
    kind: "cutaway",
    badgeAr: "الحجرات والصمامات",
    badgeEn: "Internal Heart Cutaway",
    titleAr: "المقطع الداخلي للقلب: الحجرات الأربع والصمامات والأوتار الحبلية",
    titleEn: "Internal Anatomy of the Heart & Valves (OpenStax)",
    captionAr:
      "الأذينان والبطينان، الصمام ثلاثي الشرف والتاجي والأبهري والرئوي، العضلات الحليمية والحاجز بين البطينين.",
    captionEn:
      "Frontal cutaway showing four chambers, AV and semilunar valves, chordae tendineae, and papillary muscles.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  cv_coronary_plate: {
    id: "cv_coronary_plate",
    src: assetUrl("/images/anatomy/cv-openstax-coronary.jpg"),
    kind: "regional",
    badgeAr: "التروية التاجية",
    badgeEn: "Coronary Vessels",
    titleAr: "الشرايين التاجية والأوردة القلبية على سطح القلب",
    titleEn: "Coronary Arteries & Cardiac Veins (Anterior View)",
    captionAr:
      "تفرعات الشريان التاجي الأيسر (LAD و LCx) والشريان التاجي الأيمن والأوردة القلبية الصاعدة نحو الجيب التاجي.",
    captionEn:
      "Anterior surface anatomy showing LCA (LAD & circumflex), RCA, and great/middle cardiac veins.",
    source: "OpenStax Anatomy & Physiology / Servier (CC-BY 4.0)",
  },
  cv_circulation_plate: {
    id: "cv_circulation_plate",
    src: assetUrl("/images/anatomy/cv-openstax-circulation.jpg"),
    kind: "regional",
    badgeAr: "الشجرة الوعائية الكبرى",
    badgeEn: "Systemic Arterial Tree",
    titleAr: "خريطة الأبهر والشرايين الجهازية الكبرى في الجسم البشري",
    titleEn: "Major Arteries of the Systemic Circulation (OpenStax)",
    captionAr:
      "قوس الأبهر والأبهر البطني وتفرعاته السباتية والعضدية والحرقفية والفخذية الممتدة للأطراف والأحشاء.",
    captionEn:
      "Complete anatomical map of ascending/descending aorta and major peripheral arterial branches.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  cv_real_cardiac_micro: {
    id: "cv_real_cardiac_micro",
    src: assetUrl("/images/anatomy/cv-real-cardiac-histology.jpg"),
    kind: "specimen",
    badgeAr: "شريحة عضلة القلب",
    badgeEn: "Cardiac Muscle Slide",
    titleAr: "صورة مجهرية حقيقية لعضلة القلب والأقراص المقحمة (H&E)",
    titleEn: "Real Cardiac Muscle Histology & Intercalated Discs",
    captionAr:
      "مقطع مجهري حقيقي يُظهر تفرع الخلايا العضلية القلبية والنوى المركزية والأقراص المقحمة (Intercalated discs).",
    captionEn:
      "Genuine light micrograph displaying branched cardiomyocytes, central nuclei, striations, and intercalated discs.",
    source: "OpenStax Histology Micrograph · Wikimedia Commons",
  },

  // ======================== 5. RESPIRATORY SYSTEM ========================
  resp_upper_airway_plate: {
    id: "resp_upper_airway_plate",
    src: assetUrl("/images/anatomy/resp-openstax-upper-airway.jpg"),
    kind: "regional",
    badgeAr: "المسالك التنفسية العلوية",
    badgeEn: "Upper Airway",
    titleAr: "التجويف الأنفي والقرينات والجيوب والبلعوم والحنجرة",
    titleEn: "Major Organs of the Respiratory System (OpenStax)",
    captionAr:
      "لوحة جامعية للمسار التنفسي العلوي: القرينات الأنفية، البلعوم الأنفي والفموي والحنجري، ولسان المزمار.",
    captionEn:
      "Sagittal overview from nasal conchae and sinuses through pharynx, larynx, trachea, and bronchial tree.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  resp_larynx_trachea_plate: {
    id: "resp_larynx_trachea_plate",
    src: assetUrl("/images/anatomy/resp-openstax-larynx-trachea.jpg"),
    kind: "cutaway",
    badgeAr: "الحنجرة والرغامى",
    badgeEn: "Larynx & Trachea",
    titleAr: "غضاريف الحنجرة والحلقات الغضروفية الرغامية والمهماز",
    titleEn: "Larynx Cartilages & Tracheobronchial Tree (OpenStax)",
    captionAr:
      "العظم اللامي والغضروف الدرقي والحلقي والطيات الصوتية وحلقات الرغامى C-shaped وتفرع المهماز (Carina).",
    captionEn:
      "Detailed anatomical illustration of laryngeal cartilages, vocal folds, C-shaped tracheal rings, and carina.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  resp_lungs_gross_plate: {
    id: "resp_lungs_gross_plate",
    src: assetUrl("/images/anatomy/resp-openstax-lungs-gross.jpg"),
    kind: "regional",
    badgeAr: "الرئتان والفصوص",
    badgeEn: "Gross Anatomy of Lungs",
    titleAr: "التشريح العياني للرئتين اليمنى واليسرى والشقوق الرئوية",
    titleEn: "Gross Anatomy of the Right & Left Lungs (OpenStax)",
    captionAr:
      "الفصوص الثلاثة اليمنى مقابل الفصين اليساريين والثلمة القلبية واللسين (Lingula) وغشاء الجنب الحشوي والجداري.",
    captionEn:
      "Comparison of right 3-lobed lung, left 2-lobed lung with cardiac notch, pleural cavity, and diaphragm.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  resp_alveoli_plate: {
    id: "resp_alveoli_plate",
    src: assetUrl("/images/anatomy/resp-openstax-alveoli.jpg"),
    kind: "micro",
    badgeAr: "الأسناخ والغشاء التنفسي",
    badgeEn: "Respiratory Zone & Alveoli",
    titleAr: "القصيبات التنفسية والعناقيد السنخية وشبكة الشعيرات",
    titleEn: "The Respiratory Zone & Alveolar Capillary Network",
    captionAr:
      "القصيبة الانتهائية والتنفسية والأكياس السنخية والخلايا السنخية من النمط الأول والثاني والبلعميات السنخية.",
    captionEn:
      "OpenStax plate of respiratory bronchioles, alveolar sacs, capillary plexus, and respiratory membrane.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  resp_real_lung_micro: {
    id: "resp_real_lung_micro",
    src: assetUrl("/images/anatomy/resp-real-lung-histology.jpg"),
    kind: "specimen",
    badgeAr: "شريحة رئة حقيقية",
    badgeEn: "Real Lung Histology",
    titleAr: "صورة مجهرية حقيقية للأسناخ الرئوية والقصيبة التنفسية (H&E)",
    titleEn: "Real Human Lung Alveoli & Bronchiole Histology Micrograph",
    captionAr:
      "مقطع نسيجي حقيقي يظهر الجدران السنخية الرقيقة جداً والظهارة الحرشفية البسيطة لتسهيل انتشار الغازات.",
    captionEn:
      "Genuine H&E micrograph showing thin alveolar septa, air spaces, and respiratory bronchiole wall.",
    source: "Histology Micrograph · Wikimedia Commons",
  },

  // ======================== 6. URINARY SYSTEM ========================
  urin_overview_plate: {
    id: "urin_overview_plate",
    src: assetUrl("/images/anatomy/urin-openstax-overview.jpg"),
    kind: "regional",
    badgeAr: "الموقع خلف الصفاق",
    badgeEn: "Retroperitoneal Kidneys",
    titleAr: "تموضع الكليتين والحالبين خلف الصفاق بالنسبة للأضلاع والفقرات",
    titleEn: "Retroperitoneal Kidney Position (T12–L3)",
    captionAr:
      "الكلية اليمنى أخفض قليلاً من اليسرى بسبب الكبد، مع حماية الضلع 11 و 12 ومسار الحالبين أمام عضلة البسواس.",
    captionEn:
      "OpenStax posterior view showing vertebral levels T12–L3, 12th rib protection, liver asymmetry, and ureters.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  urin_kidney_plate: {
    id: "urin_kidney_plate",
    src: assetUrl("/images/anatomy/urin-openstax-kidney.jpg"),
    kind: "cutaway",
    badgeAr: "مقطع الكلية الطولي",
    badgeEn: "Kidney Internal Cutaway",
    titleAr: "التشريح المقطعي للكلية: القشرة واللب والأهرامات والكؤوس والحويضة",
    titleEn: "Internal Anatomy of the Kidney (OpenStax)",
    captionAr:
      "المحفظة الكلوية، القشرة، الأهرامات اللبية، الحليمة، الأعمدة الكلوية، الكؤوس الصغرى والكبرى، والحويضة.",
    captionEn:
      "Frontal section displaying renal cortex, medulla pyramids, columns, minor/major calyces, pelvis, and hilum vessels.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  urin_nephron_plate: {
    id: "urin_nephron_plate",
    src: assetUrl("/images/anatomy/urin-openstax-nephron.jpg"),
    kind: "micro",
    badgeAr: "النفرون والأوعية الكلوية",
    badgeEn: "Cortical vs Juxtamedullary Nephron",
    titleAr: "الكُليون القشري ومجاور اللب وشبكة الأوعية المستقيمة",
    titleEn: "Anatomy of the Nephron & Peritubular Capillaries",
    captionAr:
      "الجسيمة الكلوية، الأنبوب القريب، عروة هنلي، الأنبوب البعيد، القناة الجامعة، والشريان الوارد والصادر.",
    captionEn:
      "Detailed OpenStax schematic of cortical and juxtamedullary nephrons, loop of Henle, and vasa recta.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  urin_real_glomerulus_micro: {
    id: "urin_real_glomerulus_micro",
    src: assetUrl("/images/anatomy/urin-real-glomerulus-micro.jpg"),
    kind: "specimen",
    badgeAr: "شريحة كبيبة حقيقية",
    badgeEn: "Real Glomerulus Micrograph",
    titleAr: "صورة مجهرية حقيقية للجسيمة الكلوية ومحفظة بومان (H&E)",
    titleEn: "Real Renal Corpuscle & Bowman's Capsule Histology Micrograph",
    captionAr:
      "مقطع مجهري حقيقي في قشرة الكلية يُظهر خصلة الشعيرات الكبيبية، مسافة بومان البولية، والأنابيب الملتوية.",
    captionEn:
      "Genuine H&E light micrograph of a renal glomerulus, Bowman's urinary space, and proximal/distal tubules.",
    source: "Histology Micrograph · Wikimedia Commons",
  },

  // ======================== 7. ENDOCRINE SYSTEM ========================
  endo_overview_plate: {
    id: "endo_overview_plate",
    src: assetUrl("/images/anatomy/endo-openstax-overview.jpg"),
    kind: "regional",
    badgeAr: "خريطة الغدد الصماء",
    badgeEn: "Endocrine System Map",
    titleAr: "التوزع التشريحي العام للغدد الصماء في الجسم البشري",
    titleEn: "Overview of the Human Endocrine System (OpenStax)",
    captionAr:
      "الغدة الصنوبرية والنخامية وتحت المهاد في القحف، الدرقية وجارات الدرقية بالعنق، الكظرية والبنكرياس والغدد التناسلية.",
    captionEn:
      "University overview mapping hypothalamus, pituitary, pineal, thyroid, parathyroids, adrenals, pancreas, and gonads.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  endo_pituitary_plate: {
    id: "endo_pituitary_plate",
    src: assetUrl("/images/anatomy/endo-openstax-pituitary.jpg"),
    kind: "cutaway",
    badgeAr: "المحور الوطائي النخامي",
    badgeEn: "Hypothalamus–Pituitary Axis",
    titleAr: "تحت المهاد والجملة البابية النخامية والفصان الأمامي والخلفي",
    titleEn: "Hypothalamus and Pituitary Complex (OpenStax)",
    captionAr:
      "الفص الأمامي الغدي (Adenohypophysis) عبر الأوعية البابية، والفص الخلفي العصبي (ADH و Oxytocin) عبر السويقة.",
    captionEn:
      "Neuroendocrine diagram of hypothalamic nuclei, hypophyseal portal system, anterior and posterior pituitary lobes.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  endo_thyroid_plate: {
    id: "endo_thyroid_plate",
    src: assetUrl("/images/anatomy/endo-openstax-thyroid.jpg"),
    kind: "cutaway",
    badgeAr: "الدرقية وجارات الدرقية",
    badgeEn: "Thyroid & Parathyroids",
    titleAr: "الغدة الدرقية والغدد جارات الدرقية الأربع وشريحة الجريبات",
    titleEn: "Thyroid Gland, Parathyroids & Follicle Histology (OpenStax)",
    captionAr:
      "المنظر الأمامي للبرزخ والفصين والمنظر الخلفي لجارات الدرقية مع شريحة الحويصلات الدرقية والغرواني.",
    captionEn:
      "Anterior/posterior anatomical plate pairing superior/inferior thyroid arteries, 4 parathyroids, and colloid histology.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  endo_adrenal_plate: {
    id: "endo_adrenal_plate",
    src: assetUrl("/images/anatomy/endo-openstax-adrenal.jpg"),
    kind: "cutaway",
    badgeAr: "الكظرية (GFR)",
    badgeEn: "Adrenal Cortex & Medulla",
    titleAr: "مقطع الغدة الكظرية: المناطق الثلاث للقشرة ولب الكظر",
    titleEn: "Adrenal Gland Zones (Glomerulosa, Fasciculata, Reticularis)",
    captionAr:
      "التدرج النسيجي من الخارج للداخل (GFR): الكبيبية (الألدوستيرون)، الحزمية (الكورتيزول)، الشبكية (الأندروجينات)، واللب (الأدرينالين).",
    captionEn:
      "Cutaway and histological zoning of adrenal cortex layers and chromaffin catecholamine-secreting medulla.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  endo_real_thyroid_micro: {
    id: "endo_real_thyroid_micro",
    src: assetUrl("/images/anatomy/endo-real-thyroid-micro.jpg"),
    kind: "specimen",
    badgeAr: "شريحة درقية حقيقية",
    badgeEn: "Real Thyroid Histology",
    titleAr: "صورة مجهرية حقيقية لجريبات الغدة الدرقية والغرواني (H&E)",
    titleEn: "Real Thyroid Follicles & Colloid Histology Micrograph",
    captionAr:
      "مقطع مجهري حقيقي يُظهر الظهارة الجريبية المكعبة المحيطة بمادة الثيروغلوبولين الغروانية الوردية.",
    captionEn:
      "Genuine H&E light micrograph displaying thyroglobulin-filled colloid follicles and cuboidal follicular epithelium.",
    source: "Histology Micrograph · Wikimedia Commons",
  },

  // ======================== 8. LYMPHATIC & IMMUNE SYSTEM ========================
  lymph_overview_plate: {
    id: "lymph_overview_plate",
    src: assetUrl("/images/anatomy/lymph-openstax-overview.jpg"),
    kind: "regional",
    badgeAr: "الشبكة اللمفاوية الكبرى",
    badgeEn: "Lymphatic System Map",
    titleAr: "خريطة الأوعية اللمفاوية والقناة الصدرية والغدة الزعترية والطحال",
    titleEn: "Anatomy of the Lymphatic & Immune System (OpenStax)",
    captionAr:
      "مصارف العقد العنقية والإبطية والإربية، والقناة الصدرية في الزاوية الوريدية اليسرى مقابل القناة اليمنى.",
    captionEn:
      "Systemic overview of lymphatic trunks, thoracic & right ducts, thymus, spleen, and regional node basins.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  lymph_node_plate: {
    id: "lymph_node_plate",
    src: assetUrl("/images/anatomy/lymph-openstax-node.jpg"),
    kind: "cutaway",
    badgeAr: "العقدة اللمفاوية",
    badgeEn: "Lymph Node Cutaway",
    titleAr: "البنية التشريحية للعقدة اللمفاوية: القشرة والمراكز المنتشة واللب",
    titleEn: "Structure of a Lymph Node (OpenStax)",
    captionAr:
      "الأوعية الواردة عبر المحفظة، الجريب اللمفاوي B-cells في القشرة، المنطقة جنب القشرية T-cells، والحبال اللبية والوعاء الصادر في السرة.",
    captionEn:
      "Cutaway illustrating afferent lymphatics, subcapsular sinus, germinal centers, paracortex, medulla, and efferent vessel.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  lymph_spleen_plate: {
    id: "lymph_spleen_plate",
    src: assetUrl("/images/anatomy/lymph-openstax-spleen.jpg"),
    kind: "cutaway",
    badgeAr: "الطحال (اللب الأبيض والأحمر)",
    badgeEn: "Spleen Cutaway",
    titleAr: "الطحال: السرة الطحالية واللب الأبيض المناعي واللب الأحمر الدموي",
    titleEn: "Anatomy of the Spleen & Splenic Pulp (OpenStax)",
    captionAr:
      "اللب الأبيض (أغماد PALS والأجراب اللمفاوية) حول الشرايين المركزية مقابل الجيوب الوريدية باللب الأحمر لتنقية كريات الدم الهرمة.",
    captionEn:
      "Detailed OpenStax diagram of splenic capsule, trabeculae, white pulp lymphoid follicles, and red pulp sinusoids.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  lymph_real_node_micro: {
    id: "lymph_real_node_micro",
    src: assetUrl("/images/anatomy/lymph-real-node-micro.jpg"),
    kind: "specimen",
    badgeAr: "شريحة عقدة لمفية",
    badgeEn: "Real Lymph Node Slide",
    titleAr: "صورة مجهرية حقيقية لقشرة العقدة اللمفاوية والمركز المنتش (H&E)",
    titleEn: "Real Lymph Node Cortex & Germinal Center Histology",
    captionAr:
      "مقطع نسيجي حقيقي يُظهر المحفظة الليفية والجيب تحت المحفظة والجريبات اللمفاوية بمراكزها المنتشة الفاتحة.",
    captionEn:
      "Genuine H&E micrograph highlighting lymphoid follicles, pale germinal centers, mantle zone, and subcapsular sinus.",
    source: "Histology Micrograph · Wikimedia Commons",
  },

  // ======================== 9. REPRODUCTIVE SYSTEM ========================
  repro_male_plate: {
    id: "repro_male_plate",
    src: assetUrl("/images/anatomy/repro-openstax-male.jpg"),
    kind: "regional",
    badgeAr: "التشريح الحوضي الذكري",
    badgeEn: "Male Reproductive System",
    titleAr: "المقطع السهمي للجهاز التناسلي الذكري والغدد الملحقة",
    titleEn: "Sagittal View of the Male Reproductive System (OpenStax)",
    captionAr:
      "الخصية والبربخ والأسهر والحويصلة المنوية والبروستات والغدة البصلية الإحليلية ومجرى الإحليل ثلاثي الأجزاء.",
    captionEn:
      "OpenStax sagittal section showing testis, epididymis, ductus deferens, seminal vesicle, prostate, and urethra.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  repro_female_plate: {
    id: "repro_female_plate",
    src: assetUrl("/images/anatomy/repro-openstax-female.jpg"),
    kind: "cutaway",
    badgeAr: "الرحم والمبيض والبوق",
    badgeEn: "Female Pelvis & Histology",
    titleAr: "الرحم وعنق الرحم وقناتا فالوب والمبيضان مع شرائح مجهرية حقيقية",
    titleEn: "Ovaries, Uterine Tubes, Uterus & Wall Histology (OpenStax)",
    captionAr:
      "المقطع الإكليلي للرحم (بطانة، عضل، مصلية) والبوق والأربطة المدعمة مع شريحتين مجهريتين حقيقيتين للمبيض والرحم.",
    captionEn:
      "OpenStax coronal cutaway paired with real H&E histology of ovarian cortex and uterine endometrium/myometrium.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  repro_ovary_follicle_plate: {
    id: "repro_ovary_follicle_plate",
    src: assetUrl("/images/anatomy/repro-openstax-ovary-uterus.jpg"),
    kind: "micro",
    badgeAr: "تطور الجريبات المبيضية",
    badgeEn: "Folliculogenesis & Ovulation",
    titleAr: "مراحل تطور الجريبات المبيضية والجسم الأصفر مع شريحة جريب ثانوي",
    titleEn: "Stages of Folliculogenesis & Ovarian Micrograph (OpenStax)",
    captionAr:
      "من الجريب البدائي إلى الجريب الناضج (غراف) والإباضة والجسم الأصفر، مرفقاً بمقطع مجهري حقيقي للجريب الثانوي.",
    captionEn:
      "Progression from primordial follicle to ovulation and corpus luteum with an authentic secondary follicle micrograph.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  repro_real_testis_micro: {
    id: "repro_real_testis_micro",
    src: assetUrl("/images/anatomy/repro-real-testis-micro.jpg"),
    kind: "specimen",
    badgeAr: "شريحة خصية حقيقية",
    badgeEn: "Real Testis Histology",
    titleAr: "صورة مجهرية حقيقية للأنابيب المنوية وخلايا لايديغ الخلالية (H&E)",
    titleEn: "Real Seminiferous Tubules & Leydig Cells Micrograph",
    captionAr:
      "مقطع نسيجي حقيقي في الخصية يُظهر تدرج تكون النطاف داخل الأنابيب المنوية وخلايا لايديغ المفرزة للتستوستيرون بينها.",
    captionEn:
      "Genuine H&E light micrograph displaying spermatogenic lineage, Sertoli cells, and interstitial Leydig clusters.",
    source: "Histology Micrograph · Wikimedia Commons",
  },

  // ======================== 10. INTEGUMENTARY SYSTEM ========================
  integ_skin_layers_plate: {
    id: "integ_skin_layers_plate",
    src: assetUrl("/images/anatomy/integ-openstax-skin-layers.jpg"),
    kind: "cutaway",
    badgeAr: "مقطع الجلد ثلاثي الطبقات",
    badgeEn: "3D Skin Cutaway",
    titleAr: "البنية الطبقية الكاملة للجلد: البشرة والأدمة وتحت الأدمة والمستقبلات",
    titleEn: "Layers of the Skin & Cutaneous Receptors (OpenStax)",
    captionAr:
      "البشرة والأدمة الحليمية والشبكية وجسيمات مايسنر وباشيني والضفائر الوعائية والنسيج الشحمي تحت الجلد.",
    captionEn:
      "OpenStax 3D block illustrating epidermis, papillary/reticular dermis, hypodermis, hair shaft, and sensory corpuscles.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  integ_epidermis_plate: {
    id: "integ_epidermis_plate",
    src: assetUrl("/images/anatomy/integ-openstax-epidermis.jpg"),
    kind: "micro",
    badgeAr: "طبقات البشرة الخمس",
    badgeEn: "5 Strata of Epidermis",
    titleAr: "الطبقات الخمس للبشرة (CLGSB) والخلايا الصباغية ولانغرهانس وميركل",
    titleEn: "Layers of the Epidermis & Melanin Micrograph (OpenStax)",
    captionAr:
      "القاعدية، الشائكة، الحبيبية، الشفافة (في الجلد السميك فقط)، والقرنية، مرفقة بمقطع مجهري حقيقي.",
    captionEn:
      "Stratum basale through stratum corneum with melanocytes, Langerhans dendritic cells, and real epidermal micrograph.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  integ_glands_plate: {
    id: "integ_glands_plate",
    src: assetUrl("/images/anatomy/integ-openstax-glands.jpg"),
    kind: "cutaway",
    badgeAr: "جريب الشعر والغدد",
    badgeEn: "Hair Follicle & Glands",
    titleAr: "جريب الشعر وناصبة الشعر والغدد الزهمية والعرقية",
    titleEn: "Hair Follicle, Sebaceous & Eccrine Sweat Glands (OpenStax)",
    captionAr:
      "بصلة الشعرة والحليمة الأدمية وعضلة ناصبة الشعر الملساء والغدة الزهمية المفرزة للزهم والغدة العرقية الناتحة.",
    captionEn:
      "Anatomical plate showing hair bulb matrix, arrector pili muscle, holocrine sebaceous gland, and eccrine coil.",
    source: "OpenStax Anatomy & Physiology 2e (CC-BY 4.0)",
  },
  integ_real_skin_micro: {
    id: "integ_real_skin_micro",
    src: assetUrl("/images/anatomy/integ-real-skin-micro.jpg"),
    kind: "specimen",
    badgeAr: "شريحة جلد حقيقية",
    badgeEn: "Real Skin Histology",
    titleAr: "صورة مجهرية حقيقية للبشرة والأدمة الحليمية والأدمة الشبكية (H&E)",
    titleEn: "Real Skin Epidermis, Papillary & Reticular Dermis Micrograph",
    captionAr:
      "مقطع نسيجي حقيقي يوضح الحليمات الأدمية والأوتاد البشرية (Rete ridges) وطبقات الكيراتين السطحية والكولاجين العميق.",
    captionEn:
      "Genuine H&E light micrograph delineating epidermal strata, dermal papillae, and dense irregular reticular dermis.",
    source: "Histology Micrograph · Wikimedia Commons",
  },
};

export function getUniversityAtlasImagesForSelection(params: {
  mode: "skeleton" | "muscles" | "nervous" | VisceralSystemId;
  bone?: BoneRecord | null;
  muscle?: MuscleRecord | null;
  nerve?: NerveRecord | null;
  visceral?: VisceralRecord | null;
}): UniversityAtlasImage[] {
  const { mode, bone, muscle, nerve, visceral } = params;
  const list: UniversityAtlasImage[] = [];

  if (mode === "skeleton") {
    const region: BoneRegionId = bone?.region ?? "lower_limb";
    const isFlat =
      bone &&
      (bone.classification === "flat" ||
        bone.classification === "irregular" ||
        bone.classification === "sesamoid");

    if (region === "skull") {
      list.push(
        ATLAS_LIBRARY.bone_skull_plate,
        ATLAS_LIBRARY.bone_flat_plate,
        ATLAS_LIBRARY.bone_real_skull,
        ATLAS_LIBRARY.bone_real_osteon_micro,
      );
    } else if (region === "spine") {
      list.push(
        ATLAS_LIBRARY.bone_spine_plate,
        ATLAS_LIBRARY.bone_vertebra_plate,
        ATLAS_LIBRARY.bone_spongy_plate,
        ATLAS_LIBRARY.bone_real_osteon_micro,
      );
    } else if (region === "thorax") {
      list.push(
        ATLAS_LIBRARY.bone_thorax_plate,
        ATLAS_LIBRARY.bone_flat_plate,
        ATLAS_LIBRARY.bone_compact_plate,
        ATLAS_LIBRARY.bone_real_skeleton,
      );
    } else if (region === "upper_limb") {
      list.push(
        ATLAS_LIBRARY.bone_upper_plate,
        isFlat ? ATLAS_LIBRARY.bone_flat_plate : ATLAS_LIBRARY.bone_long_plate,
        ATLAS_LIBRARY.bone_compact_plate,
        ATLAS_LIBRARY.bone_real_osteon_micro,
      );
    } else if (region === "pelvis") {
      list.push(
        ATLAS_LIBRARY.bone_pelvis_plate,
        ATLAS_LIBRARY.bone_flat_plate,
        ATLAS_LIBRARY.bone_spongy_plate,
        ATLAS_LIBRARY.bone_real_femur_cut,
      );
    } else {
      list.push(
        ATLAS_LIBRARY.bone_lower_plate,
        ATLAS_LIBRARY.bone_long_plate,
        ATLAS_LIBRARY.bone_real_femur_cut,
        ATLAS_LIBRARY.bone_real_osteon_micro,
      );
    }
    return list;
  }

  if (mode === "muscles") {
    const region: MuscleRegionId = muscle?.region ?? "upper_limb";
    if (region === "head_neck") {
      list.push(
        ATLAS_LIBRARY.muscle_head_plate,
        ATLAS_LIBRARY.muscle_org_plate,
        ATLAS_LIBRARY.muscle_real_histology,
        ATLAS_LIBRARY.muscle_sarcomere_plate,
      );
    } else if (region === "thorax_abdomen") {
      list.push(
        ATLAS_LIBRARY.muscle_thorax_plate,
        ATLAS_LIBRARY.muscle_fibers_plate,
        ATLAS_LIBRARY.muscle_real_histology,
        ATLAS_LIBRARY.muscle_org_plate,
      );
    } else if (region === "back_shoulder") {
      list.push(
        ATLAS_LIBRARY.muscle_back_plate,
        ATLAS_LIBRARY.muscle_fibers_plate,
        ATLAS_LIBRARY.muscle_real_micrograph,
        ATLAS_LIBRARY.muscle_org_plate,
      );
    } else if (region === "upper_limb") {
      const isForearm =
        muscle?.id.includes("forearm") || muscle?.id.includes("hand");
      list.push(
        isForearm ? ATLAS_LIBRARY.muscle_forearm_plate : ATLAS_LIBRARY.muscle_upper_plate,
        ATLAS_LIBRARY.muscle_fibers_plate,
        ATLAS_LIBRARY.muscle_real_histology,
        ATLAS_LIBRARY.muscle_org_plate,
      );
    } else if (region === "pelvis_thigh") {
      list.push(
        ATLAS_LIBRARY.muscle_thigh_plate,
        ATLAS_LIBRARY.muscle_fibers_plate,
        ATLAS_LIBRARY.muscle_real_histology,
        ATLAS_LIBRARY.muscle_sarcomere_plate,
      );
    } else {
      list.push(
        ATLAS_LIBRARY.muscle_leg_plate,
        ATLAS_LIBRARY.muscle_fibers_plate,
        ATLAS_LIBRARY.muscle_real_micrograph,
        ATLAS_LIBRARY.muscle_org_plate,
      );
    }
    return list;
  }

  if (mode === "nervous") {
    // Nervous System
    const region: NerveRegionId = nerve?.region ?? "brain_lobes";
    if (region === "brain_lobes") {
      list.push(
        ATLAS_LIBRARY.nerve_brain_lobes_plate,
        ATLAS_LIBRARY.nerve_meninges_plate,
        ATLAS_LIBRARY.nerve_real_brain_sagittal,
        ATLAS_LIBRARY.nerve_neuron_plate,
      );
    } else if (region === "brainstem_cord") {
      list.push(
        ATLAS_LIBRARY.nerve_brainstem_plate,
        ATLAS_LIBRARY.nerve_spinal_cross_plate,
        ATLAS_LIBRARY.nerve_real_spinal_micro,
        ATLAS_LIBRARY.nerve_real_brain_sagittal,
      );
    } else if (region === "cranial_nerves") {
      list.push(
        ATLAS_LIBRARY.nerve_cranial_plate,
        ATLAS_LIBRARY.nerve_brainstem_plate,
        ATLAS_LIBRARY.nerve_real_brain_sagittal,
        ATLAS_LIBRARY.nerve_neuron_plate,
      );
    } else if (region === "thoracic_autonomic") {
      list.push(
        ATLAS_LIBRARY.nerve_autonomic_plate,
        ATLAS_LIBRARY.nerve_spinal_cross_plate,
        ATLAS_LIBRARY.nerve_tissue_micro_plate,
        ATLAS_LIBRARY.nerve_real_peripheral_micro,
      );
    } else if (region === "brachial_upper") {
      list.push(
        ATLAS_LIBRARY.nerve_brachial_plate,
        ATLAS_LIBRARY.nerve_trunk_plate,
        ATLAS_LIBRARY.nerve_real_peripheral_micro,
        ATLAS_LIBRARY.nerve_neuron_plate,
      );
    } else {
      list.push(
        ATLAS_LIBRARY.nerve_lumbosacral_plate,
        ATLAS_LIBRARY.nerve_trunk_plate,
        ATLAS_LIBRARY.nerve_real_peripheral_micro,
        ATLAS_LIBRARY.nerve_neuron_plate,
      );
    }
    return list;
  }

  // ==================== 7 NEW VISCERAL SYSTEMS ====================
  if (mode === "cardiovascular") {
    if (visceral?.id === "cv-coronary") {
      list.push(
        ATLAS_LIBRARY.cv_coronary_plate,
        ATLAS_LIBRARY.cv_heart_internal_plate,
        ATLAS_LIBRARY.cv_real_cardiac_micro,
        ATLAS_LIBRARY.cv_heart_anatomy_plate,
      );
    } else if (visceral?.region === "heart_coronary") {
      list.push(
        ATLAS_LIBRARY.cv_heart_internal_plate,
        ATLAS_LIBRARY.cv_heart_anatomy_plate,
        ATLAS_LIBRARY.cv_coronary_plate,
        ATLAS_LIBRARY.cv_real_cardiac_micro,
      );
    } else {
      list.push(
        ATLAS_LIBRARY.cv_circulation_plate,
        ATLAS_LIBRARY.cv_heart_internal_plate,
        ATLAS_LIBRARY.cv_coronary_plate,
        ATLAS_LIBRARY.cv_real_cardiac_micro,
      );
    }
    return list;
  }

  if (mode === "respiratory") {
    if (visceral?.region === "upper_airway") {
      list.push(
        ATLAS_LIBRARY.resp_upper_airway_plate,
        ATLAS_LIBRARY.resp_larynx_trachea_plate,
        ATLAS_LIBRARY.resp_lungs_gross_plate,
        ATLAS_LIBRARY.resp_real_lung_micro,
      );
    } else if (visceral?.id === "resp-alveoli") {
      list.push(
        ATLAS_LIBRARY.resp_alveoli_plate,
        ATLAS_LIBRARY.resp_real_lung_micro,
        ATLAS_LIBRARY.resp_lungs_gross_plate,
        ATLAS_LIBRARY.resp_larynx_trachea_plate,
      );
    } else {
      list.push(
        ATLAS_LIBRARY.resp_lungs_gross_plate,
        ATLAS_LIBRARY.resp_larynx_trachea_plate,
        ATLAS_LIBRARY.resp_alveoli_plate,
        ATLAS_LIBRARY.resp_real_lung_micro,
      );
    }
    return list;
  }

  if (mode === "urinary") {
    if (visceral?.id === "urin-nephron") {
      list.push(
        ATLAS_LIBRARY.urin_nephron_plate,
        ATLAS_LIBRARY.urin_real_glomerulus_micro,
        ATLAS_LIBRARY.urin_kidney_plate,
        ATLAS_LIBRARY.urin_overview_plate,
      );
    } else {
      list.push(
        ATLAS_LIBRARY.urin_kidney_plate,
        ATLAS_LIBRARY.urin_overview_plate,
        ATLAS_LIBRARY.urin_nephron_plate,
        ATLAS_LIBRARY.urin_real_glomerulus_micro,
      );
    }
    return list;
  }

  if (mode === "endocrine") {
    if (visceral?.region === "cranial_endo") {
      list.push(
        ATLAS_LIBRARY.endo_pituitary_plate,
        ATLAS_LIBRARY.endo_overview_plate,
        ATLAS_LIBRARY.endo_thyroid_plate,
        ATLAS_LIBRARY.endo_real_thyroid_micro,
      );
    } else if (visceral?.region === "cervical_endo") {
      list.push(
        ATLAS_LIBRARY.endo_thyroid_plate,
        ATLAS_LIBRARY.endo_real_thyroid_micro,
        ATLAS_LIBRARY.endo_overview_plate,
        ATLAS_LIBRARY.endo_pituitary_plate,
      );
    } else {
      list.push(
        ATLAS_LIBRARY.endo_adrenal_plate,
        ATLAS_LIBRARY.endo_overview_plate,
        ATLAS_LIBRARY.endo_pituitary_plate,
        ATLAS_LIBRARY.endo_real_thyroid_micro,
      );
    }
    return list;
  }

  if (mode === "lymphatic") {
    if (visceral?.id === "lymph-spleen") {
      list.push(
        ATLAS_LIBRARY.lymph_spleen_plate,
        ATLAS_LIBRARY.lymph_overview_plate,
        ATLAS_LIBRARY.lymph_node_plate,
        ATLAS_LIBRARY.lymph_real_node_micro,
      );
    } else {
      list.push(
        ATLAS_LIBRARY.lymph_overview_plate,
        ATLAS_LIBRARY.lymph_node_plate,
        ATLAS_LIBRARY.lymph_real_node_micro,
        ATLAS_LIBRARY.lymph_spleen_plate,
      );
    }
    return list;
  }

  if (mode === "reproductive") {
    if (visceral?.reproSex === "male") {
      list.push(
        ATLAS_LIBRARY.repro_male_plate,
        ATLAS_LIBRARY.repro_real_testis_micro,
        ATLAS_LIBRARY.repro_female_plate,
        ATLAS_LIBRARY.repro_ovary_follicle_plate,
      );
    } else {
      list.push(
        ATLAS_LIBRARY.repro_female_plate,
        ATLAS_LIBRARY.repro_ovary_follicle_plate,
        ATLAS_LIBRARY.repro_male_plate,
        ATLAS_LIBRARY.repro_real_testis_micro,
      );
    }
    return list;
  }

  // Integumentary System
  if (visceral?.region === "epidermis_layer") {
    list.push(
      ATLAS_LIBRARY.integ_epidermis_plate,
      ATLAS_LIBRARY.integ_skin_layers_plate,
      ATLAS_LIBRARY.integ_real_skin_micro,
      ATLAS_LIBRARY.integ_glands_plate,
    );
  } else if (visceral?.region === "appendages_subcutis") {
    list.push(
      ATLAS_LIBRARY.integ_glands_plate,
      ATLAS_LIBRARY.integ_skin_layers_plate,
      ATLAS_LIBRARY.integ_real_skin_micro,
      ATLAS_LIBRARY.integ_epidermis_plate,
    );
  } else {
    list.push(
      ATLAS_LIBRARY.integ_skin_layers_plate,
      ATLAS_LIBRARY.integ_real_skin_micro,
      ATLAS_LIBRARY.integ_epidermis_plate,
      ATLAS_LIBRARY.integ_glands_plate,
    );
  }
  return list;
}
