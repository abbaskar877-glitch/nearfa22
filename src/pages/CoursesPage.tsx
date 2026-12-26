import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  Edit3,
  FilePlus2,
  GraduationCap,
  LayoutDashboard,
  MessageSquare,
  Play,
  Plus,
  RotateCcw,
  Search,
  Shield,
  Sparkles,
  Star,
  Trash2,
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
import { useAuth } from "../lib/auth";
import { useDevUserPreview } from "../lib/communityStories";
import {
  COURSE_CATEGORIES,
  appendMissingDemoCourses,
  buildDemoCourses,
  computeCourseStats,
  computeInstructorOverview,
  computeStudentOverview,
  deleteCourse,
  formatCompactCount,
  formatCourseTotalDuration,
  formatWatchHours,
  resetDemoCatalog,
  upsertCourse,
  upsertCourseSection,
  upsertLessonInCourse,
  useCoursesCatalog,
  type Course,
} from "../lib/coursesStore";
import { cn } from "../lib/utils";

type StudioTab = "discover" | "profile" | "instructor";

function getInitials(name?: string | null): string {
  const clean = (name || "").trim();
  if (!clean) return "ن";
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2);
  return `${parts[0][0]}${parts[1][0]}`;
}

export function CoursesPage() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { isDev } = useDevUserPreview(user);
  const { courses, progressMap, messagesMap } = useCoursesCatalog();

  const [activeTab, setActiveTab] = useState<StudioTab>("discover");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [brokenCoverIds, setBrokenCoverIds] = useState<Record<string, boolean>>({});
  const [avatarBroken, setAvatarBroken] = useState(false);

  const [editingCourse, setEditingCourse] = useState<Course | null | undefined>(undefined);
  const [uploadLessonOpen, setUploadLessonOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmResetDemo, setConfirmResetDemo] = useState(false);
  const [messagesDrawer, setMessagesDrawer] = useState<{
    open: boolean;
    role: "student" | "instructor";
    courseId: string | null;
  }>({ open: false, role: "student", courseId: null });

  const displayName = profile?.name?.trim() || "مستخدم نيرفا";
  const avatarSrc = profile?.avatarSrc?.trim() || "";
  const missingDemoCount = useMemo(() => {
    const existingIds = new Set(courses.map((c) => c.id));
    return buildDemoCourses().filter((c) => !existingIds.has(c.id)).length;
  }, [courses]);

  const enriched = useMemo(() => {
    return courses.map((course) => {
      const progress = progressMap[course.id];
      const stats = computeCourseStats(course, progress);
      return { course, progress, stats };
    });
  }, [courses, progressMap]);

  const heroItem = useMemo(() => {
    if (enriched.length === 0) return null;
    return (
      enriched.find((item) => item.course.featured) ??
      enriched.find((item) => item.stats.status === "in_progress") ??
      enriched[0]
    );
  }, [enriched]);

  const studentOverview = useMemo(
    () => computeStudentOverview(courses, progressMap),
    [courses, progressMap],
  );

  const instructorOverview = useMemo(
    () => computeInstructorOverview(courses, progressMap, messagesMap),
    [courses, progressMap, messagesMap],
  );

  const categories = useMemo(() => {
    const set = new Set<string>(COURSE_CATEGORIES);
    for (const c of courses) {
      if (c.category) set.add(c.category);
    }
    return Array.from(set);
  }, [courses]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enriched.filter(({ course }) => {
      if (categoryFilter !== "all" && course.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        course.title.toLowerCase().includes(q) ||
        course.subtitle.toLowerCase().includes(q) ||
        course.instructor.toLowerCase().includes(q) ||
        course.category.toLowerCase().includes(q)
      );
    });
  }, [enriched, categoryFilter, searchQuery]);

  if (!isDev) {
    return (
      <main
        dir="rtl"
        className="mx-auto flex min-h-[75dvh] max-w-md flex-col items-center justify-center px-5 text-center text-foreground"
      >
        <div className="grid size-14 place-items-center rounded-2xl border border-border bg-card text-muted-foreground">
          <Shield className="size-7" />
        </div>
        <h1 className="mt-4 font-display text-lg font-extrabold">
          هذا القسم متاح للمطوّر فقط
        </h1>
        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
          منصة الكورسات قيد الاختبار الداخلي حالياً ولا تظهر لحسابات المتعلّمين.
        </p>
        <Link
          to="/"
          className="mt-5 inline-flex h-11 items-center justify-center rounded-xl bg-[#231914] px-5 text-xs font-extrabold text-[#FAF4EC] transition active:scale-95 dark:bg-[#B86A3D] dark:text-white"
        >
          العودة للرئيسية
        </Link>
      </main>
    );
  }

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

  const tabTitle =
    activeTab === "discover"
      ? "اكتشف"
      : activeTab === "profile"
        ? "صفحة الطالب"
        : "لوحة الأستاذ";

  return (
    <main
      dir="rtl"
      className="mx-auto min-h-screen w-full max-w-5xl overflow-x-clip px-4 pb-28 pt-4 text-foreground sm:px-6 sm:pt-6"
    >
      {/* Calm Minimal Top Bar */}
      <header className="flex flex-col gap-4 pb-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              to="/"
              aria-label="العودة للرئيسية"
              className="grid size-10 shrink-0 place-items-center rounded-2xl border border-border bg-card text-foreground transition hover:bg-muted active:scale-95"
            >
              <ArrowRight className="size-4.5" />
            </Link>
            <div className="flex min-w-0 items-baseline gap-2.5">
              <h1 className="truncate font-display text-2xl font-extrabold tracking-tight sm:text-[28px]">
                {tabTitle}
              </h1>
              <span className="shrink-0 text-[11px] font-bold text-[#9E522B] dark:text-[#E5B885] whitespace-nowrap">
                للمطوّر فقط
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {activeTab === "discover" && (
              <button
                type="button"
                onClick={() => {
                  setSearchOpen((v) => !v);
                  if (searchOpen) setSearchQuery("");
                }}
                aria-label="البحث في الكورسات"
                className={cn(
                  "grid size-10 place-items-center rounded-2xl border transition active:scale-95",
                  searchOpen
                    ? "border-[#231914] bg-[#231914] text-[#FAF4EC] dark:border-[#E5B885] dark:bg-[#E5B885] dark:text-[#231914]"
                    : "border-border bg-card text-foreground hover:bg-muted",
                )}
              >
                {searchOpen ? <X className="size-4" /> : <Search className="size-4" />}
              </button>
            )}

            <button
              type="button"
              onClick={() => setActiveTab("profile")}
              aria-label="صفحة الطالب"
              className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-full border border-[#B86A3D]/40 bg-[#231914] text-xs font-extrabold text-[#E5B885] transition active:scale-95"
            >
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
            </button>
          </div>
        </div>

        {/* Clean 3-Mode Studio Switcher */}
        <nav
          role="tablist"
          aria-label="أقسام منصة الكورسات"
          className="grid grid-cols-3 gap-1 rounded-2xl border border-border bg-muted/65 p-1"
        >
          {(
            [
              { id: "discover", label: "اكتشف", icon: Compass },
              { id: "profile", label: "صفحتي", icon: UserRound },
              { id: "instructor", label: "لوحة الأستاذ", icon: LayoutDashboard },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const showUnread =
              item.id === "instructor" && instructorOverview.unreadMessages > 0;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(item.id)}
                className={cn(
                  "inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-extrabold transition whitespace-nowrap",
                  active
                    ? "bg-[#231914] text-[#FAF4EC] shadow-xs dark:bg-[#B86A3D] dark:text-white"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="size-3.5 shrink-0" />
                <span>{item.label}</span>
                {showUnread && (
                  <span
                    className={cn(
                      "grid min-w-[18px] place-items-center rounded-full px-1 font-mono text-[10px] font-bold tabular-nums",
                      active ? "bg-[#E5B885] text-[#231914]" : "bg-[#B86A3D] text-white",
                    )}
                  >
                    {instructorOverview.unreadMessages}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Expandable Search Input on Discover */}
        {activeTab === "discover" && searchOpen && (
          <div className="flex h-11 items-center gap-2.5 rounded-2xl border border-border bg-card px-3.5 shadow-xs">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث باسم الكورس أو الأستاذ أو التصنيف..."
              className="h-full flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="مسح البحث"
                className="grid size-7 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
        )}
      </header>

      {/* ============================================================
       * TAB 1: اكتشف (Editorial Discover Hub)
       * ============================================================ */}
      {activeTab === "discover" && (
        <div className="space-y-6">
          {/* Dark-Espresso Featured Course Hero */}
          {heroItem ? (
            <section
              aria-label="الكورس المميز"
              className="relative overflow-hidden rounded-[28px] border border-[#3E2B21] bg-[#231914] text-[#FAF4EC] shadow-[0_22px_50px_-28px_rgba(35,25,20,0.65)]"
            >
              {/* Atmospheric Original Artwork on Side */}
              <div className="pointer-events-none absolute inset-y-0 left-0 w-full opacity-55 sm:w-[58%] sm:opacity-90">
                {renderCourseArtwork(heroItem.course, "dark")}
                <div className="absolute inset-0 bg-gradient-to-l from-[#231914] via-[#231914]/82 to-[#231914]/20" />
              </div>

              <div className="relative z-10 flex flex-col justify-between p-5 sm:min-h-[248px] sm:p-7">
                <div className="max-w-lg">
                  <p className="text-[11.5px] font-semibold text-[#E5B885]">
                    المسار المختار هذا الأسبوع
                    <span className="mx-1.5 opacity-55" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-[#E8D8C6]/85">{heroItem.course.levelBadge}</span>
                  </p>
                  <h2 className="mt-2 font-display text-2xl font-extrabold leading-tight tracking-tight text-[#FAF4EC] sm:text-3xl">
                    {heroItem.course.title}
                  </h2>
                  <p className="mt-1.5 text-xs font-medium text-[#E8D8C6]/80 sm:text-[13px]">
                    {heroItem.course.instructor}
                    <span className="mx-1.5 opacity-50" aria-hidden="true">
                      ·
                    </span>
                    <span className="tabular-nums">{heroItem.stats.totalLessons} دروس</span>
                    <span className="mx-1.5 opacity-50" aria-hidden="true">
                      ·
                    </span>
                    <span className="tabular-nums">
                      {formatCourseTotalDuration(heroItem.stats.totalDurationSec)}
                    </span>
                  </p>
                </div>

                <div className="mt-6 flex flex-col gap-4 sm:mt-8 sm:flex-row sm:items-end sm:justify-between">
                  <div className="w-full max-w-xs">
                    <div className="mb-1.5 flex items-center justify-between text-[11.5px] font-semibold">
                      <span className="text-[#E8D8C6]/85">
                        {heroItem.stats.percent > 0
                          ? `أكملت ${heroItem.stats.percent}% من المسار`
                          : "جاهز للبدء من الدرس الأول"}
                      </span>
                      <span dir="ltr" className="font-mono text-[#E5B885] tabular-nums">
                        {heroItem.stats.completedLessons}/{heroItem.stats.totalLessons}
                      </span>
                    </div>
                    <div className="h-[5px] w-full overflow-hidden rounded-full bg-white/15">
                      <div
                        className="h-full rounded-full bg-[#C97C4B] transition-all duration-500"
                        style={{
                          width: `${heroItem.stats.percent > 0 ? heroItem.stats.percent : 8}%`,
                        }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate(`/courses/${heroItem.course.id}`)}
                    className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-2xl bg-[#B86A3D] px-6 text-xs font-extrabold text-white shadow-md transition hover:bg-[#C97C4B] active:scale-[0.98] whitespace-nowrap"
                  >
                    <Play className="size-3.5 fill-current" />
                    <span>
                      {heroItem.stats.status === "completed"
                        ? "مراجعة المسار"
                        : heroItem.stats.status === "in_progress"
                          ? "تابع التعلم"
                          : "ابدأ المسار"}
                    </span>
                  </button>
                </div>
              </div>
            </section>
          ) : (
            <section className="rounded-3xl border border-dashed border-border bg-card px-5 py-12 text-center">
              <GraduationCap className="mx-auto size-10 text-muted-foreground/55" />
              <h2 className="mt-3 font-display text-lg font-extrabold">
                لا توجد كورسات بعد
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                أنشئ أول كورس لك أو أضف الباقة النموذجية لاختبار التجربة كاملة.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditingCourse(null)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#231914] px-5 text-xs font-extrabold text-[#FAF4EC] dark:bg-[#B86A3D] dark:text-white"
                >
                  <Plus className="size-4" />
                  <span>كورس جديد</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetDemoCatalog();
                    toast.success("تمت إضافة الباقة النموذجية");
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border border-border bg-background px-4 text-xs font-bold text-foreground"
                >
                  <Sparkles className="size-3.5 text-[#B86A3D]" />
                  <span>تحميل باقة نموذجية</span>
                </button>
              </div>
            </section>
          )}

          {/* Interactive Category Filter Row */}
          {courses.length > 0 && (
            <section aria-label="التصنيفات" className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setCategoryFilter("all")}
                className={cn(
                  "min-h-[40px] shrink-0 rounded-full border px-4 text-xs font-extrabold transition whitespace-nowrap",
                  categoryFilter === "all"
                    ? "border-[#231914] bg-[#231914] text-[#FAF4EC] dark:border-[#E5B885] dark:bg-[#E5B885] dark:text-[#231914]"
                    : "border-border bg-card text-foreground/80 hover:border-[#B86A3D]/40 hover:text-foreground",
                )}
              >
                الكل
              </button>
              {categories.map((cat) => {
                const active = categoryFilter === cat;
                const shortLabel =
                  cat === "المحادثة والنطق"
                    ? "المحادثة"
                    : cat === "القواعد المتقدمة"
                      ? "القواعد"
                      : cat === "الاستماع والفهم"
                        ? "الاستماع"
                        : cat === "الإنجليزية للأعمال"
                          ? "الأعمال"
                          : cat === "التأهيل الأكاديمي"
                            ? "الأكاديمي"
                            : cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={cn(
                      "min-h-[40px] shrink-0 rounded-full border px-4 text-xs font-bold transition whitespace-nowrap",
                      active
                        ? "border-[#231914] bg-[#231914] text-[#FAF4EC] dark:border-[#E5B885] dark:bg-[#E5B885] dark:text-[#231914]"
                        : "border-border bg-card text-foreground/80 hover:border-[#B86A3D]/40 hover:text-foreground",
                    )}
                  >
                    {shortLabel}
                  </button>
                );
              })}
            </section>
          )}

          {/* Curated Courses Section */}
          {courses.length > 0 && (
            <section aria-label="دورات مختارة">
              <div className="mb-3.5 flex items-center justify-between gap-2">
                <div className="flex items-baseline gap-2">
                  <h2 className="font-display text-lg font-extrabold tracking-tight sm:text-xl">
                    دورات مختارة
                  </h2>
                  <span className="text-xs font-semibold text-muted-foreground tabular-nums">
                    ({filtered.length})
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  {missingDemoCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const added = appendMissingDemoCourses();
                        toast.success(`تمت إضافة ${added} دورات نموذجية دون المساس بكورساتك`);
                      }}
                      className="text-xs font-bold text-[#9E522B] hover:underline dark:text-[#E5B885] whitespace-nowrap"
                    >
                      + باقة نموذجية ({missingDemoCount})
                    </button>
                  )}
                  {(categoryFilter !== "all" || searchQuery) && (
                    <button
                      type="button"
                      onClick={() => {
                        setCategoryFilter("all");
                        setSearchQuery("");
                      }}
                      className="text-xs font-bold text-[#9E522B] hover:underline dark:text-[#E5B885] whitespace-nowrap"
                    >
                      عرض الكل
                    </button>
                  )}
                </div>
              </div>

              {filtered.length === 0 ? (
                <div className="rounded-3xl border border-border bg-card px-5 py-10 text-center">
                  <p className="text-sm font-bold text-foreground">
                    لا توجد دورات مطابقة لبحثك
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCategoryFilter("all");
                      setSearchQuery("");
                    }}
                    className="mt-3 inline-flex min-h-[40px] items-center rounded-xl border border-border bg-background px-4 text-xs font-bold"
                  >
                    إظهار جميع الدورات
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:gap-5">
                  {filtered.map(({ course, stats }) => (
                    <Link
                      key={course.id}
                      to={`/courses/${course.id}`}
                      className="group flex flex-col overflow-hidden rounded-[24px] border border-border bg-card transition duration-200 hover:-translate-y-0.5 hover:border-[#B86A3D]/50 hover:shadow-[0_14px_30px_-18px_rgba(35,25,20,0.3)]"
                    >
                      {/* Clean 16:9 Editorial Artwork */}
                      <div className="relative aspect-video w-full overflow-hidden bg-muted">
                        <div className="size-full transition-transform duration-500 group-hover:scale-[1.03]">
                          {renderCourseArtwork(course, "light")}
                        </div>
                        {stats.percent > 0 && (
                          <div className="absolute inset-x-0 bottom-0 h-[3px] bg-black/10">
                            <div
                              className="h-full bg-[#B86A3D] transition-all duration-300"
                              style={{ width: `${stats.percent}%` }}
                            />
                          </div>
                        )}
                      </div>

                      {/* Quiet Unboxed Metadata Body */}
                      <div className="flex flex-1 flex-col p-4 sm:p-5">
                        <h3 className="font-display text-base font-extrabold leading-snug text-foreground transition-colors group-hover:text-[#9E522B] dark:group-hover:text-[#E5B885]">
                          {course.title}
                        </h3>
                        <p className="mt-1 text-[11.5px] font-medium text-muted-foreground">
                          {course.instructor}
                          <span className="mx-1.5" aria-hidden="true">
                            ·
                          </span>
                          <span className="tabular-nums">{stats.totalLessons} درساً</span>
                          <span className="mx-1.5" aria-hidden="true">
                            ·
                          </span>
                          <span>{course.levelBadge}</span>
                        </p>

                        <div className="mt-auto flex items-center justify-between pt-3.5 text-[11.5px] font-bold">
                          <span className="inline-flex items-center gap-1 text-foreground tabular-nums">
                            <Star className="size-3.5 fill-[#C97C4B] text-[#C97C4B]" />
                            <span>{course.rating.toFixed(1)}</span>
                          </span>
                          <span className="text-muted-foreground tabular-nums">
                            {stats.percent > 0
                              ? `${stats.percent}% مكتمل`
                              : formatCourseTotalDuration(stats.totalDurationSec)}
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* ============================================================
       * TAB 2: صفحتي (Calm Student Profile & Resume Hub)
       * ============================================================ */}
      {activeTab === "profile" && (
        <div className="space-y-6">
          {/* Greeting Header */}
          <section className="flex items-center justify-between gap-4 rounded-[28px] border border-border bg-card p-5 sm:p-6">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#9E522B] dark:text-[#E5B885]">
                رحلتك التعليمية
              </p>
              <h2 className="mt-1 truncate font-display text-xl font-extrabold sm:text-2xl">
                أهلاً بك، {displayName}
              </h2>
              <p className="mt-1 text-xs font-medium text-muted-foreground">
                متعلّم نشط
                <span className="mx-1.5" aria-hidden="true">
                  ·
                </span>
                <span className="tabular-nums">
                  {studentOverview.activeCourses} دورات حالية
                </span>
              </p>
            </div>
            <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-full border-2 border-[#B86A3D]/35 bg-[#231914] font-display text-lg font-extrabold text-[#E5B885] sm:size-18">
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
            </div>
          </section>

          {/* Signature Circular Ring + 3 Stacked KPIs */}
          <section
            aria-label="إحصائيات التعلّم"
            className="grid grid-cols-1 items-center gap-6 rounded-[28px] border border-border bg-card p-5 sm:grid-cols-12 sm:p-6"
          >
            <div className="flex justify-center sm:col-span-5">
              <CourseCircularRing
                percent={studentOverview.overallPercent}
                size={150}
                strokeWidth={11}
                sublabel="الإنجاز الكلي"
              />
            </div>

            <div className="divide-y divide-border/80 sm:col-span-7 sm:border-r sm:border-border/80 sm:pr-6">
              <div className="flex items-baseline justify-between gap-3 py-3 first:pt-0">
                <span className="text-xs font-semibold text-muted-foreground">
                  الدروس المكتملة
                </span>
                <span className="font-display text-lg font-extrabold text-foreground tabular-nums">
                  {studentOverview.completedLessons} درساً
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-3 py-3">
                <span className="text-xs font-semibold text-muted-foreground">
                  وقت المشاهدة الفعلي
                </span>
                <span className="font-display text-lg font-extrabold text-foreground tabular-nums">
                  {formatWatchHours(studentOverview.totalWatchedSec)}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-3 py-3 last:pb-0">
                <span className="text-xs font-semibold text-muted-foreground">
                  الدورات الحالية
                </span>
                <span className="font-display text-lg font-extrabold text-foreground tabular-nums">
                  {studentOverview.totalCourses} كورسات
                </span>
              </div>
            </div>
          </section>

          {/* Continue Learning Spotlight */}
          {studentOverview.continueTarget && (
            <section aria-label="تابع التعلم">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="font-display text-lg font-extrabold">تابع التعلم</h3>
                <span className="text-[11.5px] font-semibold text-muted-foreground">
                  الدرس الأخير
                </span>
              </div>
              <div className="flex flex-col gap-4 rounded-[24px] border border-border bg-card p-4 sm:flex-row sm:items-center sm:p-5">
                <Link
                  to={`/courses/${studentOverview.continueTarget.course.id}`}
                  className="relative aspect-video w-full shrink-0 overflow-hidden rounded-2xl bg-muted sm:w-44"
                >
                  {renderCourseArtwork(studentOverview.continueTarget.course, "light")}
                  <span className="absolute inset-0 grid place-items-center bg-black/15 transition hover:bg-black/25">
                    <span className="grid size-10 place-items-center rounded-full bg-[#231914]/88 text-[#FAF4EC] shadow-md">
                      <Play className="size-4 translate-x-0.5 fill-current" />
                    </span>
                  </span>
                </Link>

                <div className="min-w-0 flex-1">
                  <h4 className="line-clamp-1 font-display text-base font-extrabold text-foreground">
                    {studentOverview.continueTarget.lesson.title}
                  </h4>
                  <p className="mt-1 text-xs font-medium text-muted-foreground">
                    {studentOverview.continueTarget.course.title}
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    <span className="tabular-nums">
                      {studentOverview.continueTarget.percent}% مكتمل
                    </span>
                  </p>
                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-[#B86A3D] transition-all duration-300"
                      style={{
                        width: `${Math.max(4, studentOverview.continueTarget.percent)}%`,
                      }}
                    />
                  </div>
                  <div className="mt-3.5">
                    <Link
                      to={`/courses/${studentOverview.continueTarget.course.id}`}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-muted px-4 text-xs font-extrabold text-[#9E522B] transition hover:bg-[#231914] hover:text-[#FAF4EC] dark:text-[#E5B885] dark:hover:bg-[#B86A3D] dark:hover:text-white"
                    >
                      <span>استئناف التعلم</span>
                      <ArrowLeft className="size-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* My Active Courses + Direct Message Instructor */}
          <section aria-label="كورساتي الحالية">
            <h3 className="mb-3 font-display text-lg font-extrabold">كورساتي الحالية</h3>
            <div className="space-y-2.5">
              {enriched.map(({ course, stats }) => {
                const unreadForStudent = messagesMap[course.id]?.unreadByStudent ?? 0;
                return (
                  <div
                    key={course.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-3.5 sm:flex-nowrap sm:p-4"
                  >
                    <Link
                      to={`/courses/${course.id}`}
                      className="flex min-w-0 flex-1 items-center gap-3"
                    >
                      <div className="size-12 shrink-0 overflow-hidden rounded-xl bg-muted">
                        {renderCourseArtwork(course, "light")}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-extrabold text-foreground">
                          {course.title}
                        </p>
                        <p className="mt-0.5 truncate text-[11.5px] font-medium text-muted-foreground">
                          {course.instructor}
                          <span className="mx-1.5" aria-hidden="true">
                            ·
                          </span>
                          <span className="tabular-nums">{stats.percent}%</span>
                        </p>
                      </div>
                    </Link>

                    <button
                      type="button"
                      onClick={() =>
                        setMessagesDrawer({
                          open: true,
                          role: "student",
                          courseId: course.id,
                        })
                      }
                      className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border border-border bg-background px-3.5 text-xs font-bold text-foreground transition hover:border-[#B86A3D]/50 hover:text-[#9E522B] dark:hover:text-[#E5B885] whitespace-nowrap"
                    >
                      <MessageSquare className="size-3.5" />
                      <span>مراسلة الأستاذ</span>
                      {unreadForStudent > 0 && (
                        <span className="grid min-w-[18px] place-items-center rounded-full bg-[#B86A3D] px-1 font-mono text-[10px] font-bold text-white tabular-nums">
                          {unreadForStudent}
                        </span>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* ============================================================
       * TAB 3: لوحة الأستاذ (Instructor Studio & Analytics)
       * ============================================================ */}
      {activeTab === "instructor" && (
        <div className="space-y-6">
          {/* Dark-Espresso Analytics Hero */}
          <section
            aria-label="ملخص أداء الأستاذ"
            className="overflow-hidden rounded-[28px] border border-[#3E2B21] bg-[#231914] p-5 text-[#FAF4EC] shadow-[0_22px_50px_-28px_rgba(35,25,20,0.65)] sm:p-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[11.5px] font-semibold text-[#E5B885]">استوديو المعلم</p>
                <h2 className="mt-1 truncate font-display text-xl font-extrabold sm:text-2xl">
                  {displayName}
                </h2>
                <p className="mt-0.5 text-xs text-[#E8D8C6]/75">
                  مدرّب معتمد
                  <span className="mx-1.5 opacity-50" aria-hidden="true">
                    ·
                  </span>
                  <span className="tabular-nums">{courses.length} دورات</span>
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs font-bold">
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Star className="size-3.5 fill-[#E5B885] text-[#E5B885]" />
                    <span>{instructorOverview.avgRating.toFixed(1)}</span>
                    <span className="font-normal text-[#E8D8C6]/65">
                      ({formatCompactCount(instructorOverview.totalRatings)} تقييم)
                    </span>
                  </span>
                  <span className="text-[#E8D8C6]/45" aria-hidden="true">
                    ·
                  </span>
                  <span className="tabular-nums text-[#E8D8C6]">
                    {formatCompactCount(instructorOverview.totalStudents)} طالب
                  </span>
                </div>
              </div>

              <div className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-full border-2 border-[#E5B885]/50 bg-[#3B2A21] text-base font-extrabold text-[#E5B885] sm:size-16">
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
              </div>
            </div>

            <div className="mt-6">
              <InstructorGrowthChart points={instructorOverview.trendPoints} />
            </div>

            <div className="mt-3 flex items-baseline justify-between border-t border-white/10 pt-3">
              <span className="text-xs font-medium text-[#E8D8C6]/75">النمو هذا الشهر</span>
              <span dir="ltr" className="font-mono text-xl font-extrabold text-[#E5B885] tabular-nums">
                +{instructorOverview.growthPct}%
              </span>
            </div>
          </section>

          {/* 3-Tile Studio Quick Actions */}
          <section aria-label="أدوات الاستوديو" className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
            <button
              type="button"
              onClick={() => setEditingCourse(null)}
              className="flex min-h-[96px] flex-col items-center justify-center gap-2 rounded-2xl border border-border bg-card p-3 text-center transition hover:border-[#B86A3D]/55 hover:bg-muted/40 active:scale-[0.98]"
            >
              <span className="grid size-10 place-items-center rounded-xl bg-[#231914]/6 text-[#9E522B] dark:bg-white/8 dark:text-[#E5B885]">
                <FilePlus2 className="size-5" />
              </span>
              <span className="text-xs font-extrabold text-foreground whitespace-nowrap">
                كورس جديد
              </span>
            </button>

            <button
              type="button"
              disabled={courses.length === 0}
              onClick={() => setUploadLessonOpen(true)}
              className="flex min-h-[96px] flex-col items-center justify-center gap-2 rounded-2xl border border-border bg-card p-3 text-center transition hover:border-[#B86A3D]/55 hover:bg-muted/40 active:scale-[0.98] disabled:opacity-45"
            >
              <span className="grid size-10 place-items-center rounded-xl bg-[#231914]/6 text-[#9E522B] dark:bg-white/8 dark:text-[#E5B885]">
                <Video className="size-5" />
              </span>
              <span className="text-xs font-extrabold text-foreground whitespace-nowrap">
                رفع فيديو
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                setMessagesDrawer({
                  open: true,
                  role: "instructor",
                  courseId: null,
                })
              }
              className="relative flex min-h-[96px] flex-col items-center justify-center gap-2 rounded-2xl border border-border bg-card p-3 text-center transition hover:border-[#B86A3D]/55 hover:bg-muted/40 active:scale-[0.98]"
            >
              {instructorOverview.unreadMessages > 0 && (
                <span className="absolute top-2.5 left-2.5 grid min-w-[20px] place-items-center rounded-full bg-[#B86A3D] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white tabular-nums">
                  {instructorOverview.unreadMessages}
                </span>
              )}
              <span className="grid size-10 place-items-center rounded-xl bg-[#231914]/6 text-[#9E522B] dark:bg-white/8 dark:text-[#E5B885]">
                <MessageSquare className="size-5" />
              </span>
              <span className="text-xs font-extrabold text-foreground whitespace-nowrap">
                الرسائل
              </span>
            </button>
          </section>

          {/* Course Management List with Circular Rings */}
          <section aria-label="إدارة كورساتي">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="font-display text-lg font-extrabold">كورساتي الحالية</h3>
              {confirmResetDemo ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      resetDemoCatalog();
                      setConfirmResetDemo(false);
                      toast.success("تمت استعادة الباقة النموذجية");
                    }}
                    className="rounded-lg bg-[#B86A3D] px-2.5 py-1 text-[11px] font-bold text-white"
                  >
                    تأكيد الاستعادة
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmResetDemo(false)}
                    className="text-[11px] font-semibold text-muted-foreground"
                  >
                    إلغاء
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmResetDemo(true)}
                  className="inline-flex items-center gap-1 text-[11.5px] font-bold text-muted-foreground hover:text-foreground"
                >
                  <RotateCcw className="size-3.5" />
                  <span>إعادة ضبط التجريبي</span>
                </button>
              )}
            </div>

            <div className="space-y-3">
              {enriched.map(({ course, stats }) => (
                <article
                  key={course.id}
                  className="flex items-center gap-3.5 rounded-2xl border border-border bg-card p-3.5 sm:gap-4 sm:p-4"
                >
                  <Link
                    to={`/courses/${course.id}`}
                    className="size-16 shrink-0 overflow-hidden rounded-2xl bg-muted sm:size-18"
                  >
                    {renderCourseArtwork(course, "light")}
                  </Link>

                  <div className="min-w-0 flex-1">
                    <Link to={`/courses/${course.id}`}>
                      <h4 className="truncate font-display text-sm font-extrabold text-foreground hover:text-[#9E522B] dark:hover:text-[#E5B885] sm:text-base">
                        {course.title}
                      </h4>
                    </Link>
                    <p className="mt-0.5 text-[11.5px] font-medium text-muted-foreground tabular-nums">
                      {stats.totalLessons} درساً
                      <span className="mx-1.5" aria-hidden="true">
                        ·
                      </span>
                      {formatCompactCount(course.enrolledCount)} طالب
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] font-bold">
                      <button
                        type="button"
                        onClick={() => setEditingCourse(course)}
                        className="inline-flex items-center gap-1 text-[#9E522B] hover:underline dark:text-[#E5B885]"
                      >
                        <Edit3 className="size-3" />
                        <span>تعديل الكورس</span>
                      </button>
                      <Link
                        to={`/courses/${course.id}`}
                        className="inline-flex items-center gap-1 text-foreground/80 hover:underline"
                      >
                        <span>إدارة الحلقات</span>
                      </Link>
                      {confirmDeleteId === course.id ? (
                        <button
                          type="button"
                          onClick={() => {
                            deleteCourse(course.id);
                            setConfirmDeleteId(null);
                            toast.success("تم حذف الكورس");
                          }}
                          className="text-destructive hover:underline"
                        >
                          تأكيد الحذف
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(course.id)}
                          aria-label="حذف الكورس"
                          className="inline-flex items-center gap-1 text-destructive/80 hover:text-destructive"
                        >
                          <Trash2 className="size-3" />
                          <span>حذف</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <CourseCircularRing
                    percent={stats.percent}
                    size={50}
                    strokeWidth={4.5}
                    compact
                  />
                </article>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Course Create / Edit Modal */}
      {editingCourse !== undefined && (
        <CourseFormModal
          initialCourse={editingCourse}
          onClose={() => setEditingCourse(undefined)}
          onSave={(data) => {
            upsertCourse(data);
            setEditingCourse(undefined);
            toast.success(
              data.id ? "تم تحديث بيانات الكورس" : "تمت إضافة الكورس الجديد بنجاح",
            );
          }}
        />
      )}

      {/* Quick Upload Video / Add Lesson Modal from Instructor Studio */}
      {uploadLessonOpen && courses.length > 0 && (
        <LessonFormModal
          courses={courses}
          sections={courses[0].sections}
          defaultCourseId={courses[0].id}
          onClose={() => setUploadLessonOpen(false)}
          onCreateSection={(secTitle, targetCourseId) => {
            const cid = targetCourseId || courses[0].id;
            const updated = upsertCourseSection(cid, { title: secTitle });
            return updated?.sections[updated.sections.length - 1]?.id ?? null;
          }}
          onSave={(data) => {
            const targetCourseId = data.courseId || courses[0].id;
            upsertLessonInCourse(targetCourseId, data);
            setUploadLessonOpen(false);
            toast.success("تمت إضافة الفيديو والدرس للكورس بنجاح");
          }}
        />
      )}

      {/* Student <-> Instructor Local Messages Drawer */}
      {messagesDrawer.open && (
        <CourseMessagesDrawer
          role={messagesDrawer.role}
          courses={courses}
          messagesMap={messagesMap}
          initialCourseId={messagesDrawer.courseId}
          studentName={displayName}
          onClose={() =>
            setMessagesDrawer((prev) => ({ ...prev, open: false }))
          }
        />
      )}
    </main>
  );
}
