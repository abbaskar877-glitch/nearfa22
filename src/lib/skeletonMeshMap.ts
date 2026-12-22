import type { BoneRegionId } from "./anatomyData";

export type AnatomicalSide = "left" | "right" | "midline";
export type SkeletonMaterialKind = "bone" | "cartilage" | "disc";
export type SkeletonRegionGroupKey =
  | "skull"
  | "spine"
  | "thorax"
  | "upper_left"
  | "upper_right"
  | "pelvis"
  | "lower_left"
  | "lower_right";

export interface MeshAnatomyInfo {
  meshName: string;
  boneId: string;
  side: AnatomicalSide;
  region: BoneRegionId;
  regionGroupKey: SkeletonRegionGroupKey;
  kind: SkeletonMaterialKind;
  nameEn: string;
  nameAr: string;
}

const ORDINALS: Array<{ enKey: string; enTitle: string; ar: string; num: number }> = [
  { enKey: "first", enTitle: "First", ar: "الأول", num: 1 },
  { enKey: "second", enTitle: "Second", ar: "الثاني", num: 2 },
  { enKey: "third", enTitle: "Third", ar: "الثالث", num: 3 },
  { enKey: "fourth", enTitle: "Fourth", ar: "الرابع", num: 4 },
  { enKey: "fifth", enTitle: "Fifth", ar: "الخامس", num: 5 },
  { enKey: "sixth", enTitle: "Sixth", ar: "السادس", num: 6 },
  { enKey: "seventh", enTitle: "Seventh", ar: "السابع", num: 7 },
  { enKey: "eighth", enTitle: "Eighth", ar: "الثامن", num: 8 },
  { enKey: "ninth", enTitle: "Ninth", ar: "التاسع", num: 9 },
  { enKey: "tenth", enTitle: "Tenth", ar: "العاشر", num: 10 },
  { enKey: "eleventh", enTitle: "Eleventh", ar: "الحادي عشر", num: 11 },
  { enKey: "twelfth", enTitle: "Twelfth", ar: "الثاني عشر", num: 12 },
];

const ORDINALS_FEM: string[] = [
  "الأولى",
  "الثانية",
  "الثالثة",
  "الرابعة",
  "الخامسة",
  "السادسة",
  "السابعة",
  "الثامنة",
  "التاسعة",
  "العاشرة",
  "الحادية عشرة",
  "الثانية عشرة",
];

function sideEnPrefix(side: AnatomicalSide): string {
  return side === "right" ? "Right" : side === "left" ? "Left" : "";
}

function sideArAdjMasc(side: AnatomicalSide): string {
  return side === "right" ? "الأيمن" : side === "left" ? "الأيسر" : "";
}

function sideArAdjFem(side: AnatomicalSide): string {
  return side === "right" ? "اليمنى" : side === "left" ? "اليسرى" : "";
}

function toTitleCaseFromSlug(slug: string): string {
  return slug
    .split("-")
    .map((w) => {
      if (/^[ctls]\d+$/i.test(w)) return w.toUpperCase();
      if (w === "of") return "of";
      return w.charAt(0).toUpperCase() + w.slice(1);
    })
    .join(" ");
}

const EXACT_MAP: Record<string, Omit<MeshAnatomyInfo, "meshName">> = {
  // Skull & Hyoid
  "frontal-bone": {
    boneId: "frontal",
    side: "midline",
    region: "skull",
    regionGroupKey: "skull",
    kind: "bone",
    nameEn: "Frontal Bone",
    nameAr: "العظم الجبهي",
  },
  "right-parietal-bone": {
    boneId: "parietal",
    side: "right",
    region: "skull",
    regionGroupKey: "skull",
    kind: "bone",
    nameEn: "Right Parietal Bone",
    nameAr: "العظم الجداري الأيمن",
  },
  "left-parietal-bone": {
    boneId: "parietal",
    side: "left",
    region: "skull",
    regionGroupKey: "skull",
    kind: "bone",
    nameEn: "Left Parietal Bone",
    nameAr: "العظم الجداري الأيسر",
  },
  "occipital-bone": {
    boneId: "occipital",
    side: "midline",
    region: "skull",
    regionGroupKey: "skull",
    kind: "bone",
    nameEn: "Occipital Bone",
    nameAr: "العظم القذالي",
  },
  "right-temporal-bone": {
    boneId: "temporal",
    side: "right",
    region: "skull",
    regionGroupKey: "skull",
    kind: "bone",
    nameEn: "Right Temporal Bone",
    nameAr: "العظم الصدغي الأيمن",
  },
  "left-temporal-bone": {
    boneId: "temporal",
    side: "left",
    region: "skull",
    regionGroupKey: "skull",
    kind: "bone",
    nameEn: "Left Temporal Bone",
    nameAr: "العظم الصدغي الأيسر",
  },
  "sphenoid-bone": {
    boneId: "sphenoid",
    side: "midline",
    region: "skull",
    regionGroupKey: "skull",
    kind: "bone",
    nameEn: "Sphenoid Bone",
    nameAr: "العظم الوتدي",
  },
  "ethmoid-bone": {
    boneId: "ethmoid",
    side: "midline",
    region: "skull",
    regionGroupKey: "skull",
    kind: "bone",
    nameEn: "Ethmoid Bone",
    nameAr: "العظم الغربالي",
  },
  "right-nasal-bone": {
    boneId: "nasal",
    side: "right",
    region: "skull",
    regionGroupKey: "skull",
    kind: "bone",
    nameEn: "Right Nasal Bone",
    nameAr: "العظم الأنفي الأيمن",
  },
  "left-nasal-bone": {
    boneId: "nasal",
    side: "left",
    region: "skull",
    regionGroupKey: "skull",
    kind: "bone",
    nameEn: "Left Nasal Bone",
    nameAr: "العظم الأنفي الأيسر",
  },
  "right-lacrimal-bone": {
    boneId: "lacrimal",
    side: "right",
    region: "skull",
    regionGroupKey: "skull",
    kind: "bone",
    nameEn: "Right Lacrimal Bone",
    nameAr: "العظم الدمعي الأيمن",
  },
  "left-lacrimal-bone": {
    boneId: "lacrimal",
    side: "left",
    region: "skull",
    regionGroupKey: "skull",
    kind: "bone",
    nameEn: "Left Lacrimal Bone",
    nameAr: "العظم الدمعي الأيسر",
  },
  "right-zygomatic-bone": {
    boneId: "zygomatic",
    side: "right",
    region: "skull",
    regionGroupKey: "skull",
    kind: "bone",
    nameEn: "Right Zygomatic Bone",
    nameAr: "العظم الوجني الأيمن",
  },
  "left-zygomatic-bone": {
    boneId: "zygomatic",
    side: "left",
    region: "skull",
    regionGroupKey: "skull",
    kind: "bone",
    nameEn: "Left Zygomatic Bone",
    nameAr: "العظم الوجني الأيسر",
  },
  "right-maxilla": {
    boneId: "maxilla",
    side: "right",
    region: "skull",
    regionGroupKey: "skull",
    kind: "bone",
    nameEn: "Right Maxilla",
    nameAr: "الفك العلوي الأيمن",
  },
  "left-maxilla": {
    boneId: "maxilla",
    side: "left",
    region: "skull",
    regionGroupKey: "skull",
    kind: "bone",
    nameEn: "Left Maxilla",
    nameAr: "الفك العلوي الأيسر",
  },
  "right-palatine-bone": {
    boneId: "palatine",
    side: "right",
    region: "skull",
    regionGroupKey: "skull",
    kind: "bone",
    nameEn: "Right Palatine Bone",
    nameAr: "العظم الحنكي الأيمن",
  },
  "left-palatine-bone": {
    boneId: "palatine",
    side: "left",
    region: "skull",
    regionGroupKey: "skull",
    kind: "bone",
    nameEn: "Left Palatine Bone",
    nameAr: "العظم الحنكي الأيسر",
  },
  "right-inferior-nasal-concha": {
    boneId: "inferior_nasal_concha",
    side: "right",
    region: "skull",
    regionGroupKey: "skull",
    kind: "bone",
    nameEn: "Right Inferior Nasal Concha",
    nameAr: "القرين الأنفي السفلي الأيمن",
  },
  "left-inferior-nasal-concha": {
    boneId: "inferior_nasal_concha",
    side: "left",
    region: "skull",
    regionGroupKey: "skull",
    kind: "bone",
    nameEn: "Left Inferior Nasal Concha",
    nameAr: "القرين الأنفي السفلي الأيسر",
  },
  vomer: {
    boneId: "vomer",
    side: "midline",
    region: "skull",
    regionGroupKey: "skull",
    kind: "bone",
    nameEn: "Vomer",
    nameAr: "عظم الميكعة",
  },
  mandible: {
    boneId: "mandible",
    side: "midline",
    region: "skull",
    regionGroupKey: "skull",
    kind: "bone",
    nameEn: "Mandible",
    nameAr: "عظم الفك السفلي",
  },
  "hyoid-bone": {
    boneId: "hyoid",
    side: "midline",
    region: "skull",
    regionGroupKey: "skull",
    kind: "bone",
    nameEn: "Hyoid Bone",
    nameAr: "العظم اللامي",
  },

  // Spine
  "atlas-c1": {
    boneId: "cervical_vertebrae",
    side: "midline",
    region: "spine",
    regionGroupKey: "spine",
    kind: "bone",
    nameEn: "Atlas (C1)",
    nameAr: "فقرة الأطلس (العنقية الأولى C1)",
  },
  "axis-c2": {
    boneId: "cervical_vertebrae",
    side: "midline",
    region: "spine",
    regionGroupKey: "spine",
    kind: "bone",
    nameEn: "Axis (C2)",
    nameAr: "فقرة المحور (العنقية الثانية C2)",
  },
  sacrum: {
    boneId: "sacrum",
    side: "midline",
    region: "spine",
    regionGroupKey: "spine",
    kind: "bone",
    nameEn: "Sacrum",
    nameAr: "عظم العَجُز",
  },

  // Sternum
  "manubrium-of-sternum": {
    boneId: "sternum",
    side: "midline",
    region: "thorax",
    regionGroupKey: "thorax",
    kind: "bone",
    nameEn: "Manubrium of Sternum",
    nameAr: "قبضة القص",
  },
  "body-of-sternum": {
    boneId: "sternum",
    side: "midline",
    region: "thorax",
    regionGroupKey: "thorax",
    kind: "bone",
    nameEn: "Body of Sternum",
    nameAr: "جسم عظم القص",
  },
  "xiphoid-process": {
    boneId: "sternum",
    side: "midline",
    region: "thorax",
    regionGroupKey: "thorax",
    kind: "bone",
    nameEn: "Xiphoid Process",
    nameAr: "النتوء الرهابي لعظم القص",
  },

  // Pelvis
  "right-hip-bone": {
    boneId: "pelvic_bone",
    side: "right",
    region: "pelvis",
    regionGroupKey: "pelvis",
    kind: "bone",
    nameEn: "Right Hip Bone (Os Coxae)",
    nameAr: "عظم الورك الأيمن (الحوض)",
  },
  "left-hip-bone": {
    boneId: "pelvic_bone",
    side: "left",
    region: "pelvis",
    regionGroupKey: "pelvis",
    kind: "bone",
    nameEn: "Left Hip Bone (Os Coxae)",
    nameAr: "عظم الورك الأيسر (الحوض)",
  },
};

const CARPAL_AR: Record<string, { en: string; ar: string }> = {
  scaphoid: { en: "Scaphoid", ar: "العظم القاربي" },
  lunate: { en: "Lunate", ar: "العظم الهلالي" },
  triquetral: { en: "Triquetral", ar: "العظم المثلثي" },
  pisiform: { en: "Pisiform", ar: "العظم الحمصي" },
  trapezium: { en: "Trapezium", ar: "العظم المربعي" },
  trapezoid: { en: "Trapezoid", ar: "العظم شبه المنحرف" },
  capitate: { en: "Capitate", ar: "العظم الكبير" },
  hamate: { en: "Hamate", ar: "العظم الكلابي" },
};

const TARSAL_AR: Record<string, { en: string; ar: string }> = {
  talus: { en: "Talus", ar: "عظم القعب" },
  calcaneus: { en: "Calcaneus", ar: "عظم العَقِب (الكعب)" },
  navicular: { en: "Navicular", ar: "العظم الزورقي" },
  cuboid: { en: "Cuboid", ar: "العظم النردي" },
  "medial-cuneiform": { en: "Medial Cuneiform", ar: "العظم الإسفيني الإنسي" },
  "intermediate-cuneiform": { en: "Intermediate Cuneiform", ar: "العظم الإسفيني الأوسط" },
  "lateral-cuneiform": { en: "Lateral Cuneiform", ar: "العظم الإسفيني الوحشي" },
};

const FINGER_AR: Record<string, { en: string; ar: string }> = {
  thumb: { en: "Thumb", ar: "الإبهام" },
  "index-finger": { en: "Index Finger", ar: "السبابة" },
  "middle-finger": { en: "Middle Finger", ar: "الوسطى" },
  "ring-finger": { en: "Ring Finger", ar: "البنصر" },
  "little-finger": { en: "Little Finger", ar: "الخنصر" },
};

const TOE_AR: Record<string, { en: string; ar: string }> = {
  "big-toe": { en: "Big Toe (Hallux)", ar: "إصبع القدم الكبير" },
  "second-toe": { en: "Second Toe", ar: "إصبع القدم الثاني" },
  "third-toe": { en: "Third Toe", ar: "إصبع القدم الثالث" },
  "fourth-toe": { en: "Fourth Toe", ar: "إصبع القدم الرابع" },
  "little-toe": { en: "Little Toe", ar: "إصبع القدم الصغير" },
};

const PHALANX_PART_AR: Record<string, { en: string; ar: string }> = {
  proximal: { en: "Proximal Phalanx", ar: "السلامية القريبة" },
  middle: { en: "Middle Phalanx", ar: "السلامية الوسطى" },
  distal: { en: "Distal Phalanx", ar: "السلامية البعيدة" },
};

export function resolveMeshAnatomy(meshNameRaw: string): MeshAnatomyInfo {
  const meshName = meshNameRaw.trim();
  const exact = EXACT_MAP[meshName];
  if (exact) {
    return { meshName, ...exact };
  }

  // Cervical / Thoracic / Lumbar Vertebrae
  const vertMatch = meshName.match(
    /^(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth)-(cervical|thoracic|lumbar)-vertebra-([ctl]\d+)$/,
  );
  if (vertMatch) {
    const ord = ORDINALS.find((o) => o.enKey === vertMatch[1]);
    const idx = (ord?.num ?? 1) - 1;
    const regionType = vertMatch[2];
    const code = vertMatch[3].toUpperCase();
    const typeAr =
      regionType === "cervical"
        ? "العنقية"
        : regionType === "thoracic"
          ? "الصدرية"
          : "القطنية";
    const typeEn =
      regionType === "cervical"
        ? "Cervical"
        : regionType === "thoracic"
          ? "Thoracic"
          : "Lumbar";
    return {
      meshName,
      boneId: `${regionType}_vertebrae`,
      side: "midline",
      region: "spine",
      regionGroupKey: "spine",
      kind: "bone",
      nameEn: `${ord?.enTitle ?? ""} ${typeEn} Vertebra (${code})`,
      nameAr: `الفقرة ${typeAr} ${ORDINALS_FEM[idx] ?? ""} (${code})`,
    };
  }

  // Intervertebral discs
  const discMatch = meshName.match(/^intervertebral-disc-([ctl]\d+)-([ctls]\d+)$/);
  if (discMatch) {
    const a = discMatch[1].toUpperCase();
    const b = discMatch[2].toUpperCase();
    return {
      meshName,
      boneId: "intervertebral_discs",
      side: "midline",
      region: "spine",
      regionGroupKey: "spine",
      kind: "disc",
      nameEn: `Intervertebral Disc ${a}–${b}`,
      nameAr: `القرص الغضروفي بين الفقرتين ${a}–${b}`,
    };
  }

  // Side-prefixed bones
  const side: AnatomicalSide = meshName.startsWith("right-")
    ? "right"
    : meshName.startsWith("left-")
      ? "left"
      : "midline";
  const body = side === "midline" ? meshName : meshName.replace(/^(right|left)-/, "");

  // Ribs
  const ribMatch = body.match(
    /^(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth)-rib$/,
  );
  if (ribMatch) {
    const ord = ORDINALS.find((o) => o.enKey === ribMatch[1]);
    const num = ord?.num ?? 1;
    const boneId = num <= 7 ? "true_ribs" : num <= 10 ? "false_ribs" : "floating_ribs";
    const kindNote = num <= 7 ? "" : num <= 10 ? " (كاذب)" : " (سائب)";
    return {
      meshName,
      boneId,
      side,
      region: "thorax",
      regionGroupKey: "thorax",
      kind: "bone",
      nameEn: `${sideEnPrefix(side)} ${ord?.enTitle ?? ""} Rib`,
      nameAr: `الضلع ${ord?.ar ?? ""} ${sideArAdjMasc(side)}${kindNote}`,
    };
  }

  // Costal cartilages
  if (body === "lower-costal-cartilages") {
    return {
      meshName,
      boneId: "costal_cartilage",
      side,
      region: "thorax",
      regionGroupKey: "thorax",
      kind: "cartilage",
      nameEn: `${sideEnPrefix(side)} Lower Costal Cartilages (8–10)`,
      nameAr: `الغضاريف الضلعية السفلية ${sideArAdjFem(side)} (8–10)`,
    };
  }
  const ccMatch = body.match(
    /^(first|second|third|fourth|fifth|sixth|seventh)-costal-cartilage$/,
  );
  if (ccMatch) {
    const ord = ORDINALS.find((o) => o.enKey === ccMatch[1]);
    return {
      meshName,
      boneId: "costal_cartilage",
      side,
      region: "thorax",
      regionGroupKey: "thorax",
      kind: "cartilage",
      nameEn: `${sideEnPrefix(side)} ${ord?.enTitle ?? ""} Costal Cartilage`,
      nameAr: `الغضروف الضلعي ${ord?.ar ?? ""} ${sideArAdjMasc(side)}`,
    };
  }

  // Upper limb
  const upperGroup: SkeletonRegionGroupKey =
    side === "right" ? "upper_right" : "upper_left";
  const lowerGroup: SkeletonRegionGroupKey =
    side === "right" ? "lower_right" : "lower_left";

  if (body === "clavicle") {
    return {
      meshName,
      boneId: "clavicle",
      side,
      region: "upper_limb",
      regionGroupKey: upperGroup,
      kind: "bone",
      nameEn: `${sideEnPrefix(side)} Clavicle`,
      nameAr: `الترقوة ${sideArAdjFem(side)}`,
    };
  }
  if (body === "scapula") {
    return {
      meshName,
      boneId: "scapula",
      side,
      region: "upper_limb",
      regionGroupKey: upperGroup,
      kind: "bone",
      nameEn: `${sideEnPrefix(side)} Scapula`,
      nameAr: `لوح الكتف ${sideArAdjMasc(side)}`,
    };
  }
  if (body === "humerus") {
    return {
      meshName,
      boneId: "humerus",
      side,
      region: "upper_limb",
      regionGroupKey: upperGroup,
      kind: "bone",
      nameEn: `${sideEnPrefix(side)} Humerus`,
      nameAr: `عظم العضد ${sideArAdjMasc(side)}`,
    };
  }
  if (body === "radius") {
    return {
      meshName,
      boneId: "radius",
      side,
      region: "upper_limb",
      regionGroupKey: upperGroup,
      kind: "bone",
      nameEn: `${sideEnPrefix(side)} Radius`,
      nameAr: `عظم الكُعْبُرة ${sideArAdjMasc(side)}`,
    };
  }
  if (body === "ulna") {
    return {
      meshName,
      boneId: "ulna",
      side,
      region: "upper_limb",
      regionGroupKey: upperGroup,
      kind: "bone",
      nameEn: `${sideEnPrefix(side)} Ulna`,
      nameAr: `عظم الزَّنْد ${sideArAdjMasc(side)}`,
    };
  }

  if (CARPAL_AR[body]) {
    const c = CARPAL_AR[body];
    return {
      meshName,
      boneId: "carpals",
      side,
      region: "upper_limb",
      regionGroupKey: upperGroup,
      kind: "bone",
      nameEn: `${sideEnPrefix(side)} ${c.en} (Carpal)`,
      nameAr: `${c.ar} ${sideArAdjMasc(side)} (عظام الرسغ)`,
    };
  }

  const mcMatch = body.match(/^(first|second|third|fourth|fifth)-metacarpal-bone$/);
  if (mcMatch) {
    const ord = ORDINALS.find((o) => o.enKey === mcMatch[1]);
    return {
      meshName,
      boneId: "metacarpals",
      side,
      region: "upper_limb",
      regionGroupKey: upperGroup,
      kind: "bone",
      nameEn: `${sideEnPrefix(side)} ${ord?.enTitle ?? ""} Metacarpal`,
      nameAr: `عظم مشط اليد ${ord?.ar ?? ""} ${sideArAdjMasc(side)}`,
    };
  }

  const handPhalMatch = body.match(
    /^(thumb|index-finger|middle-finger|ring-finger|little-finger)-(proximal|middle|distal)-phalanx$/,
  );
  if (handPhalMatch) {
    const f = FINGER_AR[handPhalMatch[1]];
    const p = PHALANX_PART_AR[handPhalMatch[2]];
    return {
      meshName,
      boneId: "hand_phalanges",
      side,
      region: "upper_limb",
      regionGroupKey: upperGroup,
      kind: "bone",
      nameEn: `${sideEnPrefix(side)} ${f.en} — ${p.en}`,
      nameAr: `${p.ar} لإصبع ${f.ar} (${sideArAdjFem(side)})`,
    };
  }

  // Lower limb
  if (body === "femur") {
    return {
      meshName,
      boneId: "femur",
      side,
      region: "lower_limb",
      regionGroupKey: lowerGroup,
      kind: "bone",
      nameEn: `${sideEnPrefix(side)} Femur`,
      nameAr: `عظم الفخذ ${sideArAdjMasc(side)}`,
    };
  }
  if (body === "patella") {
    return {
      meshName,
      boneId: "patella",
      side,
      region: "lower_limb",
      regionGroupKey: lowerGroup,
      kind: "bone",
      nameEn: `${sideEnPrefix(side)} Patella`,
      nameAr: `الرضفة ${sideArAdjFem(side)} (صابونة الركبة)`,
    };
  }
  if (body === "tibia") {
    return {
      meshName,
      boneId: "tibia",
      side,
      region: "lower_limb",
      regionGroupKey: lowerGroup,
      kind: "bone",
      nameEn: `${sideEnPrefix(side)} Tibia`,
      nameAr: `عظم الظُّنْبوب ${sideArAdjMasc(side)}`,
    };
  }
  if (body === "fibula") {
    return {
      meshName,
      boneId: "fibula",
      side,
      region: "lower_limb",
      regionGroupKey: lowerGroup,
      kind: "bone",
      nameEn: `${sideEnPrefix(side)} Fibula`,
      nameAr: `عظم الشَّظيّة ${sideArAdjMasc(side)}`,
    };
  }

  if (TARSAL_AR[body]) {
    const t = TARSAL_AR[body];
    return {
      meshName,
      boneId: "tarsals",
      side,
      region: "lower_limb",
      regionGroupKey: lowerGroup,
      kind: "bone",
      nameEn: `${sideEnPrefix(side)} ${t.en} (Tarsal)`,
      nameAr: `${t.ar} ${sideArAdjMasc(side)} (عظام رصغ القدم)`,
    };
  }

  const mtMatch = body.match(/^(first|second|third|fourth|fifth)-metatarsal-bone$/);
  if (mtMatch) {
    const ord = ORDINALS.find((o) => o.enKey === mtMatch[1]);
    return {
      meshName,
      boneId: "metatarsals",
      side,
      region: "lower_limb",
      regionGroupKey: lowerGroup,
      kind: "bone",
      nameEn: `${sideEnPrefix(side)} ${ord?.enTitle ?? ""} Metatarsal`,
      nameAr: `عظم مشط القدم ${ord?.ar ?? ""} ${sideArAdjMasc(side)}`,
    };
  }

  const footPhalMatch = body.match(
    /^(big-toe|second-toe|third-toe|fourth-toe|little-toe)-(proximal|middle|distal)-phalanx$/,
  );
  if (footPhalMatch) {
    const toe = TOE_AR[footPhalMatch[1]];
    const p = PHALANX_PART_AR[footPhalMatch[2]];
    return {
      meshName,
      boneId: "foot_phalanges",
      side,
      region: "lower_limb",
      regionGroupKey: lowerGroup,
      kind: "bone",
      nameEn: `${sideEnPrefix(side)} ${toe.en} — ${p.en}`,
      nameAr: `${p.ar} — ${toe.ar} (${sideArAdjFem(side)})`,
    };
  }

  if (body === "sesamoid-bones-of-the-foot") {
    return {
      meshName,
      boneId: "foot_sesamoids",
      side,
      region: "lower_limb",
      regionGroupKey: lowerGroup,
      kind: "bone",
      nameEn: `${sideEnPrefix(side)} Sesamoid Bones of the Foot`,
      nameAr: `العظمان السمسمانيان للقدم ${sideArAdjFem(side)}`,
    };
  }

  // Fallback (should never trigger for the 242 BodyParts3D meshes)
  return {
    meshName,
    boneId: "sacrum",
    side,
    region: "spine",
    regionGroupKey: "spine",
    kind: "bone",
    nameEn: toTitleCaseFromSlug(meshName),
    nameAr: toTitleCaseFromSlug(meshName),
  };
}
