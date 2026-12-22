import type { BoneRecord } from "./anatomyData";
import type { MuscleRecord } from "./muscleData";
import type { NerveRecord } from "./nerveData";
import type { VisceralRecord } from "./visceralSystemsData";

/**
 * Concise, university-grade English primary function statements for all 188
 * selectable anatomical records across all 10 systems (Skeletal, Muscular,
 * Nervous, Cardiovascular, Respiratory, Urinary, Endocrine, Lymphatic/Immune,
 * Reproductive, and Integumentary).
 */
export const PRIMARY_FUNCTION_EN: Record<string, string> = {
  // ==================== 1. SKELETAL (44) ====================
  frontal:
    "Forms the anterior cranial vault (forehead) and superior orbital roofs, protecting the frontal lobes of the brain and housing the frontal paranasal sinuses.",
  parietal:
    "Forms the superior and lateral sides of the neurocranium, shielding the parietal lobes and anchoring the temporalis fascia.",
  occipital:
    "Forms the posterior cranial base and houses the foramen magnum, transmitting the brainstem/spinal cord and articulating with the atlas (C1).",
  temporal:
    "Encloses the middle and inner ear structures (cochlea and vestibular apparatus), forms the temporomandibular joint fossa, and transmits facial and vestibulocochlear nerves.",
  sphenoid:
    "Acts as the central keystone of the cranial base, cradling the pituitary gland in the sella turcica and forming neurovascular canals for cranial nerves II–VI.",
  zygomatic:
    "Forms the prominence of the cheek and lateral orbital margin, transferring masticatory forces from the maxilla toward the cranium.",
  nasal:
    "Forms the bony bridge of the external nose and anchors the lateral nasal cartilages protecting the upper nasal vestibule.",
  maxilla:
    "Forms the upper jaw, hard palate, orbital floor, and lateral nasal wall while anchoring the upper dentition and housing the maxillary sinuses.",
  mandible:
    "Serves as the sole mobile bone of the skull, supporting the lower dentition and providing leverage for the muscles of mastication during chewing and speech.",
  ethmoid:
    "Forms the superior nasal septum, superior/middle conchae, and cribriform plate transmitting olfactory nerve fibers (CN I) into the anterior cranial fossa.",
  lacrimal:
    "Forms the anterior medial orbital wall and lacrimal groove housing the lacrimal sac that drains tears into the inferior nasal meatus.",
  palatine:
    "Completes the posterior hard palate, lateral nasal cavity wall, and small orbital floor contribution while transmitting palatine neurovascular bundles.",
  inferior_nasal_concha:
    "Generates turbulent nasal airflow along the lateral nasal wall to warm, humidify, and filter inspired air before it reaches the pharynx.",
  vomer:
    "Forms the posteroinferior osseous nasal septum dividing the left and right nasal cavities.",
  hyoid:
    "Suspends the larynx and anchors the floor of the mouth and tongue musculature without articulating directly with any other bone.",
  auditory_ossicles:
    "Transmits and impedance-matches tympanic membrane air vibrations through the malleus, incus, and stapes to the oval window of the inner ear.",
  cervical_vertebrae:
    "Supports the weight of the skull, permits wide multi-axial head rotation and flexion (C1–C2), protects the cervical spinal cord, and transmits the vertebral arteries.",
  thoracic_vertebrae:
    "Articulates with the twelve pairs of ribs to form the posterior thoracic cage, protecting the heart, lungs, and thoracic spinal cord.",
  lumbar_vertebrae:
    "Bears the primary axial weight of the upper body and permits sagittal flexion/extension while protecting the conus medullaris and cauda equina.",
  intervertebral_discs:
    "Absorbs axial compressive shock and enables controlled tri-planar spinal flexibility between adjacent vertebral bodies.",
  sacrum:
    "Transfers upper-body axial load bilaterally across the sacroiliac joints to the pelvic girdle and houses the sacral nerve roots.",
  coccyx:
    "Serves as a midline attachment anchor for pelvic floor muscles, sacrococcygeal ligaments, and the gluteus maximus.",
  sternum:
    "Completes the anterior thoracic cage via the costal cartilages, shields the heart and great vessels, and contains lifelong red hematopoietic bone marrow.",
  true_ribs:
    "Directly articulates with the sternum via individual costal cartilages to enclose and expand the thoracic cavity during ventilation.",
  false_ribs:
    "Protects upper abdominal viscera (liver, spleen, stomach) and attaches indirectly to the sternum via the shared costal margin.",
  floating_ribs:
    "Protects the kidneys posteriorly and anchors the diaphragm and quadratus lumborum without anterior sternal attachment.",
  costal_cartilage:
    "Provides elastic hyaline bridges between ribs and sternum, permitting bucket-handle and pump-handle chest wall expansion during breathing.",
  clavicle:
    "Acts as a rigid horizontal strut holding the glenohumeral joint away from the trunk and transmitting upper-limb forces to the axial skeleton.",
  scapula:
    "Provides the mobile glenoid socket and broad muscular leverage base enabling full three-dimensional reach and elevation of the upper limb.",
  humerus:
    "Connects the shoulder girdle to the forearm joints, transmitting rotational and lifting torque through the deltoid, rotator cuff, and brachium.",
  radius:
    "Serves as the primary weight-bearing wrist bone of the lateral forearm and pivots around the ulna to execute pronation and supination.",
  ulna:
    "Forms the stable hinge of the elbow joint at the olecranon and acts as the fixed medial axis around which the radius rotates.",
  carpals:
    "Forms the flexible two-row wrist arch and carpal tunnel roof, distributing axial hand loads smoothly into the radius and ulna.",
  metacarpals:
    "Forms the structural skeleton of the palm, supporting grasp strength and independent opposition of the thumb.",
  hand_phalanges:
    "Articulates via interphalangeal hinge joints to execute precision pinch, power grip, and fine tactile manipulation.",
  pelvic_bone:
    "Transfers spinal axial forces into the lower extremities at the hip acetabulum, anchors trunk and thigh muscles, and protects pelvic viscera.",
  femur:
    "Serves as the longest and strongest weight-bearing bone of the body, transmitting standing and locomotor forces from hip to knee.",
  patella:
    "Increases the mechanical moment arm of the quadriceps tendon across the knee by ~30% and shields the anterior trochlear groove.",
  tibia:
    "Bears over 80% of lower-leg axial body weight from the femoral condyles to the talus at the ankle mortise.",
  fibula:
    "Stabilizes the lateral ankle mortise and provides extensive muscular attachment ridges for evertors and deep leg flexors without bearing primary axial load.",
  tarsals:
    "Forms the longitudinal and transverse arches of the hindfoot and midfoot, absorbing heel-strike impact and pivoting inversion/eversion.",
  metatarsals:
    "Distributes standing body weight across the forefoot arches and serves as a rigid propulsive lever during toe-off in gait.",
  foot_phalanges:
    "Maintains standing balance, adapts to uneven ground, and stabilizes push-off propulsion during walking and running.",
  foot_sesamoids:
    "Protects the flexor hallucis longus tendon beneath the first metatarsal head and augments great-toe push-off leverage.",

  // ==================== 2. MUSCULAR (41) ====================
  frontalis_temporalis:
    "Elevates the eyebrows, wrinkles the forehead horizontally, and draws the scalp posteriorly during facial expression.",
  orbicularis_facial:
    "Closes the eyelids gently in blinking and forcefully in squinting while wrinkling the glabella vertically.",
  orbicularis_oris_perioral:
    "Closes and purses the lips for speech articulation, whistling, and sealing the oral cavity during mastication.",
  masseter:
    "Elevates and protrudes the mandible powerfully to crush food between the molar teeth.",
  pterygoids:
    "Depresses, protrudes, and moves the mandible side-to-side to produce grinding mastication movements.",
  sternocleidomastoid:
    "Flexes the cervical spine bilaterally and rotates the chin toward the opposite side while tilting the head ipsilaterally when acting unilaterally.",
  suprahyoid_infrahyoid:
    "Elevates and depresses the hyoid bone and larynx during swallowing and phonation while assisting mandibular depression.",
  scalenes_prevertebral:
    "Flexes and laterally bends the cervical spine while elevating the first and second ribs as accessory muscles of inspiration.",
  suboccipital_group:
    "Produces fine extension and rotation of the head at the atlanto-occipital and atlanto-axial joints to track gaze posture.",
  pectoralis_major:
    "Adducts, medially rotates, and flexes the humerus at the shoulder joint while drawing the scapula anteroinferiorly.",
  pectoralis_minor_subclavius:
    "Stabilizes and depresses the scapula and clavicle against the thoracic wall and assists forced inspiration.",
  serratus_anterior:
    "Protracts the scapula and rotates its glenoid upward during overhead arm abduction while holding the medial border flush against the ribs.",
  intercostals_thoracic_wall:
    "Elevates the ribs during inspiration (external intercostals) and depresses them during forced expiration (internal/innermost intercostals).",
  diaphragm:
    "Serves as the primary muscle of respiration; its contraction flattens the domes, enlarging thoracic volume to draw air into the lungs.",
  rectus_abdominis:
    "Flexes the lumbar spine, compresses abdominal viscera to aid forced expiration and Valsalva maneuvers, and stabilizes pelvic tilt.",
  external_oblique:
    "Compresses abdominal contents and rotates the trunk contralaterally while flexing the vertebral column bilaterally.",
  internal_transversus_abdominis:
    "Stabilizes the lumbar core via hoop tension (corset compression) and rotates the trunk ipsilaterally.",
  pelvic_floor_group:
    "Supports the pelvic viscera against gravity and intra-abdominal pressure while maintaining urinary and fecal continence.",
  trapezius:
    "Elevates, retracts, depresses, and upwardly rotates the scapula to position the shoulder girdle during upper-limb elevation.",
  latissimus_dorsi:
    "Extends, adducts, and medially rotates the humerus powerfully during pulling, climbing, and swimming strokes.",
  rhomboids_levator_scapulae:
    "Retracts, elevates, and downwardly rotates the scapula to stabilize the shoulder blade during arm extension.",
  erector_spinae_deep:
    "Extends and laterally flexes the vertebral column to maintain upright bipedal posture against gravity.",
  deltoid:
    "Acts as the prime abductor of the arm beyond 15° while its anterior and posterior heads flex/medially rotate and extend/laterally rotate the humerus.",
  rotator_cuff:
    "Compresses and dynamically centers the humeral head within the shallow glenoid cavity while initiating abduction and humeral rotation.",
  biceps_brachii:
    "Flexes the elbow strongly, acts as the most powerful supinator of the flexed forearm, and assists shoulder flexion.",
  triceps_brachii:
    "Serves as the primary extensor of the forearm at the elbow joint and assists extension and adduction of the arm.",
  forearm_flexors:
    "Flexes and pronates the wrist and digits to execute forceful hand grip and palmar manipulation.",
  forearm_extensors:
    "Extends the wrist and fingers and abducts the thumb to position the hand optimally for grip and release.",
  hand_intrinsic_muscles:
    "Coordinates fine finger abduction, adduction, thumb opposition, and metacarpophalangeal flexion for precision dexterity.",
  gluteus_maximus:
    "Serves as the strongest extensor and lateral rotator of the thigh, powering stair climbing, rising from a chair, and sprinting.",
  gluteus_medius_tfl:
    "Abducts and medially rotates the thigh and prevents contralateral pelvic drop during the single-leg stance phase of walking.",
  deep_gluteal_rotators:
    "Laterally rotates the extended thigh and stabilizes the femoral head dynamically inside the hip acetabulum.",
  sartorius_iliopsoas:
    "Flexes the hip powerfully (iliopsoas) while flexing, abducting, and externally rotating the hip and flexing the knee (sartorius).",
  quadriceps:
    "Serves as the sole powerful extensor of the knee joint during walking, jumping, and standing, with rectus femoris also flexing the hip.",
  adductors:
    "Adducts the thigh toward the midline and stabilizes pelvic balance during standing and gait.",
  hamstrings:
    "Extends the hip and flexes the knee dynamically while decelerating forward tibial swing during walking and running.",
  tibialis_anterior:
    "Dorsiflexes the ankle and inverts the foot to clear the toes from the ground during the swing phase of gait.",
  lateral_leg_fibularis:
    "Everts the foot and weakly plantarflexes the ankle while supporting the lateral longitudinal and transverse arches.",
  triceps_surae:
    "Generates powerful ankle plantarflexion via the Achilles tendon to propel the body upward and forward during walking and jumping.",
  deep_posterior_leg:
    "Plantarflexes and inverts the foot while flexing the toes and locking the medial longitudinal arch during push-off.",
  foot_intrinsic_muscles:
    "Supports the arches of the foot dynamically and stabilizes toe alignment during weight-bearing propulsion.",

  // ==================== 3. NERVOUS (50) ====================
  frontal_lobe:
    "Governs voluntary motor execution (precentral gyrus), expressive speech production (Broca's area), executive planning, and working memory.",
  parietal_lobe:
    "Processes primary somatosensory touch, proprioception, pain, temperature, and spatial awareness of the body and environment.",
  temporal_lobe:
    "Processes auditory perception, spoken language comprehension (Wernicke's area), and object/facial recognition.",
  occipital_lobe:
    "Receives and interprets visual input from the optic radiations across the primary and associative visual cortices.",
  hippocampus:
    "Consolidates short-term experiences into long-term declarative memory and builds spatial navigation cognitive maps.",
  ventricles_csf:
    "Produces and circulates cerebrospinal fluid to cushion the brain mechanically, regulate intracranial pressure, and clear metabolic waste.",
  cerebellum:
    "Coordinates motor timing, muscle tone, posture, balance, and error-correction for smooth, accurate movements.",
  midbrain:
    "Relays visual and auditory reflexes, regulates motor dopamine pathways (substantia nigra), and houses cranial nerve nuclei III and IV.",
  pons:
    "Bridges cerebral cortex signals to the cerebellum, regulates sleep and respiratory rhythm, and houses cranial nerve nuclei V–VIII.",
  medulla:
    "Controls vital autonomic centers for heart rate, blood pressure, respiration, swallowing, and vomiting while relaying all brainstem tracts.",
  spinal_cord:
    "Conducts ascending sensory and descending motor pathways between the brain and body and executes rapid segmental spinal reflexes.",
  spinal_roots_cauda:
    "Transmits lumbosacral motor commands and sensory input below L1–L2 to the pelvic viscera and lower extremities.",
  cn1_olfactory:
    "Transmits special sensory smell impulses from the nasal olfactory epithelium directly to the olfactory bulbs.",
  cn2_optic:
    "Conducts visual information from retinal ganglion cells through the optic chiasm to the lateral geniculate nucleus and visual cortex.",
  cn3_oculomotor:
    "Elevates the upper eyelid, moves four of six extraocular muscles, and mediates parasympathetic pupillary constriction and lens accommodation.",
  cn4_trochlear:
    "Innervates the superior oblique muscle to intort and depress the adducted eye.",
  cn5_trigeminal:
    "Provides general somatic sensation for the entire face, cornea, and oral/nasal cavities and motor drive to the muscles of mastication.",
  cn6_abducens:
    "Innervates the lateral rectus muscle to abduct the eye horizontally away from the midline.",
  cn7_facial:
    "Drives the muscles of facial expression, mediates anterior two-thirds taste sensation, and stimulates lacrimal and salivary glands.",
  cn8_vestibulocochlear:
    "Transmits auditory signals from the cochlea and head-position/equilibrium signals from the vestibular labyrinth.",
  cn9_glossopharyngeal:
    "Carries posterior third tongue taste/sensation, carotid body/sinus baroreceptor feedback, swallowing drive, and parotid gland parasympathetics.",
  cn10_vagus:
    "Provides primary parasympathetic control to the heart, lungs, and GI tract down to the splenic flexure alongside laryngeal/pharyngeal motor supply.",
  cn11_accessory:
    "Innervates the sternocleidomastoid and trapezius muscles to turn the head and elevate/shrug the shoulders.",
  cn12_hypoglossal:
    "Supplies motor innervation to all intrinsic and extrinsic tongue muscles (except palatoglossus) for speech and swallowing.",
  sympathetic_trunks:
    "Coordinates systemic fight-or-flight responses—increasing heart rate, bronchodilation, vasoconstriction, and sweat secretion.",
  intercostal_nerves:
    "Provides somatic motor drive to intercostal and abdominal muscles and segmental sensory innervation to the thoracic and abdominal skin.",
  iliohypogastric_inguinal:
    "Supplies sensation to the lower abdominal wall, groin, and anterior scrotum/labia and motor tone to the internal oblique/transversus muscles.",
  genitofemoral:
    "Mediates the cremasteric reflex motor efferent (genital branch) and sensory input over the anterior upper femoral triangle.",
  brachial_plexus:
    "Reorganizes ventral spinal rami C5–T1 into named peripheral trunks, cords, and nerves supplying the entire upper limb.",
  dorsal_scapular:
    "Innervates the rhomboid major, rhomboid minor, and levator scapulae to retract and elevate the scapula.",
  long_thoracic:
    "Innervates the serratus anterior muscle to protract the scapula and prevent scapular winging.",
  suprascapular:
    "Innervates the supraspinatus and infraspinatus muscles to initiate shoulder abduction and externally rotate the humerus.",
  pectoral_nerves:
    "Provides motor drive to the pectoralis major and pectoralis minor muscles for arm adduction and scapular stabilization.",
  subscapular_thoracodorsal:
    "Innervates the latissimus dorsi, subscapularis, and teres major to power humeral extension, adduction, and internal rotation.",
  axillary:
    "Innervates the deltoid and teres minor for shoulder abduction beyond 15° and supplies sensation over the regimental badge skin patch.",
  musculocutaneous:
    "Innervates the anterior arm flexors (coracobrachialis, biceps, brachialis) and continues as the lateral cutaneous nerve of the forearm.",
  radial:
    "Innervates all posterior arm and forearm extensor muscles (elbow, wrist, and digit extension) and dorsal lateral hand sensation.",
  median:
    "Powers forearm pronation, wrist/digit flexion, and thenar thumb opposition while carrying sensation from the palmar lateral 3.5 digits.",
  ulnar:
    "Controls almost all intrinsic hand muscles for precision finger spread and grip and conveys sensation from the medial 1.5 digits.",
  medial_cutaneous:
    "Provides purely cutaneous sensory innervation to the medial aspect of the arm and forearm.",
  femoral:
    "Innervates the anterior thigh quadriceps and iliopsoas for knee extension and hip flexion and supplies anteromedial thigh/leg sensation.",
  lateral_femoral_cutaneous:
    "Provides purely sensory cutaneous innervation to the anterolateral thigh.",
  obturator:
    "Innervates the medial thigh adductor compartment and supplies sensation over a small patch of the medial thigh.",
  superior_gluteal:
    "Innervates the gluteus medius, gluteus minimus, and tensor fasciae latae to keep the pelvis level during walking.",
  hip_rotator_nerves:
    "Innervates the gluteus maximus (inferior gluteal) and deep lateral hip rotators to power hip extension and joint stability.",
  posterior_femoral_cutaneous:
    "Supplies cutaneous sensory innervation to the posterior thigh, inferior buttock, and popliteal fossa.",
  pudendal:
    "Controls voluntary external urethral and anal sphincters and pelvic floor muscles while conveying sensation to the perineum and external genitalia.",
  sciatic:
    "Serves as the largest nerve in the body, supplying posterior thigh hamstrings and branching into tibial and common fibular nerves for the entire leg and foot.",
  tibial:
    "Innervates the posterior calf plantarflexors and intrinsic plantar foot muscles while supplying sensation to the sole of the foot.",
  common_fibular:
    "Innervates the anterior dorsiflexors and lateral foot evertors via its deep and superficial branches, preventing foot drop.",

  // ==================== 4. CARDIOVASCULAR (8) ====================
  "cv-heart":
    "Pumps deoxygenated blood through the pulmonary circulation to the lungs and oxygenated blood through the systemic circulation to the entire body.",
  "cv-coronary":
    "Supplies oxygenated blood continuously to the myocardium itself and drains deoxygenated cardiac blood back to the right atrium via the coronary sinus.",
  "cv-aorta":
    "Serves as the primary systemic arterial conduit, dampening pulsatile ventricular pressure via elastic recoil and distributing blood to all systemic branches.",
  "cv-pulmonary-vessels":
    "Transports deoxygenated blood from the right ventricle to alveolar capillaries for gas exchange and returns oxygenated blood to the left atrium.",
  "cv-venae-cavae":
    "Returns deoxygenated systemic venous blood from the upper and lower halves of the body directly into the right atrium.",
  "cv-carotid-jugular":
    "Supplies oxygenated arterial blood to the brain, face, and neck (carotids) and drains cranial venous blood back to the central circulation (jugulars).",
  "cv-portal-hepatic":
    "Delivers nutrient-rich, venous blood from the gastrointestinal tract and spleen to the hepatic sinusoids for metabolic processing and detoxification.",
  "cv-peripheral-vessels":
    "Distributes oxygenated blood to the upper and lower limbs and returns venous blood against gravity via muscular pumps and venous valves.",

  // ==================== 5. RESPIRATORY (8) ====================
  "resp-nasal-pharynx":
    "Filters, warms, and humidifies inspired air, houses olfactory receptors, and conducts air smoothly toward the larynx.",
  "resp-larynx":
    "Maintains an open airway, prevents food aspiration via the epiglottis, and produces vocal pitch through tension on the true vocal folds.",
  "resp-trachea-carina":
    "Conducts air from the larynx down to the main bronchi through C-shaped hyaline cartilage rings while clearing mucus via the mucociliary escalator.",
  "resp-bronchial-tree":
    "Distributes inspired airflow proportionally across all 18–20 bronchopulmonary segments and regulates airway resistance via smooth muscle tone.",
  "resp-right-lung":
    "Performs pulmonary gas exchange (oxygen uptake and carbon dioxide elimination) across its three lobes and ten bronchopulmonary segments.",
  "resp-left-lung":
    "Performs pulmonary gas exchange across its superior (with lingula) and inferior lobes while accommodating the cardiac notch.",
  "resp-pleura-diaphragm":
    "Creates negative intrathoracic pressure (diaphragm descent) and friction-free pleural sliding coupling lung expansion to chest wall motion.",
  "resp-alveoli":
    "Executes rapid passive diffusion of oxygen and carbon dioxide across the ultra-thin respiratory membrane while secreting surfactant to prevent collapse.",

  // ==================== 6. URINARY (7) ====================
  "urin-right-kidney":
    "Filters blood plasma (~180 L/day), eliminates nitrogenous wastes, balances electrolytes and acid-base pH, and produces erythropoietin and renin.",
  "urin-left-kidney":
    "Filters systemic blood to maintain fluid volume, osmolarity, blood pressure homeostasis, and metabolic waste excretion.",
  "urin-nephron":
    "Serves as the microscopic functional unit executing glomerular filtration, tubular reabsorption of water/nutrients, and active waste secretion.",
  "urin-renal-pelvis":
    "Collects newly formed urine from the major and minor calyces and funnels it into the ureter.",
  "urin-ureter":
    "Propels urine actively from the renal pelvis to the urinary bladder via coordinated smooth muscle peristalsis and prevents reflux at the UVJ.",
  "urin-bladder":
    "Stores urine comfortably at low intravesical pressure via detrusor relaxation and contracts coordinately during micturition.",
  "urin-urethra":
    "Conducts urine from the internal urethral orifice out of the body under coordinated involuntary and voluntary sphincter control.",

  // ==================== 7. ENDOCRINE (7) ====================
  "endo-hypothalamus":
    "Links the nervous system to the endocrine system by regulating pituitary hormone release, body temperature, thirst, hunger, and circadian rhythms.",
  "endo-pituitary":
    "Acts as the master endocrine gland secreting tropic hormones (ACTH, TSH, FSH, LH, GH, prolactin) and releasing oxytocin and ADH.",
  "endo-pineal":
    "Secretes melatonin in response to darkness to synchronize human circadian sleep-wake rhythms.",
  "endo-thyroid":
    "Synthesizes and secretes T3 and T4 thyroid hormones to govern basal metabolic rate, heat production, and tissue growth, plus calcitonin.",
  "endo-parathyroid":
    "Secretes parathyroid hormone (PTH) to maintain tightly regulated extracellular serum calcium and phosphate concentrations.",
  "endo-adrenal":
    "Secretes corticosteroids (aldosterone, cortisol, adrenal androgens) from the cortex and catecholamines (epinephrine, norepinephrine) from the medulla.",
  "endo-pancreas-islets":
    "Regulates blood glucose homeostasis via pancreatic islet beta-cell insulin and alpha-cell glucagon alongside exocrine digestive enzyme secretion.",

  // ==================== 8. LYMPHATIC & IMMUNE (7) ====================
  "lymph-bone-marrow":
    "Serves as the primary site of hematopoiesis, generating red blood cells, platelets, myeloid leukocytes, and mature B lymphocytes.",
  "lymph-thymus":
    "Directs the maturation, positive/negative selection, and central immune tolerance of T lymphocytes.",
  "lymph-spleen":
    "Filters aged or damaged red blood cells in the red pulp and mounts rapid adaptive immune responses to blood-borne antigens in the white pulp.",
  "lymph-nodes":
    "Filters tissue lymph fluid through macrophage-lined sinuses and coordinates B- and T-cell activation against pathogens.",
  "lymph-thoracic-duct":
    "Collects interstitial lymph and intestinal chyle from the body and returns it to the systemic venous circulation at the left venous angle.",
  "lymph-waldeyer-tonsils":
    "Forms an immunological mucosal ring at the entrance of the aerodigestive tract to sample inhaled and ingested antigens.",
  "lymph-malt-peyer":
    "Monitors gut luminal microbes via specialized M cells and secretes mucosal IgA antibodies to defend intestinal immunity.",

  // ==================== 9. REPRODUCTIVE (8) ====================
  "repro-testes":
    "Produces haploid spermatozoa within the seminiferous tubules and synthesizes testosterone in Leydig cells.",
  "repro-epididymis-vas":
    "Stores and matures spermatozoa (epididymis), transports them during ejaculation (vas deferens), and adds fructose-rich seminal fluid (seminal vesicles).",
  "repro-prostate":
    "Secretes alkaline, citrate- and PSA-rich prostatic fluid that nourishes and liquefies semen to optimize sperm motility.",
  "repro-penis-scrotum":
    "Facilitates internal sperm deposition via vascular erection (penis) while thermoregulating testicular temperature for spermatogenesis (scrotum).",
  "repro-ovaries":
    "Produces female gametes (oocytes) cyclically and secretes estrogen and progesterone to regulate reproductive cycling and pregnancy.",
  "repro-fallopian":
    "Captures the ovulated oocyte via fimbriae, provides the ampullary site of fertilization, and transports the developing zygote toward the uterus.",
  "repro-uterus-cervix":
    "Supports blastocyst implantation, nourishes fetal growth throughout gestation, contracts during parturition, and guards the uterine cavity via cervical mucus.",
  "repro-vagina-mammary":
    "Serves as the distensible birth canal and menstrual outflow tract (vagina) and synthesizes nutrient-rich milk for newborn nutrition (mammary glands).",

  // ==================== 10. INTEGUMENTARY (8) ====================
  "integ-epidermis":
    "Forms a tough, waterproof, stratified keratinized barrier protecting the body against mechanical injury, pathogens, dehydration, and UV radiation.",
  "integ-melanocytes-uv":
    "Synthesizes and transfers melanin pigment to keratinocytes to shield nuclear DNA from ultraviolet radiation while supporting vitamin D synthesis.",
  "integ-dermis-papillary":
    "Nourishes the avascular epidermis via capillary loops, interlocks skin layers via dermal papillae, and houses Meissner light-touch receptors.",
  "integ-dermis-reticular":
    "Provides tensile strength and elasticity via dense collagen and elastin networks while housing hair follicles, sweat glands, and Pacinian pressure corpuscles.",
  "integ-sweat-glands":
    "Secretes hypotonic sweat onto the skin surface for evaporative thermoregulation and minor electrolyte excretion.",
  "integ-sebaceous-hair":
    "Secretes lipid-rich sebum to lubricate skin and hair (sebaceous glands) while providing thermal insulation and tactile hair-follicle mechanoreception.",
  "integ-nails":
    "Protects the dorsal distal phalanges, enhances fine fingertip pinch precision, and enables scratching and small-object manipulation.",
  "integ-hypodermis":
    "Insulates the body thermally, cushions deeper muscles and bones against impact, stores energy as adipose lobules, and anchors skin loosely to fascia.",
};

export interface OrganBilingualInfo {
  nameAr: string;
  nameEn: string;
  nameLatin: string;
  functionAr: string;
  functionEn: string;
}

export function getOrganBilingualInfo(params: {
  id: string;
  bone?: BoneRecord | null;
  muscle?: MuscleRecord | null;
  nerve?: NerveRecord | null;
  visceral?: VisceralRecord | null;
  meshNameAr?: string;
  meshNameEn?: string;
}): OrganBilingualInfo | null {
  const { id, bone, muscle, nerve, visceral, meshNameAr, meshNameEn } = params;

  if (bone) {
    return {
      nameAr: meshNameAr ?? bone.nameAr,
      nameEn: meshNameEn ?? bone.nameEn,
      nameLatin: bone.nameLatin,
      functionAr: bone.summaryAr,
      functionEn: PRIMARY_FUNCTION_EN[bone.id] ?? `${bone.nameEn} (${bone.nameLatin}) — structural component of the ${bone.division} skeleton.`,
    };
  }
  if (muscle) {
    return {
      nameAr: meshNameAr ?? muscle.nameAr,
      nameEn: meshNameEn ?? muscle.nameEn,
      nameLatin: muscle.nameLatin,
      functionAr: muscle.actionAr || muscle.summaryAr,
      functionEn: PRIMARY_FUNCTION_EN[muscle.id] ?? `${muscle.nameEn} (${muscle.nameLatin}) — skeletal muscle group.`,
    };
  }
  if (nerve) {
    return {
      nameAr: meshNameAr ?? nerve.nameAr,
      nameEn: meshNameEn ?? nerve.nameEn,
      nameLatin: nerve.nameLatin,
      functionAr: nerve.summaryAr,
      functionEn: PRIMARY_FUNCTION_EN[nerve.id] ?? `${nerve.nameEn} (${nerve.nameLatin}) — ${nerve.rootsOrOriginEn}.`,
    };
  }
  if (visceral) {
    return {
      nameAr: meshNameAr ?? visceral.nameAr,
      nameEn: meshNameEn ?? visceral.nameEn,
      nameLatin: visceral.nameLatin,
      functionAr: visceral.primaryFunctionAr || visceral.summaryAr,
      functionEn: PRIMARY_FUNCTION_EN[id] ?? visceral.summaryAr,
    };
  }
  return null;
}
