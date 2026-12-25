import { useEffect, useState } from "react";
import courseCoverBusiness from "../assets/images/course_cover_business_1798227665331.jpg";
import courseCoverGrammar from "../assets/images/course_cover_grammar_1798227665950.jpg";
import courseCoverSpeaking from "../assets/images/course_cover_speaking_1798227666099.jpg";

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
  category: string;
  levelBadge: string;
  thumbnailUrl: string;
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

export interface CoursesRepository {
  getCourses(): Course[];
  saveCourses(courses: Course[]): void;
  getProgressMap(): CoursesProgressMap;
  saveProgressMap(map: CoursesProgressMap): void;
}

export const COURSE_COVER_PRESETS: Array<{ id: string; label: string; url: string }> = [
  { id: "speaking", label: "أستوديو المحادثة والنطق", url: courseCoverSpeaking },
  { id: "grammar", label: "مكتبة القواعد والكتب", url: courseCoverGrammar },
  { id: "business", label: "الأعمال والتواصل المهني", url: courseCoverBusiness },
];

export const COURSE_CATEGORIES = [
  "المحادثة والنطق",
  "القواعد المتقدمة",
  "الإنجليزية للأعمال",
  "التأهيل الأكاديمي",
  "الاستماع والفهم",
] as const;

const CATALOG_STORAGE_KEY = "nearfa-courses-catalog-v1";
const PROGRESS_STORAGE_KEY = "nearfa-courses-progress-v1";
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

export function buildDemoCourses(): Course[] {
  const now = Date.now();
  return [
    {
      id: "course-demo-speaking-mastery",
      title: "إتقان المحادثة والنطق الطبيعي بالإنجليزية",
      subtitle: "مسار عملي من التفكير المباشر إلى الطلاقة اليومية",
      description:
        "كورس تجريبي متكامل لاختبار تجربة المشاهدة، التنقل بين الفصول، حفظ نقطة التوقف تلقائياً، وتشغيل روابط الفيديو الخارجية المباشرة (MP4 / HLS / Cloudflare R2 / Backblaze B2).",
      instructor: "أ. ليلى العاني",
      category: "المحادثة والنطق",
      levelBadge: "A2 – B2",
      thumbnailUrl: courseCoverSpeaking,
      sections: [
        { id: "sec-demo-1", title: "الفصل الأول: التأسيس الذهني ومخارج الحروف", order: 1 },
        { id: "sec-demo-2", title: "الفصل الثاني: تطبيقات ومواقف الحياة اليومية", order: 2 },
      ],
      lessons: [
        {
          id: "les-demo-1",
          title: "كيف تفكر بالإنجليزية دون ترجمة ذهنية",
          description:
            "تعلّم خطوات عملية لبناء الجملة مباشرة باللغة الإنجليزية وكسر حاجز التردد عند بدء الحديث.",
          videoUrl:
            "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
          durationSec: 15,
          sectionId: "sec-demo-1",
          order: 1,
          locked: false,
          createdAtMs: now - 300_000,
        },
        {
          id: "les-demo-2",
          title: "إيقاع الجملة ونبرة الصوت الطبيعية",
          description:
            "شرح مبسّط لمواضع التشديد في الكلمات المركبة وكيف تجعل نطقك أكثر وضوحاً وسلاسة.",
          videoUrl:
            "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
          durationSec: 15,
          sectionId: "sec-demo-1",
          order: 2,
          locked: false,
          createdAtMs: now - 200_000,
        },
        {
          id: "les-demo-3",
          title: "حوارات واقعية في المقهى والسفر",
          description:
            "تطبيق مباشر على عبارات الطلب والاعتذار والسؤال المهذّب مع أمثلة صوتية ومرئية واضحة.",
          videoUrl:
            "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
          durationSec: 60,
          sectionId: "sec-demo-2",
          order: 3,
          locked: false,
          createdAtMs: now - 100_000,
        },
      ],
      createdAtMs: now - 300_000,
      updatedAtMs: now,
    },
  ];
}

function normalizeCourse(raw: Course): Course {
  const sections = Array.isArray(raw.sections) && raw.sections.length > 0
    ? [...raw.sections].sort((a, b) => a.order - b.order)
    : [{ id: "sec-default", title: "دروس الكورس", order: 1 }];
  const sectionOrderMap = new Map(sections.map((s, idx) => [s.id, idx]));
  const fallbackSectionId = sections[0].id;

  const lessons = (Array.isArray(raw.lessons) ? raw.lessons : [])
    .map((les, idx) => ({
      id: les.id || createId("les"),
      title: (les.title || "").trim() || `الدرس ${idx + 1}`,
      description: (les.description || "").trim(),
      videoUrl: (les.videoUrl || "").trim(),
      durationSec: Math.max(0, Math.floor(Number(les.durationSec) || 0)),
      sectionId: sectionOrderMap.has(les.sectionId) ? les.sectionId : fallbackSectionId,
      order: Number.isFinite(Number(les.order)) ? Number(les.order) : idx + 1,
      locked: Boolean(les.locked),
      createdAtMs: Number(les.createdAtMs) || Date.now(),
    }))
    .sort((a, b) => {
      const sa = sectionOrderMap.get(a.sectionId) ?? 0;
      const sb = sectionOrderMap.get(b.sectionId) ?? 0;
      if (sa !== sb) return sa - sb;
      return a.order - b.order;
    })
    .map((les, idx) => ({ ...les, order: idx + 1 }));

  return {
    id: raw.id || createId("course"),
    title: (raw.title || "").trim() || "كورس تعليمي جديد",
    subtitle: (raw.subtitle || "").trim(),
    description: (raw.description || "").trim(),
    instructor: (raw.instructor || "").trim() || "فريق نيرفا",
    category: (raw.category || "").trim() || COURSE_CATEGORIES[0],
    levelBadge: (raw.levelBadge || "").trim() || "جميع المستويات",
    thumbnailUrl: (raw.thumbnailUrl || "").trim() || courseCoverSpeaking,
    sections,
    lessons,
    createdAtMs: Number(raw.createdAtMs) || Date.now(),
    updatedAtMs: Number(raw.updatedAtMs) || Date.now(),
  };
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
    return parsed.map(normalizeCourse);
  }

  saveCourses(courses: Course[]): void {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(CATALOG_STORAGE_KEY, JSON.stringify(courses.map(normalizeCourse)));
      window.dispatchEvent(new Event(COURSES_UPDATED_EVENT));
    } catch {
      // ignore storage quota errors
    }
  }

  getProgressMap(): CoursesProgressMap {
    if (typeof window === "undefined") return {};
    const parsed = safeParseJson<CoursesProgressMap>(localStorage.getItem(PROGRESS_STORAGE_KEY));
    return parsed && typeof parsed === "object" ? parsed : {};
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
): Course {
  const catalog = activeRepo.getCourses();
  const existing = input.id ? catalog.find((c) => c.id === input.id) : undefined;
  const now = Date.now();
  const next = normalizeCourse({
    id: existing?.id ?? input.id ?? createId("course"),
    title: input.title,
    subtitle: input.subtitle ?? existing?.subtitle ?? "",
    description: input.description ?? existing?.description ?? "",
    instructor: input.instructor ?? existing?.instructor ?? "فريق نيرفا",
    category: input.category ?? existing?.category ?? COURSE_CATEGORIES[0],
    levelBadge: input.levelBadge ?? existing?.levelBadge ?? "جميع المستويات",
    thumbnailUrl: input.thumbnailUrl ?? existing?.thumbnailUrl ?? courseCoverSpeaking,
    sections: input.sections ?? existing?.sections ?? [{ id: createId("sec"), title: "الفصل الأول: الدروس الأساسية", order: 1 }],
    lessons: input.lessons ?? existing?.lessons ?? [],
    createdAtMs: existing?.createdAtMs ?? now,
    updatedAtMs: now,
  });

  const updatedList = existing
    ? catalog.map((c) => (c.id === existing.id ? next : c))
    : [next, ...catalog];
  activeRepo.saveCourses(updatedList);
  return next;
}

export function deleteCourse(courseId: string): void {
  const catalog = activeRepo.getCourses().filter((c) => c.id !== courseId);
  activeRepo.saveCourses(catalog);
}

export function upsertCourseSection(
  courseId: string,
  sectionInput: { id?: string; title: string },
): Course | null {
  const course = getCourseById(courseId);
  if (!course) return null;
  const title = sectionInput.title.trim();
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
  const course = getCourseById(courseId);
  if (!course) return null;

  const targetSectionId =
    lessonInput.sectionId && course.sections.some((s) => s.id === lessonInput.sectionId)
      ? lessonInput.sectionId
      : course.sections[0]?.id ?? "sec-default";

  const existing = lessonInput.id
    ? course.lessons.find((l) => l.id === lessonInput.id)
    : undefined;

  const nextLesson: CourseLesson = {
    id: existing?.id ?? lessonInput.id ?? createId("les"),
    title: lessonInput.title.trim(),
    description: (lessonInput.description ?? "").trim(),
    videoUrl: lessonInput.videoUrl.trim(),
    durationSec: Math.max(0, Math.floor(Number(lessonInput.durationSec) || 0)),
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
  const course = getCourseById(courseId);
  if (!course) return null;
  const list = [...course.lessons];
  const idx = list.findIndex((l) => l.id === lessonId);
  if (idx < 0) return course;

  const targetIdx = direction === "up" ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= list.length) return course;

  const current = list[idx];
  const neighbor = list[targetIdx];

  // If moving across sections, adopt the neighbor's section so visible order always updates
  const swappedCurrent: CourseLesson = { ...current, sectionId: neighbor.sectionId };
  list[idx] = neighbor;
  list[targetIdx] = swappedCurrent;

  const reindexed = list.map((l, i) => ({ ...l, order: i + 1 }));
  return upsertCourse({ ...course, lessons: reindexed });
}

export function resetDemoCatalog(): Course[] {
  const demo = buildDemoCourses();
  activeRepo.saveCourses(demo);
  return demo;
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
  const map = activeRepo.getProgressMap();
  const prev = map[courseId] ?? emptyProgressRecord();
  const exists = prev.completedLessonIds.includes(lessonId);
  const shouldComplete = forceState !== undefined ? forceState : !exists;

  const completedLessonIds = shouldComplete
    ? exists
      ? prev.completedLessonIds
      : [...prev.completedLessonIds, lessonId]
    : prev.completedLessonIds.filter((id) => id !== lessonId);

  const next: CourseProgressRecord = {
    ...prev,
    completedLessonIds,
    updatedAtMs: Date.now(),
  };
  activeRepo.saveProgressMap({ ...map, [courseId]: next });
  return next;
}

export function setCourseLastLesson(courseId: string, lessonId: string): void {
  const map = activeRepo.getProgressMap();
  const prev = map[courseId] ?? emptyProgressRecord();
  if (prev.lastLessonId === lessonId) return;
  activeRepo.saveProgressMap({
    ...map,
    [courseId]: {
      ...prev,
      lastLessonId: lessonId,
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
  const cleanPos = Math.max(0, Math.floor(positionSec));
  const cleanDur = Math.max(0, Math.floor(durationSec));
  const map = activeRepo.getProgressMap();
  const prev = map[courseId] ?? emptyProgressRecord();

  const next: CourseProgressRecord = {
    ...prev,
    lastLessonId: lessonId,
    lessonPositions: {
      ...prev.lessonPositions,
      [lessonId]: {
        positionSec: cleanPos,
        durationSec: cleanDur || prev.lessonPositions[lessonId]?.durationSec || 0,
        updatedAtMs: Date.now(),
      },
    },
    updatedAtMs: Date.now(),
  };
  activeRepo.saveProgressMap({ ...map, [courseId]: next });
}

export function computeCourseStats(
  course: Course,
  progress?: CourseProgressRecord,
): {
  totalLessons: number;
  completedLessons: number;
  percent: number;
  totalDurationSec: number;
  status: "not_started" | "in_progress" | "completed";
} {
  const totalLessons = course.lessons.length;
  const completedSet = new Set(progress?.completedLessonIds ?? []);
  const completedLessons = course.lessons.filter((l) => completedSet.has(l.id)).length;
  const percent =
    totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

  const totalDurationSec = course.lessons.reduce((sum, l) => {
    const savedDur = progress?.lessonPositions[l.id]?.durationSec ?? 0;
    return sum + Math.max(l.durationSec, savedDur);
  }, 0);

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
    return m > 0 ? `${h} س ${m} د` : `${h} ساعة`;
  }
  if (m > 0) {
    return `${m} دقيقة`;
  }
  return `${s} ثانية`;
}

export function useCoursesCatalog(): {
  courses: Course[];
  progressMap: CoursesProgressMap;
} {
  const [state, setState] = useState<{
    courses: Course[];
    progressMap: CoursesProgressMap;
  }>(() => ({
    courses: getCoursesCatalog(),
    progressMap: getAllCoursesProgress(),
  }));

  useEffect(() => {
    const sync = () => {
      setState({
        courses: getCoursesCatalog(),
        progressMap: getAllCoursesProgress(),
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
