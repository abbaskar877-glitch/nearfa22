export interface UniversityMuscleDetail {
  /** Architecture, pennation, fiber-type predominance, fascial compartment */
  architectureAndFiberTypeAr: string;
  /** Biomechanical lever class, moment arm, axis of motion */
  biomechanicsAndLeverAr: string;
  /** Embryological myotome / pharyngeal arch & nerve migration rule */
  embryologyMyotomeAr: string;
  /** High-yield Oxford / USMLE / MRCS exam pearls */
  examPearlsAr: string[];
  /** Exact bony & fascial origin */
  originExactAr: string;
  /** Exact bony & tendinous insertion */
  insertionExactAr: string;
  /** Adjacent neurovascular & fascial relationships */
  relationsAr: string;
  /** Primary & secondary actions across anatomical planes */
  primaryActionsAr: string;
  /** Synergistic (agonist) and antagonistic pairings */
  synergistsAndAntagonistsAr: string;
  /** Clinical bedside MRC 0-5 testing maneuver */
  functionalTestAr: string;
  /** Peripheral motor nerve, branch & spinal roots */
  motorInnervationAr: string;
  /** Myotome & deep tendon reflex arc (when applicable) */
  myotomeAndReflexAr: string;
  /** Arterial supply (and surgical Mathes-Nahai pedicle where applicable) */
  arterialSupplyAr: string;
  /** Venous drainage & regional lymphatics */
  venousLymphaticAr: string;
  /** Clinical core notes */
  clinicalCoreAr: string;
  /** Named syndromes, nerve palsies, entrapment, surgical significance */
  clinicalSyndromesAr: string[];
  /** Textbook citations */
  references: string[];
}

export const TEXTBOOK_MYOLOGY_REFS = [
  "Gray's Anatomy: The Anatomical Basis of Clinical Practice, 42nd Ed. (Elsevier)",
  "Moore's Clinically Oriented Anatomy, 9th Ed. (Wolters Kluwer)",
  "Netter's Atlas of Human Anatomy, 8th Ed. (Elsevier)",
  "Oxford Textbook of Functional & Clinical Myology / UMich BlueLink",
];
