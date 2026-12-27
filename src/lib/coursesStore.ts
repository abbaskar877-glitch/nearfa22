import { useEffect, useState } from "react";
import courseCoverBusiness from "../assets/images/course_cover_business_1798227665331.jpg";
import courseCoverGrammar from "../assets/images/course_cover_grammar_1798227665950.jpg";
import courseCoverSpeaking from "../assets/images/course_cover_speaking_1798227666099.jpg";
import {
  COURSE_TEXT_LIMITS,
  assertCoursesAdminAccess,
  assertCoursesLearnerAccess,
  isPlainObject,
  sanitizeCourseLessonKey,
  sanitizeCoverAssetUrl,
  sanitizeFiniteNumber,
  sanitizeId,
  sanitizeIdArray,
  sanitizeInt,
  sanitizeSafeMediaUrl,
  sanitizeText,
} from "./coursesSecurity";

export type CourseArtVariant =
  | "arches"
  | "waves"
  | "folio"
  | "horizon"
  | "monolith"
  | "compass";

export interface CourseSection {
  id: string;
  title: string;
  order: number;
}

export interface CourseLesson {
  id: string;
  title: string;
  description: string;
  videoUrl: string;
  durationSec: number;
  sectionId: string;
  order: number;
  locked?: boolean;
  createdAtMs: number;
}

export interface Course {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  instructor: string;
  instructorRole?: string;
  category: string;
  levelBadge: string;
  thumbnailUrl: string;
  artVariant: CourseArtVariant;
  useEditorialArt: boolean;
  featured?: boolean;
  rating: number;
  ratingCount: number;
  enrolledCount: number;
  sections: CourseSection[];
  lessons: CourseLesson[];
  createdAtMs: number;
  updatedAtMs: number;
}

export interface LessonPlaybackProgress {
  positionSec: number;
  durationSec: number;
  updatedAtMs: number;
}

export interface CourseProgressRecord {
  completedLessonIds: string[];
  lastLessonId: string | null;
  lessonPositions: Record<string, LessonPlaybackProgress>;
  updatedAtMs: number;
}

export type CoursesProgressMap = Record<string, CourseProgressRecord>;

export interface CourseChatMessage {
  id: string;
  sender: "student" | "instructor";
  text: string;
  createdAtMs: number;
}

export interface CourseMessageThread {
  courseId: string;
  courseTitle: string;
  instructorName: string;
  studentName: string;
  messages: CourseChatMessage[];
  unreadByInstructor: number;
  unreadByStudent: number;
  updatedAtMs: number;
}

export type CourseMessagesMap = Record<string, CourseMessageThread>;

export interface CourseLessonNote {
  id: string;
  courseId: string;
  lessonId: string;
  timestampSec: number;
  text: string;
  createdAtMs: number;
}

export type CourseNotesMap = Record<string, CourseLessonNote[]>;

export interface CoursesRepository {
  getCourses(): Course[];
  saveCourses(courses: Course[]): void;
  getProgressMap(): CoursesProgressMap;
  saveProgressMap(map: CoursesProgressMap): void;
}

export const COURSE_ART_VARIANTS: Array<{
  id: CourseArtVariant;
  label: string;
  hint: string;
}> = [
  { id: "arches", label: "أقواس الضوء", hint: "معماري دافئ" },
  { id: "waves", label: "موجات الصوت", hint: "سمعي وتناغم" },
  { id: "folio", label: "صفحات القراءة", hint: "تحريري كلاسيكي" },
  { id: "horizon", label: "أفق الصباح", hint: "رحلة وتدرّج" },
  { id: "monolith", label: "تكوين هندسي", hint: "مهني وحاد" },
  { id: "compass", label: "بوصلة المسار", hint: "أكاديمي ومنظّم" },
];

export const COURSE_COVER_PRESETS: Array<{ id: string; label: string; url: string }> = [
  { id: "speaking", label: "أستوديو المحادثة والنطق", url: courseCoverSpeaking },
  { id: "grammar", label: "مكتبة القواعد والكتب", url: courseCoverGrammar },
  { id: "business", label: "الأعمال والتواصل المهني", url: courseCoverBusiness },
];

export const COURSE_CATEGORIES = [
  "المحادثة والنطق",
  "القواعد المتقدمة",
  "الإنجليزية للأعمال",
  "الاستماع والفهم",
  "التأهيل الأكاديمي",
] as const;

const CATALOG_STORAGE_KEY = "nearfa-courses-catalog-v1";
const PROGRESS_STORAGE_KEY = "nearfa-courses-progress-v1";
const MESSAGES_STORAGE_KEY = "nearfa-courses-messages-v1";
const NOTES_STORAGE_KEY = "nearfa-courses-notes-v1";
export const COURSES_UPDATED_EVENT = "nearfa-courses-updated-v1";

function safeParseJson<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

const VALID_ART_VARIANTS = new Set<CourseArtVariant>([
  "arches",
  "waves",
  "folio",
  "horizon",
  "monolith",
  "compass",
]);

function inferArtVariant(category: string, fallbackIdx = 0): CourseArtVariant {
  if (category.includes("محادث") || category.includes("نطق")) return "arches";
  if (category.includes("استماع") || category.includes("فهم")) return "waves";
  if (category.includes("قواعد")) return "folio";
  if (category.includes("أعمال") || category.includes("مهني")) return "monolith";
  if (category.includes("أكاديم")) return "compass";
  return COURSE_ART_VARIANTS[fallbackIdx % COURSE_ART_VARIANTS.length].id;
}

export function buildDemoCourses(): Course[] {
  const now = Date.now();
  return [
    {
      id: "course-demo-speaking-mastery",
      title: "هندسة المحادثة اليومية",
      subtitle: "من التفكير المباشر إلى حوار واثق وطبيعي",
      description:
        "مسار تطبيقي مصمّم لكسر حاجز التردد عند التحدث بالإنجليزية. تتعلّم فيه بناء الجملة الحية، توظيف أدوات الربط الطبيعية، وضبط النبرة في المواقف اليومية والاجتماعية بثقة كاملة.",
      instructor: "أ. ليلى العاني",
      instructorRole: "مدرّبة نطق ومحادثة",
      category: "المحادثة والنطق",
      levelBadge: "A2 – B2",
      thumbnailUrl: courseCoverSpeaking,
      artVariant: "arches",
      useEditorialArt: true,
      featured: true,
      rating: 4.9,
      ratingCount: 384,
      enrolledCount: 2480,
      sections: [
        { id: "sec-demo-1", title: "الفصل الأول: التأسيس الذهني وكسر التردد", order: 1 },
        { id: "sec-demo-2", title: "الفصل الثاني: الحوارات الواقعية وسرعة الرد", order: 2 },
      ],
      lessons: [
        {
          id: "les-demo-1",
          title: "مقدمة في التفكير المباشر دون ترجمة ذهنية",
          description:
            "خطوات عملية للانتقال من الترجمة الحرفية داخل الذهن إلى تكوين المعنى تلقائياً باللغة الإنجليزية.",
          videoUrl: "",
          durationSec: 1120,
          sectionId: "sec-demo-1",
          order: 1,
          locked: false,
          createdAtMs: now - 500_000,
        },
        {
          id: "les-demo-2",
          title: "إيقاع الجملة والتشديد الصوتي الطبيعي",
          description:
            "تطبيق واضح على مواضع الضغط الصوتي وربط الكلمات لتصبح جملك أكثر سلاسة ووضوحاً للمستمع.",
          videoUrl: "",
          durationSec: 1335,
          sectionId: "sec-demo-1",
          order: 2,
          locked: false,
          createdAtMs: now - 400_000,
        },
        {
          id: "les-demo-3",
          title: "كيف تفتح حواراً طبيعياً مع شخص جديد",
          description:
            "صيغ مهذّبة وذكية لبدء المحادثة والحفاظ على انسيابيتها دون صمت محرج.",
          videoUrl: "",
          durationSec: 1540,
          sectionId: "sec-demo-2",
          order: 3,
          locked: false,
          createdAtMs: now - 300_000,
        },
        {
          id: "les-demo-4",
          title: "تركيب الجمل الرابطة وبناء السرد اليومي",
          description:
            "كيفية ربط الأفكار والمواقف المتتابعة باستخدام روابط طبيعية تجعل حديثك متماسكاً وممتعاً.",
          videoUrl: "",
          durationSec: 1470,
          sectionId: "sec-demo-2",
          order: 4,
          locked: false,
          createdAtMs: now - 200_000,
        },
        {
          id: "les-demo-5",
          title: "حوارات السفر والمطاعم والمواقف الطارئة",
          description:
            "جمل جاهزة عالية الاستخدام لطلب المساعدة والتفاوض اللطيف والتصرف بثقة في السفر.",
          videoUrl: "",
          durationSec: 1270,
          sectionId: "sec-demo-2",
          order: 5,
          locked: true,
          createdAtMs: now - 100_000,
        },
      ],
      createdAtMs: now - 500_000,
      updatedAtMs: now,
    },
    {
      id: "course-demo-grammar-architecture",
      title: "عمارة القواعد المعاصرة",
      subtitle: "فهم الأزمنة والتراكيب بأسلوب بصري مبسّط",
      description:
        "بدلاً من حفظ القواعد الجامدة، يبني هذا الكورس فهماً بصرياً وعملياً للأزمنة، أدوات الشرط، وبناء الفقرات الواضحة للاستخدام اليومي والأكاديمي.",
      instructor: "أ. طارق السامرائي",
      instructorRole: "مختص في اللغويات التطبيقية",
      category: "القواعد المتقدمة",
      levelBadge: "B1 – C1",
      thumbnailUrl: courseCoverGrammar,
      artVariant: "folio",
      useEditorialArt: true,
      featured: false,
      rating: 4.8,
      ratingCount: 267,
      enrolledCount: 1840,
      sections: [
        { id: "sec-gram-1", title: "الفصل الأول: خريطة الأزمنة الكاملة", order: 1 },
        { id: "sec-gram-2", title: "الفصل الثاني: دقة الصياغة والشرط", order: 2 },
      ],
      lessons: [
        {
          id: "les-gram-1",
          title: "الفرق الجوهري بين الماضي البسيط والمضارع التام",
          description: "أمثلة حياتية توضّح متى يرتبط الحدث بالحاضر ومتى ينتهي تماماً في الماضي.",
          videoUrl: "",
          durationSec: 1440,
          sectionId: "sec-gram-1",
          order: 1,
          locked: false,
          createdAtMs: now - 350_000,
        },
        {
          id: "les-gram-2",
          title: "الأفعال الناقصة للتعبير عن اللباقة والاحتمال",
          description: "كيف تختار بين could و would و might و should بنبرة دقيقة ومناسبة.",
          videoUrl: "",
          durationSec: 1210,
          sectionId: "sec-gram-1",
          order: 2,
          locked: false,
          createdAtMs: now - 250_000,
        },
        {
          id: "les-gram-3",
          title: "الجمل الشرطية الأربع في المحادثة الحية",
          description: "تبسيط الجمل الشرطية واستعمالها في التخطيط والافتراض والعتاب اللطيف.",
          videoUrl: "",
          durationSec: 1680,
          sectionId: "sec-gram-2",
          order: 3,
          locked: true,
          createdAtMs: now - 150_000,
        },
      ],
      createdAtMs: now - 450_000,
      updatedAtMs: now - 10_000,
    },
    {
      id: "course-demo-listening-horizon",
      title: "الأذن الواعية والاستماع النشط",
      subtitle: "التقاط اللهجات السريعة وفهم الكلام غير الرسمي",
      description:
        "تدريب متدرّج على فهم الإنجليزية كما تُنطق فعلياً في الحوارات الطبيعية والبودكاست والأفلام، مع تفكيك الاختصارات والربط الصوتي بين الكلمات.",
      instructor: "أ. ريم الخالدي",
      instructorRole: "خبيرة استماع وصوتيات",
      category: "الاستماع والفهم",
      levelBadge: "A2 – B2",
      thumbnailUrl: courseCoverSpeaking,
      artVariant: "waves",
      useEditorialArt: true,
      featured: false,
      rating: 4.9,
      ratingCount: 198,
      enrolledCount: 1520,
      sections: [
        { id: "sec-lis-1", title: "الفصل الأول: تفكيك الأصوات السريعة", order: 1 },
      ],
      lessons: [
        {
          id: "les-lis-1",
          title: "لماذا يبدو الحديث السريع ككلمة واحدة؟",
          description: "مقدمة حول ظاهرة وصل الكلمات والحذف الخفيف في المحادثة اليومية.",
          videoUrl: "",
          durationSec: 1080,
          sectionId: "sec-lis-1",
          order: 1,
          locked: false,
          createdAtMs: now - 300_000,
        },
        {
          id: "les-lis-2",
          title: "اختصارات النطق الشائعة في الأخبار والبودكاست",
          description: "تدريب سماعي مباشر مع تحليل المقاطع المتصلة وتكرارها بسرعة متدرجة.",
          videoUrl: "",
          durationSec: 1320,
          sectionId: "sec-lis-1",
          order: 2,
          locked: false,
          createdAtMs: now - 200_000,
        },
        {
          id: "les-lis-3",
          title: "التقاط الفكرة العامة قبل التفاصيل",
          description: "استراتيجية فعالة لمتابعة المتحدثين الأصليين دون توقف عند كل كلمة جديدة.",
          videoUrl: "",
          durationSec: 1185,
          sectionId: "sec-lis-1",
          order: 3,
          locked: true,
          createdAtMs: now - 100_000,
        },
      ],
      createdAtMs: now - 400_000,
      updatedAtMs: now - 20_000,
    },
    {
      id: "course-demo-business-presence",
      title: "التواصل المهني والاجتماعات",
      subtitle: "العروض التقديمية والمراسلات الرسمية بلباقة",
      description:
        "كل ما تحتاجه لتقديم أفكارك بوضوح داخل بيئة العمل الحديثة: كتابة رسائل البريد الإلكتروني، إدارة الاجتماعات عن بُعد، والإجابة الاحترافية في مقابلات العمل.",
      instructor: "د. عمر الدليمي",
      instructorRole: "مستشار تواصل مهني",
      category: "الإنجليزية للأعمال",
      levelBadge: "B1 – C1",
      thumbnailUrl: courseCoverBusiness,
      artVariant: "monolith",
      useEditorialArt: true,
      featured: false,
      rating: 4.9,
      ratingCount: 312,
      enrolledCount: 2110,
      sections: [
        { id: "sec-biz-1", title: "الفصل الأول: الحضور الواثق والاجتماعات", order: 1 },
        { id: "sec-biz-2", title: "الفصل الثاني: الكتابة والمقابلات المهنية", order: 2 },
      ],
      lessons: [
        {
          id: "les-biz-1",
          title: "كيف تعرض فكرة مشروعك في ثلاث دقائق",
          description: "هيكل عملي ومقنع لافتتاح العرض وعرض المشكلة والحل بلغة تنفيذية واضحة.",
          videoUrl: "",
          durationSec: 1500,
          sectionId: "sec-biz-1",
          order: 1,
          locked: false,
          createdAtMs: now - 320_000,
        },
        {
          id: "les-biz-2",
          title: "صياغة رسائل بريد إلكتروني مهذبة وحاسمة",
          description: "قوالب عملية للمتابعة والاعتذار وطلب المواعيد بأسلوب راقٍ ومباشر.",
          videoUrl: "",
          durationSec: 1260,
          sectionId: "sec-biz-2",
          order: 2,
          locked: true,
          createdAtMs: now - 120_000,
        },
      ],
      createdAtMs: now - 380_000,
      updatedAtMs: now - 30_000,
    },
  ];
}

function buildSeedMessages(): CourseMessagesMap {
  const now = Date.now();
  return {
    "course-demo-speaking-mastery": {
      courseId: "course-demo-speaking-mastery",
      courseTitle: "هندسة المحادثة اليومية",
      instructorName: "أ. ليلى العاني",
      studentName: "متعلّم نيرفا",
      unreadByInstructor: 1,
      unreadByStudent: 1,
      updatedAtMs: now - 1000 * 60 * 12,
      messages: [
        {
          id: "msg-seed-1",
          sender: "instructor",
          text: "أهلاً بك في كورس هندسة المحادثة! إذا واجهت أي جملة أو موضع نطق يحتاج توضيحاً أرسله لي هنا مباشرة.",
          createdAtMs: now - 1000 * 60 * 140,
        },
        {
          id: "msg-seed-2",
          sender: "student",
          text: "الدرس الثاني عن إيقاع الجملة ممتاز جداً! هل تنصحين بالتدريب أمام المرآة أم التسجيل الصوتي؟",
          createdAtMs: now - 1000 * 60 * 48,
        },
        {
          id: "msg-seed-3",
          sender: "instructor",
          text: "ابدأ بالتسجيل الصوتي لمدة دقيقة يومياً ثم استمع لنفسك. بعد أسبوع ستلاحظ فرقاً واضحاً في سلاسة الربط بين الكلمات!",
          createdAtMs: now - 1000 * 60 * 12,
        },
      ],
    },
    "course-demo-grammar-architecture": {
      courseId: "course-demo-grammar-architecture",
      courseTitle: "عمارة القواعد المعاصرة",
      instructorName: "أ. طارق السامرائي",
      studentName: "متعلّم نيرفا",
      unreadByInstructor: 0,
      unreadByStudent: 1,
      updatedAtMs: now - 1000 * 60 * 95,
      messages: [
        {
          id: "msg-gram-1",
          sender: "student",
          text: "أستاذ طارق، متى أستعمل المضارع التام بدلاً من الماضي البسيط في الحديث اليومي؟",
          createdAtMs: now - 1000 * 60 * 160,
        },
        {
          id: "msg-gram-2",
          sender: "instructor",
          text: "القاعدة الذهبية: إذا كان للحدث أثر أو صلة مستمرة باللحظة الحالية استخدم المضارع التام (I have lost my keys). أما إذا ذكرت وقتاً محدداً في الماضي فاستخدم الماضي البسيط.",
          createdAtMs: now - 1000 * 60 * 95,
        },
      ],
    },
    "course-demo-listening-horizon": {
      courseId: "course-demo-listening-horizon",
      courseTitle: "الأذن الواعية والاستماع النشط",
      instructorName: "أ. ريم الخالدي",
      studentName: "متعلّم نيرفا",
      unreadByInstructor: 1,
      unreadByStudent: 0,
      updatedAtMs: now - 1000 * 60 * 240,
      messages: [
        {
          id: "msg-lis-1",
          sender: "instructor",
          text: "مرحباً! أضفنا تمريناً سماعياً جديداً حول اختصارات النطق في البودكاست — جرّب الاستماع له بسرعة 0.85 أولاً ثم 1×.",
          createdAtMs: now - 1000 * 60 * 240,
        },
      ],
    },
  };
}

function normalizeCourse(raw: Course, idx = 0): Course {
  const safeRaw = isPlainObject(raw) ? raw : ({} as Course);
  const rawSections = Array.isArray(safeRaw.sections) ? safeRaw.sections : [];
  const cleanSections: CourseSection[] = rawSections
    .slice(0, 60)
    .filter((s): s is CourseSection => isPlainObject(s))
    .map((s, i) => ({
      id: sanitizeId(s.id) || `sec-${i + 1}`,
      title: sanitizeText(s.title, COURSE_TEXT_LIMITS.SECTION_TITLE, `القسم ${i + 1}`),
      order: sanitizeFiniteNumber(s.order, 0, 10_000, i + 1),
    }))
    .sort((a, b) => a.order - b.order);

  const sections =
    cleanSections.length > 0
      ? cleanSections
      : [{ id: "sec-default", title: "دروس الكورس", order: 1 }];
  const sectionOrderMap = new Map(sections.map((s, i) => [s.id, i]));
  const fallbackSectionId = sections[0].id;

  const lessons = (Array.isArray(safeRaw.lessons) ? safeRaw.lessons : [])
    .slice(0, 300)
    .filter((les): les is CourseLesson => isPlainObject(les))
    .map((les, i) => {
      const safeSectionId = sanitizeId(les.sectionId);
      return {
        id: sanitizeId(les.id) || createId("les"),
        title: sanitizeText(les.title, COURSE_TEXT_LIMITS.LESSON_TITLE, `الدرس ${i + 1}`),
        description: sanitizeText(les.description, COURSE_TEXT_LIMITS.LESSON_DESC),
        videoUrl: sanitizeSafeMediaUrl(les.videoUrl, ""),
        durationSec: sanitizeInt(les.durationSec, 0, 86_400, 0),
        sectionId: sectionOrderMap.has(safeSectionId) ? safeSectionId : fallbackSectionId,
        order: sanitizeFiniteNumber(les.order, 0, 10_000, i + 1),
        locked: Boolean(les.locked),
        createdAtMs: sanitizeFiniteNumber(les.createdAtMs, 0, Date.now() + 86_400_000, Date.now()),
      };
    })
    .sort((a, b) => {
      const sa = sectionOrderMap.get(a.sectionId) ?? 0;
      const sb = sectionOrderMap.get(b.sectionId) ?? 0;
      if (sa !== sb) return sa - sb;
      return a.order - b.order;
    })
    .map((les, i) => ({ ...les, order: i + 1 }));

  const category = sanitizeText(safeRaw.category, COURSE_TEXT_LIMITS.CATEGORY, COURSE_CATEGORIES[0]);
  const rawArt = safeRaw.artVariant;
  const artVariant: CourseArtVariant =
    rawArt && VALID_ART_VARIANTS.has(rawArt) ? rawArt : inferArtVariant(category, idx);
  const useEditorialArt =
    typeof safeRaw.useEditorialArt === "boolean" ? safeRaw.useEditorialArt : true;

  return {
    id: sanitizeId(safeRaw.id) || createId("course"),
    title: sanitizeText(safeRaw.title, COURSE_TEXT_LIMITS.TITLE, "كورس تعليمي جديد"),
    subtitle: sanitizeText(safeRaw.subtitle, COURSE_TEXT_LIMITS.SUBTITLE),
    description: sanitizeText(safeRaw.description, COURSE_TEXT_LIMITS.DESCRIPTION),
    instructor: sanitizeText(safeRaw.instructor, COURSE_TEXT_LIMITS.INSTRUCTOR, "فريق نيرفا"),
    instructorRole: sanitizeText(
      safeRaw.instructorRole,
      COURSE_TEXT_LIMITS.INSTRUCTOR_ROLE,
      "مدرّب معتمد",
    ),
    category,
    levelBadge: sanitizeText(safeRaw.levelBadge, COURSE_TEXT_LIMITS.LEVEL_BADGE, "جميع المستويات"),
    thumbnailUrl: sanitizeCoverAssetUrl(safeRaw.thumbnailUrl, courseCoverSpeaking),
    artVariant,
    useEditorialArt,
    featured: Boolean(safeRaw.featured),
    rating: sanitizeFiniteNumber(safeRaw.rating, 1, 5, 4.8),
    ratingCount: sanitizeInt(safeRaw.ratingCount, 0, 10_000_000, 0),
    enrolledCount: sanitizeInt(safeRaw.enrolledCount, 0, 10_000_000, 0),
    sections,
    lessons,
    createdAtMs: sanitizeFiniteNumber(safeRaw.createdAtMs, 0, Date.now() + 86_400_000, Date.now()),
    updatedAtMs: sanitizeFiniteNumber(safeRaw.updatedAtMs, 0, Date.now() + 86_400_000, Date.now()),
  };
}

function sanitizeProgressMap(raw: unknown): CoursesProgressMap {
  if (!isPlainObject(raw)) return {};
  const out: CoursesProgressMap = {};
  for (const [courseId, val] of Object.entries(raw)) {
    const cleanCourseId = sanitizeId(courseId);
    if (!cleanCourseId || !isPlainObject(val)) continue;
    const lessonPositions: CourseProgressRecord["lessonPositions"] = {};
    if (isPlainObject(val.lessonPositions)) {
      for (const [lid, pos] of Object.entries(val.lessonPositions)) {
        const cleanLid = sanitizeId(lid);
        if (!cleanLid || !isPlainObject(pos)) continue;
        lessonPositions[cleanLid] = {
          positionSec: sanitizeInt(pos.positionSec, 0, 86_400 * 2, 0),
          durationSec: sanitizeInt(pos.durationSec, 0, 86_400 * 2, 0),
          updatedAtMs: sanitizeFiniteNumber(pos.updatedAtMs, 0, Date.now() + 86_400_000, 0),
        };
      }
    }
    out[cleanCourseId] = {
      completedLessonIds: sanitizeIdArray(val.completedLessonIds, 500),
      lastLessonId: sanitizeId(val.lastLessonId) || null,
      lessonPositions,
      updatedAtMs: sanitizeFiniteNumber(val.updatedAtMs, 0, Date.now() + 86_400_000, 0),
    };
  }
  return out;
}

class LocalCoursesRepository implements CoursesRepository {
  getCourses(): Course[] {
    if (typeof window === "undefined") return buildDemoCourses();
    const parsed = safeParseJson<Course[]>(localStorage.getItem(CATALOG_STORAGE_KEY));
    if (!Array.isArray(parsed)) {
      const seeded = buildDemoCourses();
      this.saveCourses(seeded);
      return seeded;
    }
    return parsed.slice(0, 120).map((c, idx) => normalizeCourse(c, idx));
  }

  saveCourses(courses: Course[]): void {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(
        CATALOG_STORAGE_KEY,
        JSON.stringify(courses.map((c, idx) => normalizeCourse(c, idx))),
      );
      window.dispatchEvent(new Event(COURSES_UPDATED_EVENT));
    } catch {
      // ignore storage quota errors
    }
  }

  getProgressMap(): CoursesProgressMap {
    if (typeof window === "undefined") return {};
    const parsed = safeParseJson<unknown>(localStorage.getItem(PROGRESS_STORAGE_KEY));
    return sanitizeProgressMap(parsed);
  }

  saveProgressMap(map: CoursesProgressMap): void {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(map));
      window.dispatchEvent(new Event(COURSES_UPDATED_EVENT));
    } catch {
      // ignore storage quota errors
    }
  }
}

const activeRepo: CoursesRepository = new LocalCoursesRepository();

export function getCoursesCatalog(): Course[] {
  return activeRepo.getCourses();
}

export function getCourseById(courseId: string): Course | null {
  return activeRepo.getCourses().find((c) => c.id === courseId) ?? null;
}

export function upsertCourse(
  input: Partial<Omit<Course, "sections" | "lessons">> & {
    id?: string;
    title: string;
    sections?: CourseSection[];
    lessons?: CourseLesson[];
  },
): Course | null {
  if (!assertCoursesAdminAccess()) return null;
  const catalog = activeRepo.getCourses();
  const existing = input.id ? catalog.find((c) => c.id === input.id) : undefined;
  const now = Date.now();
  const next = normalizeCourse({
    id: existing?.id ?? input.id ?? createId("course"),
    title: input.title,
    subtitle: input.subtitle ?? existing?.subtitle ?? "",
    description: input.description ?? existing?.description ?? "",
    instructor: input.instructor ?? existing?.instructor ?? "فريق نيرفا",
    instructorRole: input.instructorRole ?? existing?.instructorRole ?? "مدرّب معتمد",
    category: input.category ?? existing?.category ?? COURSE_CATEGORIES[0],
    levelBadge: input.levelBadge ?? existing?.levelBadge ?? "جميع المستويات",
    thumbnailUrl: input.thumbnailUrl ?? existing?.thumbnailUrl ?? courseCoverSpeaking,
    artVariant: input.artVariant ?? existing?.artVariant ?? inferArtVariant(input.category ?? ""),
    useEditorialArt: input.useEditorialArt ?? existing?.useEditorialArt ?? true,
    featured: input.featured ?? existing?.featured ?? false,
    rating: input.rating ?? existing?.rating ?? 4.9,
    ratingCount: input.ratingCount ?? existing?.ratingCount ?? 0,
    enrolledCount: input.enrolledCount ?? existing?.enrolledCount ?? 0,
    sections:
      input.sections ??
      existing?.sections ?? [
        { id: createId("sec"), title: "الفصل الأول: الدروس الأساسية", order: 1 },
      ],
    lessons: input.lessons ?? existing?.lessons ?? [],
    createdAtMs: existing?.createdAtMs ?? now,
    updatedAtMs: now,
  });

  // If marked featured, gracefully unset featured on others so one hero stands out
  const updatedList = existing
    ? catalog.map((c) => {
        if (c.id === existing.id) return next;
        if (input.featured === true && c.featured) return { ...c, featured: false };
        return c;
      })
    : [
        next,
        ...(input.featured === true ? catalog.map((c) => ({ ...c, featured: false })) : catalog),
      ];

  activeRepo.saveCourses(updatedList);
  return next;
}

export function deleteCourse(courseId: string): void {
  if (!assertCoursesAdminAccess()) return;
  const cleanId = sanitizeId(courseId);
  if (!cleanId) return;
  const catalog = activeRepo.getCourses().filter((c) => c.id !== cleanId);
  activeRepo.saveCourses(catalog);
}

export function upsertCourseSection(
  courseId: string,
  sectionInput: { id?: string; title: string },
): Course | null {
  if (!assertCoursesAdminAccess()) return null;
  const course = getCourseById(courseId);
  if (!course) return null;
  const title = sanitizeText(sectionInput.title, COURSE_TEXT_LIMITS.SECTION_TITLE);
  if (!title) return course;

  const existing = sectionInput.id
    ? course.sections.find((s) => s.id === sectionInput.id)
    : undefined;
  const nextSections = existing
    ? course.sections.map((s) => (s.id === existing.id ? { ...s, title } : s))
    : [
        ...course.sections,
        {
          id: createId("sec"),
          title,
          order: course.sections.length + 1,
        },
      ];

  return upsertCourse({ ...course, sections: nextSections });
}

export function upsertLessonInCourse(
  courseId: string,
  lessonInput: {
    id?: string;
    title: string;
    description?: string;
    videoUrl: string;
    durationSec?: number;
    sectionId?: string;
    locked?: boolean;
  },
): Course | null {
  if (!assertCoursesAdminAccess()) return null;
  const course = getCourseById(courseId);
  if (!course) return null;

  const safeVideoUrl = sanitizeSafeMediaUrl(lessonInput.videoUrl, "");
  if (!safeVideoUrl) return null;

  const targetSectionId =
    lessonInput.sectionId && course.sections.some((s) => s.id === lessonInput.sectionId)
      ? lessonInput.sectionId
      : (course.sections[0]?.id ?? "sec-default");

  const existing = lessonInput.id
    ? course.lessons.find((l) => l.id === lessonInput.id)
    : undefined;

  const nextLesson: CourseLesson = {
    id: existing?.id ?? lessonInput.id ?? createId("les"),
    title: sanitizeText(lessonInput.title, COURSE_TEXT_LIMITS.LESSON_TITLE, "درس جديد"),
    description: sanitizeText(lessonInput.description, COURSE_TEXT_LIMITS.LESSON_DESC),
    videoUrl: safeVideoUrl,
    durationSec: sanitizeInt(lessonInput.durationSec, 0, 86_400, 0),
    sectionId: targetSectionId,
    order: existing?.order ?? course.lessons.length + 1,
    locked: Boolean(lessonInput.locked),
    createdAtMs: existing?.createdAtMs ?? Date.now(),
  };

  const nextLessons = existing
    ? course.lessons.map((l) => (l.id === existing.id ? nextLesson : l))
    : [...course.lessons, nextLesson];

  return upsertCourse({ ...course, lessons: nextLessons });
}

export function deleteLessonFromCourse(courseId: string, lessonId: string): Course | null {
  if (!assertCoursesAdminAccess()) return null;
  const course = getCourseById(courseId);
  if (!course) return null;
  const nextLessons = course.lessons.filter((l) => l.id !== lessonId);
  return upsertCourse({ ...course, lessons: nextLessons });
}

export function moveLessonInCourse(
  courseId: string,
  lessonId: string,
  direction: "up" | "down",
): Course | null {
  if (!assertCoursesAdminAccess()) return null;
  const course = getCourseById(courseId);
  if (!course) return null;
  const list = [...course.lessons];
  const idx = list.findIndex((l) => l.id === lessonId);
  if (idx < 0) return course;

  const targetIdx = direction === "up" ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= list.length) return course;

  const current = list[idx];
  const neighbor = list[targetIdx];

  const swappedCurrent: CourseLesson = { ...current, sectionId: neighbor.sectionId };
  list[idx] = neighbor;
  list[targetIdx] = swappedCurrent;

  const reindexed = list.map((l, i) => ({ ...l, order: i + 1 }));
  return upsertCourse({ ...course, lessons: reindexed });
}

export function resetDemoCatalog(): Course[] {
  if (!assertCoursesAdminAccess()) return activeRepo.getCourses();
  const demo = buildDemoCourses();
  activeRepo.saveCourses(demo);
  return demo;
}

export function appendMissingDemoCourses(): number {
  if (!assertCoursesAdminAccess()) return 0;
  const current = activeRepo.getCourses();
  const existingIds = new Set(current.map((c) => c.id));
  const missing = buildDemoCourses().filter((c) => !existingIds.has(c.id));
  if (missing.length === 0) return 0;
  activeRepo.saveCourses([...current, ...missing]);
  return missing.length;
}

function emptyProgressRecord(): CourseProgressRecord {
  return {
    completedLessonIds: [],
    lastLessonId: null,
    lessonPositions: {},
    updatedAtMs: 0,
  };
}

export function getCourseProgress(courseId: string): CourseProgressRecord {
  const map = activeRepo.getProgressMap();
  return map[courseId] ?? emptyProgressRecord();
}

export function getAllCoursesProgress(): CoursesProgressMap {
  return activeRepo.getProgressMap();
}

export function toggleLessonCompleted(
  courseId: string,
  lessonId: string,
  forceState?: boolean,
): CourseProgressRecord {
  const cleanCourseId = sanitizeId(courseId);
  const cleanLessonId = sanitizeId(lessonId);
  const map = activeRepo.getProgressMap();
  const prev = map[cleanCourseId] ?? emptyProgressRecord();
  if (!assertCoursesLearnerAccess() || !cleanCourseId || !cleanLessonId) return prev;
  const exists = prev.completedLessonIds.includes(cleanLessonId);
  const shouldComplete = forceState !== undefined ? forceState : !exists;

  const completedLessonIds = shouldComplete
    ? exists
      ? prev.completedLessonIds
      : [...prev.completedLessonIds, cleanLessonId]
    : prev.completedLessonIds.filter((id) => id !== cleanLessonId);

  const next: CourseProgressRecord = {
    ...prev,
    completedLessonIds,
    updatedAtMs: Date.now(),
  };
  activeRepo.saveProgressMap({ ...map, [cleanCourseId]: next });
  return next;
}

export function setCourseLastLesson(courseId: string, lessonId: string): void {
  if (!assertCoursesLearnerAccess()) return;
  const cleanCourseId = sanitizeId(courseId);
  const cleanLessonId = sanitizeId(lessonId);
  if (!cleanCourseId || !cleanLessonId) return;
  const map = activeRepo.getProgressMap();
  const prev = map[cleanCourseId] ?? emptyProgressRecord();
  if (prev.lastLessonId === cleanLessonId) return;
  activeRepo.saveProgressMap({
    ...map,
    [cleanCourseId]: {
      ...prev,
      lastLessonId: cleanLessonId,
      updatedAtMs: Date.now(),
    },
  });
}

export function saveLessonPlaybackPosition(
  courseId: string,
  lessonId: string,
  positionSec: number,
  durationSec: number,
): void {
  if (!assertCoursesLearnerAccess()) return;
  const cleanCourseId = sanitizeId(courseId);
  const cleanLessonId = sanitizeId(lessonId);
  if (!cleanCourseId || !cleanLessonId) return;
  const cleanPos = sanitizeInt(positionSec, 0, 86_400 * 2, 0);
  const cleanDur = sanitizeInt(durationSec, 0, 86_400 * 2, 0);
  const map = activeRepo.getProgressMap();
  const prev = map[cleanCourseId] ?? emptyProgressRecord();

  const next: CourseProgressRecord = {
    ...prev,
    lastLessonId: cleanLessonId,
    lessonPositions: {
      ...prev.lessonPositions,
      [cleanLessonId]: {
        positionSec: cleanPos,
        durationSec: cleanDur || prev.lessonPositions[cleanLessonId]?.durationSec || 0,
        updatedAtMs: Date.now(),
      },
    },
    updatedAtMs: Date.now(),
  };
  activeRepo.saveProgressMap({ ...map, [cleanCourseId]: next });
}

/* =========================================================================
 * Student <-> Instructor Local Messages (Interactive Inbox & Course Chat)
 * ========================================================================= */

function sanitizeMessagesMap(raw: unknown): CourseMessagesMap {
  if (!isPlainObject(raw)) return {};
  const out: CourseMessagesMap = {};
  for (const [cid, val] of Object.entries(raw)) {
    const cleanCourseId = sanitizeId(cid);
    if (!cleanCourseId || !isPlainObject(val)) continue;
    const rawMsgs = Array.isArray(val.messages) ? val.messages : [];
    const messages: CourseChatMessage[] = rawMsgs
      .slice(-200)
      .filter((m): m is CourseChatMessage => isPlainObject(m))
      .map((m): CourseChatMessage => ({
        id: sanitizeId(m.id) || createId("msg"),
        sender: m.sender === "instructor" ? "instructor" : "student",
        text: sanitizeText(m.text, COURSE_TEXT_LIMITS.MESSAGE),
        createdAtMs: sanitizeFiniteNumber(m.createdAtMs, 0, Date.now() + 86_400_000, Date.now()),
      }))
      .filter((m) => Boolean(m.text));

    out[cleanCourseId] = {
      courseId: cleanCourseId,
      courseTitle: sanitizeText(val.courseTitle, COURSE_TEXT_LIMITS.TITLE, "دورة تعليمية"),
      instructorName: sanitizeText(val.instructorName, COURSE_TEXT_LIMITS.INSTRUCTOR, "فريق نيرفا"),
      studentName: sanitizeText(val.studentName, COURSE_TEXT_LIMITS.INSTRUCTOR, "متعلّم نيرفا"),
      messages,
      unreadByInstructor: sanitizeInt(val.unreadByInstructor, 0, 999, 0),
      unreadByStudent: sanitizeInt(val.unreadByStudent, 0, 999, 0),
      updatedAtMs: sanitizeFiniteNumber(val.updatedAtMs, 0, Date.now() + 86_400_000, Date.now()),
    };
  }
  return out;
}

export function getCourseMessagesMap(): CourseMessagesMap {
  if (typeof window === "undefined") return {};
  const parsed = safeParseJson<unknown>(localStorage.getItem(MESSAGES_STORAGE_KEY));
  if (!isPlainObject(parsed)) {
    const seeded = buildSeedMessages();
    saveCourseMessagesMap(seeded);
    return seeded;
  }
  return sanitizeMessagesMap(parsed);
}

function saveCourseMessagesMap(map: CourseMessagesMap): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(MESSAGES_STORAGE_KEY, JSON.stringify(map));
    window.dispatchEvent(new Event(COURSES_UPDATED_EVENT));
  } catch {
    // ignore quota errors
  }
}

export function sendCourseMessage(params: {
  course: Course;
  sender: "student" | "instructor";
  text: string;
  studentName?: string;
}): CourseMessageThread | null {
  if (!assertCoursesLearnerAccess()) return null;
  if (params.sender === "instructor" && !assertCoursesAdminAccess()) return null;
  const clean = sanitizeText(params.text, COURSE_TEXT_LIMITS.MESSAGE);
  if (!clean) return null;
  const map = getCourseMessagesMap();
  const now = Date.now();
  const prev = map[params.course.id];
  const msg: CourseChatMessage = {
    id: createId("msg"),
    sender: params.sender,
    text: clean,
    createdAtMs: now,
  };
  const thread: CourseMessageThread = {
    courseId: params.course.id,
    courseTitle: sanitizeText(params.course.title, COURSE_TEXT_LIMITS.TITLE),
    instructorName: sanitizeText(params.course.instructor, COURSE_TEXT_LIMITS.INSTRUCTOR),
    studentName:
      sanitizeText(params.studentName, COURSE_TEXT_LIMITS.INSTRUCTOR) ||
      prev?.studentName ||
      "متعلّم نيرفا",
    messages: [...(prev?.messages ?? []).slice(-199), msg],
    unreadByInstructor:
      params.sender === "student" ? (prev?.unreadByInstructor ?? 0) + 1 : 0,
    unreadByStudent:
      params.sender === "instructor" ? (prev?.unreadByStudent ?? 0) + 1 : 0,
    updatedAtMs: now,
  };
  saveCourseMessagesMap({ ...map, [params.course.id]: thread });
  return thread;
}

export function markCourseThreadRead(courseId: string, role: "student" | "instructor"): void {
  if (!assertCoursesLearnerAccess()) return;
  if (role === "instructor" && !assertCoursesAdminAccess()) return;
  const cleanCourseId = sanitizeId(courseId);
  if (!cleanCourseId) return;
  const map = getCourseMessagesMap();
  const existing = map[cleanCourseId];
  if (!existing) return;
  if (role === "instructor" && existing.unreadByInstructor === 0) return;
  if (role === "student" && existing.unreadByStudent === 0) return;
  saveCourseMessagesMap({
    ...map,
    [cleanCourseId]: {
      ...existing,
      unreadByInstructor: role === "instructor" ? 0 : existing.unreadByInstructor,
      unreadByStudent: role === "student" ? 0 : existing.unreadByStudent,
    },
  });
}

/* =========================================================================
 * Timestamped Lesson Notes (Student Study Bookmarks)
 * ========================================================================= */

function sanitizeNotesMap(raw: unknown): CourseNotesMap {
  if (!isPlainObject(raw)) return {};
  const out: CourseNotesMap = {};
  for (const [key, val] of Object.entries(raw)) {
    const cleanKey = sanitizeCourseLessonKey(key);
    if (!cleanKey || !Array.isArray(val)) continue;
    out[cleanKey] = val
      .slice(0, 200)
      .filter((n): n is CourseLessonNote => isPlainObject(n))
      .map((n) => ({
        id: sanitizeId(n.id) || createId("note"),
        courseId: sanitizeId(n.courseId) || cleanKey.split("::")[0],
        lessonId: sanitizeId(n.lessonId) || cleanKey.split("::")[1],
        timestampSec: sanitizeInt(n.timestampSec, 0, 86_400 * 2, 0),
        text: sanitizeText(n.text, COURSE_TEXT_LIMITS.NOTE),
        createdAtMs: sanitizeFiniteNumber(n.createdAtMs, 0, Date.now() + 86_400_000, Date.now()),
      }))
      .filter((n) => Boolean(n.text));
  }
  return out;
}

export function getLessonNotesMap(): CourseNotesMap {
  if (typeof window === "undefined") return {};
  const parsed = safeParseJson<unknown>(localStorage.getItem(NOTES_STORAGE_KEY));
  return sanitizeNotesMap(parsed);
}

function saveLessonNotesMap(map: CourseNotesMap): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(map));
    window.dispatchEvent(new Event(COURSES_UPDATED_EVENT));
  } catch {
    // ignore quota errors
  }
}

export function getNotesForLesson(courseId: string, lessonId: string): CourseLessonNote[] {
  const map = getLessonNotesMap();
  return [...(map[`${courseId}::${lessonId}`] ?? [])].sort(
    (a, b) => a.timestampSec - b.timestampSec,
  );
}

export function addLessonNote(params: {
  courseId: string;
  lessonId: string;
  timestampSec: number;
  text: string;
}): CourseLessonNote | null {
  if (!assertCoursesLearnerAccess()) return null;
  const cleanCourseId = sanitizeId(params.courseId);
  const cleanLessonId = sanitizeId(params.lessonId);
  const clean = sanitizeText(params.text, COURSE_TEXT_LIMITS.NOTE);
  if (!cleanCourseId || !cleanLessonId || !clean) return null;
  const key = `${cleanCourseId}::${cleanLessonId}`;
  const map = getLessonNotesMap();
  const note: CourseLessonNote = {
    id: createId("note"),
    courseId: cleanCourseId,
    lessonId: cleanLessonId,
    timestampSec: sanitizeInt(params.timestampSec, 0, 86_400 * 2, 0),
    text: clean,
    createdAtMs: Date.now(),
  };
  saveLessonNotesMap({
    ...map,
    [key]: [...(map[key] ?? []).slice(-199), note],
  });
  return note;
}

export function deleteLessonNote(courseId: string, lessonId: string, noteId: string): void {
  if (!assertCoursesLearnerAccess()) return;
  const cleanCourseId = sanitizeId(courseId);
  const cleanLessonId = sanitizeId(lessonId);
  const cleanNoteId = sanitizeId(noteId);
  if (!cleanCourseId || !cleanLessonId || !cleanNoteId) return;
  const key = `${cleanCourseId}::${cleanLessonId}`;
  const map = getLessonNotesMap();
  const existing = map[key];
  if (!existing) return;
  saveLessonNotesMap({
    ...map,
    [key]: existing.filter((n) => n.id !== cleanNoteId),
  });
}

/* =========================================================================
 * Stats & Formatters
 * ========================================================================= */

export function computeCourseStats(
  course: Course,
  progress?: CourseProgressRecord,
): {
  totalLessons: number;
  completedLessons: number;
  percent: number;
  totalDurationSec: number;
  watchedSec: number;
  status: "not_started" | "in_progress" | "completed";
} {
  const totalLessons = course.lessons.length;
  const completedSet = new Set(progress?.completedLessonIds ?? []);
  const completedLessons = course.lessons.filter((l) => completedSet.has(l.id)).length;
  const percent =
    totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

  let totalDurationSec = 0;
  let watchedSec = 0;
  for (const lesson of course.lessons) {
    const posRec = progress?.lessonPositions[lesson.id];
    const lessonDur = Math.max(lesson.durationSec, posRec?.durationSec ?? 0);
    totalDurationSec += lessonDur;
    if (completedSet.has(lesson.id)) {
      watchedSec += lessonDur > 0 ? lessonDur : 0;
    } else if (posRec && posRec.positionSec > 0) {
      watchedSec += lessonDur > 0 ? Math.min(lessonDur, posRec.positionSec) : posRec.positionSec;
    }
  }

  const hasStartedPositions = Object.values(progress?.lessonPositions ?? {}).some(
    (p) => p.positionSec > 2,
  );
  const status: "not_started" | "in_progress" | "completed" =
    totalLessons > 0 && completedLessons >= totalLessons
      ? "completed"
      : completedLessons > 0 || hasStartedPositions
        ? "in_progress"
        : "not_started";

  return {
    totalLessons,
    completedLessons,
    percent,
    totalDurationSec,
    watchedSec,
    status,
  };
}

export function formatVideoTimestamp(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds || 0));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function formatCourseTotalDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds || 0));
  if (safe === 0) return "مدة مرنة";
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  if (h > 0) {
    return m > 0 ? `${h} س ${m} د` : `${h} س`;
  }
  if (m > 0) {
    return `${m} د`;
  }
  return `${s} ث`;
}

export function formatWatchHours(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds || 0));
  if (safe === 0) return "0 د";
  if (safe < 3600) return `${Math.max(1, Math.round(safe / 60))} د`;
  const hrs = safe / 3600;
  return `${hrs >= 10 ? Math.round(hrs) : hrs.toFixed(1)} س`;
}

export function formatCompactCount(count: number): string {
  if (count >= 1000) {
    const k = count / 1000;
    return `${k >= 10 ? Math.round(k) : k.toFixed(1)}K`;
  }
  return String(Math.max(0, Math.floor(count || 0)));
}

export function computeStudentOverview(
  courses: Course[],
  progressMap: CoursesProgressMap,
): {
  totalCourses: number;
  activeCourses: number;
  totalLessons: number;
  completedLessons: number;
  overallPercent: number;
  totalWatchedSec: number;
  continueTarget: {
    course: Course;
    lesson: CourseLesson;
    percent: number;
    positionSec: number;
  } | null;
} {
  let totalLessons = 0;
  let completedLessons = 0;
  let totalWatchedSec = 0;
  let activeCourses = 0;
  let latestUpdate = -1;
  let continueTarget: {
    course: Course;
    lesson: CourseLesson;
    percent: number;
    positionSec: number;
  } | null = null;

  for (const course of courses) {
    const prog = progressMap[course.id];
    const stats = computeCourseStats(course, prog);
    totalLessons += stats.totalLessons;
    completedLessons += stats.completedLessons;
    totalWatchedSec += stats.watchedSec;
    if (stats.status !== "not_started") activeCourses += 1;

    if (course.lessons.length > 0 && prog && prog.updatedAtMs > latestUpdate) {
      const targetLesson =
        course.lessons.find((l) => l.id === prog.lastLessonId) ??
        course.lessons.find((l) => !prog.completedLessonIds.includes(l.id)) ??
        course.lessons[0];
      latestUpdate = prog.updatedAtMs;
      continueTarget = {
        course,
        lesson: targetLesson,
        percent: stats.percent,
        positionSec: prog.lessonPositions[targetLesson.id]?.positionSec ?? 0,
      };
    }
  }

  if (!continueTarget && courses.length > 0) {
    const featured = courses.find((c) => c.featured) ?? courses[0];
    if (featured.lessons.length > 0) {
      const prog = progressMap[featured.id];
      const stats = computeCourseStats(featured, prog);
      continueTarget = {
        course: featured,
        lesson: featured.lessons[0],
        percent: stats.percent,
        positionSec: prog?.lessonPositions[featured.lessons[0].id]?.positionSec ?? 0,
      };
    }
  }

  return {
    totalCourses: courses.length,
    activeCourses: activeCourses || courses.length,
    totalLessons,
    completedLessons,
    overallPercent: totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0,
    totalWatchedSec,
    continueTarget,
  };
}

export function computeInstructorOverview(
  courses: Course[],
  progressMap: CoursesProgressMap,
  messagesMap: CourseMessagesMap,
): {
  totalStudents: number;
  avgRating: number;
  totalRatings: number;
  totalLessons: number;
  unreadMessages: number;
  growthPct: number;
  trendPoints: Array<{ label: string; value: number }>;
} {
  const totalStudents = courses.reduce((s, c) => s + (c.enrolledCount || 0), 0);
  const totalRatings = courses.reduce((s, c) => s + (c.ratingCount || 0), 0);
  const weightedRating = courses.reduce(
    (s, c) => s + c.rating * Math.max(1, c.ratingCount || 1),
    0,
  );
  const ratingDenom = courses.reduce((s, c) => s + Math.max(1, c.ratingCount || 1), 0);
  const avgRating = courses.length > 0 ? Number((weightedRating / ratingDenom).toFixed(1)) : 0;
  const totalLessons = courses.reduce((s, c) => s + c.lessons.length, 0);
  const unreadMessages = Object.values(messagesMap).reduce(
    (s, t) => s + (t.unreadByInstructor || 0),
    0,
  );
  const completedCount = courses.reduce((s, c) => {
    const p = progressMap[c.id];
    return s + (p?.completedLessonIds.length ?? 0);
  }, 0);

  const base = Math.max(120, Math.round(totalStudents * 0.14));
  const boost = completedCount * 14;
  const trendPoints = [
    { label: "تموز", value: Math.round(base * 0.56) },
    { label: "آب", value: Math.round(base * 0.72) },
    { label: "أيلول", value: Math.round(base * 0.65) },
    { label: "ت١", value: Math.round(base * 0.88 + boost * 0.4) },
    { label: "ت٢", value: Math.round(base * 0.82 + boost * 0.65) },
    { label: "ك١", value: Math.round(base * 1.0 + boost) },
  ];
  const prev = trendPoints[trendPoints.length - 2].value || 1;
  const last = trendPoints[trendPoints.length - 1].value;
  const growthPct = Number((((last - prev) / prev) * 100).toFixed(1));

  return {
    totalStudents,
    avgRating,
    totalRatings,
    totalLessons,
    unreadMessages,
    growthPct: growthPct >= 0 ? Math.max(growthPct, 0.8) : growthPct,
    trendPoints,
  };
}

export function useCoursesCatalog(): {
  courses: Course[];
  progressMap: CoursesProgressMap;
  messagesMap: CourseMessagesMap;
  notesMap: CourseNotesMap;
} {
  const [state, setState] = useState<{
    courses: Course[];
    progressMap: CoursesProgressMap;
    messagesMap: CourseMessagesMap;
    notesMap: CourseNotesMap;
  }>(() => ({
    courses: getCoursesCatalog(),
    progressMap: getAllCoursesProgress(),
    messagesMap: getCourseMessagesMap(),
    notesMap: getLessonNotesMap(),
  }));

  useEffect(() => {
    const sync = () => {
      setState({
        courses: getCoursesCatalog(),
        progressMap: getAllCoursesProgress(),
        messagesMap: getCourseMessagesMap(),
        notesMap: getLessonNotesMap(),
      });
    };
    window.addEventListener(COURSES_UPDATED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(COURSES_UPDATED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return state;
}
