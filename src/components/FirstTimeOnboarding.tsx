import { useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Briefcase,
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  Compass,
  Globe2,
  GraduationCap,
  HeartPulse,
  Languages,
  MessageCircle,
  Plane,
  Search,
  Sparkles,
  Stethoscope,
  Trophy,
  Wrench,
} from "lucide-react";
import type { AuthUser, UserProfile } from "../lib/auth";
import { AVAILABLE_LANGS, LANGUAGES, usePrefs } from "../lib/prefs";
import { isRtlUiLang, UI_LANGUAGES } from "../lib/uiLanguages";
import { assetUrl } from "../lib/assetUrl";
import { applyStudyPlanPreset } from "../lib/goals";
import { prefetchUiLanguageBundle } from "./UiTranslator";

export interface OnboardingProfile {
  completed: boolean;
  skipped?: boolean;
  uiLang: string;
  targetLang: string;
  goal: string;
  specialty: string;
  dailyMinutes: number;
  level: string;
  completedAt: number;
}

const STORAGE_PREFIX = "nearfa-onboarding-v1:";

export function hasCompletedOnboarding(uid: string): boolean {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${uid}`);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as Partial<OnboardingProfile>;
    return Boolean(parsed?.completed);
  } catch {
    return false;
  }
}

export function readOnboardingProfile(uid: string): OnboardingProfile | null {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${uid}`);
    if (!raw) return null;
    return JSON.parse(raw) as OnboardingProfile;
  } catch {
    return null;
  }
}

export function saveOnboardingProfile(uid: string, profile: OnboardingProfile) {
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${uid}`, JSON.stringify(profile));
  } catch {
    // ignore storage quota errors
  }
}

export function resetOnboardingProfile(uid: string) {
  try {
    localStorage.removeItem(`${STORAGE_PREFIX}${uid}`);
  } catch {
    // ignore storage errors
  }
}

const STEP_IMAGES = [
  assetUrl("/src/assets/images/onboarding_welcome_girl_1797338043709.webp"),
  assetUrl("/src/assets/images/onboarding_native_lang_girl_1797338041398.webp"),
  assetUrl("/src/assets/images/onboarding_target_lang_girl_1797338043647.webp"),
  assetUrl("/src/assets/images/onboarding_goal_girl_1797338046023.webp"),
  assetUrl("/src/assets/images/onboarding_specialty_girl_1797338048540.webp"),
  assetUrl("/src/assets/images/onboarding_ready_girl_1797338049894.webp"),
] as const;

const FEATURED_UI_CODES = [
  "ar",
  "en",
  "fr",
  "de",
  "es",
  "tr",
  "fa",
  "ru",
  "ja",
  "ko",
  "zh",
  "ur",
  "it",
  "pt",
  "hi",
  "id",
];

const FEATURED_TARGET_CODES = [
  "en",
  "en-gb",
  "fr",
  "de",
  "es",
  "tr",
  "ja",
  "ko",
  "zh",
  "it",
  "ru",
  "fa",
  "pt",
  "ar",
  "nl",
  "sv",
];

interface InstantCopy {
  brand: string;
  skip: string;
  back: string;
  continueBtn: string;
  startBtn: string;
  enterBtn: string;
  footerHint: string;
  swipeHint: string;
  searchUiPlaceholder: string;
  searchTargetPlaceholder: string;
  currentLevelLabel: string;
  planSummaryTitle: string;
  langLabel: string;
  goalLabel: string;
  fieldLabel: string;
  steps: [
    { eyebrow: string; title: (name: string) => string; note: string },
    { eyebrow: string; title: string; note: string },
    { eyebrow: string; title: string; note: string },
    { eyebrow: string; title: string; note: string },
    { eyebrow: string; title: string; note: string },
    { eyebrow: string; title: string; note: string },
  ];
  welcomeItems: [
    { title: string; desc: string },
    { title: string; desc: string },
    { title: string; desc: string },
  ];
  goals: Record<string, { title: string; desc: string }>;
  specialties: Record<string, { title: string; desc: string }>;
  paces: Record<number, { label: string; tag: string; desc: string }>;
  levels: Record<string, string>;
}

const INSTANT_COPY: Record<string, InstantCopy> = {
  ar: {
    brand: "نيرفا",
    skip: "تخطي",
    back: "رجوع",
    continueBtn: "متابعة",
    startBtn: "لنبدأ التخصيص",
    enterBtn: "ادخل إلى نيرفا",
    footerHint: "يمكنك تعديل هذه الخيارات لاحقاً في أي وقت من الإعدادات",
    swipeHint: "اسحب يميناً ويساراً لتصفّح اللغات",
    searchUiPlaceholder: "ابحث عن لغتك أو بلدك...",
    searchTargetPlaceholder: "ابحث بين 60 لغة متاحة للتعلّم...",
    currentLevelLabel: "مستواك الحالي",
    planSummaryTitle: "ملخّص خطتك الجاهزة",
    langLabel: "اللغة:",
    goalLabel: "الهدف:",
    fieldLabel: "المجال:",
    steps: [
      {
        eyebrow: "مرحباً بك في نيرفا",
        title: (n) => `أهلاً ${n}، لنرتّب رحلتك بهدوء`,
        note: "خطوات بسيطة وسريعة لنجهّز لك مساراً ولغة ومحتوى يناسبك تماماً.",
      },
      {
        eyebrow: "الخطوة ٢ من ٦ · لغتك",
        title: "ما هي اللغة التي تفضّل الشرح بها؟",
        note: "بمجرد اختيارك سيتحوّل التطبيق بالكامل فوراً إلى لغتك.",
      },
      {
        eyebrow: "الخطوة ٣ من ٦ · لغة التعلّم",
        title: "أي لغة تريد أن تتقنها الآن؟",
        note: "يمكنك إضافة لغات أخرى أو التبديل بينها في أي لحظة لاحقاً.",
      },
      {
        eyebrow: "الخطوة ٤ من ٦ · هدفك",
        title: "ما الدافع الأهم وراء تعلّمك؟",
        note: "اختيار هدفك يساعدني أوجّه لك الجمل والمحادثات الأقرب لحياتك.",
      },
      {
        eyebrow: "الخطوة ٥ من ٦ · مجالك وتخصصك",
        title: "اختر مجالك أو مسارك المفضّل",
        note: "لدينا أكثر من 250 تخصصاً ومناهج 22 دولة عربية جاهزة لك.",
      },
      {
        eyebrow: "الخطوة الأخيرة · وتيرتك اليومية",
        title: "كم دقيقة تناسب يومك بهدوء؟",
        note: "الاستمرار القليل كل يوم يصنع فرقاً مدهشاً خلال أسابيع قليلة.",
      },
    ],
    welcomeItems: [
      {
        title: "مسار متدرّج من الصفر حتى الاحتراف",
        desc: "936 مرحلة منظّمة، قواعد واضحة، قصص متدرّجة ومراجعة ذكية.",
      },
      {
        title: "تطبيق عملي ومكالمات حيّة",
        desc: "تحدّث صوتياً مع Ni و Na، صوّر محيطك، وتدرّب على الإملاء والخط.",
      },
      {
        title: "مصمّم لمجالك ومنهجك الدراسي",
        desc: "أكثر من 250 تخصصاً مهنياً، تشريح ثلاثي الأبعاد، ومناهج 22 دولة.",
      },
    ],
    goals: {
      career: { title: "العمل والترقية المهنية", desc: "اجتماعات، مراسلات ومقابلات عمل بثقة" },
      study: { title: "الدراسة والجامعة", desc: "محاضرات، أبحاث ومناهج دراسية" },
      fluency: { title: "الطلاقة والمحادثة اليومية", desc: "تحدّث بطبيعية دون تردد في مواقف الحياة" },
      travel: { title: "السفر والتواصل العالمي", desc: "المطارات، الفنادق والتعرف على أصدقاء جدد" },
      exams: { title: "التحضير للاختبارات", desc: "IELTS و TOEFL واختبارات القبول" },
      culture: { title: "الثقافة والقصص والأفلام", desc: "فهم الكتب والبودكاست والأعمال الأصلية" },
    },
    specialties: {
      general: { title: "تعلّم عام وشامل", desc: "مسار متكامل يغطي المحادثة والقواعد والمفردات" },
      medicine: { title: "الطب والعلوم الصحية", desc: "المصطلحات الطبية، التشريح ثلاثي الأبعاد والعيادة" },
      tech: { title: "البرمجة والذكاء الاصطناعي", desc: "لغة التقنية، الهندسة البرمجية والعمل عن بُعد" },
      engineering: { title: "الهندسة والعلوم التطبيقية", desc: "المشاريع الهندسية والمصطلحات التقنية الدقيقة" },
      business: { title: "الأعمال والإدارة والمال", desc: "التسويق، القيادة، التفاوض والعروض التقديمية" },
      school: { title: "المناهج الدراسية العربية", desc: "منهج بلدك الدراسي لـ 22 دولة عربية" },
    },
    paces: {
      5: { label: "5 دقائق", tag: "بداية هادئة", desc: "خطوة خفيفة تحافظ على استمراريتك" },
      15: { label: "15 دقيقة", tag: "متوازن ومثالي", desc: "أفضل وتيرة لتقدّم ملحوظ أسبوعياً" },
      30: { label: "30 دقيقة", tag: "تقدّم سريع", desc: "بناء مفردات ومحادثة بتركيز عالٍ" },
      60: { label: "60 دقيقة", tag: "مسار مكثّف", desc: "انغماس كامل للوصول للطلاقة بسرعة" },
    },
    levels: { "مبتدئ": "مبتدئ", "متوسط": "متوسط", "متقدم": "متقدم" },
  },
  en: {
    brand: "Nearfa",
    skip: "Skip",
    back: "Back",
    continueBtn: "Continue",
    startBtn: "Personalize my path",
    enterBtn: "Enter Nearfa",
    footerHint: "You can change any of these preferences anytime in Settings",
    swipeHint: "Swipe left & right to browse languages",
    searchUiPlaceholder: "Search your language or country...",
    searchTargetPlaceholder: "Search across 60 learning languages...",
    currentLevelLabel: "Your current level",
    planSummaryTitle: "Your personalized plan",
    langLabel: "Language:",
    goalLabel: "Goal:",
    fieldLabel: "Field:",
    steps: [
      {
        eyebrow: "Welcome to Nearfa",
        title: (n) => `Welcome ${n}, let's tailor your journey`,
        note: "A few calm steps so your lessons, explanations, and daily flow fit you naturally.",
      },
      {
        eyebrow: "Step 2 of 6 · Your Language",
        title: "Which language should the app speak?",
        note: "The entire app switches instantly the moment you pick your language.",
      },
      {
        eyebrow: "Step 3 of 6 · Target Language",
        title: "Which language would you like to master?",
        note: "You can add more languages or switch anytime later.",
      },
      {
        eyebrow: "Step 4 of 6 · Learning Goal",
        title: "What inspires you to learn?",
        note: "Your goal shapes the conversations, vocabulary, and daily drills we prioritize.",
      },
      {
        eyebrow: "Step 5 of 6 · Field & Specialty",
        title: "Choose your field or track",
        note: "Over 250 specialized tracks and 22 school curricula are ready for you.",
      },
      {
        eyebrow: "Final Step · Daily Pace",
        title: "How many minutes fit your day?",
        note: "A calm, consistent habit each day builds real fluency faster than cramming.",
      },
    ],
    welcomeItems: [
      {
        title: "Structured path from zero to fluency",
        desc: "936 progressive stages, crystal-clear grammar, graded stories, and smart review.",
      },
      {
        title: "Real practice & live voice calls",
        desc: "Speak naturally with Ni & Na, scan objects with your camera, and practice writing.",
      },
      {
        title: "Built around your field & studies",
        desc: "250+ professional tracks, interactive 3D anatomy, and full school curricula.",
      },
    ],
    goals: {
      career: { title: "Career & Promotion", desc: "Meetings, emails, and interviews with confidence" },
      study: { title: "University & Study", desc: "Lectures, research papers, and academic skills" },
      fluency: { title: "Everyday Fluency", desc: "Speak naturally without hesitation in daily life" },
      travel: { title: "Travel & Connection", desc: "Airports, hotels, and meeting people worldwide" },
      exams: { title: "Exam Preparation", desc: "IELTS, TOEFL, and admission milestones" },
      culture: { title: "Culture, Stories & Film", desc: "Enjoy books, podcasts, and original cinema" },
    },
    specialties: {
      general: { title: "All-Round Learning", desc: "Balanced conversation, grammar, and daily vocabulary" },
      medicine: { title: "Medicine & Healthcare", desc: "Clinical terminology, 3D anatomy, and patient care" },
      tech: { title: "Coding & AI", desc: "Software engineering, tech terms, and remote teams" },
      engineering: { title: "Engineering & Science", desc: "Applied sciences, technical specs, and projects" },
      business: { title: "Business & Finance", desc: "Leadership, negotiation, marketing, and pitches" },
      school: { title: "School Curricula", desc: "Structured school syllabi across 22 countries" },
    },
    paces: {
      5: { label: "5 min", tag: "Gentle", desc: "A light daily touch to keep momentum alive" },
      15: { label: "15 min", tag: "Balanced", desc: "Ideal steady rhythm for weekly progress" },
      30: { label: "30 min", tag: "Focused", desc: "Build speaking and vocabulary rapidly" },
      60: { label: "60 min", tag: "Immersive", desc: "Deep daily immersion toward fast fluency" },
    },
    levels: { "مبتدئ": "Beginner", "متوسط": "Intermediate", "متقدم": "Advanced" },
  },
  fr: {
    brand: "Nearfa",
    skip: "Passer",
    back: "Retour",
    continueBtn: "Continuer",
    startBtn: "Personnaliser",
    enterBtn: "Entrer dans Nearfa",
    footerHint: "Modifiable à tout moment dans les Paramètres",
    swipeHint: "Glissez à gauche et à droite pour parcourir",
    searchUiPlaceholder: "Rechercher votre langue...",
    searchTargetPlaceholder: "Rechercher parmi 60 langues...",
    currentLevelLabel: "Votre niveau actuel",
    planSummaryTitle: "Votre programme prêt",
    langLabel: "Langue :",
    goalLabel: "Objectif :",
    fieldLabel: "Domaine :",
    steps: [
      { eyebrow: "Bienvenue sur Nearfa", title: (n) => `Bonjour ${n}, préparons votre parcours`, note: "Quelques étapes simples pour adapter l'application à votre rythme." },
      { eyebrow: "Étape 2 sur 6 · Votre langue", title: "Quelle est votre langue d'interface ?", note: "Toute l'application bascule instantanément dès votre choix." },
      { eyebrow: "Étape 3 sur 6 · Langue cible", title: "Quelle langue souhaitez-vous apprendre ?", note: "Vous pourrez ajouter d'autres langues à tout moment." },
      { eyebrow: "Étape 4 sur 6 · Objectif", title: "Quelle est votre motivation principale ?", note: "Nous adaptons les dialogues et exercices à votre objectif." },
      { eyebrow: "Étape 5 sur 6 · Domaine", title: "Choisissez votre spécialité", note: "Plus de 250 domaines professionnels et programmes scolaires." },
      { eyebrow: "Dernière étape · Rythme quotidien", title: "Combien de minutes par jour ?", note: "Un peu chaque jour crée des résultats durables." },
    ],
    welcomeItems: [
      { title: "Parcours progressif de zéro à courant", desc: "936 étapes structurées, grammaire claire et histoires graduées." },
      { title: "Pratique réelle & appels vocaux", desc: "Parlez avec Ni & Na, scannez votre environnement et écrivez." },
      { title: "Adapté à votre métier et vos études", desc: "250+ spécialités, anatomie 3D et programmes scolaires." },
    ],
    goals: {
      career: { title: "Carrière & Travail", desc: "Réunions, e-mails et entretiens avec aisance" },
      study: { title: "Études & Université", desc: "Cours, recherches et examens académiques" },
      fluency: { title: "Aisance au quotidien", desc: "Parler naturellement sans hésitation" },
      travel: { title: "Voyage & Découverte", desc: "Aéroports, hôtels et rencontres dans le monde" },
      exams: { title: "Préparation examens", desc: "IELTS, TOEFL et certifications" },
      culture: { title: "Culture, Livres & Cinéma", desc: "Comprendre livres, podcasts et films originaux" },
    },
    specialties: {
      general: { title: "Apprentissage complet", desc: "Conversation, grammaire et vocabulaire équilibrés" },
      medicine: { title: "Médecine & Santé", desc: "Termes médicaux et anatomie 3D interactive" },
      tech: { title: "Code & Intelligence Artificielle", desc: "Ingénierie logicielle et monde de la tech" },
      engineering: { title: "Ingénierie & Sciences", desc: "Projets techniques et vocabulaire précis" },
      business: { title: "Business & Finance", desc: "Gestion, négociation et présentations" },
      school: { title: "Programmes scolaires", desc: "Curriculums organisés pour 22 pays" },
    },
    paces: {
      5: { label: "5 min", tag: "Doux", desc: "Un petit pas quotidien pour rester régulier" },
      15: { label: "15 min", tag: "Équilibré", desc: "Le rythme idéal pour progresser chaque semaine" },
      30: { label: "30 min", tag: "Sérieux", desc: "Progression rapide en expression orale" },
      60: { label: "60 min", tag: "Intensif", desc: "Immersion complète vers la maîtrise" },
    },
    levels: { "مبتدئ": "Débutant", "متوسط": "Intermédiaire", "متقدم": "Avancé" },
  },
  de: {
    brand: "Nearfa",
    skip: "Überspringen",
    back: "Zurück",
    continueBtn: "Weiter",
    startBtn: "Starten",
    enterBtn: "Nearfa öffnen",
    footerHint: "Jederzeit in den Einstellungen änderbar",
    swipeHint: "Nach links & rechts wischen für mehr Sprachen",
    searchUiPlaceholder: "Sprache suchen...",
    searchTargetPlaceholder: "Aus 60 Lernsprachen wählen...",
    currentLevelLabel: "Dein aktuelles Niveau",
    planSummaryTitle: "Dein persönlicher Plan",
    langLabel: "Sprache:",
    goalLabel: "Ziel:",
    fieldLabel: "Bereich:",
    steps: [
      { eyebrow: "Willkommen bei Nearfa", title: (n) => `Hallo ${n}, gestalten wir deinen Weg`, note: "In wenigen Schritten passen wir alles genau an dich an." },
      { eyebrow: "Schritt 2 von 6 · Deine Sprache", title: "Welche App-Sprache bevorzugst du?", note: "Die gesamte App wechselt sofort in deine gewählte Sprache." },
      { eyebrow: "Schritt 3 von 6 · Lernsprache", title: "Welche Sprache möchtest du lernen?", note: "Du kannst später jederzeit weitere Sprachen hinzufügen." },
      { eyebrow: "Schritt 4 von 6 · Dein Ziel", title: "Was ist dein wichtigstes Ziel?", note: "Wir passen Dialoge und Vokabeln direkt an dein Ziel an." },
      { eyebrow: "Schritt 5 von 6 · Fachbereich", title: "Wähle deinen Bereich", note: "Über 250 Fachgebiete und strukturierte Lehrpläne." },
      { eyebrow: "Letzter Schritt · Tagesziel", title: "Wie viele Minuten pro Tag?", note: "Kleine tägliche Schritte führen am schnellsten zum Erfolg." },
    ],
    welcomeItems: [
      { title: "Klarer Lernpfad von Null bis fließend", desc: "936 Stufen, klare Grammatik, Geschichten & smartes Wiederholen." },
      { title: "Echte Praxis & Live-Gespräche", desc: "Sprich mit Ni & Na, nutze die Kamera und übe Schreiben." },
      { title: "Für Beruf, Studium & Schule", desc: "250+ Fachgebiete, 3D-Anatomie und Schullehrpläne." },
    ],
    goals: {
      career: { title: "Beruf & Karriere", desc: "Meetings, E-Mails und Vorstellungsgespräche" },
      study: { title: "Studium & Uni", desc: "Vorlesungen, Forschung und Prüfungen" },
      fluency: { title: "Fließend im Alltag", desc: "Natürlich und sicher im Alltag sprechen" },
      travel: { title: "Reisen & Welt", desc: "Flughafen, Hotels und neue Begegnungen" },
      exams: { title: "Prüfungen", desc: "IELTS, TOEFL und Zertifikate" },
      culture: { title: "Kultur, Bücher & Filme", desc: "Geschichten, Podcasts und Originale verstehen" },
    },
    specialties: {
      general: { title: "Allgemeines Lernen", desc: "Ausgewogener Mix aus Sprechen, Grammatik & Wortschatz" },
      medicine: { title: "Medizin & Gesundheit", desc: "Fachbegriffe und interaktive 3D-Anatomie" },
      tech: { title: "Programmierung & KI", desc: "Softwareentwicklung und Tech-Sprache" },
      engineering: { title: "Ingenieurwesen", desc: "Technik, Projekte und Fachvokabular" },
      business: { title: "Business & Finanzen", desc: "Management, Verhandlung und Präsentationen" },
      school: { title: "Schullehrpläne", desc: "Strukturierte Lehrpläne für 22 Länder" },
    },
    paces: {
      5: { label: "5 Min.", tag: "Ruhig", desc: "Leichter täglicher Einstieg" },
      15: { label: "15 Min.", tag: "Ausgewogen", desc: "Optimal für stetigen Fortschritt" },
      30: { label: "30 Min.", tag: "Fokussiert", desc: "Schneller Aufbau von Wortschatz & Sprache" },
      60: { label: "60 Min.", tag: "Intensiv", desc: "Volles Eintauchen für rasche Sprachsicherheit" },
    },
    levels: { "مبتدئ": "Anfänger", "متوسط": "Mittelstufe", "متقدم": "Fortgeschritten" },
  },
  es: {
    brand: "Nearfa",
    skip: "Omitir",
    back: "Atrás",
    continueBtn: "Continuar",
    startBtn: "Empezar",
    enterBtn: "Entrar a Nearfa",
    footerHint: "Puedes cambiar esto cuando quieras en Ajustes",
    swipeHint: "Desliza a izquierda y derecha para ver idiomas",
    searchUiPlaceholder: "Busca tu idioma...",
    searchTargetPlaceholder: "Busca entre 60 idiomas...",
    currentLevelLabel: "Tu nivel actual",
    planSummaryTitle: "Tu plan personalizado",
    langLabel: "Idioma:",
    goalLabel: "Meta:",
    fieldLabel: "Área:",
    steps: [
      { eyebrow: "Bienvenido a Nearfa", title: (n) => `Hola ${n}, preparemos tu camino`, note: "Unos pasos breves para adaptar el contenido a tu estilo." },
      { eyebrow: "Paso 2 de 6 · Tu idioma", title: "¿En qué idioma prefieres la app?", note: "Toda la aplicación cambia al instante en cuanto lo eliges." },
      { eyebrow: "Paso 3 de 6 · Idioma a aprender", title: "¿Qué idioma quieres dominar?", note: "Podrás añadir más idiomas en cualquier momento." },
      { eyebrow: "Paso 4 de 6 · Objetivo", title: "¿Cuál es tu principal motivo?", note: "Enfocaremos las frases y conversaciones según tu meta." },
      { eyebrow: "Paso 5 de 6 · Especialidad", title: "Elige tu campo o ruta", note: "Más de 250 especialidades y currículos listos para ti." },
      { eyebrow: "Último paso · Ritmo diario", title: "¿Cuántos minutos al día?", note: "La constancia tranquila cada día da los mejores resultados." },
    ],
    welcomeItems: [
      { title: "Ruta progresiva desde cero", desc: "936 etapas claras, gramática, historias y repaso inteligente." },
      { title: "Práctica real y llamadas en vivo", desc: "Habla con Ni y Na, usa la cámara y practica escritura." },
      { title: "Diseñado para tu profesión", desc: "250+ especialidades, anatomía 3D y programas escolares." },
    ],
    goals: {
      career: { title: "Trabajo y carrera", desc: "Reuniones, correos y entrevistas con seguridad" },
      study: { title: "Universidad y estudio", desc: "Clases, investigación y formación académica" },
      fluency: { title: "Fluidez diaria", desc: "Hablar con naturalidad en la vida cotidiana" },
      travel: { title: "Viajes y conexiones", desc: "Aeropuertos, hoteles y amistades globales" },
      exams: { title: "Exámenes oficiales", desc: "IELTS, TOEFL y pruebas de admisión" },
      culture: { title: "Cultura, libros y cine", desc: "Disfrutar historias, podcasts y películas" },
    },
    specialties: {
      general: { title: "Aprendizaje general", desc: "Equilibrio entre conversación, gramática y léxico" },
      medicine: { title: "Medicina y salud", desc: "Terminología clínica y anatomía 3D interactiva" },
      tech: { title: "Programación e IA", desc: "Desarrollo de software y lenguaje técnico" },
      engineering: { title: "Ingeniería y ciencia", desc: "Proyectos técnicos y vocabulario preciso" },
      business: { title: "Negocios y finanzas", desc: "Liderazgo, negociación y presentaciones" },
      school: { title: "Programas escolares", desc: "Currículos organizados para 22 países" },
    },
    paces: {
      5: { label: "5 min", tag: "Suave", desc: "Un pequeño hábito diario sin presión" },
      15: { label: "15 min", tag: "Equilibrado", desc: "Ritmo ideal para avanzar cada semana" },
      30: { label: "30 min", tag: "Enfocado", desc: "Avance rápido en vocabulario y habla" },
      60: { label: "60 min", tag: "Intensivo", desc: "Inmersión completa hacia la fluidez" },
    },
    levels: { "مبتدئ": "Principiante", "متوسط": "Intermedio", "متقدم": "Avanzado" },
  },
  tr: {
    brand: "Nearfa",
    skip: "Atla",
    back: "Geri",
    continueBtn: "Devam Et",
    startBtn: "Başlayalım",
    enterBtn: "Nearfa'ya Gir",
    footerHint: "Bu seçimleri Ayarlar'dan istediğin zaman değiştirebilirsin",
    swipeHint: "Dilleri görmek için sağa ve sola kaydır",
    searchUiPlaceholder: "Dilini ara...",
    searchTargetPlaceholder: "60 dil arasında ara...",
    currentLevelLabel: "Mevcut seviyen",
    planSummaryTitle: "Hazır planının özeti",
    langLabel: "Dil:",
    goalLabel: "Hedef:",
    fieldLabel: "Alan:",
    steps: [
      { eyebrow: "Nearfa'ya Hoş Geldin", title: (n) => `Merhaba ${n}, yolculuğunu planlayalım`, note: "Birkaç sakin adımda uygulamayı tam sana göre ayarlayalım." },
      { eyebrow: "Adım 2 / 6 · Uygulama Dili", title: "Uygulamayı hangi dilde kullanmak istersin?", note: "Seçtiğin anda tüm uygulama anında diline dönüşür." },
      { eyebrow: "Adım 3 / 6 · Hedef Dil", title: "Hangi dili öğrenmek istiyorsun?", note: "Daha sonra istediğin kadar dil ekleyebilirsin." },
      { eyebrow: "Adım 4 / 6 · Hedefin", title: "Öğrenmendeki en büyük motivasyon ne?", note: "Diyalog ve kelimeleri hedefine göre önceliklendiririz." },
      { eyebrow: "Adım 5 / 6 · Uzmanlık", title: "Alanını veya yolunu seç", note: "250'den fazla uzmanlık alanı ve okul müfredatı hazır." },
      { eyebrow: "Son Adım · Günlük Tempo", title: "Günde kaç dakika ayırmak istersin?", note: "Her gün az ama düzenli pratik en kalıcı ilerlemeyi sağlar." },
    ],
    welcomeItems: [
      { title: "Sıfırdan akıcılığa sistemli yol", desc: "936 aşama, net dilbilgisi, hikayeler ve akıllı tekrar." },
      { title: "Gerçek pratik ve canlı sesli görüşme", desc: "Ni & Na ile konuş, kamerayla çevir ve yazma çalış." },
      { title: "Mesleğine ve derslerine özel", desc: "250+ uzmanlık, 3D anatomi ve okul müfredatları." },
    ],
    goals: {
      career: { title: "İş ve Kariyer", desc: "Toplantılar, e-postalar ve mülakatlarda özgüven" },
      study: { title: "Üniversite ve Eğitim", desc: "Dersler, araştırmalar ve akademik başarı" },
      fluency: { title: "Günlük Akıcılık", desc: "Günlük hayatta tereddütsüz ve doğal konuşma" },
      travel: { title: "Seyahat ve İletişim", desc: "Havalimanları, oteller ve yeni dostluklar" },
      exams: { title: "Sınav Hazırlığı", desc: "IELTS, TOEFL ve yeterlilik sınavları" },
      culture: { title: "Kültür, Kitap ve Film", desc: "Orijinal kitap, podcast ve filmleri anlama" },
    },
    specialties: {
      general: { title: "Genel ve Kapsamlı", desc: "Konuşma, dilbilgisi ve kelime dengesi" },
      medicine: { title: "Tıp ve Sağlık", desc: "Tıbbi terimler ve etkileşimli 3D anatomi" },
      tech: { title: "Yazılım ve Yapay Zeka", desc: "Teknoloji dili ve küresel çalışma" },
      engineering: { title: "Mühendislik ve Bilim", desc: "Teknik projeler ve hassas terimler" },
      business: { title: "İş ve Finans", desc: "Yönetim, müzakere ve sunumlar" },
      school: { title: "Okul Müfredatları", desc: "22 ülke için düzenli okul programları" },
    },
    paces: {
      5: { label: "5 dk", tag: "Sakin", desc: "Süreklilik için hafif günlük dokunuş" },
      15: { label: "15 dk", tag: "Dengeli", desc: "Haftalık belirgin ilerleme için ideal" },
      30: { label: "30 dk", tag: "Odaklı", desc: "Hızlı kelime ve konuşma gelişimi" },
      60: { label: "60 dk", tag: "Yoğun", desc: "Akıcılığa hızlı ulaşmak için tam odak" },
    },
    levels: { "مبتدئ": "Başlangıç", "متوسط": "Orta", "متقدم": "İleri" },
  },
  fa: {
    brand: "نیرفا",
    skip: "رد شدن",
    back: "بازگشت",
    continueBtn: "ادامه",
    startBtn: "شروع شخصی‌سازی",
    enterBtn: "ورود به نیرفا",
    footerHint: "هر زمان می‌توانید این تنظیمات را در بخش تنظیمات تغییر دهید",
    swipeHint: "برای دیدن زبان‌ها به چپ و راست بکشید",
    searchUiPlaceholder: "جستجوی زبان یا کشور...",
    searchTargetPlaceholder: "جستجو میان ۶۰ زبان...",
    currentLevelLabel: "سطح فعلی شما",
    planSummaryTitle: "خلاصه برنامه آماده شما",
    langLabel: "زبان:",
    goalLabel: "هدف:",
    fieldLabel: "رشته:",
    steps: [
      { eyebrow: "به نیرفا خوش آمدید", title: (n) => `سلام ${n}، مسیرت را با آرامش بچینیم`, note: "چند قدم کوتاه تا همه بخش‌ها دقیقاً مطابق نیاز تو آماده شود." },
      { eyebrow: "قدم ۲ از ۶ · زبان شما", title: "زبان برنامه کدام باشد؟", note: "به محض انتخاب، کل برنامه در یک لحظه به زبان شما تبدیل می‌شود." },
      { eyebrow: "قدم ۳ از ۶ · زبان یادگیری", title: "کدام زبان را می‌خواهید یاد بگیرید؟", note: "بعداً هر زمان می‌توانید زبان‌های دیگر اضافه کنید." },
      { eyebrow: "قدم ۴ از ۶ · هدف شما", title: "مهم‌ترین انگیزه یادگیری شما چیست؟", note: "مکالمه‌ها و تمرین‌ها بر اساس هدف شما اولویت‌بندی می‌شوند." },
      { eyebrow: "قدم ۵ از ۶ · تخصص و رشته", title: "حوزه یا مسیر دلخواهت را انتخاب کن", note: "بیش از ۲۵۰ تخصص و برنامه‌های درسی آماده است." },
      { eyebrow: "قدم آخر · زمان روزانه", title: "روزانه چند دقیقه فرصت داری؟", note: "تمرین آرام و مداوم هر روز بهترین نتیجه را می‌سازد." },
    ],
    welcomeItems: [
      { title: "مسیر منظم از صفر تا تسلط", desc: "۹۳۶ مرحله، گرامر شفاف، داستان‌های سطح‌بندی‌شده و مرور هوشمند." },
      { title: "تمرین واقعی و تماس صوتی زنده", desc: "گفتگو با Ni و Na، ترجمه با دوربین و تمرین نوشتار." },
      { title: "طراحی‌شده برای رشته و تحصیل تو", desc: "بیش از ۲۵۰ تخصص، آناتومی سه‌بعدی و منابع درسی." },
    ],
    goals: {
      career: { title: "کار و پیشرفت شغلی", desc: "جلسات، ایمیل‌ها و مصاحبه‌های کاری با اعتمادبه‌نفس" },
      study: { title: "تحصیل و دانشگاه", desc: "کلاس‌ها، پژوهش و مقالات علمی" },
      fluency: { title: "مکالمه روان روزمره", desc: "صحبت طبیعی و بی‌توقف در موقعیت‌های روزانه" },
      travel: { title: "سفر و ارتباط جهانی", desc: "فرودگاه، هتل و آشنایی با فرهنگ‌های جدید" },
      exams: { title: "آمادگی آزمون‌ها", desc: "آیلتس، تافل و آزمون‌های ورودی" },
      culture: { title: "فرهنگ، کتاب و فیلم", desc: "درک کتاب‌ها، پادکست‌ها و آثار اصلی" },
    },
    specialties: {
      general: { title: "یادگیری جامع و عمومی", desc: "ترکیب متعادل مکالمه، گرامر و واژگان" },
      medicine: { title: "پزشکی و علوم سلامت", desc: "اصطلاحات بالینی و آناتومی سه‌بعدی" },
      tech: { title: "برنامه‌نویسی و هوش مصنوعی", desc: "زبان فناوری و همکاری بین‌المللی" },
      engineering: { title: "مهندسی و علوم کاربردی", desc: "پروژه‌های فنی و اصطلاحات دقیق" },
      business: { title: "کسب‌وکار و مدیریت", desc: "رهبری، مذاکره و ارائه حرفه‌ای" },
      school: { title: "برنامه‌های درسی مدارس", desc: "محتوای منظم درسی برای ۲۲ کشور" },
    },
    paces: {
      5: { label: "۵ دقیقه", tag: "آرام", desc: "شروعی سبک برای حفظ پیوستگی" },
      15: { label: "۱۵ دقیقه", tag: "متعادل", desc: "بهترین ریتم برای پیشرفت هفتگی" },
      30: { label: "۳۰ دقیقه", tag: "متمرکز", desc: "تقویت سریع واژگان و مکالمه" },
      60: { label: "۶۰ دقیقه", tag: "فشرده", desc: "غوطه‌وری کامل برای تسلط سریع" },
    },
    levels: { "مبتدئ": "مبتدی", "متوسط": "متوسط", "متقدم": "پیشرفته" },
  },
  ru: {
    brand: "Nearfa",
    skip: "Пропустить",
    back: "Назад",
    continueBtn: "Далее",
    startBtn: "Настроить путь",
    enterBtn: "Войти в Nearfa",
    footerHint: "Всегда можно изменить в Настройках",
    swipeHint: "Листайте влево и вправо для выбора языка",
    searchUiPlaceholder: "Поиск языка...",
    searchTargetPlaceholder: "Поиск среди 60 языков...",
    currentLevelLabel: "Ваш текущий уровень",
    planSummaryTitle: "Ваш готовый план",
    langLabel: "Язык:",
    goalLabel: "Цель:",
    fieldLabel: "Сфера:",
    steps: [
      { eyebrow: "Добро пожаловать в Nearfa", title: (n) => `Привет, ${n}! Настроим обучение`, note: "Несколько спокойных шагов под ваши цели и темп." },
      { eyebrow: "Шаг 2 из 6 · Ваш язык", title: "На каком языке вам удобнее интерфейс?", note: "Всё приложение мгновенно переключится на выбранный язык." },
      { eyebrow: "Шаг 3 из 6 · Изучаемый язык", title: "Какой язык хотите выучить?", note: "Позже можно добавить любые другие языки." },
      { eyebrow: "Шаг 4 из 6 · Ваша цель", title: "Что вдохновляет вас учить язык?", note: "Мы подберём диалоги и слова под вашу главную цель." },
      { eyebrow: "Шаг 5 из 6 · Специализация", title: "Выберите сферу или направление", note: "Более 250 специализаций и школьных программ." },
      { eyebrow: "Финал · Ежедневный ритм", title: "Сколько минут в день вам комфортно?", note: "Спокойная регулярность даёт лучший результат." },
    ],
    welcomeItems: [
      { title: "Чёткий путь с нуля до свободной речи", desc: "936 этапов, грамматика, истории и умное повторение." },
      { title: "Живая практика и голосовые звонки", desc: "Общайтесь с Ni и Na, переводите камерой и тренируйте письмо." },
      { title: "Под вашу профессию и учёбу", desc: "250+ направлений, 3D-анатомия и учебные программы." },
    ],
    goals: {
      career: { title: "Работа и карьера", desc: "Встречи, письма и собеседования уверенно" },
      study: { title: "Учёба и университет", desc: "Лекции, исследования и академический язык" },
      fluency: { title: "Свободное общение", desc: "Говорить естественно в повседневной жизни" },
      travel: { title: "Путешествия", desc: "Аэропорты, отели и новые знакомства" },
      exams: { title: "Подготовка к экзаменам", desc: "IELTS, TOEFL и вступительные тесты" },
      culture: { title: "Культура, книги и кино", desc: "Понимать книги, подкасты и фильмы в оригинале" },
    },
    specialties: {
      general: { title: "Общий курс", desc: "Баланс речи, грамматики и словарного запаса" },
      medicine: { title: "Медицина и здоровье", desc: "Клинические термины и 3D-анатомия" },
      tech: { title: "Код и ИИ", desc: "Разработка ПО и язык технологий" },
      engineering: { title: "Инженерия и наука", desc: "Технические проекты и точная терминология" },
      business: { title: "Бизнес и финансы", desc: "Управление, переговоры и презентации" },
      school: { title: "Школьные программы", desc: "Структурированные программы 22 стран" },
    },
    paces: {
      5: { label: "5 мин", tag: "Спокойно", desc: "Лёгкий шаг каждый день" },
      15: { label: "15 мин", tag: "Баланс", desc: "Оптимальный ритм для стабильного роста" },
      30: { label: "30 мин", tag: "Фокус", desc: "Быстрое расширение речи и словаря" },
      60: { label: "60 мин", tag: "Интенсив", desc: "Полное погружение для быстрого результата" },
    },
    levels: { "مبتدئ": "Начальный", "متوسط": "Средний", "متقدم": "Продвинутый" },
  },
  ja: {
    brand: "Nearfa",
    skip: "スキップ",
    back: "戻る",
    continueBtn: "次へ",
    startBtn: "カスタマイズを始める",
    enterBtn: "Nearfaへ入る",
    footerHint: "設定からいつでも変更できます",
    swipeHint: "左右にスワイプして言語を選択",
    searchUiPlaceholder: "言語を検索...",
    searchTargetPlaceholder: "60言語から検索...",
    currentLevelLabel: "現在のレベル",
    planSummaryTitle: "あなたの学習プラン",
    langLabel: "言語:",
    goalLabel: "目的:",
    fieldLabel: "分野:",
    steps: [
      { eyebrow: "Nearfaへようこそ", title: (n) => `${n}さん、学習を整えましょう`, note: "いくつかの質問であなたに最適なルートを作成します。" },
      { eyebrow: "ステップ 2 / 6 · 表示言語", title: "アプリの言語を選んでください", note: "選んだ瞬間にアプリ全体が切り替わります。" },
      { eyebrow: "ステップ 3 / 6 · 学ぶ言語", title: "どの言語を学びたいですか？", note: "後からいつでも他の言語を追加できます。" },
      { eyebrow: "ステップ 4 / 6 · 学習の目的", title: "学ぶ一番の目的は何ですか？", note: "目的に合った会話や表現を優先してお届けします。" },
      { eyebrow: "ステップ 5 / 6 · 分野", title: "専門分野やコースを選択", note: "250以上の専門分野とカリキュラムを用意しています。" },
      { eyebrow: "最後のステップ · 毎日のペース", title: "1日何分くらい取り組みますか？", note: "毎日の少しの積み重ねが一番の近道です。" },
    ],
    welcomeItems: [
      { title: "ゼロから話せる体系ルート", desc: "936ステージ、文法、物語、スマート復習を一つに。" },
      { title: "実践とライブ音声会話", desc: "Ni & Naとの会話、カメラ翻訳、書き取り練習。" },
      { title: "専門分野と学業に対応", desc: "250以上の専門コースと3D解剖学を搭載。" },
    ],
    goals: {
      career: { title: "仕事・キャリア", desc: "会議、メール、面接を自信を持って" },
      study: { title: "学業・大学", desc: "講義、研究、アカデミックな表現" },
      fluency: { title: "日常会話の流暢さ", desc: "毎日の会話で自然に話す力を養う" },
      travel: { title: "旅行・交流", desc: "空港やホテル、世界中の人との会話" },
      exams: { title: "資格・試験対策", desc: "IELTSやTOEFLなどの目標達成" },
      culture: { title: "文化・物語・映画", desc: "本やポッドキャストを原語で楽しむ" },
    },
    specialties: {
      general: { title: "総合学習", desc: "会話・文法・語彙をバランスよく" },
      medicine: { title: "医療・ヘルスケア", desc: "医療用語と3D解剖学" },
      tech: { title: "プログラミング・AI", desc: "IT用語とグローバル開発" },
      engineering: { title: "工学・科学", desc: "専門プロジェクトの技術表現" },
      business: { title: "ビジネス・金融", desc: "交渉、発表、マネジメント" },
      school: { title: "学校カリキュラム", desc: "22か国の体系的な学習課程" },
    },
    paces: {
      5: { label: "5分", tag: "ゆったり", desc: "毎日続けやすい軽い習慣" },
      15: { label: "15分", tag: "バランス", desc: "着実に伸びる標準ペース" },
      30: { label: "30分", tag: "集中", desc: "語彙と会話をしっかり強化" },
      60: { label: "60分", tag: "本格", desc: "短期間で一気にレベルアップ" },
    },
    levels: { "مبتدئ": "初級", "متوسط": "中級", "متقدم": "上級" },
  },
  ko: {
    brand: "Nearfa",
    skip: "건너뛰기",
    back: "뒤로",
    continueBtn: "계속",
    startBtn: "맞춤 설정 시작",
    enterBtn: "Nearfa 시작하기",
    footerHint: "설정에서 언제든지 변경할 수 있습니다",
    swipeHint: "좌우로 밀어 언어를 둘러보세요",
    searchUiPlaceholder: "언어 검색...",
    searchTargetPlaceholder: "60개 언어 검색...",
    currentLevelLabel: "현재 수준",
    planSummaryTitle: "맞춤 학습 요약",
    langLabel: "언어:",
    goalLabel: "목표:",
    fieldLabel: "분야:",
    steps: [
      { eyebrow: "Nearfa에 오신 것을 환영합니다", title: (n) => `${n}님, 나만의 여정을 준비해요`, note: "간단한 단계로 가장 잘 맞는 학습 환경을 맞춰드립니다." },
      { eyebrow: "2 / 6단계 · 앱 언어", title: "어떤 언어로 앱을 사용하시겠어요?", note: "선택하는 즉시 앱 전체가 해당 언어로 전환됩니다." },
      { eyebrow: "3 / 6단계 · 학습 언어", title: "어떤 언어를 배우고 싶나요?", note: "나중에 언제든 다른 언어를 추가할 수 있어요." },
      { eyebrow: "4 / 6단계 · 학습 목표", title: "가장 중요한 목표는 무엇인가요?", note: "목표에 맞춘 대화와 표현을 우선 구성합니다." },
      { eyebrow: "5 / 6단계 · 전문 분야", title: "관심 분야를 선택하세요", note: "250개 이상의 전문 분야와 커리큘럼이 준비되어 있습니다." },
      { eyebrow: "마지막 단계 · 하루 목표", title: "하루에 몇 분이 적당할까요?", note: "매일 차분히 이어가는 습관이 가장 큰 변화를 만듭니다." },
    ],
    welcomeItems: [
      { title: "기초부터 유창함까지 체계적 코스", desc: "936단계, 문법, 스토리, 스마트 복습." },
      { title: "실전 회화와 라이브 음성 통화", desc: "Ni & Na와의 대화, 카메라 번역, 쓰기 연습." },
      { title: "전공과 학업에 맞춘 커리큘럼", desc: "250+ 전문 트랙과 3D 해부학." },
    ],
    goals: {
      career: { title: "업무와 커리어", desc: "회의, 이메일, 면접을 자신 있게" },
      study: { title: "대학과 학업", desc: "강의, 논문, 학술 표현 익히기" },
      fluency: { title: "일상 회화 유창함", desc: "매일의 대화에서 자연스럽게 말하기" },
      travel: { title: "여행과 소통", desc: "공항, 호텔, 글로벌 친구 사귀기" },
      exams: { title: "시험 대비", desc: "IELTS, TOEFL 등 공인 시험 준비" },
      culture: { title: "문화, 책과 영화", desc: "원서, 팟캐스트, 영화 즐기기" },
    },
    specialties: {
      general: { title: "종합 학습", desc: "회화, 문법, 어휘의 균형 잡힌 과정" },
      medicine: { title: "의학 및 보건", desc: "의학 용어와 3D 해부학" },
      tech: { title: "코딩 및 AI", desc: "개발 용어와 글로벌 협업" },
      engineering: { title: "공학 및 과학", desc: "기술 프로젝트와 전문 어휘" },
      business: { title: "비즈니스 및 금융", desc: "리더십, 협상, 프레젠테이션" },
      school: { title: "학교 커리큘럼", desc: "22개국 학교 과정 지원" },
    },
    paces: {
      5: { label: "5분", tag: "가볍게", desc: "부담 없이 매일 이어가는 습관" },
      15: { label: "15분", tag: "균형", desc: "매주 실력이 자라는 이상적 리듬" },
      30: { label: "30분", tag: "집중", desc: "어휘와 회화를 빠르게 확장" },
      60: { label: "60분", tag: "몰입", desc: "빠른 유창함을 위한 집중 몰입" },
    },
    levels: { "مبتدئ": "초급", "متوسط": "중급", "متقدم": "고급" },
  },
  zh: {
    brand: "Nearfa",
    skip: "跳过",
    back: "返回",
    continueBtn: "继续",
    startBtn: "开始定制",
    enterBtn: "进入 Nearfa",
    footerHint: "随时可在设置中更改这些选项",
    swipeHint: "左右滑动浏览语言",
    searchUiPlaceholder: "搜索您的语言...",
    searchTargetPlaceholder: "在 60 种语言中搜索...",
    currentLevelLabel: "您当前的水平",
    planSummaryTitle: "您的专属计划",
    langLabel: "语言：",
    goalLabel: "目标：",
    fieldLabel: "领域：",
    steps: [
      { eyebrow: "欢迎来到 Nearfa", title: (n) => `你好 ${n}，为您定制学习之旅`, note: "只需几步，即可打造最适合您的语言体验。" },
      { eyebrow: "第 2 / 6 步 · 界面语言", title: "您希望使用哪种界面语言？", note: "选择后整个应用将立即切换为您的语言。" },
      { eyebrow: "第 3 / 6 步 · 学习语言", title: "您想掌握哪门语言？", note: "之后随时可以添加或切换更多语言。" },
      { eyebrow: "第 4 / 6 步 · 学习目标", title: "您学习的主要动力是什么？", note: "我们将根据您的目标优先安排对话和词汇。" },
      { eyebrow: "第 5 / 6 步 · 专业领域", title: "选择您的专业或方向", note: "250+ 专业领域与完整课程体系随时可用。" },
      { eyebrow: "最后一步 · 每日节奏", title: "每天安排多少分钟比较轻松？", note: "每天坚持一点点，进步远超突击学习。" },
    ],
    welcomeItems: [
      { title: "从零到流利的系统路径", desc: "936 个阶段、清晰语法、分级故事与智能复习。" },
      { title: "真实演练与实时语音通话", desc: "与 Ni & Na 对话、拍照识词与书写练习。" },
      { title: "贴合您的专业与学业", desc: "250+ 专业方向与交互式 3D 解剖。" },
    ],
    goals: {
      career: { title: "职场与晋升", desc: "自信应对会议、邮件与面试" },
      study: { title: "留学与大学", desc: "课堂讲座、论文与学术表达" },
      fluency: { title: "日常流利交流", desc: "在生活中自然自如地表达" },
      travel: { title: "旅行与社交", desc: "机场、酒店与结识世界各地的朋友" },
      exams: { title: "考试冲刺", desc: "雅思、托福与升学备考" },
      culture: { title: "文化、故事与影视", desc: "无障碍欣赏原版书籍、播客和电影" },
    },
    specialties: {
      general: { title: "综合全面学习", desc: "口语、语法与词汇均衡提升" },
      medicine: { title: "医学与健康", desc: "临床术语与 3D 人体解剖" },
      tech: { title: "编程与人工智能", desc: "软件工程与全球科技协作" },
      engineering: { title: "工程与应用科学", desc: "技术项目与专业术语" },
      business: { title: "商业与金融", desc: "管理、谈判与演示汇报" },
      school: { title: "学校课程体系", desc: "覆盖 22 国的系统教材" },
    },
    paces: {
      5: { label: "5 分钟", tag: "轻松", desc: "轻巧打卡，保持每天连续性" },
      15: { label: "15 分钟", tag: "均衡", desc: "每周可见明显进步的理想节奏" },
      30: { label: "30 分钟", tag: "专注", desc: "快速积累词汇与口语表达" },
      60: { label: "60 分钟", tag: "沉浸", desc: "深度沉浸，加速迈向流利" },
    },
    levels: { "مبتدئ": "初级", "متوسط": "中级", "متقدم": "高级" },
  },
  ur: {
    brand: "نیرفا",
    skip: "چھوڑیں",
    back: "واپس",
    continueBtn: "جاری رکھیں",
    startBtn: "آغاز کریں",
    enterBtn: "نیرفا میں داخل ہوں",
    footerHint: "آپ کسی بھی وقت سیٹنگز میں یہ اختیارات بدل سکتے ہیں",
    swipeHint: "زبانیں دیکھنے کے لیے دائیں اور بائیں سوائپ کریں",
    searchUiPlaceholder: "اپنی زبان تلاش کریں...",
    searchTargetPlaceholder: "60 زبانوں میں تلاش کریں...",
    currentLevelLabel: "آپ کی موجودہ سطح",
    planSummaryTitle: "آپ کے پلان کا خلاصہ",
    langLabel: "زبان:",
    goalLabel: "مقصد:",
    fieldLabel: "شعبہ:",
    steps: [
      { eyebrow: "نیرفا میں خوش آمدید", title: (n) => `خوش آمدید ${n}، آئیے آپ کا سفر ترتیب دیں`, note: "چند آسان مراحل میں پوری ایپ آپ کے مزاج کے مطابق تیار ہو جائے گی۔" },
      { eyebrow: "مرحلہ ۲ از ۶ · آپ کی زبان", title: "آپ ایپ کس زبان میں استعمال کرنا چاہتے ہیں؟", note: "انتخاب کرتے ہی پوری ایپ فوراً آپ کی زبان میں بدل جائے گی۔" },
      { eyebrow: "مرحلہ ۳ از ۶ · سیکھنے کی زبان", title: "آپ کون سی زبان سیکھنا چاہتے ہیں؟", note: "بعد میں آپ مزید زبانیں بھی شامل کر سکتے ہیں۔" },
      { eyebrow: "مرحلہ ۴ از ۶ · آپ کا مقصد", title: "سیکھنے کا سب سے اہم مقصد کیا ہے؟", note: "ہم گفتگو اور مشقیں آپ کے مقصد کے مطابق ترتیب دیں گے۔" },
      { eyebrow: "مرحلہ ۵ از ۶ · شعبہ اور مہارت", title: "اپنا شعبہ یا راستہ منتخب کریں", note: "250 سے زائد شعبے اور تعلیمی نصاب تیار ہیں۔" },
      { eyebrow: "آخری مرحلہ · روزانہ وقت", title: "روزانہ کتنے منٹ مناسب رہیں گے؟", note: "روزانہ تھوڑی سی مستقل مزاجی بہترین نتیجہ دیتی ہے۔" },
    ],
    welcomeItems: [
      { title: "صفر سے مہارت تک منظم راستہ", desc: "936 مراحل، واضح قواعد، کہانیاں اور ذہین دہرائی۔" },
      { title: "عملی مشق اور براہِ راست صوتی گفتگو", desc: "Ni اور Na سے بات کریں، کیمرے سے ترجمہ کریں۔" },
      { title: "آپ کے پیشے اور تعلیم کے مطابق", desc: "250+ شعبے، تھری ڈی اناٹومی اور تعلیمی نصاب۔" },
    ],
    goals: {
      career: { title: "ملازمت اور ترقی", desc: "میٹنگز، ای میلز اور انٹرویوز اعتماد کے ساتھ" },
      study: { title: "تعلیم اور یونیورسٹی", desc: "لیکچرز، تحقیق اور تعلیمی مہارتیں" },
      fluency: { title: "روزمرہ روانی", desc: "روزمرہ زندگی میں بلا جھجک بات چیت" },
      travel: { title: "سفر اور عالمی رابطہ", desc: "ہوائی اڈے، ہوٹل اور نئے دوست" },
      exams: { title: "امتحانات کی تیاری", desc: "IELTS، TOEFL اور داخلہ ٹیسٹ" },
      culture: { title: "ثقافت، کہانیاں اور فلمیں", desc: "کتابیں، پوڈکاسٹ اور اصل فلمیں سمجھنا" },
    },
    specialties: {
      general: { title: "مکمل عمومی تعلیم", desc: "گفتگو، قواعد اور الفاظ کا بہترین توازن" },
      medicine: { title: "طب اور صحت", desc: "طبی اصطلاحات اور تھری ڈی اناٹومی" },
      tech: { title: "پروگرامنگ اور AI", desc: "سافٹ ویئر اور ٹیکنالوجی کی زبان" },
      engineering: { title: "انجینئرنگ اور سائنس", desc: "تکنیکی منصوبے اور دقیق اصطلاحات" },
      business: { title: "کاروبار اور مالیات", desc: "انتظام، گفت و شنید اور پیشکش" },
      school: { title: "اسکول نصاب", desc: "22 ممالک کا منظم نصاب" },
    },
    paces: {
      5: { label: "5 منٹ", tag: "پُرسکون", desc: "تسلسل برقرار رکھنے کے لیے ہلکی شروعات" },
      15: { label: "15 منٹ", tag: "متوازن", desc: "ہر ہفتے واضح ترقی کے لیے بہترین" },
      30: { label: "30 منٹ", tag: "مرکوز", desc: "الفاظ اور بول چال میں تیز بہتری" },
      60: { label: "60 منٹ", tag: "بھرپور", desc: "تیزی سے روانی حاصل کرنے کے لیے" },
    },
    levels: { "مبتدئ": "ابتدائی", "متوسط": "درمیانہ", "متقدم": "اعلیٰ" },
  },
};

function getInstantCopy(uiLang: string): InstantCopy {
  const clean = (uiLang || "ar").toLowerCase();
  const base = clean.split("-")[0];
  return INSTANT_COPY[clean] ?? INSTANT_COPY[base] ?? INSTANT_COPY.en;
}

const GOAL_DEFS = [
  { id: "career", icon: Briefcase },
  { id: "study", icon: GraduationCap },
  { id: "fluency", icon: MessageCircle },
  { id: "travel", icon: Plane },
  { id: "exams", icon: Trophy },
  { id: "culture", icon: BookOpen },
] as const;

const SPECIALTY_DEFS = [
  { id: "general", icon: Compass },
  { id: "medicine", icon: Stethoscope },
  { id: "tech", icon: Code2 },
  { id: "engineering", icon: Wrench },
  { id: "business", icon: Briefcase },
  { id: "school", icon: GraduationCap },
] as const;

const PACE_MINUTES = [5, 15, 30, 60] as const;
const LEVEL_IDS = ["مبتدئ", "متوسط", "متقدم"] as const;

interface FirstTimeOnboardingProps {
  user: AuthUser;
  profile?: UserProfile | null;
  onComplete: (profile: OnboardingProfile) => void;
}

export function FirstTimeOnboarding({ user, profile, onComplete }: FirstTimeOnboardingProps) {
  const [prefs, updatePrefs] = usePrefs();
  const [step, setStep] = useState(0);
  const [imgFallback, setImgFallback] = useState<Record<number, boolean>>({});

  const [selectedUiLang, setSelectedUiLang] = useState<string>(prefs.uiLang || "ar");
  const [selectedTargetLang, setSelectedTargetLang] = useState<string>(prefs.active || "en");
  const [selectedGoal, setSelectedGoal] = useState<string>("fluency");
  const [selectedSpecialty, setSelectedSpecialty] = useState<string>("general");
  const [selectedMinutes, setSelectedMinutes] = useState<number>(15);
  const [selectedLevel, setSelectedLevel] = useState<string>(prefs.level || "مبتدئ");

  const [uiSearch, setUiSearch] = useState("");
  const [targetSearch, setTargetSearch] = useState("");

  const uiRailRef = useRef<HTMLDivElement | null>(null);
  const targetRailRef = useRef<HTMLDivElement | null>(null);

  const totalSteps = 6;
  const copy = useMemo(() => getInstantCopy(selectedUiLang), [selectedUiLang]);
  const isRtl = isRtlUiLang(selectedUiLang);
  // If we have a native 0ms dictionary for this UI language, mark container no-ui-translate
  // so UiTranslator doesn't double-touch already-native strings (giving true 0.00ms instant switches!).
  const hasNativeDict = Boolean(
    INSTANT_COPY[selectedUiLang] ?? INSTANT_COPY[selectedUiLang.split("-")[0]],
  );

  const firstName = useMemo(() => {
    const raw = profile?.name?.trim() || user.email?.split("@")[0] || (isRtl ? "صديقنا" : "friend");
    return raw.split(/\s+/)[0] || (isRtl ? "صديقنا" : "friend");
  }, [profile?.name, user.email, isRtl]);

  const filteredUiLangs = useMemo(() => {
    const q = uiSearch.trim().toLowerCase();
    if (!q) {
      const featured = FEATURED_UI_CODES.map((c) => UI_LANGUAGES.find((l) => l.code === c)).filter(
        Boolean,
      ) as typeof UI_LANGUAGES;
      const rest = UI_LANGUAGES.filter((l) => !FEATURED_UI_CODES.includes(l.code));
      return [...featured, ...rest];
    }
    return UI_LANGUAGES.filter(
      (l) =>
        l.nameAr.toLowerCase().includes(q) ||
        l.nameEn.toLowerCase().includes(q) ||
        l.native.toLowerCase().includes(q) ||
        l.countries.some((c) => c.toLowerCase().includes(q)),
    );
  }, [uiSearch]);

  const availableTargetLangs = useMemo(
    () => LANGUAGES.filter((l) => AVAILABLE_LANGS.includes(l.code)),
    [],
  );

  const filteredTargetLangs = useMemo(() => {
    const q = targetSearch.trim().toLowerCase();
    if (!q) {
      const featured = FEATURED_TARGET_CODES.map((c) =>
        availableTargetLangs.find((l) => l.code === c),
      ).filter(Boolean) as typeof availableTargetLangs;
      const rest = availableTargetLangs.filter((l) => !FEATURED_TARGET_CODES.includes(l.code));
      return [...featured, ...rest];
    }
    return availableTargetLangs.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.native.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q),
    );
  }, [targetSearch, availableTargetLangs]);

  const selectedTargetInfo = useMemo(
    () => availableTargetLangs.find((l) => l.code === selectedTargetLang) ?? LANGUAGES[0],
    [availableTargetLangs, selectedTargetLang],
  );

  // Instantaneous language switch using pre-built static packs (0ms if cached/hovered)
  const handleSelectUiLang = (code: string) => {
    setSelectedUiLang(code);
    void prefetchUiLanguageBundle(code).finally(() => {
      updatePrefs({ uiLang: code });
    });
  };

  const handleSelectTargetLang = (code: string) => {
    setSelectedTargetLang(code);
    updatePrefs({ active: code });
  };

  const scrollRail = (el: HTMLDivElement | null, direction: "left" | "right") => {
    if (!el) return;
    const delta = direction === "right" ? 260 : -260;
    el.scrollBy({ left: delta, behavior: "smooth" });
  };

  const commitAndFinish = (skipped = false) => {
    void prefetchUiLanguageBundle(selectedUiLang);
    updatePrefs({
      uiLang: selectedUiLang,
      active: selectedTargetLang,
      level: selectedLevel,
    });
    const onboardingData: OnboardingProfile = {
      completed: true,
      skipped,
      uiLang: selectedUiLang,
      targetLang: selectedTargetLang,
      goal: selectedGoal,
      specialty: selectedSpecialty,
      dailyMinutes: selectedMinutes,
      level: selectedLevel,
      completedAt: Date.now(),
    };
    const planByLevel: Record<string, string> = {
      مبتدئ: "plan-a1",
      متوسط: "plan-b1",
      متقدم: "plan-c1",
    };
    const matchedPlanId = planByLevel[selectedLevel] ?? "plan-a1";
    applyStudyPlanPreset(matchedPlanId);
    saveOnboardingProfile(user.id, onboardingData);
    onComplete(onboardingData);
  };

  const handleNext = () => {
    if (step < totalSteps - 1) {
      setStep((s) => s + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      commitAndFinish(false);
    }
  };

  const handleBack = () => {
    if (step > 0) {
      setStep((s) => s - 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const currentStepCopy = copy.steps[step];
  const stepTitle =
    step === 0
      ? (currentStepCopy as { title: (name: string) => string }).title(firstName)
      : (currentStepCopy as { title: string }).title;
  const ctaText = step === 0 ? copy.startBtn : step === totalSteps - 1 ? copy.enterBtn : copy.continueBtn;

  return (
    <div
      dir={isRtl ? "rtl" : "ltr"}
      data-no-ui-translate={hasNativeDict ? "true" : undefined}
      className="min-h-[100dvh] w-full bg-[#F3EEE6] text-[#332C26] selection:bg-[#DFD2BE] selection:text-[#332C26]"
    >
      <div className="mx-auto flex min-h-[100dvh] w-full max-w-[560px] flex-col px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        {/* Restrained Earthy Editorial Header */}
        <header className="flex items-center justify-between gap-3 py-2">
          <div className="flex items-center gap-2">
            {step > 0 ? (
              <button
                type="button"
                onClick={handleBack}
                aria-label={copy.back}
                className="inline-flex size-9 items-center justify-center rounded-full border border-[#D9CEBC] bg-[#FAF7F2] text-[#332C26] transition-colors hover:bg-[#EAE1D3]"
              >
                {isRtl ? <ArrowRight className="size-4" /> : <ArrowLeft className="size-4" />}
              </button>
            ) : (
              <div className="inline-flex h-9 items-center gap-2 text-sm font-bold tracking-tight text-[#332C26]">
                <span className="inline-block size-2 rounded-full bg-[#8C6A4A]" />
                <span>{copy.brand}</span>
              </div>
            )}
          </div>

          {/* Slim Earthy Stone Progress Bar */}
          <div className="flex flex-1 items-center gap-1.5 px-2">
            {Array.from({ length: totalSteps }).map((_, idx) => (
              <div
                key={idx}
                className="h-1 flex-1 overflow-hidden rounded-full bg-[#DFD5C5]"
              >
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: idx <= step ? "100%" : "0%",
                    backgroundColor: idx === step ? "#8C6A4A" : "#3F372F",
                  }}
                />
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => commitAndFinish(true)}
            className="rounded-full px-2.5 py-1.5 text-xs font-semibold text-[#766A5D] transition-colors hover:bg-[#E8DFD1] hover:text-[#332C26]"
          >
            {copy.skip}
          </button>
        </header>

        {/* Character Editorial Stage — Harmonized Earthy Sand Tone */}
        <main className="flex flex-1 flex-col pt-2">
          <div className="flex flex-col items-center text-center">
            <div className="relative flex h-[176px] w-[176px] items-center justify-center sm:h-[200px] sm:w-[200px]">
              {!imgFallback[step] ? (
                <img
                  key={STEP_IMAGES[step]}
                  src={STEP_IMAGES[step]}
                  alt={stepTitle}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFallback((prev) => ({ ...prev, [step]: true }))}
                  className="h-full w-full object-contain mix-blend-multiply saturate-[0.72] sepia-[0.18] contrast-[0.98] transition-opacity duration-200"
                />
              ) : (
                <div className="flex size-36 items-center justify-center rounded-full border border-[#D9CEBC] bg-[#FAF7F2] text-[#8C6A4A]">
                  <Sparkles className="size-10" />
                </div>
              )}
            </div>

            <p className="mt-1 text-[11px] font-semibold tracking-wide text-[#856A4F]">
              {currentStepCopy.eyebrow}
            </p>
            <h1 className="mt-1.5 max-w-[430px] text-[22px] font-extrabold leading-snug tracking-tight text-[#2E2721] sm:text-[26px]">
              {stepTitle}
            </h1>
            <p className="mt-1.5 max-w-[390px] text-[13.5px] leading-relaxed text-[#72665A]">
              {currentStepCopy.note}
            </p>
          </div>

          {/* Step Body */}
          <div className="mt-6 flex-1">
            {step === 0 && (
              <div className="divide-y divide-[#E3D9C8] rounded-2xl border border-[#D9CEBC] bg-[#FAF7F2] px-5">
                {[Languages, MessageCircle, HeartPulse].map((Icon, idx) => (
                  <div key={idx} className="flex items-start gap-3.5 py-4">
                    <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#EFE7DA] text-[#7A5D41]">
                      <Icon className="size-4.5" />
                    </div>
                    <div className={isRtl ? "text-right" : "text-left"}>
                      <p className="text-sm font-bold text-[#2E2721]">
                        {copy.welcomeItems[idx].title}
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#72665A]">
                        {copy.welcomeItems[idx].desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* STEP 2: Native / App Language — Horizontal Scrollable Carousel (Right & Left) */}
            {step === 1 && (
              <div className="space-y-3.5">
                <div className="relative">
                  <Search
                    className={`pointer-events-none absolute top-1/2 size-4 -translate-y-1/2 text-[#8E8173] ${
                      isRtl ? "right-3.5" : "left-3.5"
                    }`}
                  />
                  <input
                    type="text"
                    value={uiSearch}
                    onChange={(e) => setUiSearch(e.target.value)}
                    placeholder={copy.searchUiPlaceholder}
                    className={`w-full rounded-xl border border-[#D9CEBC] bg-[#FAF7F2] py-2.5 text-sm text-[#2E2721] placeholder:text-[#988C7E] focus:border-[#6F563E] focus:outline-none ${
                      isRtl ? "pr-10 pl-3.5" : "pl-10 pr-3.5"
                    }`}
                  />
                </div>

                {/* Horizontal Left/Right Language Rail */}
                <div className="relative">
                  <div className="mb-2 flex items-center justify-between px-0.5">
                    <span className="text-[11.5px] font-medium text-[#7C7063]">
                      {copy.swipeHint}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => scrollRail(uiRailRef.current, "left")}
                        aria-label="Scroll left"
                        className="flex size-7 items-center justify-center rounded-full border border-[#D9CEBC] bg-[#FAF7F2] text-[#4E443B] transition-colors hover:bg-[#EAE1D3]"
                      >
                        <ChevronLeft className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollRail(uiRailRef.current, "right")}
                        aria-label="Scroll right"
                        className="flex size-7 items-center justify-center rounded-full border border-[#D9CEBC] bg-[#FAF7F2] text-[#4E443B] transition-colors hover:bg-[#EAE1D3]"
                      >
                        <ChevronRight className="size-4" />
                      </button>
                    </div>
                  </div>

                  <div
                    ref={uiRailRef}
                    dir="ltr"
                    className="flex gap-2.5 overflow-x-auto pb-2.5 pt-0.5 snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                  >
                    {filteredUiLangs.map((lang) => {
                      const active = selectedUiLang === lang.code;
                      return (
                        <button
                          key={lang.code}
                          type="button"
                          onPointerEnter={() => void prefetchUiLanguageBundle(lang.code)}
                          onClick={() => handleSelectUiLang(lang.code)}
                          className={`relative flex w-[132px] shrink-0 snap-center flex-col items-center justify-between rounded-2xl border px-3 py-4 text-center transition-all ${
                            active
                              ? "border-[#3F372F] bg-[#EAE0D0] shadow-[0_2px_0_#3F372F]"
                              : "border-[#D9CEBC] bg-[#FAF7F2] hover:border-[#B8A891]"
                          }`}
                        >
                          {active && (
                            <span className="absolute top-2.5 right-2.5 flex size-5 items-center justify-center rounded-full bg-[#3F372F] text-[#FAF7F2]">
                              <Check className="size-3" />
                            </span>
                          )}
                          <span className="text-3xl leading-none">{lang.flag}</span>
                          <div className="mt-3 w-full">
                            <p className="truncate text-[13.5px] font-bold text-[#2E2721]">
                              {lang.native}
                            </p>
                            <p className="mt-0.5 truncate text-[11px] text-[#7A6E61]">
                              {isRtl ? lang.nameAr : lang.nameEn}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: Target Learning Language — Horizontal Scrollable Carousel (Right & Left) */}
            {step === 2 && (
              <div className="space-y-3.5">
                <div className="relative">
                  <Search
                    className={`pointer-events-none absolute top-1/2 size-4 -translate-y-1/2 text-[#8E8173] ${
                      isRtl ? "right-3.5" : "left-3.5"
                    }`}
                  />
                  <input
                    type="text"
                    value={targetSearch}
                    onChange={(e) => setTargetSearch(e.target.value)}
                    placeholder={copy.searchTargetPlaceholder}
                    className={`w-full rounded-xl border border-[#D9CEBC] bg-[#FAF7F2] py-2.5 text-sm text-[#2E2721] placeholder:text-[#988C7E] focus:border-[#6F563E] focus:outline-none ${
                      isRtl ? "pr-10 pl-3.5" : "pl-10 pr-3.5"
                    }`}
                  />
                </div>

                {/* Horizontal Left/Right Target Language Rail */}
                <div className="relative">
                  <div className="mb-2 flex items-center justify-between px-0.5">
                    <span className="text-[11.5px] font-medium text-[#7C7063]">
                      {copy.swipeHint}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => scrollRail(targetRailRef.current, "left")}
                        aria-label="Scroll left"
                        className="flex size-7 items-center justify-center rounded-full border border-[#D9CEBC] bg-[#FAF7F2] text-[#4E443B] transition-colors hover:bg-[#EAE1D3]"
                      >
                        <ChevronLeft className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollRail(targetRailRef.current, "right")}
                        aria-label="Scroll right"
                        className="flex size-7 items-center justify-center rounded-full border border-[#D9CEBC] bg-[#FAF7F2] text-[#4E443B] transition-colors hover:bg-[#EAE1D3]"
                      >
                        <ChevronRight className="size-4" />
                      </button>
                    </div>
                  </div>

                  <div
                    ref={targetRailRef}
                    dir="ltr"
                    className="flex gap-2.5 overflow-x-auto pb-2.5 pt-0.5 snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                  >
                    {filteredTargetLangs.map((lang) => {
                      const active = selectedTargetLang === lang.code;
                      return (
                        <button
                          key={lang.code}
                          type="button"
                          onClick={() => handleSelectTargetLang(lang.code)}
                          className={`relative flex w-[138px] shrink-0 snap-center flex-col items-center justify-between rounded-2xl border px-3 py-4 text-center transition-all ${
                            active
                              ? "border-[#3F372F] bg-[#EAE0D0] shadow-[0_2px_0_#3F372F]"
                              : "border-[#D9CEBC] bg-[#FAF7F2] hover:border-[#B8A891]"
                          }`}
                        >
                          {active && (
                            <span className="absolute top-2.5 right-2.5 flex size-5 items-center justify-center rounded-full bg-[#3F372F] text-[#FAF7F2]">
                              <Check className="size-3" />
                            </span>
                          )}
                          <span className="text-3xl leading-none">{lang.flag}</span>
                          <div className="mt-3 w-full">
                            <p className="truncate text-[13.5px] font-bold text-[#2E2721]">
                              {lang.native}
                            </p>
                            <p className="mt-0.5 truncate text-[11px] text-[#7A6E61]">
                              {lang.speakers}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 4: Goal */}
            {step === 3 && (
              <div className="space-y-2.5">
                {GOAL_DEFS.map((goal) => {
                  const Icon = goal.icon;
                  const active = selectedGoal === goal.id;
                  const text = copy.goals[goal.id];
                  return (
                    <button
                      key={goal.id}
                      type="button"
                      onClick={() => setSelectedGoal(goal.id)}
                      className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 transition-all ${
                        isRtl ? "text-right" : "text-left"
                      } ${
                        active
                          ? "border-[#3F372F] bg-[#EAE0D0] shadow-[0_1px_0_#3F372F]"
                          : "border-[#D9CEBC] bg-[#FAF7F2] hover:border-[#B8A891]"
                      }`}
                    >
                      <div className="flex items-center gap-3.5">
                        <div
                          className={`flex size-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                            active
                              ? "bg-[#3F372F] text-[#FAF7F2]"
                              : "bg-[#EFE7DA] text-[#7A5D41]"
                          }`}
                        >
                          <Icon className="size-4.5" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-[#2E2721]">{text.title}</p>
                          <p className="mt-0.5 text-xs text-[#72665A]">{text.desc}</p>
                        </div>
                      </div>
                      <span
                        className={`flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                          active
                            ? "border-[#3F372F] bg-[#3F372F] text-[#FAF7F2]"
                            : "border-[#CBBDA7] bg-transparent"
                        }`}
                      >
                        {active && <Check className="size-3" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* STEP 5: Specialty */}
            {step === 4 && (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {SPECIALTY_DEFS.filter(
                  (spec) =>
                    spec.id !== "school" ||
                    selectedTargetLang === "en" ||
                    selectedTargetLang === "en-gb",
                ).map((spec) => {
                  const Icon = spec.icon;
                  const active = selectedSpecialty === spec.id;
                  const text = copy.specialties[spec.id];
                  return (
                    <button
                      key={spec.id}
                      type="button"
                      onClick={() => setSelectedSpecialty(spec.id)}
                      className={`flex flex-col justify-between rounded-2xl border p-4 transition-all ${
                        isRtl ? "text-right" : "text-left"
                      } ${
                        active
                          ? "border-[#3F372F] bg-[#EAE0D0] shadow-[0_1px_0_#3F372F]"
                          : "border-[#D9CEBC] bg-[#FAF7F2] hover:border-[#B8A891]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div
                          className={`flex size-9 items-center justify-center rounded-xl ${
                            active
                              ? "bg-[#3F372F] text-[#FAF7F2]"
                              : "bg-[#EFE7DA] text-[#7A5D41]"
                          }`}
                        >
                          <Icon className="size-4.5" />
                        </div>
                        {active && (
                          <span className="flex size-5 items-center justify-center rounded-full bg-[#3F372F] text-[#FAF7F2]">
                            <Check className="size-3" />
                          </span>
                        )}
                      </div>
                      <div className="mt-3">
                        <p className="text-sm font-bold text-[#2E2721]">{text.title}</p>
                        <p className="mt-1 text-xs leading-relaxed text-[#72665A]">{text.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* STEP 6: Daily Pace & Level */}
            {step === 5 && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-2.5">
                  {PACE_MINUTES.map((mins) => {
                    const active = selectedMinutes === mins;
                    const pace = copy.paces[mins];
                    return (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => setSelectedMinutes(mins)}
                        className={`flex flex-col rounded-2xl border p-3.5 transition-all ${
                          isRtl ? "text-right" : "text-left"
                        } ${
                          active
                            ? "border-[#3F372F] bg-[#EAE0D0] shadow-[0_1px_0_#3F372F]"
                            : "border-[#D9CEBC] bg-[#FAF7F2] hover:border-[#B8A891]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-base font-extrabold text-[#2E2721]">
                            {pace.label}
                          </span>
                          <span className="text-[11px] font-semibold text-[#856A4F]">
                            {pace.tag}
                          </span>
                        </div>
                        <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#72665A]">
                          {pace.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Starting Level */}
                <div className="rounded-2xl border border-[#D9CEBC] bg-[#FAF7F2] p-3.5">
                  <p className="mb-2 text-xs font-bold text-[#72665A]">{copy.currentLevelLabel}</p>
                  <div className="grid grid-cols-3 gap-2">
                    {LEVEL_IDS.map((lvId) => {
                      const active = selectedLevel === lvId;
                      return (
                        <button
                          key={lvId}
                          type="button"
                          onClick={() => setSelectedLevel(lvId)}
                          className={`rounded-xl border px-2.5 py-2 text-center transition-all ${
                            active
                              ? "border-[#3F372F] bg-[#3F372F] text-[#FAF7F2]"
                              : "border-[#D9CEBC] bg-[#F3EEE6] text-[#2E2721] hover:border-[#B8A891]"
                          }`}
                        >
                          <p className="text-xs font-bold">{copy.levels[lvId]}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Crisp Earthy Summary */}
                <div className="rounded-2xl border border-[#D9CEBC] bg-[#FAF7F2] px-4 py-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#856A4F]">
                    <Globe2 className="size-3.5" />
                    <span>{copy.planSummaryTitle}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#594E43]">
                    <span>
                      {copy.langLabel}{" "}
                      <strong className="text-[#2E2721]">
                        {selectedTargetInfo.flag} {selectedTargetInfo.native}
                      </strong>
                    </span>
                    <span>
                      {copy.goalLabel}{" "}
                      <strong className="text-[#2E2721]">{copy.goals[selectedGoal]?.title}</strong>
                    </span>
                    <span>
                      {copy.fieldLabel}{" "}
                      <strong className="text-[#2E2721]">
                        {copy.specialties[selectedSpecialty]?.title}
                      </strong>
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>

        {/* Bottom Primary CTA */}
        <footer className="mt-6 pt-2">
          <button
            type="button"
            onClick={handleNext}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#38312B] px-5 py-3.5 text-[15px] font-bold text-[#FAF7F2] transition-all hover:bg-[#29231E] active:scale-[0.99]"
          >
            <span>{ctaText}</span>
            {isRtl ? <ArrowLeft className="size-4" /> : <ArrowRight className="size-4" />}
          </button>
          <p className="mt-2.5 text-center text-[11px] text-[#8A7D70]">{copy.footerHint}</p>
        </footer>
      </div>
    </div>
  );
}
