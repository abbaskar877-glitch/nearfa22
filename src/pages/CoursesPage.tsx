import { useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Edit3,
  GraduationCap,
  Play,
  Plus,
  RotateCcw,
  Search,
  Shield,
  Trash2,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { CourseFormModal } from "../components/CourseBuilderModals";
import { useAuth } from "../lib/auth";
import { useDevUserPreview } from "../lib/communityStories";
import {
  computeCourseStats,
  deleteCourse,
  formatCourseTotalDuration,
  resetDemoCatalog,
  upsertCourse,
  useCoursesCatalog,
  type Course,
} from "../lib/coursesStore";
import { cn } from "../lib/utils";

type StatusFilter = "all" | "in_progress" | "completed";

export function CoursesPage() {
  const { user } = useAuth();
  const { isDev } = useDevUserPreview(user);
  const { courses, progressMap } = useCoursesCatalog();

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [editingCourse, setEditingCourse] = useState<Course | null | undefined>(undefined);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [brokenCoverIds, setBrokenCoverIds] = useState<Record<string, boolean>>({});

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const c of courses) {
      if (c.category) set.add(c.category);
    }
    return Array.from(set);
  }, [courses]);

  const enriched = useMemo(() => {
    return courses.map((course) => {
      const progress = progressMap[course.id];
      const stats = computeCourseStats(course, progress);
      return { course, progress, stats };
    });
  }, [courses, progressMap]);

  const overallSummary = useMemo(() => {
    const totalCourses = enriched.length;
    const totalLessons = enriched.reduce((sum, item) => sum + item.stats.totalLessons, 0);
    const completedLessons = enriched.reduce(
      (sum, item) => sum + item.stats.completedLessons,
      0,
    );
    const completedCourses = enriched.filter(
      (item) => item.stats.status === "completed",
    ).length;
    return { totalCourses, totalLessons, completedLessons, completedCourses };
  }, [enriched]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enriched.filter(({ course, stats }) => {
      if (statusFilter === "in_progress" && stats.status !== "in_progress") return false;
      if (statusFilter === "completed" && stats.status !== "completed") return false;
      if (categoryFilter !== "all" && course.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        course.title.toLowerCase().includes(q) ||
        course.subtitle.toLowerCase().includes(q) ||
        course.instructor.toLowerCase().includes(q) ||
        course.category.toLowerCase().includes(q)
      );
    });
  }, [enriched, searchQuery, statusFilter, categoryFilter]);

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
          className="mt-5 inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 text-xs font-extrabold text-primary-foreground transition active:scale-95"
        >
          العودة للرئيسية
        </Link>
      </main>
    );
  }

  return (
    <main
      dir="rtl"
      className="mx-auto min-h-screen max-w-5xl px-4 pb-28 pt-4 text-foreground sm:px-6 sm:pt-6"
    >
      {/* Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            to="/"
            aria-label="العودة للرئيسية"
            className="grid size-11 shrink-0 place-items-center rounded-xl border border-border bg-card text-foreground transition hover:bg-muted active:scale-95"
          >
            <ArrowRight className="size-4.5" />
          </Link>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-primary">
              للمطوّر فقط · تخزين محلي مؤقت
            </p>
            <h1 className="font-display text-xl font-extrabold tracking-tight sm:text-2xl">
              منصة الكورسات التعليمية
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setEditingCourse(null)}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-extrabold text-primary-foreground shadow-xs transition hover:opacity-95 active:scale-[0.98] whitespace-nowrap"
        >
          <Plus className="size-4" />
          <span>إضافة كورس جديد</span>
        </button>
      </header>

      {/* Compact Study Progress Summary */}
      <section
        aria-label="ملخص التقدّم"
        className="mt-5 grid grid-cols-3 divide-x divide-x-reverse divide-border overflow-hidden rounded-2xl border border-border bg-card"
      >
        <div className="p-3.5 text-center sm:p-4">
          <p className="font-mono text-lg font-extrabold text-foreground tabular-nums sm:text-xl">
            {overallSummary.totalCourses}
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-muted-foreground">
            الكورسات المتاحة
          </p>
        </div>
        <div className="p-3.5 text-center sm:p-4">
          <p className="font-mono text-lg font-extrabold text-foreground tabular-nums sm:text-xl">
            {overallSummary.completedLessons} / {overallSummary.totalLessons}
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-muted-foreground">
            الدروس المكتملة
          </p>
        </div>
        <div className="p-3.5 text-center sm:p-4">
          <p className="font-mono text-lg font-extrabold text-primary tabular-nums sm:text-xl">
            {overallSummary.completedCourses}
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-muted-foreground">
            كورسات مكتملة
          </p>
        </div>
      </section>

      {/* Search + Interactive Segmented Filters */}
      <section aria-label="البحث والتصفية" className="mt-5 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex h-11 flex-1 items-center gap-2.5 rounded-xl border border-border bg-card px-3.5">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث باسم الكورس أو المدرّس أو التصنيف..."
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

          <div
            role="tablist"
            aria-label="تصفية حسب الحالة"
            className="grid grid-cols-3 gap-1 rounded-xl border border-border bg-muted/70 p-1 sm:w-auto"
          >
            {(
              [
                { id: "all", label: "الكل" },
                { id: "in_progress", label: "قيد المشاهدة" },
                { id: "completed", label: "مكتمل" },
              ] as const
            ).map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusFilter(tab.id)}
                  className={cn(
                    "min-h-[36px] rounded-lg px-3 text-xs font-bold transition whitespace-nowrap",
                    active
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {categories.length > 0 && (
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setCategoryFilter("all")}
              className={cn(
                "min-h-[34px] shrink-0 rounded-lg border px-3 text-xs font-semibold transition whitespace-nowrap",
                categoryFilter === "all"
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              جميع التصنيفات
            </button>
            {categories.map((cat) => {
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={cn(
                    "min-h-[34px] shrink-0 rounded-lg border px-3 text-xs font-semibold transition whitespace-nowrap",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-muted-foreground hover:text-foreground",
                  )}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Courses Grid */}
      <section aria-label="قائمة الكورسات" className="mt-6">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card px-5 py-12 text-center">
            <GraduationCap className="mx-auto size-9 text-muted-foreground/60" />
            <h2 className="mt-3 font-display text-base font-extrabold">
              {courses.length === 0
                ? "لا توجد كورسات مضافة بعد"
                : "لا توجد كورسات مطابقة للتصفية الحالية"}
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              {courses.length === 0
                ? "أضف كورساً جديداً أو أعد تحميل الكورس التجريبي لاختبار مشغّل الفيديو."
                : "جرّب تغيير كلمات البحث أو إعادة تصفير الفلتر."}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              {courses.length === 0 ? (
                <>
                  <button
                    type="button"
                    onClick={() => setEditingCourse(null)}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-extrabold text-primary-foreground"
                  >
                    <Plus className="size-4" />
                    <span>إضافة كورس جديد</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      resetDemoCatalog();
                      toast.success("تمت استعادة الكورس التجريبي");
                    }}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-border bg-background px-4 text-xs font-bold text-foreground"
                  >
                    <RotateCcw className="size-3.5" />
                    <span>استعادة الكورس التجريبي</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setStatusFilter("all");
                    setCategoryFilter("all");
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-border bg-background px-4 text-xs font-bold text-foreground"
                >
                  <span>عرض جميع الكورسات</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {filtered.map(({ course, progress, stats }) => {
              const showFallback = brokenCoverIds[course.id] || !course.thumbnailUrl;
              const nextLessonId =
                progress?.lastLessonId || course.lessons[0]?.id || null;
              const nextLessonIndex = nextLessonId
                ? course.lessons.findIndex((l) => l.id === nextLessonId) + 1
                : 0;

              return (
                <article
                  key={course.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs transition duration-200 hover:border-primary/45"
                >
                  {/* 16:9 Cover */}
                  <Link
                    to={`/courses/${course.id}`}
                    className="relative block aspect-video w-full overflow-hidden bg-muted"
                  >
                    {showFallback ? (
                      <div className="flex size-full flex-col items-center justify-center bg-gradient-to-br from-secondary to-accent p-6 text-center text-foreground">
                        <BookOpen className="size-9 text-primary/70" />
                        <p className="mt-2 line-clamp-1 font-display text-sm font-bold">
                          {course.title}
                        </p>
                      </div>
                    ) : (
                      <img
                        src={course.thumbnailUrl}
                        alt={course.title}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenCoverIds((prev) => ({ ...prev, [course.id]: true }))
                        }
                        className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    )}

                    {/* Measured Bottom Scrim */}
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/80 via-black/40 to-transparent px-4 pt-8 pb-3 text-white">
                      <span className="text-[11px] font-semibold text-white/90">
                        {course.levelBadge}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-white">
                        {stats.status === "completed" ? (
                          <>
                            <CheckCircle2 className="size-3.5 text-emerald-400" />
                            <span>مكتمل</span>
                          </>
                        ) : stats.status === "in_progress" ? (
                          <>
                            <Play className="size-3.5 fill-current text-[#E5B885]" />
                            <span>قيد المشاهدة</span>
                          </>
                        ) : (
                          <>
                            <Play className="size-3.5 fill-current" />
                            <span>ابدأ الآن</span>
                          </>
                        )}
                      </span>
                    </div>
                  </Link>

                  {/* Card Body */}
                  <div className="flex flex-1 flex-col p-4 sm:p-5">
                    {/* Unboxed Clean Metadata */}
                    <div className="flex flex-wrap items-center gap-1.5 text-[11.5px] font-medium text-muted-foreground">
                      <span>{course.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{course.instructor}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{stats.totalLessons} دروس</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {formatCourseTotalDuration(stats.totalDurationSec)}
                      </span>
                    </div>

                    <Link to={`/courses/${course.id}`} className="mt-2 block">
                      <h2 className="font-display text-base font-extrabold leading-snug text-foreground transition-colors group-hover:text-primary sm:text-lg">
                        {course.title}
                      </h2>
                    </Link>

                    {(course.subtitle || course.description) && (
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                        {course.subtitle || course.description}
                      </p>
                    )}

                    {/* Progress Bar */}
                    <div className="mt-4 pt-3 border-t border-border/70">
                      <div className="flex items-center justify-between text-[11.5px] font-bold">
                        <span className="text-muted-foreground">
                          {stats.completedLessons} من {stats.totalLessons} دروس مكتملة
                        </span>
                        <span dir="ltr" className="font-mono text-primary tabular-nums">
                          {stats.percent}%
                        </span>
                      </div>
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-primary transition-all duration-300"
                          style={{ width: `${stats.percent}%` }}
                        />
                      </div>
                    </div>

                    {/* Actions Row */}
                    <div className="mt-4 flex items-center justify-between gap-2">
                      <Link
                        to={`/courses/${course.id}`}
                        className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-xs font-extrabold text-primary-foreground transition hover:opacity-95 active:scale-[0.98]"
                      >
                        <Play className="size-3.5 fill-current" />
                        <span>
                          {stats.status === "completed"
                            ? "مراجعة الكورس"
                            : stats.status === "in_progress" && nextLessonIndex > 0
                              ? `متابعة الدرس ${nextLessonIndex}`
                              : "بدء المشاهدة"}
                        </span>
                      </Link>

                      <button
                        type="button"
                        onClick={() => setEditingCourse(course)}
                        aria-label="تعديل الكورس"
                        title="تعديل الكورس"
                        className="grid size-[42px] shrink-0 place-items-center rounded-xl border border-border bg-background text-foreground transition hover:bg-muted active:scale-95"
                      >
                        <Edit3 className="size-4" />
                      </button>

                      {confirmDeleteId === course.id ? (
                        <button
                          type="button"
                          onClick={() => {
                            deleteCourse(course.id);
                            setConfirmDeleteId(null);
                            toast.success("تم حذف الكورس");
                          }}
                          className="inline-flex min-h-[42px] shrink-0 items-center rounded-xl bg-destructive px-3 text-[11px] font-extrabold text-destructive-foreground transition active:scale-95"
                        >
                          تأكيد الحذف
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(course.id)}
                          aria-label="حذف الكورس"
                          title="حذف الكورس"
                          className="grid size-[42px] shrink-0 place-items-center rounded-xl border border-border bg-background text-destructive transition hover:bg-destructive/10 active:scale-95"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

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
    </main>
  );
}
