export interface UniversityNerveDetail {
  /** Cytoarchitecture, Brodmann/Rexed/Gasser fiber classification & neurobiology */
  overviewAndArchitectureAr: string;
  /** Ascending/descending tracts, cranial/deep nuclei, & synaptic relay pathways */
  pathwaysAndTractsAr: string;
  /** Embryological derivation: neural tube vesicles, alar/basal plates, neural crest, pharyngeal arches */
  embryologyNeuralTubeAr: string;
  /** High-yield Oxford / USMLE / MRCS neuroanatomy board pearls */
  examPearlsAr: string[];
  /** Exact anatomical origin, gyri, sulcus, or spinal nerve roots */
  originAndRootsAr: string;
  /** Exact anatomical trajectory, skull foramina, intervals & entrapment tunnels */
  courseAndForaminaAr: string;
  /** Major anatomical branches, dermatomes, myotomes, or cortical functional zones */
  branchesAndTargetsAr: string;
  /** Modality breakdown (GSE/GSA/GVE/SVA/SVE/SSA/GVA) & clinical reflex arcs */
  modalitiesAndReflexesAr: string;
  /** Step-by-step bedside neurological examination maneuver */
  bedsideNeuroExamAr: string;
  /** Arterial supply (Circle of Willis, ASA/PSA, vasa nervorum) */
  arterialSupplyAr: string;
  /** Venous sinuses, Batson's plexus, and CSF drainage */
  venousCsfDrainageAr: string;
  /** Core clinical synthesis */
  clinicalCoreAr: string;
  /** Named neurological lesions, stroke syndromes, herniations, palsies */
  clinicalSyndromesAr: string[];
  /** Textbook citations */
  references: string[];
}

export const TEXTBOOK_NEURO_REFS = [
  "Gray's Anatomy: The Anatomical Basis of Clinical Practice, 42nd Ed. (Elsevier)",
  "Snell's Clinical Neuroanatomy, 8th Ed. (Wolters Kluwer)",
  "Blumenfeld: Neuroanatomy through Clinical Cases, 3rd Ed. (Sinauer / Oxford)",
  "Kandel: Principles of Neural Science, 6th Ed. & Oxford Handbook of Neuroanatomy",
];
