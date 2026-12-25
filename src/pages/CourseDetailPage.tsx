import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Edit3,
  FolderPlus,
  ListOrdered,
  Lock,
  Play,
  Plus,
  Shield,
  Trash2,
  Unlock,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";
import { CourseFormModal, LessonFormModal } from "../components/CourseBuilderModals";
import { CourseVideoPlayer } from "../components/CourseVideoPlayer";
import { useAuth } from "../lib/auth";
import { isDeveloperAdmin } from "../lib/communityStories";
import {
  computeCourseStats,
  deleteLessonFromCourse,
  formatCourseTotalDuration,
  formatVideoTimestamp,
  moveLessonInCourse,
  saveLessonPlaybackPosition,
  setCourseLastLesson,
  toggleLessonCompleted,
  upsertCourse,
  upsertCourseSection,
  upsertLessonInCourse,
  useCoursesCatalog,
  type CourseLesson,
} from "../lib/coursesStore";
import { cn } from "../lib/utils";

type CurriculumMode = "sections" | "episodes";

export function CourseDetailPage() {
  const { courseId = "" } = useParams<{ courseId: string }>();
  const { user } = useAuth();
  const isDev = isDeveloperAdmin(user);
  const { courses, progressMap } = useCoursesCatalog();

  const course = useMemo(
    () => courses.find((c) => c.id === courseId) ?? null,
    [courses, courseId],
  );
  const progress = course ? progressMap[course.id] : undefined;

  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [curriculumMode, setCurriculumMode] = useState<CurriculumMode>("sections");
  const [editingCourse, setEditingCourse] = useState(false);
  const [lessonModalState, setLessonModalState] = useState<
    | { open: false }
    | { open: true; lesson: CourseLesson | null; defaultSectionId?: string }
  >({ open: false });
  const [addingSectionTitle, setAddingSectionTitle] = useState<string | null>(null);

  useEffect(() => {
    if (!course || course.lessons.length === 0) {
      setSelectedLessonId(null);
      return;
    }
    setSelectedLessonId((prev) => {
      if (prev && course.lessons.some((l) => l.id === prev)) return prev;
      const savedLast = progress?.lastLessonId;
      if (savedLast && course.lessons.some((l) => l.id === savedLast)) {
        return savedLast;
      }
      return course.lessons[0].id;
    });
  }, [course, progress?.lastLessonId]);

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
          هذه الصفحة متاحة للمطوّر فقط
        </h1>
        <Link
          to="/"
          className="mt-5 inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 text-xs font-extrabold text-primary-foreground transition active:scale-95"
        >
          العودة للرئيسية
        </Link>
      </main>
    );
  }

  if (!course) {
    return (
      <main
        dir="rtl"
        className="mx-auto flex min-h-[70dvh] max-w-md flex-col items-center justify-center px-5 text-center text-foreground"
      >
        <h1 className="font-display text-lg font-extrabold">الكورس غير موجود</h1>
        <p className="mt-1.5 text-xs text-muted-foreground">
          ربما تم حذف هذا الكورس من القائمة المحلية.
        </p>
        <Link
          to="/courses"
          className="mt-5 inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 text-xs font-extrabold text-primary-foreground"
        >
          العودة لقائمة الكورسات
        </Link>
      </main>
    );
  }

  const stats = computeCourseStats(course, progress);
  const completedSet = new Set(progress?.completedLessonIds ?? []);
  const activeIdx = course.lessons.findIndex((l) => l.id === selectedLessonId);
  const activeLesson =
    activeIdx >= 0 ? course.lessons[activeIdx] : (course.lessons[0] ?? null);
  const prevLesson = activeIdx > 0 ? course.lessons[activeIdx - 1] : null;
  const nextLesson =
    activeIdx >= 0 && activeIdx < course.lessons.length - 1
      ? course.lessons[activeIdx + 1]
      : null;

  const activeSectionTitle = activeLesson
    ? course.sections.find((s) => s.id === activeLesson.sectionId)?.title ?? ""
    : "";
  const isActiveCompleted = activeLesson ? completedSet.has(activeLesson.id) : false;
  const savedLessonPos = activeLesson
    ? progress?.lessonPositions[activeLesson.id]?.positionSec ?? 0
    : 0;

  const handleSelectLesson = (lesson: CourseLesson) => {
    setSelectedLessonId(lesson.id);
    setCourseLastLesson(course.id, lesson.id);
    if (lesson.locked) {
      toast.info("تنبيه مطوّر: هذا الدرس مضبوط كمقفل أمام الطلاب — يمكنك فتحه من زر القفل.");
    }
  };

  const renderLessonRow = (lesson: CourseLesson, globalIndex: number) => {
    const isActive = activeLesson?.id === lesson.id;
    const isDone = completedSet.has(lesson.id);
    const savedPos = progress?.lessonPositions[lesson.id]?.positionSec ?? 0;
    const displayDur = Math.max(
      lesson.durationSec,
      progress?.lessonPositions[lesson.id]?.durationSec ?? 0,
    );

    return (
      <div
        key={lesson.id}
        className={cn(
          "flex flex-col gap-2.5 p-3.5 transition sm:flex-row sm:items-center sm:justify-between",
          isActive ? "bg-primary/10" : "hover:bg-muted/45",
        )}
      >
        <button
          type="button"
          onClick={() => handleSelectLesson(lesson)}
          className="flex min-w-0 flex-1 items-start gap-3 text-right"
        >
          <span
            className={cn(
              "grid size-9 shrink-0 place-items-center rounded-xl font-mono text-xs font-extrabold tabular-nums transition",
              isDone
                ? "bg-success text-success-foreground"
                : isActive
                  ? "bg-primary text-primary-foreground"
                  : lesson.locked
                    ? "bg-muted text-muted-foreground"
                    : "bg-secondary text-secondary-foreground",
            )}
          >
            {isDone ? (
              <CheckCircle2 className="size-4.5" />
            ) : lesson.locked ? (
              <Lock className="size-4" />
            ) : isActive ? (
              <Play className="size-4 fill-current" />
            ) : (
              String(globalIndex + 1).padStart(2, "0")
            )}
          </span>

          <div className="min-w-0 flex-1">
            <p
              className={cn(
                "text-[13.5px] leading-snug font-bold",
                isActive ? "text-primary" : "text-foreground",
              )}
            >
              {lesson.title}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
              <span>
                {isDone
                  ? "تمت المشاهدة"
                  : isActive
                    ? "قيد التشغيل"
                    : lesson.locked
                      ? "مقفل"
                      : "متاح"}
              </span>
              {displayDur > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span dir="ltr" className="font-mono tabular-nums">
                    {formatVideoTimestamp(displayDur)}
                  </span>
                </>
              )}
              {savedPos > 2 && !isDone && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-primary tabular-nums">
                    توقف عند {formatVideoTimestamp(savedPos)}
                  </span>
                </>
              )}
            </div>
          </div>
        </button>

        {/* Dev Quick Controls */}
        <div className="flex shrink-0 items-center justify-end gap-1">
          <button
            type="button"
            disabled={globalIndex === 0}
            onClick={() => moveLessonInCourse(course.id, lesson.id, "up")}
            aria-label="تحريك للأعلى"
            title="تحريك للأعلى"
            className="grid size-8 place-items-center rounded-lg border border-border bg-background text-muted-foreground transition hover:text-foreground disabled:opacity-35"
          >
            <ChevronUp className="size-3.5" />
          </button>
          <button
            type="button"
            disabled={globalIndex === course.lessons.length - 1}
            onClick={() => moveLessonInCourse(course.id, lesson.id, "down")}
            aria-label="تحريك للأسفل"
            title="تحريك للأسفل"
            className="grid size-8 place-items-center rounded-lg border border-border bg-background text-muted-foreground transition hover:text-foreground disabled:opacity-35"
          >
            <ChevronDown className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              upsertLessonInCourse(course.id, {
                ...lesson,
                locked: !lesson.locked,
              });
              toast.success(lesson.locked ? "تم فتح الدرس" : "تم قفل الدرس للمعاينة");
            }}
            aria-label={lesson.locked ? "فتح الدرس" : "قفل الدرس"}
            title={lesson.locked ? "فتح الدرس" : "قفل الدرس"}
            className="grid size-8 place-items-center rounded-lg border border-border bg-background text-muted-foreground transition hover:text-foreground"
          >
            {lesson.locked ? <Unlock className="size-3.5" /> : <Lock className="size-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => setLessonModalState({ open: true, lesson })}
            aria-label="تعديل الدرس"
            title="تعديل الدرس"
            className="grid size-8 place-items-center rounded-lg border border-border bg-background text-muted-foreground transition hover:text-foreground"
          >
            <Edit3 className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              deleteLessonFromCourse(course.id, lesson.id);
              toast.success("تم حذف الدرس");
            }}
            aria-label="حذف الدرس"
            title="حذف الدرس"
            className="grid size-8 place-items-center rounded-lg border border-border bg-background text-destructive transition hover:bg-destructive/10"
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <main
      dir="rtl"
      className="mx-auto min-h-screen max-w-6xl px-4 pb-28 pt-4 text-foreground sm:px-6 sm:pt-6"
    >
      {/* Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            to="/courses"
            aria-label="العودة للكورسات"
            className="grid size-11 shrink-0 place-items-center rounded-xl border border-border bg-card text-foreground transition hover:bg-muted active:scale-95"
          >
            <ArrowRight className="size-4.5" />
          </Link>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
              <span className="font-bold text-primary">للمطوّر فقط</span>
              <span aria-hidden="true">·</span>
              <span>{course.category}</span>
              <span aria-hidden="true">·</span>
              <span>{course.instructor}</span>
            </div>
            <h1 className="truncate font-display text-lg font-extrabold tracking-tight sm:text-xl">
              {course.title}
            </h1>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setEditingCourse(true)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-xs font-bold text-foreground transition hover:bg-muted active:scale-95 whitespace-nowrap"
          >
            <Edit3 className="size-3.5" />
            <span>تعديل الكورس</span>
          </button>
          <button
            type="button"
            onClick={() =>
              setLessonModalState({
                open: true,
                lesson: null,
                defaultSectionId: activeLesson?.sectionId ?? course.sections[0]?.id,
              })
            }
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-extrabold text-primary-foreground transition hover:opacity-95 active:scale-95 whitespace-nowrap"
          >
            <Plus className="size-4" />
            <span>إضافة درس</span>
          </button>
        </div>
      </header>

      {/* Main Content Split: Video & Controls + Curriculum */}
      <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left/Top Theater Column */}
        <div className="space-y-4 lg:col-span-7">
          {activeLesson ? (
            <>
              <CourseVideoPlayer
                src={activeLesson.videoUrl}
                poster={course.thumbnailUrl}
                title={activeLesson.title}
                initialPositionSec={savedLessonPos}
                onProgressSave={(pos, dur) =>
                  saveLessonPlaybackPosition(course.id, activeLesson.id, pos, dur)
                }
                onEnded={() => {
                  toggleLessonCompleted(course.id, activeLesson.id, true);
                  toast.success("أحسنت! تم تحديد الدرس كمكتمل تلقائياً");
                }}
                onEditUrl={() =>
                  setLessonModalState({ open: true, lesson: activeLesson })
                }
              />

              {/* Current Lesson Details & Actions */}
              <section
                aria-label="تفاصيل الدرس الحالي"
                className="rounded-2xl border border-border bg-card p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <span className="font-bold text-primary tabular-nums">
                    الدرس {activeIdx + 1} من {course.lessons.length}
                  </span>
                  {activeSectionTitle && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{activeSectionTitle}</span>
                    </>
                  )}
                  {activeLesson.durationSec > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {formatCourseTotalDuration(activeLesson.durationSec)}
                      </span>
                    </>
                  )}
                </div>

                <h2 className="mt-2 font-display text-lg font-extrabold leading-snug text-foreground">
                  {activeLesson.title}
                </h2>
                {activeLesson.description && (
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                    {activeLesson.description}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      toggleLessonCompleted(course.id, activeLesson.id);
                      toast.success(
                        isActiveCompleted
                          ? "تم إلغاء تحديد الدرس كمكتمل"
                          : "تم تحديد الدرس كمكتمل",
                      );
                    }}
                    className={cn(
                      "inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl px-4 text-xs font-extrabold transition active:scale-[0.98] whitespace-nowrap",
                      isActiveCompleted
                        ? "border border-success/40 bg-success/12 text-success"
                        : "bg-primary text-primary-foreground shadow-xs",
                    )}
                  >
                    <CheckCircle2 className="size-4" />
                    <span>{isActiveCompleted ? "مكتمل (إلغاء)" : "تحديد كمكتمل"}</span>
                  </button>

                  <button
                    type="button"
                    disabled={!prevLesson}
                    onClick={() => prevLesson && handleSelectLesson(prevLesson)}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-border bg-background px-4 text-xs font-bold text-foreground transition hover:bg-muted disabled:opacity-40 whitespace-nowrap"
                  >
                    <ArrowRight className="size-3.5" />
                    <span>الدرس السابق</span>
                  </button>

                  <button
                    type="button"
                    disabled={!nextLesson}
                    onClick={() => nextLesson && handleSelectLesson(nextLesson)}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-border bg-background px-4 text-xs font-bold text-foreground transition hover:bg-muted disabled:opacity-40 whitespace-nowrap"
                  >
                    <span>الدرس التالي</span>
                    <ArrowLeft className="size-3.5" />
                  </button>
                </div>
              </section>
            </>
          ) : (
            <div className="flex aspect-video flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card p-6 text-center">
              <p className="font-display text-base font-extrabold">
                لا توجد دروس في هذا الكورس بعد
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                أضف أول درس الآن بلصق رابط فيديو خارجي مباشر (MP4 / R2 / B2 / HLS).
              </p>
              <button
                type="button"
                onClick={() =>
                  setLessonModalState({
                    open: true,
                    lesson: null,
                    defaultSectionId: course.sections[0]?.id,
                  })
                }
                className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-5 text-xs font-extrabold text-primary-foreground"
              >
                <Plus className="size-4" />
                <span>إضافة أول درس</span>
              </button>
            </div>
          )}
        </div>

        {/* Right/Bottom Curriculum List Column */}
        <section
          aria-label="منهج الكورس والدروس"
          className="space-y-3 lg:col-span-5"
        >
          <div className="rounded-2xl border border-border bg-card p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-extrabold">محتوى الكورس</h2>
                <p className="mt-0.5 text-[11.5px] font-medium text-muted-foreground tabular-nums">
                  {stats.completedLessons} من {stats.totalLessons} دروس مكتملة · {stats.percent}%
                </p>
              </div>

              <div className="flex items-center gap-1 rounded-xl border border-border bg-muted/70 p-1">
                <button
                  type="button"
                  onClick={() => setCurriculumMode("sections")}
                  className={cn(
                    "min-h-[32px] rounded-lg px-2.5 text-[11px] font-bold transition whitespace-nowrap",
                    curriculumMode === "sections"
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  فصول
                </button>
                <button
                  type="button"
                  onClick={() => setCurriculumMode("episodes")}
                  className={cn(
                    "inline-flex min-h-[32px] items-center gap-1 rounded-lg px-2.5 text-[11px] font-bold transition whitespace-nowrap",
                    curriculumMode === "episodes"
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <ListOrdered className="size-3" />
                  <span>مرقّمة</span>
                </button>
              </div>
            </div>

            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-all duration-300"
                style={{ width: `${stats.percent}%` }}
              />
            </div>

            {/* Inline Quick Section Creator */}
            {addingSectionTitle !== null ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!addingSectionTitle.trim()) return;
                  upsertCourseSection(course.id, { title: addingSectionTitle.trim() });
                  setAddingSectionTitle(null);
                  toast.success("تمت إضافة الفصل الجديد");
                }}
                className="mt-3 flex items-center gap-2 border-t border-border pt-3"
              >
                <input
                  type="text"
                  value={addingSectionTitle}
                  onChange={(e) => setAddingSectionTitle(e.target.value)}
                  placeholder="اسم الفصل الجديد..."
                  className="h-9 flex-1 rounded-lg border border-input bg-background px-3 text-xs outline-none focus:border-primary"
                />
                <button
                  type="submit"
                  className="h-9 rounded-lg bg-primary px-3 text-xs font-bold text-primary-foreground"
                >
                  حفظ
                </button>
                <button
                  type="button"
                  onClick={() => setAddingSectionTitle(null)}
                  className="h-9 rounded-lg border border-border px-2.5 text-xs font-semibold text-muted-foreground"
                >
                  إلغاء
                </button>
              </form>
            ) : (
              <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-[11px]">
                <button
                  type="button"
                  onClick={() => setAddingSectionTitle("")}
                  className="inline-flex items-center gap-1 font-bold text-primary hover:underline"
                >
                  <FolderPlus className="size-3.5" />
                  <span>إضافة فصل جديد</span>
                </button>
                <span className="text-muted-foreground tabular-nums">
                  {formatCourseTotalDuration(stats.totalDurationSec)}
                </span>
              </div>
            )}
          </div>

          {curriculumMode === "episodes" ? (
            <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
              {course.lessons.map((lesson, idx) => renderLessonRow(lesson, idx))}
            </div>
          ) : (
            <div className="space-y-3">
              {course.sections.map((section) => {
                const sectionLessons = course.lessons.filter(
                  (l) => l.sectionId === section.id,
                );
                return (
                  <div
                    key={section.id}
                    className="overflow-hidden rounded-2xl border border-border bg-card"
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-border bg-muted/40 px-4 py-3">
                      <h3 className="text-xs font-extrabold text-foreground sm:text-sm">
                        {section.title}
                      </h3>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
                          {sectionLessons.length} دروس
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setLessonModalState({
                              open: true,
                              lesson: null,
                              defaultSectionId: section.id,
                            })
                          }
                          aria-label={`إضافة درس في ${section.title}`}
                          title="إضافة درس هنا"
                          className="grid size-7 place-items-center rounded-lg border border-border bg-background text-primary transition hover:bg-primary/10"
                        >
                          <Plus className="size-3.5" />
                        </button>
                      </div>
                    </div>

                    {sectionLessons.length === 0 ? (
                      <div className="px-4 py-5 text-center text-xs text-muted-foreground">
                        لا توجد دروس في هذا الفصل بعد.
                      </div>
                    ) : (
                      <div className="divide-y divide-border">
                        {sectionLessons.map((lesson) => {
                          const globalIdx = course.lessons.findIndex(
                            (l) => l.id === lesson.id,
                          );
                          return renderLessonRow(lesson, globalIdx);
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {editingCourse && (
        <CourseFormModal
          initialCourse={course}
          onClose={() => setEditingCourse(false)}
          onSave={(data) => {
            upsertCourse(data);
            setEditingCourse(false);
            toast.success("تم تحديث بيانات الكورس");
          }}
        />
      )}

      {lessonModalState.open && (
        <LessonFormModal
          sections={course.sections}
          initialLesson={lessonModalState.lesson}
          defaultSectionId={lessonModalState.defaultSectionId}
          onClose={() => setLessonModalState({ open: false })}
          onCreateSection={(secTitle) => {
            const updated = upsertCourseSection(course.id, { title: secTitle });
            return updated?.sections[updated.sections.length - 1]?.id ?? null;
          }}
          onSave={(data) => {
            const updated = upsertLessonInCourse(course.id, data);
            if (!data.id && updated && updated.lessons.length > 0) {
              const newest = updated.lessons[updated.lessons.length - 1];
              setSelectedLessonId(newest.id);
            }
            setLessonModalState({ open: false });
            toast.success(data.id ? "تم تحديث الدرس" : "تمت إضافة الدرس بنجاح");
          }}
        />
      )}
    </main>
  );
}
