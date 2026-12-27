import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookmarkPlus,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Edit3,
  FolderPlus,
  ListOrdered,
  Lock,
  MessageSquare,
  Plus,
  Settings2,
  Trash2,
  Unlock,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";
import { CourseFormModal, LessonFormModal } from "../components/CourseBuilderModals";
import { CourseMessagesDrawer } from "../components/CourseMessagesDrawer";
import { CourseVideoPlayer } from "../components/CourseVideoPlayer";
import { CourseCertificateModal } from "../components/courses/CourseCertificateModal";
import {
  CoursesAuthGuard,
  useCoursesEntitlement,
} from "../components/courses/CoursesAuthGuard";
import { CourseDiscussionBoard } from "../components/courses/CourseDiscussionBoard";
import { CourseLearningToolkit } from "../components/courses/CourseLearningToolkit";
import {
  LessonCheckpointGateOverlay,
  LessonCheckpointsSection,
} from "../components/courses/LessonCheckpointsSection";
import { useAuth } from "../lib/auth";
import { COURSE_TEXT_LIMITS, sanitizeText } from "../lib/coursesSecurity";
import {
  buildWatermarkIdentity,
  getOrCreateVideoDeviceId,
  requestSignedPlaybackUrl,
} from "../lib/videoSecurity";
import {
  addLessonNote,
  computeCourseStats,
  deleteLessonFromCourse,
  deleteLessonNote,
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
import {
  issueCourseCertificate,
  useCoursesSuperState,
  type IssuedCertificate,
} from "../lib/coursesSuperStore";
import {
  updateLessonMaxWatched,
  useLessonCheckpoints,
  type LessonCheckpoint,
} from "../lib/lessonCheckpointsStore";
import { cn } from "../lib/utils";

type CurriculumMode = "episodes" | "sections";

function getInitials(name?: string | null): string {
  const clean = (name || "").trim();
  if (!clean) return "أ";
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2);
  return `${parts[0][0]}${parts[1][0]}`;
}

export function CourseDetailPage() {
  return (
    <CoursesAuthGuard
      requireAdmin
      title="هذه الصفحة متاحة للمطوّر فقط"
      description="منصة الكورسات قيد الاختبار الداخلي حالياً ولا تظهر لحسابات المتعلّمين."
    >
      <CourseDetailPageInner />
    </CoursesAuthGuard>
  );
}

function CourseDetailPageInner() {
  const { courseId = "" } = useParams<{ courseId: string }>();
  const { user, profile } = useAuth();
  const { canManage: isDev } = useCoursesEntitlement();
  const { courses, progressMap, messagesMap, notesMap } = useCoursesCatalog();
  const superState = useCoursesSuperState(courses);
  const checkpointsStore = useLessonCheckpoints();

  const course = useMemo(
    () => courses.find((c) => c.id === courseId) ?? null,
    [courses, courseId],
  );
  const progress = course ? progressMap[course.id] : undefined;

  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [curriculumMode, setCurriculumMode] = useState<CurriculumMode>("episodes");
  const [manageMode, setManageMode] = useState(false);
  const [editingCourse, setEditingCourse] = useState(false);
  const [messagesOpen, setMessagesOpen] = useState(false);
  const [certModal, setCertModal] = useState<IssuedCertificate | null>(null);
  const [activeCheckpointGate, setActiveCheckpointGate] = useState<{
    checkpoint: LessonCheckpoint;
    isPreview: boolean;
  } | null>(null);
  const [pauseRequest, setPauseRequest] = useState<number | null>(null);
  const [resumeRequest, setResumeRequest] = useState<number | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const currentTimeSecRef = useRef(0);
  const [seekToRequest, setSeekToRequest] = useState<{
    sec: number;
    nonce: number;
  } | null>(null);
  const [tokenRefreshNonce, setTokenRefreshNonce] = useState(0);
  const [playbackLease, setPlaybackLease] = useState<{
    lessonKey: string;
    playbackUrl: string;
    expiresAtMs: number | null;
    loading: boolean;
    error: string | null;
  }>({
    lessonKey: "",
    playbackUrl: "",
    expiresAtMs: null,
    loading: false,
    error: null,
  });
  const deviceId = useMemo(() => getOrCreateVideoDeviceId(), []);
  const watermarkText = useMemo(
    () => buildWatermarkIdentity({ user, profile, deviceId }),
    [user, profile, deviceId],
  );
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

  const resolvedActiveLesson = course
    ? (course.lessons.find((l) => l.id === selectedLessonId) ?? course.lessons[0] ?? null)
    : null;
  const activeLessonKey =
    course && resolvedActiveLesson ? `${course.id}::${resolvedActiveLesson.id}` : "";
  const activeLessonSource = resolvedActiveLesson?.videoUrl ?? "";

  useEffect(() => {
    if (!course || !resolvedActiveLesson) {
      setPlaybackLease({
        lessonKey: "",
        playbackUrl: "",
        expiresAtMs: null,
        loading: false,
        error: null,
      });
      return;
    }

    const controller = new AbortController();
    let cancelled = false;
    const reqCourseId = course.id;
    const reqLessonId = resolvedActiveLesson.id;

    setPlaybackLease((prev) => {
      const isSameLesson = prev.lessonKey === activeLessonKey;
      return {
        lessonKey: activeLessonKey,
        playbackUrl: isSameLesson ? prev.playbackUrl : "",
        expiresAtMs: isSameLesson ? prev.expiresAtMs : null,
        loading: !isSameLesson || !prev.playbackUrl,
        error: null,
      };
    });

    void requestSignedPlaybackUrl({
      courseId: reqCourseId,
      lessonId: reqLessonId,
      user,
      deviceId,
      fallbackUrl: activeLessonSource,
      signal: controller.signal,
    })
      .then((res) => {
        if (cancelled) return;
        if (res.ok) {
          setPlaybackLease({
            lessonKey: activeLessonKey,
            playbackUrl: res.lease.playbackUrl,
            expiresAtMs: res.lease.expiresAtMs,
            loading: false,
            error: null,
          });
        } else {
          setPlaybackLease({
            lessonKey: activeLessonKey,
            playbackUrl: "",
            expiresAtMs: null,
            loading: false,
            error: res.error,
          });
        }
      })
      .catch((err) => {
        if (cancelled || (err instanceof DOMException && err.name === "AbortError")) return;
        setPlaybackLease({
          lessonKey: activeLessonKey,
          playbackUrl: "",
          expiresAtMs: null,
          loading: false,
          error: "تعذّر تجهيز رابط التشغيل المؤقت حالياً — حاول مجدداً.",
        });
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [activeLessonKey, activeLessonSource, user?.id, deviceId, tokenRefreshNonce]);

  const effectiveManageMode = isDev && manageMode;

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
          className="mt-5 inline-flex h-11 items-center justify-center rounded-xl bg-[#231914] px-5 text-xs font-extrabold text-[#FAF4EC] dark:bg-[#B86A3D] dark:text-white"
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

  const isActiveCompleted = activeLesson ? completedSet.has(activeLesson.id) : false;
  const savedLessonPos = activeLesson
    ? progress?.lessonPositions[activeLesson.id]?.positionSec ?? 0
    : 0;
  const activeNotes = activeLesson
    ? [...(notesMap[`${course.id}::${activeLesson.id}`] ?? [])].sort(
        (a, b) => a.timestampSec - b.timestampSec,
      )
    : [];

  // Checkpoints for the active lesson sorted by timestamp
  const activeLessonCheckpoints = activeLesson
    ? checkpointsStore.checkpoints
        .filter((c) => c.courseId === course.id && c.lessonId === activeLesson.id)
        .sort((a, b) => a.triggerSec - b.triggerSec)
    : [];

  // Earliest unpassed checkpoint with at least 1 question gates forward playback!
  const nextBlockingCheckpoint =
    activeLessonCheckpoints.find(
      (cp) => cp.questions.length > 0 && !checkpointsStore.passed[cp.id],
    ) ?? null;

  // Max 3 uncompleted lessons ahead rule (a student cannot open a 4th uncompleted lesson without completing one!)
  const MAX_UNCOMPLETED_ALLOWED = 3;
  const isLessonCapBlocked = (lessonIndex: number): boolean => {
    const targetLesson = course.lessons[lessonIndex];
    if (!targetLesson || completedSet.has(targetLesson.id)) return false;
    let uncompletedBefore = 0;
    for (let i = 0; i < lessonIndex; i += 1) {
      if (!completedSet.has(course.lessons[i].id)) {
        uncompletedBefore += 1;
      }
    }
    return uncompletedBefore >= MAX_UNCOMPLETED_ALLOWED;
  };

  const handleSelectLesson = (lesson: CourseLesson) => {
    if (lesson.locked && !effectiveManageMode) {
      toast.error("هذا الدرس مقفل حالياً — فعّل وضع الإدارة لمعاينته أو فتحه.");
      return;
    }
    const idx = course.lessons.findIndex((l) => l.id === lesson.id);
    if (!effectiveManageMode && idx >= 0 && isLessonCapBlocked(idx)) {
      toast.error(
        "لديك 3 محاضرات غير مكتملة قبل هذه المحاضرة — أكمل محاضرة واحدة على الأقل لتتمكن من المتابعة.",
      );
      return;
    }
    setSelectedLessonId(lesson.id);
    setCourseLastLesson(course.id, lesson.id);
    currentTimeSecRef.current = progress?.lessonPositions[lesson.id]?.positionSec ?? 0;
    if (lesson.locked && effectiveManageMode) {
      toast.info("تنبيه مطوّر: هذا الدرس مضبوط كمقفل أمام الطلاب.");
    }
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNote = sanitizeText(noteDraft, COURSE_TEXT_LIMITS.NOTE);
    if (!activeLesson || !cleanNote) return;
    addLessonNote({
      courseId: course.id,
      lessonId: activeLesson.id,
      timestampSec: currentTimeSecRef.current,
      text: cleanNote,
    });
    setNoteDraft("");
    toast.success("تم حفظ الملاحظة عند التوقيت الحالي");
  };

  const renderLessonRow = (lesson: CourseLesson, globalIndex: number) => {
    const isActive = activeLesson?.id === lesson.id;
    const isDone = completedSet.has(lesson.id);
    const capBlocked = !effectiveManageMode && isLessonCapBlocked(globalIndex);
    const displayDur = Math.max(
      lesson.durationSec,
      progress?.lessonPositions[lesson.id]?.durationSec ?? 0,
    );

    return (
      <div
        key={lesson.id}
        className={cn(
          "relative transition",
          isActive
            ? "bg-[#B86A3D]/10 dark:bg-[#B86A3D]/16"
            : "hover:bg-muted/45",
        )}
      >
        {/* Subtle thin right active indicator */}
        {isActive && (
          <span
            aria-hidden="true"
            className="absolute inset-y-2 right-0 w-[3px] rounded-l-full bg-[#B86A3D]"
          />
        )}

        <div className="flex items-start gap-3 px-4 py-3.5">
          <button
            type="button"
            onClick={() => handleSelectLesson(lesson)}
            className="flex min-w-0 flex-1 items-start gap-3 text-right"
          >
            <span
              dir="ltr"
              className={cn(
                "mt-0.5 shrink-0 font-mono text-xs font-extrabold tabular-nums",
                isActive
                  ? "text-[#9E522B] dark:text-[#E5B885]"
                  : lesson.locked
                    ? "text-muted-foreground/55"
                    : "text-muted-foreground",
              )}
            >
              {String(globalIndex + 1).padStart(2, "0")}
            </span>

            <div className="min-w-0 flex-1">
              <div className="flex items-start gap-1.5">
                {(lesson.locked || capBlocked) && !isDone && (
                  <Lock className="mt-0.5 size-3.5 shrink-0 text-amber-600/80 dark:text-amber-400/80" />
                )}
                <p
                  className={cn(
                    "text-[13.5px] leading-snug font-bold",
                    isActive
                      ? "text-foreground"
                      : lesson.locked || capBlocked
                        ? "text-muted-foreground"
                        : "text-foreground/90",
                  )}
                >
                  {lesson.title}
                </p>
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                {isDone ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-[#9E522B] dark:text-[#E5B885]">
                    <Check className="size-3" />
                    <span>مكتمل</span>
                  </span>
                ) : isActive ? (
                  <span className="font-semibold text-[#9E522B] dark:text-[#E5B885]">
                    قيد التشغيل
                  </span>
                ) : capBlocked ? (
                  <span className="font-semibold text-amber-700 dark:text-amber-300">
                    أكمل محاضرة سابقة لفتحها
                  </span>
                ) : lesson.locked ? (
                  <span>مقفل</span>
                ) : (
                  <span>متاح</span>
                )}
              </div>
            </div>

            {displayDur > 0 && (
              <span
                dir="ltr"
                className="mt-0.5 shrink-0 font-mono text-[11.5px] font-semibold text-muted-foreground tabular-nums"
              >
                {formatVideoTimestamp(displayDur)}
              </span>
            )}
          </button>
        </div>

        {/* Admin controls shown cleanly only when manageMode is enabled */}
        {effectiveManageMode && (
          <div className="flex items-center justify-end gap-1 border-t border-border/60 bg-background/50 px-3 py-2">
            <button
              type="button"
              disabled={globalIndex === 0}
              onClick={() => moveLessonInCourse(course.id, lesson.id, "up")}
              aria-label="تحريك للأعلى"
              className="grid size-8 place-items-center rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground disabled:opacity-35"
            >
              <ChevronUp className="size-3.5" />
            </button>
            <button
              type="button"
              disabled={globalIndex === course.lessons.length - 1}
              onClick={() => moveLessonInCourse(course.id, lesson.id, "down")}
              aria-label="تحريك للأسفل"
              className="grid size-8 place-items-center rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground disabled:opacity-35"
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
                toast.success(lesson.locked ? "تم فتح الدرس" : "تم قفل الدرس");
              }}
              aria-label={lesson.locked ? "فتح الدرس" : "قفل الدرس"}
              className="grid size-8 place-items-center rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground"
            >
              {lesson.locked ? <Unlock className="size-3.5" /> : <Lock className="size-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => setLessonModalState({ open: true, lesson })}
              aria-label="تعديل الدرس"
              className="grid size-8 place-items-center rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground"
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
              className="grid size-8 place-items-center rounded-lg border border-border bg-card text-destructive hover:bg-destructive/10"
            >
              <Trash2 className="size-3.5" />
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <main
      dir="rtl"
      className="mx-auto min-h-screen w-full max-w-6xl overflow-x-clip px-4 pb-28 pt-4 text-foreground sm:px-6 sm:pt-6"
    >
      {/* Calm Minimal Header */}
      <header className="flex items-center justify-between gap-3 pb-4">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            to="/courses"
            aria-label="العودة"
            className="grid size-10 shrink-0 place-items-center rounded-2xl border border-border bg-card text-foreground transition hover:bg-muted active:scale-95"
          >
            <ArrowRight className="size-4.5" />
          </Link>
          <div className="min-w-0">
            <p className="font-display text-sm font-extrabold leading-tight text-foreground">
              العودة
            </p>
            <p className="truncate text-[11.5px] font-medium text-muted-foreground">
              {course.title}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden text-[11px] font-bold text-[#9E522B] dark:text-[#E5B885] sm:inline whitespace-nowrap">
            للمطوّر فقط
          </span>
          <button
            type="button"
            onClick={() => setManageMode((v) => !v)}
            className={cn(
              "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition whitespace-nowrap",
              manageMode
                ? "border-[#231914] bg-[#231914] text-[#FAF4EC] dark:border-[#E5B885] dark:bg-[#E5B885] dark:text-[#231914]"
                : "border-border bg-card text-foreground hover:bg-muted",
            )}
          >
            <Settings2 className="size-3.5" />
            <span>{manageMode ? "إنهاء الإدارة" : "إدارة"}</span>
          </button>
        </div>
      </header>

      {/* Main Split: Theater + Curriculum */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Video Theater & Notes */}
        <div className="space-y-5 lg:col-span-7">
          {activeLesson ? (
            <>
              <CourseVideoPlayer
                src={
                  playbackLease.lessonKey === activeLessonKey
                    ? playbackLease.playbackUrl
                    : ""
                }
                poster={course.useEditorialArt ? undefined : course.thumbnailUrl}
                title={activeLesson.title}
                initialPositionSec={savedLessonPos}
                seekToRequest={seekToRequest}
                pauseRequest={pauseRequest}
                resumeRequest={resumeRequest}
                watermarkText={watermarkText}
                playbackExpiresAtMs={
                  playbackLease.lessonKey === activeLessonKey
                    ? playbackLease.expiresAtMs
                    : null
                }
                isResolvingSource={
                  playbackLease.lessonKey !== activeLessonKey || playbackLease.loading
                }
                externalError={
                  playbackLease.lessonKey === activeLessonKey ? playbackLease.error : null
                }
                onRequestTokenRefresh={() => setTokenRefreshNonce((n) => n + 1)}
                checkpointMarkers={activeLessonCheckpoints.map((cp) => ({
                  id: cp.id,
                  sec: cp.triggerSec,
                  title: cp.title,
                  passed: Boolean(checkpointsStore.passed[cp.id]),
                }))}
                blockedMaxSec={
                  !effectiveManageMode && nextBlockingCheckpoint
                    ? nextBlockingCheckpoint.triggerSec
                    : null
                }
                onCheckpointHit={() => {
                  if (!nextBlockingCheckpoint) return;
                  updateLessonMaxWatched(
                    course.id,
                    activeLesson.id,
                    nextBlockingCheckpoint.triggerSec,
                  );
                  setPauseRequest(Date.now());
                  setActiveCheckpointGate({
                    checkpoint: nextBlockingCheckpoint,
                    isPreview: false,
                  });
                }}
                onTimeChange={(sec) => {
                  currentTimeSecRef.current = sec;
                  updateLessonMaxWatched(course.id, activeLesson.id, sec);
                }}
                onProgressSave={(pos, dur) =>
                  saveLessonPlaybackPosition(course.id, activeLesson.id, pos, dur)
                }
                onEnded={() => {
                  if (nextBlockingCheckpoint) {
                    toast.info("أجب على اختبار منتصف المحاضرة أولاً لإتمام الدرس.");
                    return;
                  }
                  toggleLessonCompleted(course.id, activeLesson.id, true);
                  toast.success("أحسنت! تم تحديد الدرس كمكتمل تلقائياً");
                }}
                onEditUrl={() =>
                  setLessonModalState({ open: true, lesson: activeLesson })
                }
              />

              {/* Headline & Quiet Metadata */}
              <div>
                <h1 className="font-display text-xl font-extrabold leading-snug tracking-tight text-foreground sm:text-2xl">
                  {activeLesson.title}
                </h1>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-medium text-muted-foreground">
                  <span className="grid size-6 place-items-center rounded-full bg-[#231914] text-[10px] font-bold text-[#E5B885]">
                    {getInitials(course.instructor)}
                  </span>
                  <span className="font-bold text-foreground/90">{course.instructor}</span>
                  {activeLesson.durationSec > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {formatCourseTotalDuration(activeLesson.durationSec)}
                      </span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>{course.category}</span>
                </div>

                {activeLesson.description && (
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    {activeLesson.description}
                  </p>
                )}

                {/* Balanced Dual Action Buttons */}
                <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    disabled={!nextLesson}
                    onClick={() => nextLesson && handleSelectLesson(nextLesson)}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#231914] px-5 text-sm font-extrabold text-[#FAF4EC] shadow-xs transition hover:opacity-95 active:scale-[0.98] disabled:opacity-40 dark:bg-[#B86A3D] dark:text-white"
                  >
                    <span>الدرس التالي</span>
                    <ArrowLeft className="size-4" />
                  </button>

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
                      "inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border px-5 text-sm font-extrabold transition active:scale-[0.98]",
                      isActiveCompleted
                        ? "border-[#B86A3D]/60 bg-[#B86A3D]/12 text-[#9E522B] dark:text-[#E5B885]"
                        : "border-border bg-card text-foreground hover:border-[#B86A3D]/50",
                    )}
                  >
                    {isActiveCompleted ? (
                      <CheckCircle2 className="size-4.5" />
                    ) : (
                      <Check className="size-4.5" />
                    )}
                    <span>{isActiveCompleted ? "تم الإكمال" : "تحديد كمكتمل"}</span>
                  </button>
                </div>

                {/* Quiet Secondary Links */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                  <button
                    type="button"
                    disabled={!prevLesson}
                    onClick={() => prevLesson && handleSelectLesson(prevLesson)}
                    className="inline-flex items-center gap-1 text-muted-foreground transition hover:text-foreground disabled:opacity-35"
                  >
                    <ArrowRight className="size-3.5" />
                    <span>الدرس السابق</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (stats.percent < 100) {
                        toast.info("أكمل جميع دروس الكورس بنسبة 100% لإصدار شهادتك.");
                        return;
                      }
                      const bestQuiz = superState.quizAttempts
                        .filter((a) => a.courseId === course.id)
                        .reduce((max, a) => Math.max(max, a.percent), 0);
                      const cert = issueCourseCertificate(courses, {
                        courseId: course.id,
                        courseTitle: course.title,
                        instructor: course.instructor,
                        studentName: profile?.name?.trim() || "متعلّم نيرفا",
                        quizPercent: bestQuiz > 0 ? bestQuiz : undefined,
                      });
                      if (cert) setCertModal(cert);
                    }}
                    className="inline-flex items-center gap-1.5 text-amber-700 transition hover:underline dark:text-amber-300"
                  >
                    <Award className="size-3.5" />
                    <span>{stats.percent >= 100 ? "استلم شهادتك" : "الشهادة (عند الإكمال)"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMessagesOpen(true)}
                    className="inline-flex items-center gap-1.5 text-[#9E522B] transition hover:underline dark:text-[#E5B885]"
                  >
                    <MessageSquare className="size-3.5" />
                    <span>مراسلة الأستاذ</span>
                  </button>
                </div>
              </div>

              {/* Timestamped Lesson Notes */}
              <section
                aria-label="ملاحظاتي على الدرس"
                className="rounded-3xl border border-border bg-card p-4 sm:p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-sm font-extrabold sm:text-base">
                    ملاحظاتي على الدرس
                  </h2>
                  <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
                    {activeNotes.length} ملاحظات
                  </span>
                </div>

                <form onSubmit={handleAddNote} className="mt-3 flex items-center gap-2">
                  <input
                    type="text"
                    value={noteDraft}
                    maxLength={COURSE_TEXT_LIMITS.NOTE}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder="دوّن جملة أو فكرة عند لحظة الفيديو الحالية..."
                    className="h-11 flex-1 rounded-xl border border-input bg-background px-3.5 text-sm outline-none focus:border-[#B86A3D]"
                  />
                  <button
                    type="submit"
                    disabled={!noteDraft.trim()}
                    className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-[#231914] px-4 text-xs font-extrabold text-[#FAF4EC] transition active:scale-95 disabled:opacity-40 dark:bg-[#B86A3D] dark:text-white whitespace-nowrap"
                  >
                    <BookmarkPlus className="size-4" />
                    <span className="hidden sm:inline">حفظ</span>
                  </button>
                </form>

                {activeNotes.length > 0 && (
                  <ul className="mt-3 divide-y divide-border/70">
                    {activeNotes.map((note) => (
                      <li
                        key={note.id}
                        className="flex items-start justify-between gap-3 py-2.5 first:pt-1 last:pb-0"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setSeekToRequest({
                              sec: note.timestampSec,
                              nonce: Date.now(),
                            })
                          }
                          className="flex min-w-0 flex-1 items-start gap-2.5 text-right transition hover:opacity-85"
                        >
                          <span
                            dir="ltr"
                            className="mt-0.5 shrink-0 rounded-lg bg-[#B86A3D]/14 px-2 py-0.5 font-mono text-[11px] font-bold text-[#9E522B] tabular-nums dark:text-[#E5B885]"
                          >
                            {formatVideoTimestamp(note.timestampSec)}
                          </span>
                          <span className="text-xs leading-relaxed text-foreground">
                            {note.text}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            deleteLessonNote(course.id, activeLesson.id, note.id)
                          }
                          aria-label="حذف الملاحظة"
                          className="grid size-7 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {/* In-Lesson Timestamped Checkpoints (MCQ, T/F, Fill-in-blank, Complete Sentence) */}
              <LessonCheckpointsSection
                courseId={course.id}
                lessonId={activeLesson.id}
                canEdit={isDev}
                getCurrentVideoSec={() => currentTimeSecRef.current}
                onOpenCheckpoint={(cp, isPreview) => {
                  setPauseRequest(Date.now());
                  setActiveCheckpointGate({ checkpoint: cp, isPreview });
                }}
              />

              {/* Super-Platform Interactive Learning Toolkit */}
              <CourseLearningToolkit
                courses={courses}
                course={course}
                activeLessonTitle={activeLesson?.title}
                studentName={profile?.name?.trim() || "متعلّم نيرفا"}
              />

              {/* Dedicated Interactive Lesson & Course Discussion Board */}
              <CourseDiscussionBoard
                courses={courses}
                course={course}
                activeLessonId={activeLesson?.id ?? null}
                activeLessonTitle={activeLesson?.title}
                studentName={profile?.name?.trim() || "متعلّم نيرفا"}
                canModerate={isDev}
                getCurrentVideoSec={() => currentTimeSecRef.current}
                onSeekToSec={(sec) =>
                  setSeekToRequest({ sec, nonce: Date.now() })
                }
              />
            </>
          ) : (
            <>
              <div className="flex aspect-video flex-col items-center justify-center rounded-3xl border border-dashed border-border bg-card p-6 text-center">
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
                  className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#231914] px-5 text-xs font-extrabold text-[#FAF4EC] dark:bg-[#B86A3D] dark:text-white"
                >
                  <Plus className="size-4" />
                  <span>إضافة أول درس</span>
                </button>
              </div>

              {/* Course-level Discussion Board even before lessons are added */}
              <CourseDiscussionBoard
                courses={courses}
                course={course}
                studentName={profile?.name?.trim() || "متعلّم نيرفا"}
                canModerate={isDev}
              />
            </>
          )}
        </div>

        {/* Clean Numbered Curriculum Column */}
        <section
          aria-label="قائمة الدروس"
          className="space-y-3 lg:col-span-5"
        >
          <div className="flex items-center justify-between gap-2 px-1">
            <div>
              <h2 className="font-display text-base font-extrabold sm:text-lg">
                قائمة الدروس
                <span className="ms-1.5 text-xs font-semibold text-muted-foreground tabular-nums">
                  ({stats.totalLessons} حلقة)
                </span>
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[11.5px] font-medium text-muted-foreground tabular-nums">
                تم إكمال {stats.completedLessons} من {stats.totalLessons}
              </span>
            </div>
          </div>

          {/* Slim Progress Track + View Toggle */}
          <div className="flex items-center justify-between gap-3 px-1">
            <div className="h-[4px] flex-1 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-[#B86A3D] transition-all duration-300"
                style={{ width: `${stats.percent}%` }}
              />
            </div>

            <div className="inline-flex shrink-0 rounded-xl border border-border bg-muted/65 p-0.5">
              <button
                type="button"
                onClick={() => setCurriculumMode("episodes")}
                className={cn(
                  "inline-flex min-h-[28px] items-center gap-1 rounded-lg px-2.5 text-[11px] font-bold transition whitespace-nowrap",
                  curriculumMode === "episodes"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <ListOrdered className="size-3" />
                <span>مرقّمة</span>
              </button>
              <button
                type="button"
                onClick={() => setCurriculumMode("sections")}
                className={cn(
                  "min-h-[28px] rounded-lg px-2.5 text-[11px] font-bold transition whitespace-nowrap",
                  curriculumMode === "sections"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                فصول
              </button>
            </div>
          </div>

          {/* Admin Toolbar (visible only in manageMode) */}
          {effectiveManageMode && (
            <div className="space-y-2 rounded-2xl border border-dashed border-[#B86A3D]/45 bg-card p-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setLessonModalState({
                      open: true,
                      lesson: null,
                      defaultSectionId: activeLesson?.sectionId ?? course.sections[0]?.id,
                    })
                  }
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#231914] px-3 text-xs font-bold text-[#FAF4EC] dark:bg-[#B86A3D] dark:text-white"
                >
                  <Plus className="size-3.5" />
                  <span>إضافة درس</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditingCourse(true)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-border bg-background px-3 text-xs font-bold text-foreground"
                >
                  <Edit3 className="size-3.5" />
                  <span>تعديل الكورس</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAddingSectionTitle("")}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-border bg-background px-3 text-xs font-bold text-foreground"
                >
                  <FolderPlus className="size-3.5" />
                  <span>فصل جديد</span>
                </button>
              </div>

              {addingSectionTitle !== null && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!addingSectionTitle.trim()) return;
                    upsertCourseSection(course.id, { title: addingSectionTitle.trim() });
                    setAddingSectionTitle(null);
                    toast.success("تمت إضافة الفصل الجديد");
                  }}
                  className="flex items-center gap-2 pt-1"
                >
                  <input
                    type="text"
                    value={addingSectionTitle}
                    onChange={(e) => setAddingSectionTitle(e.target.value)}
                    placeholder="اسم الفصل الجديد..."
                    className="h-9 flex-1 rounded-lg border border-input bg-background px-3 text-xs outline-none focus:border-[#B86A3D]"
                  />
                  <button
                    type="submit"
                    className="h-9 rounded-lg bg-[#B86A3D] px-3 text-xs font-bold text-white"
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
              )}
            </div>
          )}

          {/* Curriculum List */}
          {curriculumMode === "episodes" ? (
            <div className="divide-y divide-border/80 overflow-hidden rounded-3xl border border-border bg-card">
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
                    className="overflow-hidden rounded-3xl border border-border bg-card"
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-border/80 bg-muted/35 px-4 py-3">
                      <h3 className="text-xs font-extrabold text-foreground sm:text-sm">
                        {section.title}
                      </h3>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
                          {sectionLessons.length} دروس
                        </span>
                        {effectiveManageMode && (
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
                            className="grid size-7 place-items-center rounded-lg border border-border bg-background text-[#9E522B] dark:text-[#E5B885]"
                          >
                            <Plus className="size-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {sectionLessons.length === 0 ? (
                      <div className="px-4 py-5 text-center text-xs text-muted-foreground">
                        لا توجد دروس في هذا الفصل بعد.
                      </div>
                    ) : (
                      <div className="divide-y divide-border/80">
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

      {messagesOpen && (
        <CourseMessagesDrawer
          role="student"
          courses={[course]}
          messagesMap={messagesMap}
          initialCourseId={course.id}
          studentName={profile?.name?.trim() || "متعلّم نيرفا"}
          onClose={() => setMessagesOpen(false)}
        />
      )}

      {certModal && (
        <CourseCertificateModal
          certificate={certModal}
          onClose={() => setCertModal(null)}
        />
      )}

      {activeCheckpointGate && (
        <LessonCheckpointGateOverlay
          checkpoint={activeCheckpointGate.checkpoint}
          isPreview={activeCheckpointGate.isPreview}
          onClosePreview={() => setActiveCheckpointGate(null)}
          onPassed={() => {
            const wasPreview = activeCheckpointGate.isPreview;
            setActiveCheckpointGate(null);
            if (!wasPreview) {
              setResumeRequest(Date.now());
            }
          }}
        />
      )}
    </main>
  );
}
