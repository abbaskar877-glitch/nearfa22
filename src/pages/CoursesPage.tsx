import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BadgeCheck,
  Bell,
  Bookmark,
  BookmarkCheck,
  ChevronLeft,
  Clock,
  Compass,
  Edit3,
  FilePlus2,
  GraduationCap,
  Heart,
  Layers,
  LayoutDashboard,
  ListMusic,
  Menu,
  MessageSquare,
  Play,
  Plus,
  Radio,
  RotateCcw,
  Route,
  Search,
  Send,
  Sparkles,
  Star,
  Timer,
  Trash2,
  Trophy,
  UserRound,
  Video,
  X,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { CourseFormModal, LessonFormModal } from "../components/CourseBuilderModals";
import {
  CourseCircularRing,
  CourseEditorialArt,
  InstructorGrowthChart,
} from "../components/CourseEditorialArt";
import { CourseMessagesDrawer } from "../components/CourseMessagesDrawer";
import { CourseCertificateModal } from "../components/courses/CourseCertificateModal";
import {
  CoursesAuthGuard,
  useCoursesEntitlement,
} from "../components/courses/CoursesAuthGuard";
import { CourseInstructorProPanel } from "../components/courses/CourseInstructorProPanel";
import {
  sanitizeId,
  sanitizeSavedCourseMeta,
} from "../lib/coursesSecurity";
import {
  CourseFlashcardsHubPanel,
  CourseFocusPlannerPanel,
  CourseLeaderboardPanel,
  CourseLiveSessionsPanel,
  CourseTracksPanel,
} from "../components/courses/CourseTracksAndLiveHub";
import { useAuth } from "../lib/auth";
import {
  COURSE_CATEGORIES,
  computeCourseStats,
  computeInstructorOverview,
  computeStudentOverview,
  deleteCourse,
  formatCompactCount,
  formatCourseTotalDuration,
  formatWatchHours,
  resetDemoCatalog,
  upsertCourse,
  upsertLessonInCourse,
  useCoursesCatalog,
  type Course,
  type CourseLesson,
} from "../lib/coursesStore";
import {
  createStudyPlaylist,
  deleteStudyPlaylist,
  issueCourseCertificate,
  useCoursesSuperState,
  type IssuedCertificate,
} from "../lib/coursesSuperStore";
import { getLocalizedLangName, usePrefs } from "../lib/prefs";
import { cn } from "../lib/utils";

type StudioView =
  | "my_courses"
  | "private"
  | "discover"
  | "tracks"
  | "live"
  | "flashcards"
  | "planner"
  | "leaderboard"
  | "profile"
  | "instructor";

const SAVED_META_KEY = "nearfa-courses-saved-v1";

interface SavedCourseMeta {
  watchLater: string[]; // "courseId::lessonId"
  favorites: string[]; // "courseId::lessonId"
}

function readSavedMeta(): SavedCourseMeta {
  if (typeof window === "undefined") return { watchLater: [], favorites: [] };
  try {
    const raw = localStorage.getItem(SAVED_META_KEY);
    if (!raw) return { watchLater: [], favorites: [] };
    return sanitizeSavedCourseMeta(JSON.parse(raw));
  } catch {
    return { watchLater: [], favorites: [] };
  }
}

function saveSavedMeta(next: SavedCourseMeta) {
  try {
    localStorage.setItem(SAVED_META_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

function getInitials(name?: string | null): string {
  const clean = (name || "").replace(/^(أ\.|د\.)\s*/g, "").trim();
  if (!clean) return "ن";
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2);
  return `${parts[0][0]}${parts[1][0]}`;
}

function formatMinutesAr(sec: number): string {
  const mins = Math.max(1, Math.round((sec || 0) / 60));
  return `${mins} دقيقة`;
}

const INSTRUCTOR_AVATAR_GRADIENTS = [
  "from-[#2C1E17] to-[#6B4229] text-[#F5CCA6]",
  "from-[#3E766F] to-[#244E49] text-[#E6FAF7]",
  "from-[#B86A3D] to-[#7C3E1C] text-[#FFF1E5]",
  "from-[#7D5236] to-[#3B261A] text-[#FDE3CB]",
];

export function CoursesPage() {
  return (
    <CoursesAuthGuard
      requireAdmin
      title="هذا القسم متاح للمطوّر فقط"
      description="منصة الكورسات قيد الاختبار الداخلي حالياً ولا تظهر لحسابات المتعلّمين."
    >
      <CoursesPageInner />
    </CoursesAuthGuard>
  );
}

function CoursesPageInner() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { canManage: isDev } = useCoursesEntitlement();
  const [prefs] = usePrefs();
  const { courses, progressMap, messagesMap } = useCoursesCatalog();
  const superState = useCoursesSuperState(courses);

  const [view, setView] = useState<StudioView>("my_courses");
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [discoverSort, setDiscoverSort] = useState<"rating" | "enrolled" | "lessons">("rating");
  const [searchQuery, setSearchQuery] = useState("");
  const [savedMeta, setSavedMeta] = useState<SavedCourseMeta>(() => readSavedMeta());
  const [privateFilter, setPrivateFilter] = useState<"watchLater" | "favorites" | "playlists" | "certificates">("watchLater");
  const [newPlaylistName, setNewPlaylistName] = useState("");
  const [previewCert, setPreviewCert] = useState<IssuedCertificate | null>(null);
  const [avatarBroken, setAvatarBroken] = useState(false);
  const [brokenCoverIds, setBrokenCoverIds] = useState<Record<string, boolean>>({});

  const [editingCourse, setEditingCourse] = useState<Course | null | undefined>(undefined);
  const [uploadLessonOpen, setUploadLessonOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmResetDemo, setConfirmResetDemo] = useState(false);
  const [messagesDrawer, setMessagesDrawer] = useState<{
    open: boolean;
    role: "student" | "instructor";
    courseId: string | null;
  }>({ open: false, role: "student", courseId: null });

  // Seed default Watch Later / Favorites once so the 3 gradient activity cards immediately reflect realistic items
  useEffect(() => {
    if (courses.length === 0) return;
    if (savedMeta.watchLater.length > 0 || savedMeta.favorites.length > 0) return;
    const wl: string[] = [];
    const fav: string[] = [];
    courses.forEach((c, cIdx) => {
      c.lessons.forEach((l, lIdx) => {
        const key = `${c.id}::${l.id}`;
        if ((cIdx === 0 && lIdx < 2) || (cIdx === 1 && lIdx < 2) || (cIdx === 2 && lIdx < 1)) {
          wl.push(key);
        }
        if (lIdx === 0 || (cIdx === 0 && lIdx === 2)) {
          fav.push(key);
        }
      });
    });
    const seeded = { watchLater: wl, favorites: fav };
    setSavedMeta(seeded);
    saveSavedMeta(seeded);
  }, [courses, savedMeta.watchLater.length, savedMeta.favorites.length]);

  const toggleSavedKey = (list: "watchLater" | "favorites", key: string, label: string) => {
    setSavedMeta((prev) => {
      const exists = prev[list].includes(key);
      const nextList = exists ? prev[list].filter((k) => k !== key) : [key, ...prev[list]];
      const next = { ...prev, [list]: nextList };
      saveSavedMeta(next);
      toast.success(
        exists
          ? `تمت الإزالة من ${list === "watchLater" ? "المشاهدة لاحقاً" : "المفضلة"}`
          : `أُضيفت «${label}» إلى ${list === "watchLater" ? "المشاهدة لاحقاً" : "المفضلة"}`,
      );
      return next;
    });
  };

  const displayName = profile?.name?.trim() || "متعلّم نيرفا";
  const activeLangLabel = getLocalizedLangName(prefs.active, prefs.uiLang || "ar");
  const avatarSrc = profile?.avatarSrc?.trim() || "";

  const enriched = useMemo(() => {
    return courses.map((course, idx) => {
      const progress = progressMap[course.id];
      const stats = computeCourseStats(course, progress);
      return { course, progress, stats, idx };
    });
  }, [courses, progressMap]);

  const studentOverview = useMemo(
    () => computeStudentOverview(courses, progressMap),
    [courses, progressMap],
  );
  const instructorOverview = useMemo(
    () => computeInstructorOverview(courses, progressMap, messagesMap),
    [courses, progressMap, messagesMap],
  );
  const unreadStudentCount = useMemo(
    () =>
      Object.values(messagesMap).reduce((sum, t) => sum + (t.unreadByStudent || 0), 0),
    [messagesMap],
  );

  // Featured instructor lessons feed matching bottom section of screenshot
  const featuredInstructorCourse = enriched[0]?.course ?? null;
  const flatLessons = useMemo(() => {
    const out: Array<{ course: Course; lesson: CourseLesson; idx: number; key: string }> = [];
    enriched.forEach(({ course, idx }) => {
      course.lessons.forEach((lesson) => {
        out.push({ course, lesson, idx, key: `${course.id}::${lesson.id}` });
      });
    });
    return out;
  }, [enriched]);

  const featuredInstructorLessons = useMemo(() => {
    if (!featuredInstructorCourse) return [];
    const own = flatLessons.filter((item) => item.course.id === featuredInstructorCourse.id);
    if (own.length >= 4) return own;
    return flatLessons.slice(0, 6);
  }, [featuredInstructorCourse, flatLessons]);

  const savedWatchLaterItems = useMemo(
    () => flatLessons.filter((item) => savedMeta.watchLater.includes(item.key)),
    [flatLessons, savedMeta.watchLater],
  );
  const savedFavoriteItems = useMemo(
    () => flatLessons.filter((item) => savedMeta.favorites.includes(item.key)),
    [flatLessons, savedMeta.favorites],
  );

  const categories = useMemo(() => {
    const set = new Set<string>(COURSE_CATEGORIES);
    for (const c of courses) {
      if (c.category) set.add(c.category);
    }
    return Array.from(set);
  }, [courses]);

  const filteredDiscover = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = enriched.filter(({ course }) => {
      if (categoryFilter !== "all" && course.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        course.title.toLowerCase().includes(q) ||
        course.subtitle.toLowerCase().includes(q) ||
        course.instructor.toLowerCase().includes(q) ||
        course.category.toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      if (discoverSort === "enrolled") return b.course.enrolledCount - a.course.enrolledCount;
      if (discoverSort === "lessons") return b.stats.totalLessons - a.stats.totalLessons;
      return b.course.rating - a.course.rating;
    });
  }, [enriched, categoryFilter, searchQuery, discoverSort]);

  const renderCourseArtwork = (course: Course, tone: "light" | "dark" = "light") => {
    const shouldShowImg =
      !course.useEditorialArt && course.thumbnailUrl && !brokenCoverIds[course.id];
    if (shouldShowImg) {
      return (
        <img
          src={course.thumbnailUrl}
          alt={course.title}
          referrerPolicy="no-referrer"
          onError={() => setBrokenCoverIds((prev) => ({ ...prev, [course.id]: true }))}
          className="size-full object-cover"
        />
      );
    }
    return <CourseEditorialArt variant={course.artVariant} tone={tone} />;
  };

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#F6EFE6] text-[#231914] dark:bg-[#140E0A] dark:text-[#FAF4EC]"
    >
      <main className="mx-auto w-full max-w-2xl overflow-x-clip px-4 pb-24 pt-4 sm:max-w-4xl sm:px-6 sm:pt-6">
        {/* ============================================================
         * TOP HEADER BAR (Matches reference 1798369010733.jpg closely)
         * ============================================================ */}
        <header className="flex items-center justify-between gap-3 pb-4">
          {/* Right: User Avatar + Name + Active Language */}
          <button
            type="button"
            onClick={() => setView("profile")}
            className="flex min-w-0 items-center gap-3 text-right transition active:scale-[0.99]"
          >
            <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-full border-2 border-white bg-[#2B1F19] text-sm font-extrabold text-[#EFC8A2] shadow-sm dark:border-[#3E2C22]">
              {avatarSrc && !avatarBroken ? (
                <img
                  src={avatarSrc}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarBroken(true)}
                  className="size-full object-cover"
                />
              ) : (
                <span>{getInitials(displayName)}</span>
              )}
            </span>
            <div className="min-w-0">
              <p className="truncate font-display text-lg font-extrabold leading-tight">
                {displayName}
              </p>
              <p className="mt-0.5 truncate text-xs font-medium text-[#7D6655] dark:text-[#C5AE98]">
                {activeLangLabel}
              </p>
            </div>
          </button>

          {/* Left: Bell, Send (Messages), Hamburger Menu */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              aria-label="الإشعارات"
              className="relative grid size-10 place-items-center rounded-full text-[#2A1F19] transition hover:bg-black/5 active:scale-95 dark:text-[#F1E4D5] dark:hover:bg-white/10"
            >
              <Bell className="size-5" strokeWidth={1.8} />
              {(unreadStudentCount > 0 || instructorOverview.unreadMessages > 0) && (
                <span
                  aria-hidden="true"
                  className="absolute right-2 top-2 size-2 rounded-full bg-[#C86E3E]"
                />
              )}
            </button>

            <button
              type="button"
              onClick={() =>
                setMessagesDrawer({
                  open: true,
                  role: view === "instructor" ? "instructor" : "student",
                  courseId: null,
                })
              }
              aria-label="المحادثات"
              className="relative grid size-10 place-items-center rounded-full text-[#2A1F19] transition hover:bg-black/5 active:scale-95 dark:text-[#F1E4D5] dark:hover:bg-white/10"
            >
              <Send className="size-[19px] -rotate-12" strokeWidth={1.8} />
              {unreadStudentCount > 0 && (
                <span className="absolute right-1 top-1 grid min-w-[16px] place-items-center rounded-full bg-[#C86E3E] px-1 font-mono text-[9px] font-extrabold text-white">
                  {unreadStudentCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="قائمة المنصة"
              className="grid size-10 place-items-center rounded-full text-[#2A1F19] transition hover:bg-black/5 active:scale-95 dark:text-[#F1E4D5] dark:hover:bg-white/10"
            >
              <Menu className="size-5.5" strokeWidth={1.8} />
            </button>
          </div>
        </header>

        {/* Subtle divider line matching reference */}
        <div className="mb-4 h-px w-full bg-[#E5D8C8] dark:bg-[#2F221A]" />

        {/* ============================================================
         * ACTION PILLS ROW: كورساتي | خاصتي   ...   استكشف >
         * ============================================================ */}
        <div className="mb-5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setView("my_courses")}
              className={cn(
                "inline-flex h-10 items-center justify-center rounded-full px-5 text-[13px] font-extrabold transition active:scale-95 whitespace-nowrap",
                view === "my_courses"
                  ? "bg-[#231914] text-[#FAF4EC] shadow-[0_8px_18px_-8px_rgba(35,25,20,0.65)] dark:bg-[#FAF4EC] dark:text-[#231914]"
                  : "border border-[#E4D6C4] bg-white text-[#2C1F19] hover:bg-[#FAF4EC] dark:border-[#3A2B22] dark:bg-[#231914] dark:text-[#E9DACB]",
              )}
            >
              كورساتي
            </button>

            <button
              type="button"
              onClick={() => setView("private")}
              className={cn(
                "inline-flex h-10 items-center justify-center rounded-full px-5 text-[13px] font-extrabold transition active:scale-95 whitespace-nowrap",
                view === "private"
                  ? "bg-[#231914] text-[#FAF4EC] shadow-[0_8px_18px_-8px_rgba(35,25,20,0.65)] dark:bg-[#FAF4EC] dark:text-[#231914]"
                  : "border border-[#E4D6C4] bg-white text-[#2C1F19] hover:bg-[#FAF4EC] dark:border-[#3A2B22] dark:bg-[#231914] dark:text-[#E9DACB]",
              )}
            >
              خاصتي
            </button>
          </div>

          <button
            type="button"
            onClick={() => setView("discover")}
            className={cn(
              "inline-flex h-10 items-center gap-1.5 rounded-full bg-gradient-to-l from-[#C46B3C] to-[#DE8D58] px-4 text-[13px] font-extrabold text-white shadow-[0_10px_20px_-10px_rgba(196,107,60,0.85)] transition hover:opacity-95 active:scale-95 whitespace-nowrap",
              view === "discover" && "ring-2 ring-[#231914]/25 dark:ring-white/40",
            )}
          >
            <Compass className="size-4" />
            <span>استكشف</span>
            <ChevronLeft className="size-3.5" />
          </button>
        </div>

        {/* Notifications Popover */}
        {notifOpen && (
          <div className="mb-4 rounded-3xl border border-[#E2D4C3] bg-white p-4 shadow-lg dark:border-[#3A2B22] dark:bg-[#231914]">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-extrabold">التنبيهات</h3>
              <button
                type="button"
                onClick={() => setNotifOpen(false)}
                className="text-[11px] font-bold text-[#9E522B]"
              >
                إغلاق
              </button>
            </div>
            <div className="space-y-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen(false);
                  setMessagesDrawer({ open: true, role: "student", courseId: null });
                }}
                className="flex w-full items-center justify-between rounded-2xl bg-[#FAF6F0] px-3 py-2.5 text-right dark:bg-[#2D2019]"
              >
                <span>لديك {unreadStudentCount || 1} رد جديد من الأساتذة في المحادثات</span>
                <ChevronLeft className="size-4 text-[#B86A3D]" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen(false);
                  setView("instructor");
                }}
                className="flex w-full items-center justify-between rounded-2xl bg-[#FAF6F0] px-3 py-2.5 text-right dark:bg-[#2D2019]"
              >
                <span>افتح لوحة الأستاذ لمتابعة نمو طلابك وإضافة حلقات جديدة</span>
                <ChevronLeft className="size-4 text-[#B86A3D]" />
              </button>
            </div>
          </div>
        )}

        {/* ============================================================
         * VIEW 1: كورساتي (EXACT visual structure from reference image!)
         * ============================================================ */}
        {view === "my_courses" && (
          <div className="space-y-6">
            {/* Horizontal Hero Course Carousel */}
            {enriched.length > 0 ? (
              <section
                aria-label="كورساتي النشطة"
                className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0"
              >
                {enriched.map(({ course, stats, idx }) => {
                  const pct = stats.percent > 0 ? stats.percent : idx === 0 ? 62 : 28;
                  return (
                    <article
                      key={course.id}
                      onClick={() => navigate(`/courses/${course.id}`)}
                      className="relative w-[88%] shrink-0 cursor-pointer snap-start overflow-hidden rounded-[28px] border border-[#443126] bg-[radial-gradient(circle_at_15%_15%,#52392B_0%,#2E2018_48%,#1E140F_100%)] p-5 text-[#FAF4EC] shadow-[0_22px_44px_-24px_rgba(30,20,15,0.72)] transition hover:scale-[1.005] sm:w-[76%]"
                    >
                      {/* Subtle decorative rings like reference */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -left-8 -top-12 size-44 rounded-full border border-[#E5B885]/12"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -bottom-16 left-10 size-48 rounded-full bg-[#B86A3D]/18 blur-2xl"
                      />

                      <div className="relative z-10 flex items-start gap-3.5">
                        {/* Instructor Avatar with Verified Check */}
                        <div className="relative shrink-0">
                          <div
                            className={cn(
                              "grid size-14 place-items-center rounded-full bg-gradient-to-br text-sm font-extrabold ring-2 ring-[#FAF4EC]/80 shadow-md sm:size-16",
                              INSTRUCTOR_AVATAR_GRADIENTS[idx % INSTRUCTOR_AVATAR_GRADIENTS.length],
                            )}
                          >
                            {getInitials(course.instructor)}
                          </div>
                          <span className="absolute -bottom-0.5 -left-0.5 grid size-5 place-items-center rounded-full bg-[#231914] text-[#E5B885] ring-2 ring-[#231914]">
                            <BadgeCheck className="size-4 fill-[#E5B885] text-[#231914]" />
                          </span>
                        </div>

                        <div className="min-w-0 flex-1 pt-0.5">
                          <h2 className="truncate font-display text-lg font-extrabold leading-snug text-white sm:text-xl">
                            {course.title}
                          </h2>
                          <p className="mt-1 truncate text-xs font-medium text-[#E6D4C2]/80">
                            {course.instructor}
                            <span className="mx-1.5 opacity-60">·</span>
                            <span className="tabular-nums">{stats.totalLessons} دروس</span>
                          </p>
                        </div>
                      </div>

                      {/* Progress Row + Pill Button */}
                      <div className="relative z-10 mt-6 flex items-end justify-between gap-4">
                        <div className="min-w-0 flex-1">
                          <p className="mb-1.5 text-[11.5px] font-bold text-[#EFE1D2]">
                            أكملت <span className="tabular-nums">{pct}%</span>
                          </p>
                          <div className="h-[5px] w-full overflow-hidden rounded-full bg-white/18">
                            <div
                              className="h-full rounded-full bg-gradient-to-l from-[#E8A36D] to-[#C2713E] transition-all duration-500"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/courses/${course.id}`);
                          }}
                          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-[#A4724E]/65 bg-[#3A281E]/90 px-5 text-xs font-extrabold text-[#FAF4EC] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition hover:bg-[#B86A3D] active:scale-95"
                        >
                          <span>ادرس</span>
                          <ArrowLeft className="size-3.5" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </section>
            ) : (
              <section className="rounded-3xl border border-dashed border-[#DFCEBA] bg-white p-10 text-center dark:border-[#3A2B22] dark:bg-[#231914]">
                <GraduationCap className="mx-auto size-10 text-[#B86A3D]" />
                <p className="mt-2 text-sm font-extrabold">لا توجد كورسات بعد</p>
                <button
                  type="button"
                  onClick={() => {
                    resetDemoCatalog();
                    toast.success("تمت إضافة الباقة النموذجية");
                  }}
                  className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-full bg-[#231914] px-5 text-xs font-extrabold text-[#FAF4EC]"
                >
                  <Sparkles className="size-3.5 text-[#E5B885]" />
                  <span>تحميل باقة الكورسات</span>
                </button>
              </section>
            )}

            {/* Section: نشاطي الحالي (3 Vivid Gradient Cards!) */}
            <section>
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-extrabold">نشاطي الحالي</h2>
                <button
                  type="button"
                  onClick={() => setView("private")}
                  className="text-xs font-semibold text-[#7A6353] transition hover:text-[#231914] dark:text-[#C8B19B]"
                >
                  افتح القائمة
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
                {/* Teal: المشاهدة لاحقاً */}
                <button
                  type="button"
                  onClick={() => {
                    setPrivateFilter("watchLater");
                    setView("private");
                  }}
                  className="group relative flex aspect-[1/1.05] flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-br from-[#64AAA2] via-[#539890] to-[#3E7C74] p-3 text-right text-white shadow-[0_14px_26px_-16px_rgba(62,124,116,0.75)] transition hover:-translate-y-0.5 active:scale-[0.98] sm:p-4"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -left-6 -top-6 size-24 rounded-full bg-white/15 blur-xl"
                  />
                  <div className="relative z-10 flex items-start justify-end">
                    <div className="relative grid size-10 place-items-center rounded-2xl bg-white/20 backdrop-blur-xs sm:size-11">
                      <Bookmark className="size-5 fill-white/80 text-white" />
                      <Clock className="absolute -bottom-0.5 -right-0.5 size-3.5 rounded-full bg-[#3E7C74] p-0.5 text-white" />
                    </div>
                  </div>
                  <div className="relative z-10">
                    <p className="font-display text-[13px] font-extrabold leading-tight sm:text-sm">
                      المشاهدة لاحقاً
                    </p>
                    <p className="mt-1 text-[10px] font-semibold text-white/85 tabular-nums sm:text-[11px]">
                      {savedWatchLaterItems.length} محاضرات متبقية
                    </p>
                  </div>
                </button>

                {/* Coral-Pink: المفضلة */}
                <button
                  type="button"
                  onClick={() => {
                    setPrivateFilter("favorites");
                    setView("private");
                  }}
                  className="group relative flex aspect-[1/1.05] flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-br from-[#F19885] via-[#E37C6D] to-[#CC5F57] p-3 text-right text-white shadow-[0_14px_26px_-16px_rgba(204,95,87,0.75)] transition hover:-translate-y-0.5 active:scale-[0.98] sm:p-4"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -left-6 top-2 size-24 rounded-full bg-white/20 blur-xl"
                  />
                  <div className="relative z-10 flex items-start justify-end">
                    <div className="grid size-10 place-items-center rounded-2xl bg-white/22 backdrop-blur-xs sm:size-11">
                      <Heart className="size-5.5 fill-white text-white drop-shadow-xs" />
                    </div>
                  </div>
                  <div className="relative z-10">
                    <p className="font-display text-[13px] font-extrabold leading-tight sm:text-sm">
                      المفضلة
                    </p>
                    <p className="mt-1 text-[10px] font-semibold text-white/85 tabular-nums sm:text-[11px]">
                      {savedFavoriteItems.length} محاضرة محفوظة
                    </p>
                  </div>
                </button>

                {/* Warm Gold: آخر محاضرة (with waveform + play button!) */}
                <button
                  type="button"
                  onClick={() => {
                    const target = studentOverview.continueTarget;
                    if (target) navigate(`/courses/${target.course.id}`);
                    else if (courses[0]) navigate(`/courses/${courses[0].id}`);
                  }}
                  className="group relative flex aspect-[1/1.05] flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-br from-[#EBC476] via-[#D8A54B] to-[#BC862C] p-3 text-right text-white shadow-[0_14px_26px_-16px_rgba(188,134,44,0.78)] transition hover:-translate-y-0.5 active:scale-[0.98] sm:p-4"
                >
                  <div className="relative z-10 flex items-center justify-between gap-1">
                    {/* Audio Waveform Bars */}
                    <div className="flex h-7 items-center gap-[3px]" aria-hidden="true">
                      {[10, 18, 26, 14, 22, 16, 24, 12, 19].map((h, i) => (
                        <span
                          key={i}
                          className="w-[2.5px] rounded-full bg-white/75"
                          style={{ height: `${h}px` }}
                        />
                      ))}
                    </div>
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white/30 backdrop-blur-xs ring-1 ring-white/40 transition group-hover:scale-110 sm:size-10">
                      <Play className="size-4 translate-x-[-1px] fill-white text-white" />
                    </span>
                  </div>

                  <div className="relative z-10">
                    <div className="flex items-baseline justify-between gap-1">
                      <p className="font-display text-[13px] font-extrabold leading-tight sm:text-sm">
                        آخر محاضرة
                      </p>
                      <span className="hidden text-[10px] font-bold text-white/90 sm:inline">
                        {formatMinutesAr(studentOverview.continueTarget?.lesson.durationSec ?? 1440)}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-[10px] font-semibold text-white/90 sm:text-[11px]">
                      {studentOverview.continueTarget?.lesson.title ?? "ابدأ الدرس الأول"}
                    </p>
                  </div>
                </button>
              </div>
            </section>

            {/* Quick Super-Platform Hub Strip */}
            <section aria-label="أقسام الأكاديمية المتقدمة">
              <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
                {(
                  [
                    { id: "tracks", label: "المسارات", sub: `${superState.tracks.length} خطط`, icon: Route },
                    { id: "live", label: "البث المباشر", sub: `${superState.liveSessions.length} جلسات`, icon: Radio },
                    { id: "flashcards", label: "البطاقات الذكية", sub: `${superState.flashcards.length} بطاقة`, icon: Layers },
                    { id: "planner", label: "مؤقت التركيز", sub: `${superState.studyGoal.streakDays} أيام`, icon: Timer },
                    { id: "leaderboard", label: "لوحة الشرف", sub: "الأوسمة", icon: Trophy },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setView(item.id)}
                      className="flex min-w-[118px] shrink-0 items-center gap-2.5 rounded-2xl border border-[#E7DAC9] bg-[#FCF8F3] px-3.5 py-2.5 text-right shadow-xs transition hover:border-[#B86A3D] active:scale-95 dark:border-[#34251C] dark:bg-[#211813]"
                    >
                      <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-[#B86A3D]/14 text-[#9E522B] dark:text-[#E5B885]">
                        <Icon className="size-4" />
                      </span>
                      <div className="min-w-0 leading-tight">
                        <p className="truncate text-[11.5px] font-extrabold">{item.label}</p>
                        <p className="text-[10px] text-muted-foreground tabular-nums">{item.sub}</p>
                      </div>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    const completedCourse = courses.find(
                      (c) => computeCourseStats(c, progressMap[c.id]).percent >= 100,
                    );
                    if (!completedCourse) {
                      toast.info("أكمل أحد الكورسات بنسبة 100% أولاً لإصدار شهادتك.");
                      return;
                    }
                    const cert = issueCourseCertificate(courses, {
                      courseId: completedCourse.id,
                      courseTitle: completedCourse.title,
                      instructor: completedCourse.instructor,
                      studentName: displayName,
                      quizPercent: superState.quizAttempts.find(
                        (a) => a.courseId === completedCourse.id,
                      )?.percent,
                    });
                    if (cert) setPreviewCert(cert);
                  }}
                  className="flex min-w-[118px] shrink-0 items-center gap-2.5 rounded-2xl border border-[#E7DAC9] bg-[#FCF8F3] px-3.5 py-2.5 text-right shadow-xs transition hover:border-[#B86A3D] active:scale-95 dark:border-[#34251C] dark:bg-[#211813]"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300">
                    <Award className="size-4" />
                  </span>
                  <div className="min-w-0 leading-tight">
                    <p className="truncate text-[11.5px] font-extrabold">شهاداتي</p>
                    <p className="text-[10px] text-muted-foreground tabular-nums">معاينة فورية</p>
                  </div>
                </button>
              </div>
            </section>

            {/* Section: دروس الأستاذ ... (Stacked warm cream rows matching reference!) */}
            {featuredInstructorCourse && (
              <section>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h2 className="truncate font-display text-lg font-extrabold">
                    دروس {featuredInstructorCourse.instructor}
                  </h2>
                  <button
                    type="button"
                    onClick={() => navigate(`/courses/${featuredInstructorCourse.id}`)}
                    className="shrink-0 text-xs font-semibold text-[#7A6353] transition hover:text-[#231914] dark:text-[#C8B19B]"
                  >
                    عرض الكل
                  </button>
                </div>

                <div className="space-y-2.5">
                  {featuredInstructorLessons.map(({ course, lesson, idx, key }) => {
                    const isFav = savedMeta.favorites.includes(key);
                    return (
                      <article
                        key={key}
                        onClick={() => navigate(`/courses/${course.id}`)}
                        className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-[#E9DCCB] bg-[#FCF8F3] px-3.5 py-3 shadow-[0_6px_18px_-14px_rgba(35,25,20,0.28)] transition hover:border-[#C9A98A] dark:border-[#34251C] dark:bg-[#211813] sm:px-4"
                      >
                        {/* Right: Avatar + Instructor + Lesson Title */}
                        <div className="flex min-w-0 items-center gap-3">
                          <div
                            className={cn(
                              "grid size-12 shrink-0 place-items-center rounded-full bg-gradient-to-br text-xs font-extrabold ring-2 ring-[#EFE4D6] dark:ring-[#3A2B22]",
                              INSTRUCTOR_AVATAR_GRADIENTS[idx % INSTRUCTOR_AVATAR_GRADIENTS.length],
                            )}
                          >
                            {getInitials(course.instructor)}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-extrabold text-[#231914] dark:text-[#FAF4EC]">
                              {course.instructor}
                            </p>
                            <p className="mt-0.5 line-clamp-1 text-xs font-medium text-[#6B5445] dark:text-[#C8B19B]">
                              الدرس {lesson.order}: {lesson.title}
                            </p>
                          </div>
                        </div>

                        {/* Left: Dark "ادرس" pill + Duration below */}
                        <div className="flex shrink-0 flex-col items-center gap-1">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleSavedKey("favorites", key, lesson.title);
                              }}
                              aria-label="إضافة للمفضلة"
                              className="grid size-8 place-items-center rounded-full text-[#9E8774] transition hover:bg-rose-500/10 hover:text-rose-500"
                            >
                              <Heart
                                className={cn("size-3.5", isFav && "fill-rose-500 text-rose-500")}
                              />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/courses/${course.id}`);
                              }}
                              className="inline-flex h-8 items-center justify-center rounded-full bg-[#231914] px-4 text-[11.5px] font-extrabold text-[#FAF4EC] transition hover:bg-[#3A291F] active:scale-95 dark:bg-[#B86A3D] dark:text-white"
                            >
                              ادرس
                            </button>
                          </div>
                          <span className="text-[10px] font-semibold text-[#846C5A] tabular-nums dark:text-[#B9A28D]">
                            {formatMinutesAr(lesson.durationSec)}
                          </span>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        )}

        {/* ============================================================
         * VIEW 2: خاصتي (Watch Later & Favorites Collections)
         * ============================================================ */}
        {view === "private" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl font-extrabold">مكتبتي الخاصة</h2>
              <div className="no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-[#E2D4C3] bg-white p-1 dark:border-[#3A2B22] dark:bg-[#231914]">
                {(
                  [
                    { id: "watchLater", label: `لاحقاً (${savedWatchLaterItems.length})`, icon: Bookmark, bg: "bg-[#4B9088] text-white" },
                    { id: "favorites", label: `المفضلة (${savedFavoriteItems.length})`, icon: Heart, bg: "bg-[#DC6B61] text-white" },
                    { id: "playlists", label: `قوائمي (${superState.playlists.length})`, icon: ListMusic, bg: "bg-[#231914] text-[#FAF4EC] dark:bg-[#B86A3D]" },
                    { id: "certificates", label: `الشهادات (${superState.certificates.length})`, icon: Award, bg: "bg-amber-600 text-white" },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setPrivateFilter(item.id)}
                      className={cn(
                        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11.5px] font-extrabold transition whitespace-nowrap",
                        privateFilter === item.id
                          ? item.bg
                          : "text-[#6D5546] dark:text-[#C5AE98]",
                      )}
                    >
                      <Icon className="size-3.5" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {privateFilter === "playlists" ? (
              <div className="space-y-3">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newPlaylistName.trim()) return;
                    createStudyPlaylist(courses, newPlaylistName);
                    setNewPlaylistName("");
                    toast.success("تم إنشاء قائمة التشغيل");
                  }}
                  className="flex gap-2"
                >
                  <input
                    value={newPlaylistName}
                    onChange={(e) => setNewPlaylistName(e.target.value)}
                    placeholder="اسم قائمة مذاكرة جديدة (مثال: مراجعة الامتحان)..."
                    className="h-11 flex-1 rounded-2xl border border-[#E2D4C3] bg-white px-4 text-xs outline-none focus:border-[#B86A3D] dark:border-[#3A2B22] dark:bg-[#231914]"
                  />
                  <button
                    type="submit"
                    className="inline-flex h-11 items-center gap-1 rounded-2xl bg-[#231914] px-4 text-xs font-extrabold text-[#FAF4EC] dark:bg-[#B86A3D]"
                  >
                    <Plus className="size-4" />
                    <span>إنشاء</span>
                  </button>
                </form>
                {superState.playlists.map((pl) => (
                  <article
                    key={pl.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[#E9DCCB] bg-[#FCF8F3] p-4 dark:border-[#34251C] dark:bg-[#211813]"
                  >
                    <div>
                      <p className="text-sm font-extrabold">{pl.name}</p>
                      <p className="text-[11px] text-muted-foreground tabular-nums">
                        {pl.lessonKeys.length} دروس محفوظة
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {pl.lessonKeys[0] && (() => {
                        const safeCid = sanitizeId(pl.lessonKeys[0].split("::")[0]);
                        if (!safeCid) return null;
                        return (
                          <button
                            type="button"
                            onClick={() => navigate(`/courses/${encodeURIComponent(safeCid)}`)}
                            className="h-9 rounded-full bg-[#231914] px-4 text-xs font-extrabold text-[#FAF4EC] dark:bg-[#B86A3D]"
                          >
                            فتح
                          </button>
                        );
                      })()}
                      <button
                        type="button"
                        onClick={() => {
                          deleteStudyPlaylist(courses, pl.id);
                          toast.info("تم حذف القائمة");
                        }}
                        aria-label="حذف القائمة"
                        className="grid size-9 place-items-center rounded-full bg-muted text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            ) : privateFilter === "certificates" ? (
              <div className="space-y-3">
                {superState.certificates.length === 0 ? (
                  <div className="rounded-3xl border border-dashed border-[#DFCEBA] bg-white p-8 text-center dark:border-[#3A2B22] dark:bg-[#231914]">
                    <Award className="mx-auto size-10 text-amber-600" />
                    <p className="mt-3 text-sm font-extrabold">لا توجد شهادات مُصدرة بعد</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      يمكنك معاينة شهادة إتمام تجريبية فوراً أو إصدارها من داخل أي كورس.
                    </p>
                    {(() => {
                      const completedCourse = courses.find(
                        (c) => computeCourseStats(c, progressMap[c.id]).percent >= 100,
                      );
                      if (!completedCourse) return null;
                      return (
                        <button
                          type="button"
                          onClick={() => {
                            const cert = issueCourseCertificate(courses, {
                              courseId: completedCourse.id,
                              courseTitle: completedCourse.title,
                              instructor: completedCourse.instructor,
                              studentName: displayName,
                              quizPercent: superState.quizAttempts.find(
                                (a) => a.courseId === completedCourse.id,
                              )?.percent,
                            });
                            if (cert) setPreviewCert(cert);
                          }}
                          className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-2xl bg-[#231914] px-5 text-xs font-extrabold text-[#FAF4EC] dark:bg-[#B86A3D]"
                        >
                          <Award className="size-4" />
                          <span>إصدار الشهادة</span>
                        </button>
                      );
                    })()}
                  </div>
                ) : (
                  superState.certificates.map((cert) => (
                    <article
                      key={cert.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-amber-500/35 bg-[#FCF8F3] p-4 dark:bg-[#211813]"
                    >
                      <div>
                        <p className="text-sm font-extrabold">{cert.courseTitle}</p>
                        <p className="text-[11px] text-muted-foreground font-mono" dir="ltr">
                          {cert.serial}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPreviewCert(cert)}
                        className="h-9 rounded-full bg-amber-600 px-4 text-xs font-extrabold text-white"
                      >
                        عرض الشهادة
                      </button>
                    </article>
                  ))
                )}
              </div>
            ) : (() => {
              const items =
                privateFilter === "watchLater" ? savedWatchLaterItems : savedFavoriteItems;
              if (items.length === 0) {
                return (
                  <div className="rounded-3xl border border-dashed border-[#DFCEBA] bg-white p-10 text-center dark:border-[#3A2B22] dark:bg-[#231914]">
                    {privateFilter === "watchLater" ? (
                      <BookmarkCheck className="mx-auto size-10 text-[#4B9088]" />
                    ) : (
                      <Heart className="mx-auto size-10 text-[#DC6B61]" />
                    )}
                    <p className="mt-3 text-sm font-extrabold">القائمة فارغة حالياً</p>
                    <p className="mt-1 text-xs text-[#7D6655] dark:text-[#C2AB94]">
                      اضغط على أيقونة القلب أو الحفظ بجانب أي درس لتجده هنا بسهولة.
                    </p>
                  </div>
                );
              }
              return (
                <div className="space-y-2.5">
                  {items.map(({ course, lesson, idx, key }) => (
                    <article
                      key={key}
                      onClick={() => navigate(`/courses/${course.id}`)}
                      className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-[#E9DCCB] bg-[#FCF8F3] p-3.5 shadow-xs transition hover:border-[#C9A98A] dark:border-[#34251C] dark:bg-[#211813]"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className={cn(
                            "grid size-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-xs font-extrabold",
                            INSTRUCTOR_AVATAR_GRADIENTS[idx % INSTRUCTOR_AVATAR_GRADIENTS.length],
                          )}
                        >
                          {getInitials(course.instructor)}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-extrabold">{lesson.title}</p>
                          <p className="mt-0.5 truncate text-[11px] font-medium text-[#7A6353] dark:text-[#C2AB94]">
                            {course.title} · {course.instructor} · {formatMinutesAr(lesson.durationSec)}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleSavedKey(privateFilter, key, lesson.title);
                          }}
                          aria-label="إزالة"
                          className="grid size-9 place-items-center rounded-full bg-muted text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/courses/${course.id}`);
                          }}
                          className="inline-flex h-9 items-center rounded-full bg-[#231914] px-4 text-xs font-extrabold text-[#FAF4EC] dark:bg-[#B86A3D]"
                        >
                          ادرس
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              );
            })()}
          </div>
        )}

        {/* ============================================================
         * VIEW 3: استكشف (Discover Full Catalog)
         * ============================================================ */}
        {view === "discover" && (
          <div className="space-y-5">
            {/* Search Input */}
            <div className="flex h-11 items-center gap-2.5 rounded-2xl border border-[#E3D5C3] bg-white px-3.5 shadow-xs dark:border-[#3A2B22] dark:bg-[#231914]">
              <Search className="size-4 shrink-0 text-[#8F7765]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث باسم الكورس أو الأستاذ أو المهارة..."
                className="h-full flex-1 bg-transparent text-sm outline-none placeholder:text-[#9A8472]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="grid size-7 place-items-center rounded-full hover:bg-muted"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            {/* Category Pills + Sort Selector */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="no-scrollbar flex max-w-full flex-1 items-center gap-2 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setCategoryFilter("all")}
                  className={cn(
                    "shrink-0 rounded-full px-4 py-2 text-xs font-extrabold transition",
                    categoryFilter === "all"
                      ? "bg-[#231914] text-[#FAF4EC] dark:bg-[#B86A3D]"
                      : "border border-[#E3D5C3] bg-white text-[#5E4637] dark:border-[#3A2B22] dark:bg-[#231914] dark:text-[#DECBB7]",
                  )}
                >
                  الكل
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={cn(
                      "shrink-0 rounded-full px-4 py-2 text-xs font-extrabold transition whitespace-nowrap",
                      categoryFilter === cat
                        ? "bg-[#231914] text-[#FAF4EC] dark:bg-[#B86A3D]"
                        : "border border-[#E3D5C3] bg-white text-[#5E4637] dark:border-[#3A2B22] dark:bg-[#231914] dark:text-[#DECBB7]",
                    )}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <select
                value={discoverSort}
                onChange={(e) => setDiscoverSort(e.target.value as "rating" | "enrolled" | "lessons")}
                className="h-9 shrink-0 rounded-xl border border-[#E3D5C3] bg-white px-3 text-xs font-bold outline-none dark:border-[#3A2B22] dark:bg-[#231914]"
              >
                <option value="rating">الأعلى تقييماً</option>
                <option value="enrolled">الأكثر تسجيلاً</option>
                <option value="lessons">الأكثر دروساً</option>
              </select>
            </div>

            {/* Curated Courses Grid */}
            <div className="grid gap-4 sm:grid-cols-2">
              {filteredDiscover.map(({ course, stats }) => (
                <article
                  key={course.id}
                  onClick={() => navigate(`/courses/${course.id}`)}
                  className="group flex cursor-pointer flex-col overflow-hidden rounded-3xl border border-[#E7DAC9] bg-[#FCF8F3] shadow-xs transition hover:-translate-y-0.5 hover:shadow-lg dark:border-[#35261D] dark:bg-[#211813]"
                >
                  <div className="relative aspect-[16/9] w-full overflow-hidden">
                    {renderCourseArtwork(course, "light")}
                    <span className="absolute right-3 top-3 rounded-full bg-[#231914]/85 px-2.5 py-1 text-[10px] font-extrabold text-[#F5CCA6] backdrop-blur-xs">
                      {course.levelBadge}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <p className="text-[11px] font-bold text-[#9E522B] dark:text-[#E5B885]">
                        {course.category}
                      </p>
                      <h3 className="mt-1 font-display text-base font-extrabold leading-snug">
                        {course.title}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs text-[#6B5445] dark:text-[#C5AE98]">
                        {course.subtitle || course.description}
                      </p>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-[#ECE1D3] pt-3 text-xs dark:border-[#33241C]">
                      <span className="truncate font-semibold text-[#5E4637] dark:text-[#DCC8B3]">
                        {course.instructor} · {stats.totalLessons} دروس
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 font-extrabold text-[#9E522B] dark:text-[#E5B885]">
                        <Star className="size-3.5 fill-amber-400 text-amber-400" />
                        <span className="tabular-nums">{course.rating.toFixed(1)}</span>
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* ============================================================
         * NEW SUPER-PLATFORM VIEWS
         * ============================================================ */}
        {view === "tracks" && (
          <CourseTracksPanel courses={courses} progressMap={progressMap} />
        )}
        {view === "live" && <CourseLiveSessionsPanel courses={courses} />}
        {view === "flashcards" && <CourseFlashcardsHubPanel courses={courses} />}
        {view === "planner" && <CourseFocusPlannerPanel courses={courses} />}
        {view === "leaderboard" && (
          <CourseLeaderboardPanel
            courses={courses}
            studentName={displayName}
            totalCompletedLessons={studentOverview.completedLessons}
          />
        )}

        {/* ============================================================
         * VIEW 4: صفحة الطالب (Student Progress Profile)
         * ============================================================ */}
        {view === "profile" && (
          <div className="space-y-5">
            <section className="flex flex-col items-center justify-between gap-5 rounded-[28px] border border-[#E7DAC9] bg-[#FCF8F3] p-5 shadow-xs dark:border-[#35261D] dark:bg-[#211813] sm:flex-row sm:p-6">
              <div className="flex flex-col gap-3 text-center sm:flex-1 sm:text-right">
                <span className="text-[11px] font-bold text-[#9E522B] dark:text-[#E5B885]">
                  ملخّص تقدّمك في الكورسات
                </span>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <p className="font-display text-xl font-extrabold tabular-nums">
                      {studentOverview.completedLessons}
                    </p>
                    <p className="text-[10.5px] text-[#7D6655] dark:text-[#C5AE98]">درس مكتمل</p>
                  </div>
                  <div>
                    <p className="font-display text-xl font-extrabold tabular-nums">
                      {formatWatchHours(studentOverview.totalWatchedSec)}
                    </p>
                    <p className="text-[10.5px] text-[#7D6655] dark:text-[#C5AE98]">وقت المشاهدة</p>
                  </div>
                  <div>
                    <p className="font-display text-xl font-extrabold tabular-nums">
                      {studentOverview.activeCourses}
                    </p>
                    <p className="text-[10.5px] text-[#7D6655] dark:text-[#C5AE98]">دورات حالية</p>
                  </div>
                </div>
              </div>
              <CourseCircularRing
                percent={studentOverview.overallPercent}
                size={126}
                strokeWidth={10}
                sublabel="الإنجاز الكلي"
              />
            </section>

            <section className="space-y-2.5">
              <h3 className="font-display text-base font-extrabold">كورساتي الحالية</h3>
              {enriched.map(({ course, stats }) => (
                <article
                  key={course.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[#E7DAC9] bg-[#FCF8F3] p-3.5 dark:border-[#35261D] dark:bg-[#211813]"
                >
                  <div
                    onClick={() => navigate(`/courses/${course.id}`)}
                    className="min-w-0 flex-1 cursor-pointer"
                  >
                    <p className="truncate text-sm font-extrabold">{course.title}</p>
                    <p className="mt-0.5 text-[11px] text-[#7A6353] dark:text-[#C5AE98] tabular-nums">
                      {course.instructor} · {stats.percent}% مكتمل
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setMessagesDrawer({
                        open: true,
                        role: "student",
                        courseId: course.id,
                      })
                    }
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-[#DFCEBA] bg-white px-3.5 text-[11px] font-extrabold text-[#231914] transition hover:border-[#B86A3D] dark:border-[#3F2E24] dark:bg-[#2A1E18] dark:text-[#FAF4EC]"
                  >
                    <MessageSquare className="size-3.5 text-[#B86A3D]" />
                    <span>مراسلة الأستاذ</span>
                  </button>
                </article>
              ))}
            </section>
          </div>
        )}

        {/* ============================================================
         * VIEW 5: لوحة الأستاذ (Dark-Espresso Teacher Studio)
         * ============================================================ */}
        {view === "instructor" && (
          <div className="space-y-5">
            <section className="rounded-[28px] border border-[#3E2B21] bg-[#231914] p-5 text-[#FAF4EC] shadow-[0_22px_50px_-28px_rgba(35,25,20,0.7)] sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="grid size-13 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#B86A3D] to-[#7C3E1C] text-sm font-extrabold text-white ring-2 ring-[#E5B885]/50">
                    {getInitials(displayName)}
                  </div>
                  <div>
                    <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-extrabold text-[#E5B885]">
                      استوديو المعلم
                    </span>
                    <h2 className="mt-1 font-display text-lg font-extrabold">{displayName}</h2>
                    <p className="text-[11px] text-[#E8D8C6]/75 tabular-nums">
                      ⭐ {instructorOverview.avgRating} ({formatCompactCount(instructorOverview.totalRatings)} تقييم) · {formatCompactCount(instructorOverview.totalStudents)} طالب
                    </p>
                  </div>
                </div>
                <div className="text-left">
                  <p className="text-[10.5px] text-[#E8D8C6]/70">النمو هذا الشهر</p>
                  <p className="font-mono text-base font-extrabold text-[#E5B885] tabular-nums">
                    +{instructorOverview.growthPct}%
                  </p>
                </div>
              </div>

              <div className="mt-4">
                <InstructorGrowthChart points={instructorOverview.trendPoints} />
              </div>
            </section>

            {/* 3 Quick Action Tiles */}
            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() =>
                  setMessagesDrawer({ open: true, role: "instructor", courseId: null })
                }
                className="relative flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-[#E7DAC9] bg-white py-4 text-xs font-extrabold transition hover:border-[#B86A3D] active:scale-[0.98] dark:border-[#3A2B22] dark:bg-[#231914]"
              >
                {instructorOverview.unreadMessages > 0 && (
                  <span className="absolute right-3 top-3 size-2 rounded-full bg-[#B86A3D]" />
                )}
                <MessageSquare className="size-5 text-[#B86A3D]" />
                <span>الرسائل</span>
              </button>

              <button
                type="button"
                onClick={() => setUploadLessonOpen(true)}
                className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-[#E7DAC9] bg-white py-4 text-xs font-extrabold transition hover:border-[#B86A3D] active:scale-[0.98] dark:border-[#3A2B22] dark:bg-[#231914]"
              >
                <Video className="size-5 text-[#B86A3D]" />
                <span>رفع فيديو</span>
              </button>

              <button
                type="button"
                onClick={() => setEditingCourse(null)}
                className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-[#E7DAC9] bg-white py-4 text-xs font-extrabold transition hover:border-[#B86A3D] active:scale-[0.98] dark:border-[#3A2B22] dark:bg-[#231914]"
              >
                <FilePlus2 className="size-5 text-[#B86A3D]" />
                <span>كورس جديد</span>
              </button>
            </div>

            {/* Current Courses Managed */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-extrabold">كورساتي الحالية</h3>
                <button
                  type="button"
                  onClick={() => setConfirmResetDemo(true)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#7A6353] hover:text-[#231914] dark:text-[#C5AE98]"
                >
                  <RotateCcw className="size-3" />
                  <span>استعادة النماذج</span>
                </button>
              </div>

              {enriched.map(({ course, stats }) => (
                <article
                  key={course.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[#E7DAC9] bg-[#FCF8F3] p-3.5 dark:border-[#35261D] dark:bg-[#211813]"
                >
                  <CourseCircularRing percent={stats.percent} size={46} strokeWidth={5} compact />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-extrabold">{course.title}</p>
                    <p className="mt-0.5 text-[11px] text-[#7A6353] dark:text-[#C5AE98] tabular-nums">
                      {stats.totalLessons} درس · {formatCompactCount(course.enrolledCount)} طالب ·{" "}
                      {formatCourseTotalDuration(stats.totalDurationSec)}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] font-bold">
                      <button
                        type="button"
                        onClick={() => setEditingCourse(course)}
                        className="inline-flex items-center gap-1 text-[#9E522B] hover:underline dark:text-[#E5B885]"
                      >
                        <Edit3 className="size-3" />
                        <span>تعديل الكورس</span>
                      </button>
                      <span className="opacity-30">|</span>
                      <button
                        type="button"
                        onClick={() => navigate(`/courses/${course.id}`)}
                        className="inline-flex items-center gap-1 text-[#5E4637] hover:underline dark:text-[#DFCEBA]"
                      >
                        <span>إدارة الحلقات</span>
                      </button>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(course.id)}
                    aria-label="حذف الكورس"
                    className="grid size-9 shrink-0 place-items-center rounded-xl text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </article>
              ))}
            </section>

            {/* Pro Instructor Analytics, Assignment Grader, Coupons & Quiz Builder */}
            <CourseInstructorProPanel courses={courses} />
          </div>
        )}
      </main>

      {/* ============================================================
       * SLIDE-OUT HAMBURGER MENU DRAWER
       * ============================================================ */}
      {menuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          dir="rtl"
          onClick={() => setMenuOpen(false)}
          className="fixed inset-0 z-50 flex justify-start bg-black/55 backdrop-blur-xs"
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-72 max-w-[82vw] flex-col justify-between bg-[#FAF6F0] p-5 text-[#231914] shadow-2xl dark:bg-[#1B130F] dark:text-[#FAF4EC]"
          >
            <div>
              <div className="mb-5 flex items-center justify-between">
                <p className="font-display text-lg font-extrabold">منصة الكورسات</p>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  className="grid size-9 place-items-center rounded-full bg-[#EFE6DA] dark:bg-[#2F221A]"
                >
                  <X className="size-4" />
                </button>
              </div>
              <nav className="space-y-1">
                {(
                  [
                    { id: "my_courses", label: "كورساتي", icon: GraduationCap },
                    { id: "tracks", label: "المسارات التعليمية", icon: Route },
                    { id: "live", label: "البثوث المباشرة", icon: Radio },
                    { id: "flashcards", label: "البطاقات الذكية", icon: Layers },
                    { id: "planner", label: "المؤقت وخطة الدراسة", icon: Timer },
                    { id: "leaderboard", label: "لوحة الشرف والأوسمة", icon: Trophy },
                    { id: "private", label: "خاصتي (القوائم والشهادات)", icon: Bookmark },
                    { id: "discover", label: "استكشف الدورات", icon: Compass },
                    { id: "profile", label: "صفحة الطالب", icon: UserRound },
                    { id: "instructor", label: "لوحة الأستاذ", icon: LayoutDashboard },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = view === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setView(item.id);
                        setMenuOpen(false);
                      }}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-right text-sm font-extrabold transition",
                        active
                          ? "bg-[#231914] text-[#FAF4EC] dark:bg-[#B86A3D]"
                          : "hover:bg-[#EFE5D8] dark:hover:bg-[#281D17]",
                      )}
                    >
                      <Icon className="size-4.5" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setMessagesDrawer({ open: true, role: "student", courseId: null });
                  }}
                  className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-right text-sm font-extrabold transition hover:bg-[#EFE5D8] dark:hover:bg-[#281D17]"
                >
                  <MessageSquare className="size-4.5 text-[#B86A3D]" />
                  <span>المحادثات</span>
                </button>
              </nav>
            </div>

            <Link
              to="/"
              className="flex items-center justify-center gap-2 rounded-2xl border border-[#DFCEBA] bg-white py-3 text-xs font-extrabold text-[#231914] transition hover:bg-[#F3ECE2] dark:border-[#3A2B22] dark:bg-[#241A15] dark:text-[#FAF4EC]"
            >
              <ArrowRight className="size-4" />
              <span>العودة للرئيسية</span>
            </Link>
          </aside>
        </div>
      )}

      {/* Messages Drawer */}
      {messagesDrawer.open && (
        <CourseMessagesDrawer
          role={messagesDrawer.role}
          courses={courses}
          messagesMap={messagesMap}
          initialCourseId={messagesDrawer.courseId}
          studentName={displayName}
          onClose={() => setMessagesDrawer({ open: false, role: "student", courseId: null })}
        />
      )}

      {/* Certificate Modal */}
      {previewCert && (
        <CourseCertificateModal
          certificate={previewCert}
          onClose={() => setPreviewCert(null)}
        />
      )}

      {/* Create / Edit Course Modal */}
      {editingCourse !== undefined && (
        <CourseFormModal
          initialCourse={editingCourse}
          onClose={() => setEditingCourse(undefined)}
          onSave={(payload) => {
            upsertCourse(payload);
            toast.success(editingCourse ? "تم تحديث الكورس" : "تم إنشاء الكورس الجديد");
            setEditingCourse(undefined);
          }}
        />
      )}

      {/* Quick Upload Video Modal (adds lesson to first course) */}
      {uploadLessonOpen && courses[0] && (
        <LessonFormModal
          sections={courses[0].sections}
          defaultSectionId={courses[0].sections[0]?.id}
          onClose={() => setUploadLessonOpen(false)}
          onSave={(payload) => {
            upsertLessonInCourse(courses[0].id, payload);
            toast.success(`تمت إضافة الدرس إلى «${courses[0].title}»`);
            setUploadLessonOpen(false);
          }}
        />
      )}

      {/* Delete Confirmation */}
      {confirmDeleteId && (
        <div
          role="dialog"
          aria-modal="true"
          dir="rtl"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          onClick={() => setConfirmDeleteId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs rounded-3xl border border-border bg-card p-5 text-center shadow-2xl"
          >
            <h3 className="text-base font-extrabold">حذف الكورس؟</h3>
            <p className="mt-1.5 text-xs text-muted-foreground">
              سيُحذف الكورس ودروسه من التجربة المحلية.
            </p>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="h-10 flex-1 rounded-xl border border-border bg-background text-xs font-bold"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteCourse(confirmDeleteId);
                  setConfirmDeleteId(null);
                  toast.success("تم حذف الكورس");
                }}
                className="h-10 flex-1 rounded-xl bg-destructive text-xs font-bold text-destructive-foreground"
              >
                حذف
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Demo Catalog Confirmation */}
      {confirmResetDemo && (
        <div
          role="dialog"
          aria-modal="true"
          dir="rtl"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          onClick={() => setConfirmResetDemo(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs rounded-3xl border border-border bg-card p-5 text-center shadow-2xl"
          >
            <h3 className="text-base font-extrabold">استعادة الباقة النموذجية؟</h3>
            <p className="mt-1.5 text-xs text-muted-foreground">
              سيتم تحديث قائمة الكورسات المحلية بالنسخة النموذجية الكاملة.
            </p>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmResetDemo(false)}
                className="h-10 flex-1 rounded-xl border border-border bg-background text-xs font-bold"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={() => {
                  resetDemoCatalog();
                  setConfirmResetDemo(false);
                  toast.success("تمت استعادة الباقة النموذجية");
                }}
                className="h-10 flex-1 rounded-xl bg-[#231914] text-xs font-bold text-[#FAF4EC] dark:bg-[#B86A3D]"
              >
                استعادة
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
