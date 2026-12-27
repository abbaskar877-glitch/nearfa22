import React, { useEffect, useMemo, useState } from "react";
import {
  Award,
  Bell,
  BellOff,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Flame,
  Layers,
  Pause,
  Play,
  Plus,
  Radio,
  RotateCcw,
  Route,
  Sparkles,
  Trash2,
  Trophy,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { sanitizeHexColor } from "../../lib/coursesSecurity";
import type { Course, CoursesProgressMap } from "../../lib/coursesStore";
import { computeCourseStats, formatCompactCount } from "../../lib/coursesStore";
import {
  addWeeklyTask,
  deleteWeeklyTask,
  logPomodoroMinutes,
  rateFlashcard,
  toggleLiveSessionBooking,
  toggleLiveSessionReminder,
  toggleTrackEnrollment,
  toggleWeeklyTask,
  updateDailyStudyTarget,
  useCoursesSuperState,
} from "../../lib/coursesSuperStore";
import { cn } from "../../lib/utils";

const WEEK_DAYS_AR = ["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];

function formatTimer(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

// ============================================================
// 1. Learning Tracks & Specializations (المسارات التعليمية)
// ============================================================
export function CourseTracksPanel({
  courses,
  progressMap,
}: {
  courses: Course[];
  progressMap: CoursesProgressMap;
}) {
  const superState = useCoursesSuperState(courses);

  return (
    <section aria-label="المسارات التعليمية" className="space-y-4">
      <div>
        <h2 className="font-display text-lg font-extrabold">المسارات والباقات التعليمية</h2>
        <p className="text-xs text-muted-foreground">
          خطط دراسية متكاملة تجمع عدة دورات بترتيب واضح للوصول لإتقان كامل.
        </p>
      </div>

      <div className="space-y-4">
        {superState.tracks.map((track) => {
          const trackCourses = track.courseIds
            .map((id) => courses.find((c) => c.id === id))
            .filter((c): c is Course => Boolean(c));
          const avgPct =
            trackCourses.length > 0
              ? Math.round(
                  trackCourses.reduce(
                    (sum, c) => sum + computeCourseStats(c, progressMap[c.id]).percent,
                    0,
                  ) / trackCourses.length,
                )
              : 0;

          return (
            <article
              key={track.id}
              className="overflow-hidden rounded-[26px] border border-[#E4D6C4] bg-white shadow-xs dark:border-[#34261E] dark:bg-[#1E1510]"
            >
              <div
                className="relative p-5 text-[#FAF4EC]"
                style={{
                  background: `linear-gradient(135deg, ${sanitizeHexColor(track.accentFrom, "#2C1E17")} 0%, ${sanitizeHexColor(track.accentTo, "#6B4229")} 100%)`,
                }}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="max-w-lg">
                    <p className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#F6DFC4]">
                      <Route className="size-3.5" />
                      <span>
                        {track.level} · {track.weeksLabel} · {formatCompactCount(track.enrolledCount)} طالب
                      </span>
                    </p>
                    <h3 className="mt-1.5 font-display text-lg font-black">{track.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#FAF4EC]/85">{track.subtitle}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      toggleTrackEnrollment(courses, track.id);
                      toast.success(
                        track.enrolled
                          ? "تم إلغاء الاشتراك من المسار"
                          : `تم تسجيلك في «${track.title}»`,
                      );
                    }}
                    className={cn(
                      "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-2xl px-4 text-xs font-extrabold transition active:scale-95",
                      track.enrolled
                        ? "bg-white/20 text-white backdrop-blur-xs"
                        : "bg-[#FAF4EC] text-[#231914]",
                    )}
                  >
                    {track.enrolled && <Check className="size-4" />}
                    <span>{track.enrolled ? "مشترك" : "ابدأ المسار"}</span>
                  </button>
                </div>

                <div className="mt-4 space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-bold tabular-nums">
                    <span>تقدّم المسار · وسام «{track.badgeTitle}»</span>
                    <span>{avgPct}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/20">
                    <div
                      className="h-full rounded-full bg-[#FAF4EC] transition-all duration-300"
                      style={{ width: `${Math.max(4, avgPct)}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="divide-y divide-[#EFE4D6] dark:divide-[#2F221A]">
                {trackCourses.map((c, stepIdx) => {
                  const st = computeCourseStats(c, progressMap[c.id]);
                  return (
                    <Link
                      key={c.id}
                      to={`/courses/${c.id}`}
                      className="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-[#FAF4EC]/70 dark:hover:bg-[#2A1E17]"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-[#F3EADF] font-display text-xs font-black text-[#9E522B] tabular-nums dark:bg-[#2E2018] dark:text-[#E5B885]">
                          {stepIdx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-extrabold">{c.title}</p>
                          <p className="text-[11px] text-muted-foreground tabular-nums">
                            {c.instructor} · {st.completedLessons}/{st.totalLessons} درساً
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 text-xs font-extrabold text-[#B86A3D] tabular-nums">
                        {st.percent}% ←
                      </span>
                    </Link>
                  );
                })}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

// ============================================================
// 2. Live Classes & Booking Calendar (البثوث المباشرة)
// ============================================================
export function CourseLiveSessionsPanel({ courses }: { courses: Course[] }) {
  const superState = useCoursesSuperState(courses);

  return (
    <section aria-label="البثوث المباشرة القادمة" className="space-y-4">
      <div>
        <h2 className="font-display text-lg font-extrabold">البثوث المباشرة وورش التطبيق</h2>
        <p className="text-xs text-muted-foreground">
          احجز مقعدك في الجلسات الحيّة مع الأساتذة وفعّل التذكير التلقائي.
        </p>
      </div>

      <div className="space-y-3">
        {superState.liveSessions.map((session) => {
          const fillPct =
            session.seatsTotal > 0
              ? Math.min(100, Math.max(0, Math.round((session.seatsTaken / session.seatsTotal) * 100)))
              : 0;
          return (
            <article
              key={session.id}
              className="rounded-[24px] border border-[#E4D6C4] bg-white p-4 shadow-xs dark:border-[#34261E] dark:bg-[#1E1510]"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-rose-600 dark:text-rose-400">
                    <Radio className="size-3.5" />
                    <span>
                      {session.dateLabel} · {session.timeLabel} · {session.durationMin} دقيقة
                    </span>
                  </p>
                  <h3 className="mt-1 font-display text-sm font-black sm:text-base">
                    {session.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {session.instructor} · {session.courseTitle}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-[#4E3A2D] dark:text-[#DFCBB7]">
                    {session.topic}
                  </p>
                </div>
              </div>

              <div className="mt-3.5 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-muted-foreground tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Users className="size-3.5" />
                    <span>
                      {session.seatsTaken} من {session.seatsTotal} مقعد محجوز
                    </span>
                  </span>
                  <span>{fillPct}%</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-[#EFE4D6] dark:bg-[#34261E]">
                  <div
                    className="h-full rounded-full bg-[#B86A3D] transition-all"
                    style={{ width: `${fillPct}%` }}
                  />
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    toggleLiveSessionBooking(courses, session.id);
                    toast.success(
                      session.booked ? "تم إلغاء حجز المقعد" : "تم حجز مقعدك في البث المباشر!",
                    );
                  }}
                  className={cn(
                    "inline-flex h-10 items-center gap-1.5 rounded-2xl px-4 text-xs font-extrabold transition active:scale-95",
                    session.booked
                      ? "bg-[#3E766F] text-white"
                      : "bg-[#231914] text-[#FAF4EC] dark:bg-[#B86A3D] dark:text-white",
                  )}
                >
                  {session.booked ? <CheckCircle2 className="size-4" /> : <Calendar className="size-4" />}
                  <span>{session.booked ? "مقعدك محجوز" : "احجز مقعدك"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    toggleLiveSessionReminder(courses, session.id);
                    toast.info(session.reminderOn ? "تم إيقاف التذكير" : "تم تفعيل التذكير قبل البث");
                  }}
                  className="inline-flex h-10 items-center gap-1.5 rounded-2xl border border-[#DFCFC0] bg-[#FAF4EC] px-3.5 text-xs font-bold text-[#231914] transition active:scale-95 dark:border-[#3A2B22] dark:bg-[#2A1E17] dark:text-[#FAF4EC]"
                >
                  {session.reminderOn ? <Bell className="size-3.5 text-[#B86A3D]" /> : <BellOff className="size-3.5" />}
                  <span>{session.reminderOn ? "التذكير مفعّل" : "ذكّرني"}</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

// ============================================================
// 3. Global Smart Flashcards Deck Hub
// ============================================================
export function CourseFlashcardsHubPanel({ courses }: { courses: Course[] }) {
  const superState = useCoursesSuperState(courses);
  const [filterCourseId, setFilterCourseId] = useState<string>("all");
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const deck = useMemo(
    () =>
      filterCourseId === "all"
        ? superState.flashcards
        : superState.flashcards.filter((c) => c.courseId === filterCourseId),
    [superState.flashcards, filterCourseId],
  );
  const mastered = deck.filter((c) => c.box === 3).length;
  const active = deck.length > 0 ? deck[idx % deck.length] : null;

  return (
    <section aria-label="مركز البطاقات الذكية" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-extrabold">بنك بطاقات المراجعة الذكية</h2>
          <p className="text-xs text-muted-foreground tabular-nums">
            أتقنت {mastered} من أصل {deck.length} بطاقة عبر جميع الدورات
          </p>
        </div>
        <select
          value={filterCourseId}
          onChange={(e) => {
            setFilterCourseId(e.target.value);
            setIdx(0);
            setFlipped(false);
          }}
          className="h-9 rounded-xl border border-[#DFCFC0] bg-white px-3 text-xs font-bold outline-none dark:border-[#3A2B22] dark:bg-[#231914]"
        >
          <option value="all">جميع الكورسات</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
      </div>

      {active && (
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            className={cn(
              "flex min-h-[210px] w-full flex-col items-center justify-center rounded-[28px] border p-6 text-center transition-all active:scale-[0.99]",
              flipped
                ? "border-[#3E766F]/45 bg-gradient-to-br from-[#EAF5F3] to-[#D4EAE5] text-[#173530] dark:from-[#1B3A35] dark:to-[#112521] dark:text-[#E8FAF6]"
                : "border-[#443126] bg-[radial-gradient(circle_at_18%_18%,#52392B_0%,#211610_100%)] text-[#FAF4EC] shadow-lg",
            )}
          >
            <span className="mb-2 inline-flex items-center gap-1.5 text-[11px] font-bold opacity-75 tabular-nums">
              <Layers className="size-3.5" />
              <span>
                بطاقة {(idx % deck.length) + 1} من {deck.length}
              </span>
            </span>

            {!flipped ? (
              <>
                <p dir="ltr" className="font-display text-2xl font-black sm:text-3xl">
                  {active.front}
                </p>
                {active.phonetic && (
                  <p dir="ltr" className="mt-1.5 font-mono text-xs text-[#E5B885]">
                    {active.phonetic}
                  </p>
                )}
                <p className="mt-5 text-[11px] opacity-65">اضغط لعرض المعنى والمثال</p>
              </>
            ) : (
              <>
                <p className="font-display text-xl font-black sm:text-2xl">{active.back}</p>
                {active.example && (
                  <p dir="ltr" className="mt-3 max-w-md text-xs leading-relaxed opacity-85">
                    “{active.example}”
                  </p>
                )}
              </>
            )}
          </button>

          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => {
                rateFlashcard(courses, active.id, "hard");
                setFlipped(false);
                setIdx((n) => n + 1);
              }}
              className="h-11 rounded-2xl border border-rose-300 bg-rose-50 text-xs font-extrabold text-rose-700 active:scale-95 dark:border-rose-500/35 dark:bg-rose-500/12 dark:text-rose-300"
            >
              صعبة
            </button>
            <button
              type="button"
              onClick={() => {
                rateFlashcard(courses, active.id, "good");
                setFlipped(false);
                setIdx((n) => n + 1);
              }}
              className="h-11 rounded-2xl border border-amber-300 bg-amber-50 text-xs font-extrabold text-amber-800 active:scale-95 dark:border-amber-500/35 dark:bg-amber-500/12 dark:text-amber-300"
            >
              تذكرتها
            </button>
            <button
              type="button"
              onClick={() => {
                rateFlashcard(courses, active.id, "easy");
                setFlipped(false);
                setIdx((n) => n + 1);
                toast.success("ممتاز! البطاقة أصبحت متقَنة");
              }}
              className="h-11 rounded-2xl border border-emerald-300 bg-emerald-50 text-xs font-extrabold text-emerald-800 active:scale-95 dark:border-emerald-500/35 dark:bg-emerald-500/12 dark:text-emerald-300"
            >
              أتقنتها
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

// ============================================================
// 4. Pomodoro Focus Timer + Weekly Study Planner
// ============================================================
export function CourseFocusPlannerPanel({ courses }: { courses: Course[] }) {
  const superState = useCoursesSuperState(courses);
  const { studyGoal, weeklyTasks } = superState;

  const [mode, setMode] = useState<"focus" | "short" | "long">("focus");
  const modeDuration = mode === "focus" ? 25 * 60 : mode === "short" ? 5 * 60 : 15 * 60;
  const [secondsLeft, setSecondsLeft] = useState(modeDuration);
  const [running, setRunning] = useState(false);

  // Add task form
  const [taskDay, setTaskDay] = useState(2);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskMin, setTaskMin] = useState(20);

  useEffect(() => {
    setRunning(false);
    setSecondsLeft(modeDuration);
  }, [modeDuration]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setRunning(false);
          if (mode === "focus") {
            logPomodoroMinutes(courses, 25);
            toast.success("انتهت جلسة التركيز! أُضيفت 25 دقيقة لهدفك اليومي");
          } else {
            toast.info("انتهت الاستراحة — جاهز لجلسة جديدة!");
          }
          return modeDuration;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, mode, modeDuration, courses]);

  const goalPct =
    studyGoal.dailyMinutesTarget > 0
      ? Math.min(100, Math.max(0, Math.round((studyGoal.minutesToday / studyGoal.dailyMinutesTarget) * 100)))
      : 0;
  const maxBar = Math.max(30, ...studyGoal.weeklyMinutes);

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    addWeeklyTask(courses, { dayIndex: taskDay, title: taskTitle, minutes: taskMin });
    setTaskTitle("");
    toast.success("أُضيفت المهمة إلى خطة الأسبوع");
  };

  return (
    <section aria-label="مؤقت التركيز وخطة المذاكرة" className="space-y-4">
      {/* Pomodoro Hero Card */}
      <div className="rounded-[28px] border border-[#443126] bg-[radial-gradient(circle_at_15%_15%,#52392B_0%,#2A1D15_55%,#1C130E_100%)] p-5 text-center text-[#FAF4EC] shadow-lg">
        <div className="mb-3 inline-flex rounded-2xl bg-white/10 p-1">
          {(
            [
              { id: "focus", label: "تركيز 25د" },
              { id: "short", label: "استراحة 5د" },
              { id: "long", label: "طويلة 15د" },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={cn(
                "rounded-xl px-3 py-1.5 text-[11px] font-extrabold transition",
                mode === m.id ? "bg-[#FAF4EC] text-[#231914]" : "text-[#E8D8C6]/80 hover:text-white",
              )}
            >
              {m.label}
            </button>
          ))}
        </div>

        <p dir="ltr" className="font-mono text-5xl font-black tracking-tight tabular-nums sm:text-6xl">
          {formatTimer(secondsLeft)}
        </p>
        <p className="mt-1.5 text-xs text-[#E8D8C6]/75 tabular-nums">
          أتممت {studyGoal.pomodoroSessionsCompleted} جلسات تركيز · السلسلة: {studyGoal.streakDays} أيام
        </p>

        <div className="mt-4 flex items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="inline-flex h-11 items-center gap-2 rounded-2xl bg-[#DE8D58] px-6 text-xs font-extrabold text-white transition hover:opacity-95 active:scale-95"
          >
            {running ? <Pause className="size-4" /> : <Play className="size-4" />}
            <span>{running ? "إيقاف مؤقت" : "ابدأ الجلسة"}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setSecondsLeft(modeDuration);
            }}
            aria-label="إعادة ضبط المؤقت"
            className="grid size-11 place-items-center rounded-2xl bg-white/10 text-[#FAF4EC] transition hover:bg-white/20 active:scale-95"
          >
            <RotateCcw className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              logPomodoroMinutes(courses, 10);
              toast.success("سُجلت 10 دقائق مذاكرة سريعة");
            }}
            className="inline-flex h-11 items-center gap-1 rounded-2xl bg-white/10 px-3.5 text-[11px] font-bold text-[#FAF4EC] hover:bg-white/20"
          >
            <Plus className="size-3.5" />
            <span>10د</span>
          </button>
        </div>
      </div>

      {/* Daily Goal + 7-Day Chart */}
      <div className="rounded-[24px] border border-[#E4D6C4] bg-white p-4 dark:border-[#34261E] dark:bg-[#1E1510]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-sm font-extrabold">الهدف اليومي والالتزام الأسبوعي</h3>
            <p className="text-xs text-muted-foreground tabular-nums">
              {studyGoal.minutesToday} / {studyGoal.dailyMinutesTarget} دقيقة اليوم ({goalPct}%)
            </p>
          </div>
          <select
            value={studyGoal.dailyMinutesTarget}
            onChange={(e) => {
              updateDailyStudyTarget(courses, Number(e.target.value));
              toast.success("تم تحديث هدفك اليومي");
            }}
            className="h-8 rounded-xl border border-border bg-background px-2.5 text-[11px] font-bold"
          >
            {[15, 20, 30, 45, 60, 90].map((m) => (
              <option key={m} value={m}>
                هدف: {m}د / يوم
              </option>
            ))}
          </select>
        </div>

        <div className="mt-4 grid grid-cols-7 items-end gap-2">
          {studyGoal.weeklyMinutes.map((mins, idx) => {
            const hPct = Math.max(10, Math.round((mins / maxBar) * 100));
            const isToday = idx === studyGoal.weeklyMinutes.length - 1;
            return (
              <div key={idx} className="flex flex-col items-center gap-1.5">
                <span className="text-[10px] font-bold text-muted-foreground tabular-nums">{mins}</span>
                <div className="flex h-24 w-full items-end overflow-hidden rounded-xl bg-[#F3EADF] p-1 dark:bg-[#2B1F18]">
                  <div
                    className={cn(
                      "w-full rounded-lg transition-all duration-300",
                      isToday ? "bg-[#B86A3D]" : "bg-[#3E766F]",
                    )}
                    style={{ height: `${hPct}%` }}
                  />
                </div>
                <span className="text-[10px] font-bold text-muted-foreground">
                  {WEEK_DAYS_AR[idx].slice(0, 3)}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Weekly Tasks */}
      <div className="space-y-3 rounded-[24px] border border-[#E4D6C4] bg-white p-4 dark:border-[#34261E] dark:bg-[#1E1510]">
        <h3 className="font-display text-sm font-extrabold">جدول المهام الأسبوعي</h3>

        <form onSubmit={handleAddTask} className="grid gap-2 sm:grid-cols-[1fr_110px_80px_auto]">
          <input
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
            placeholder="أضف مهمة دراسة جديدة..."
            className="h-10 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:border-[#B86A3D]"
          />
          <select
            value={taskDay}
            onChange={(e) => setTaskDay(Number(e.target.value))}
            className="h-10 rounded-xl border border-input bg-background px-2.5 text-xs font-bold"
          >
            {WEEK_DAYS_AR.map((d, i) => (
              <option key={d} value={i}>
                {d}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={5}
            max={180}
            value={taskMin}
            onChange={(e) => setTaskMin(Number(e.target.value))}
            className="h-10 rounded-xl border border-input bg-background px-2.5 text-xs font-bold tabular-nums"
          />
          <button
            type="submit"
            className="h-10 rounded-xl bg-[#231914] px-4 text-xs font-extrabold text-[#FAF4EC] dark:bg-[#B86A3D] dark:text-white"
          >
            إضافة
          </button>
        </form>

        <div className="divide-y divide-[#EFE4D6] dark:divide-[#2F221A]">
          {weeklyTasks.map((t) => (
            <div key={t.id} className="flex items-center justify-between gap-2 py-2.5">
              <button
                type="button"
                onClick={() => toggleWeeklyTask(courses, t.id)}
                className="flex min-w-0 flex-1 items-center gap-2.5 text-right"
              >
                <span
                  className={cn(
                    "grid size-6 shrink-0 place-items-center rounded-lg border transition",
                    t.done
                      ? "border-[#3E766F] bg-[#3E766F] text-white"
                      : "border-[#D4C3B0] bg-transparent",
                  )}
                >
                  {t.done && <Check className="size-3.5" />}
                </span>
                <div className="min-w-0">
                  <p className={cn("truncate text-xs font-bold", t.done && "line-through opacity-55")}>
                    {t.title}
                  </p>
                  <p className="text-[10.5px] text-muted-foreground tabular-nums">
                    {WEEK_DAYS_AR[t.dayIndex]} · {t.minutes} دقيقة
                  </p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => deleteWeeklyTask(courses, t.id)}
                aria-label="حذف المهمة"
                className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ============================================================
// 5. Academy Leaderboard & Badges (لوحة الشرف والأوسمة)
// ============================================================
export function CourseLeaderboardPanel({
  courses,
  studentName,
  totalCompletedLessons,
}: {
  courses: Course[];
  studentName: string;
  totalCompletedLessons: number;
}) {
  const superState = useCoursesSuperState(courses);
  const myXp =
    totalCompletedLessons * 120 +
    superState.quizAttempts.length * 180 +
    superState.studyGoal.pomodoroSessionsCompleted * 90 +
    superState.certificates.length * 400;

  const board = useMemo(() => {
    const peers = [
      { name: "سارة المنصور", xp: 2640, streak: 21 },
      { name: "مصطفى الجبوري", xp: 2290, streak: 15 },
      { name: "رنا العبيدي", xp: 1980, streak: 12 },
      { name: "حيدر الساعدي", xp: 1710, streak: 8 },
      { name: studentName || "أنت", xp: Math.max(1250, myXp), streak: superState.studyGoal.streakDays, isMe: true },
    ];
    return peers.sort((a, b) => b.xp - a.xp);
  }, [studentName, myXp, superState.studyGoal.streakDays]);

  const badges = [
    {
      title: "بداية قوية",
      desc: "أتمّ أول درس لك",
      unlocked: totalCompletedLessons >= 1,
      icon: Sparkles,
    },
    {
      title: "بطل الاختبار",
      desc: "أتمّ اختباراً بنتيجة 70%+",
      unlocked: superState.quizAttempts.some((a) => a.percent >= 70),
      icon: Trophy,
    },
    {
      title: "شعلة الالتزام",
      desc: "سلسلة دراسة 7 أيام",
      unlocked: superState.studyGoal.streakDays >= 7,
      icon: Flame,
    },
    {
      title: "حافظ المفردات",
      desc: "أتقن بطاقتين في SRS",
      unlocked: superState.flashcards.filter((c) => c.box === 3).length >= 2,
      icon: Layers,
    },
    {
      title: "معتمد بشهادة",
      desc: "أصدر شهادة إتمام دورة",
      unlocked: superState.certificates.length >= 1,
      icon: Award,
    },
    {
      title: "تركيز عميق",
      desc: "أكمل 3 جلسات بومودورو",
      unlocked: superState.studyGoal.pomodoroSessionsCompleted >= 3,
      icon: Clock,
    },
  ];

  return (
    <section aria-label="لوحة الشرف والأوسمة" className="space-y-4">
      <div className="rounded-[26px] border border-[#E4D6C4] bg-white p-4 shadow-xs dark:border-[#34261E] dark:bg-[#1E1510]">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-extrabold">متصدّرو الأسبوع في الأكاديمية</h2>
            <p className="text-xs text-muted-foreground">مرتبة تجريبية تحفيزية للمطوّر</p>
          </div>
          <Trophy className="size-5 text-[#B86A3D]" />
        </div>

        <div className="divide-y divide-[#EFE4D6] dark:divide-[#2F221A]">
          {board.map((row, idx) => (
            <div
              key={`${row.name}-${idx}`}
              className={cn(
                "flex items-center justify-between gap-3 rounded-2xl px-3 py-2.5",
                row.isMe && "bg-[#B86A3D]/12",
              )}
            >
              <div className="flex items-center gap-3">
                <span
                  className={cn(
                    "grid size-8 place-items-center rounded-xl font-display text-xs font-black tabular-nums",
                    idx === 0
                      ? "bg-amber-500 text-white"
                      : idx === 1
                        ? "bg-slate-400 text-white"
                        : idx === 2
                          ? "bg-[#B86A3D] text-white"
                          : "bg-[#F3EADF] text-[#4C382B] dark:bg-[#2E2018] dark:text-[#E5D6C7]",
                  )}
                >
                  {idx + 1}
                </span>
                <div>
                  <p className="text-xs font-extrabold">
                    {row.name} {row.isMe && "(أنت)"}
                  </p>
                  <p className="text-[10.5px] text-muted-foreground tabular-nums">
                    سلسلة {row.streak} أيام
                  </p>
                </div>
              </div>
              <span className="font-display text-xs font-black text-[#9E522B] tabular-nums dark:text-[#E5B885]">
                {row.xp.toLocaleString("en-US")} XP
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Achievements Grid */}
      <div className="space-y-2.5">
        <h3 className="font-display text-sm font-extrabold">أوسمة الإنجاز</h3>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {badges.map((b) => {
            const Icon = b.icon;
            return (
              <div
                key={b.title}
                className={cn(
                  "rounded-2xl border p-3.5 transition",
                  b.unlocked
                    ? "border-[#B86A3D]/40 bg-white dark:bg-[#231914]"
                    : "border-dashed border-border bg-muted/30 opacity-60",
                )}
              >
                <span
                  className={cn(
                    "grid size-9 place-items-center rounded-xl",
                    b.unlocked
                      ? "bg-[#B86A3D]/15 text-[#9E522B] dark:text-[#E5B885]"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  <Icon className="size-4.5" />
                </span>
                <p className="mt-2 text-xs font-extrabold">{b.title}</p>
                <p className="mt-0.5 text-[10.5px] text-muted-foreground">{b.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
