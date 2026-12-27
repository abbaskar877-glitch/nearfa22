import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  CheckCheck,
  MessageSquare,
  Search,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import {
  COURSE_TEXT_LIMITS,
  isCoursesAdminSession,
  sanitizeText,
} from "../lib/coursesSecurity";
import {
  markCourseThreadRead,
  sendCourseMessage,
  type Course,
  type CourseMessagesMap,
} from "../lib/coursesStore";
import { cn } from "../lib/utils";

function formatShortTime(ms: number): string {
  try {
    return new Date(ms).toLocaleTimeString("ar-IQ", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

function getInitials(name: string): string {
  const clean = name.replace(/^(أ\.|د\.)\s*/g, "").trim();
  if (!clean) return "أ";
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2);
  return `${parts[0][0]}${parts[1][0]}`;
}

const AVATAR_TONES = [
  "from-[#2B1F19] to-[#6B4128] text-[#F4CAA2]",
  "from-[#3B6E68] to-[#264D48] text-[#E6FAF7]",
  "from-[#B86A3D] to-[#7F3F1D] text-[#FFF1E6]",
  "from-[#8C5B3E] to-[#4A2E1E] text-[#FCE4CF]",
];

const QUICK_REPLIES_STUDENT = [
  "شكراً أستاذ على الشرح الواضح!",
  "ممكن مثال إضافي على هذا الدرس؟",
  "متى تنزل الحلقة القادمة؟",
];

const QUICK_REPLIES_INSTRUCTOR = [
  "ممتاز! واصل التدريب يومياً 💪",
  "بالتأكيد، سأوضح لك هذا المثال الآن.",
  "الحلقة القادمة ستكون جاهزة قريباً بإذن الله.",
];

export function CourseMessagesDrawer({
  role,
  courses,
  messagesMap,
  initialCourseId,
  studentName,
  onClose,
}: {
  role: "student" | "instructor";
  courses: Course[];
  messagesMap: CourseMessagesMap;
  initialCourseId?: string | null;
  studentName?: string;
  onClose: () => void;
}) {
  const effectiveRole: "student" | "instructor" =
    role === "instructor" && isCoursesAdminSession() ? "instructor" : "student";
  const [activeCourseId, setActiveCourseId] = useState<string | null>(() => {
    if (initialCourseId) return initialCourseId;
    const threads = Object.values(messagesMap).sort((a, b) => b.updatedAtMs - a.updatedAtMs);
    return threads[0]?.courseId ?? courses[0]?.id ?? null;
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [draft, setDraft] = useState("");
  const endRef = useRef<HTMLDivElement | null>(null);

  const threadList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return courses
      .map((course, idx) => {
        const existing = messagesMap[course.id];
        return {
          course,
          idx,
          thread: existing,
          lastText:
            existing?.messages[existing.messages.length - 1]?.text ??
            (effectiveRole === "student" ? "ابدأ محادثة مع أستاذ الكورس" : "لا توجد رسائل بعد"),
          unread:
            effectiveRole === "instructor"
              ? (existing?.unreadByInstructor ?? 0)
              : (existing?.unreadByStudent ?? 0),
          updatedAtMs: existing?.updatedAtMs ?? 0,
        };
      })
      .filter(({ course }) => {
        if (!q) return true;
        return (
          course.title.toLowerCase().includes(q) ||
          course.instructor.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  }, [courses, messagesMap, effectiveRole, searchQuery]);

  const activeCourse = courses.find((c) => c.id === activeCourseId) ?? null;
  const activeIdx = courses.findIndex((c) => c.id === activeCourseId);
  const activeThread = activeCourseId ? messagesMap[activeCourseId] : undefined;

  useEffect(() => {
    if (activeCourseId) {
      markCourseThreadRead(activeCourseId, effectiveRole);
    }
  }, [activeCourseId, effectiveRole, activeThread?.messages.length]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeThread?.messages.length]);

  const sendText = (rawText: string) => {
    const clean = sanitizeText(rawText, COURSE_TEXT_LIMITS.MESSAGE);
    if (!activeCourse || !clean) return;
    sendCourseMessage({
      course: activeCourse,
      sender: effectiveRole,
      text: clean,
      studentName,
    });
    setDraft("");
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    sendText(draft);
  };

  const quickReplies =
    effectiveRole === "instructor" ? QUICK_REPLIES_INSTRUCTOR : QUICK_REPLIES_STUDENT;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={effectiveRole === "instructor" ? "رسائل الطلاب" : "المحادثات مع الأساتذة"}
      dir="rtl"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-[88dvh] max-h-[720px] w-full max-w-3xl animate-rise flex-col overflow-hidden rounded-t-[30px] border border-[#E4D6C4] bg-[#FAF6F0] text-[#231914] shadow-2xl dark:border-[#3D2C22] dark:bg-[#1B130F] dark:text-[#FAF4EC] sm:rounded-[30px]"
      >
        {/* Top Bar */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#E7DAC9] bg-white/80 px-4 py-3.5 backdrop-blur-xs dark:border-[#33241C] dark:bg-[#231914]/90 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            {activeCourse && (
              <button
                type="button"
                onClick={() => setActiveCourseId(null)}
                aria-label="كل المحادثات"
                className="grid size-9 shrink-0 place-items-center rounded-xl border border-[#E2D4C3] bg-[#FAF6F0] text-[#231914] dark:border-[#3D2C22] dark:bg-[#2D2019] dark:text-[#FAF4EC] sm:hidden"
              >
                <ArrowRight className="size-4" />
              </button>
            )}
            <div
              className={cn(
                "relative grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br text-xs font-extrabold shadow-xs",
                AVATAR_TONES[(activeIdx >= 0 ? activeIdx : 0) % AVATAR_TONES.length],
              )}
            >
              {activeCourse ? getInitials(activeCourse.instructor) : <MessageSquare className="size-4.5" />}
              {activeCourse && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 left-0 size-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#231914]"
                />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="truncate font-display text-sm font-extrabold sm:text-base">
                {activeCourse
                  ? effectiveRole === "instructor"
                    ? `${activeCourse.title}`
                    : activeCourse.instructor
                  : "المحادثات"}
              </h2>
              <p className="truncate text-[11px] font-medium text-[#7B6454] dark:text-[#C5B09B]">
                {activeCourse
                  ? effectiveRole === "instructor"
                    ? `محادثة مع ${activeThread?.studentName ?? "متعلّم نيرفا"}`
                    : `${activeCourse.title} · متاح للرد`
                  : `${courses.length} محادثات مرتبطة بكورساتك`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="grid size-9 shrink-0 place-items-center rounded-full bg-[#EFE6DA] text-[#5B4739] transition hover:text-[#231914] active:scale-95 dark:bg-[#2F221A] dark:text-[#D9C6B2]"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex min-h-0 flex-1 overflow-hidden">
          {/* Threads Sidebar */}
          <aside
            className={cn(
              "flex w-full shrink-0 flex-col overflow-hidden border-l border-[#E7DAC9] bg-[#F3ECE2]/75 dark:border-[#33241C] dark:bg-[#17100C] sm:flex sm:w-68",
              activeCourseId ? "hidden" : "flex",
            )}
          >
            <div className="p-3">
              <div className="flex h-9 items-center gap-2 rounded-xl border border-[#E2D4C3] bg-white px-2.5 dark:border-[#3B2B21] dark:bg-[#241A15]">
                <Search className="size-3.5 shrink-0 text-[#8F7765]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ابحث عن أستاذ أو كورس..."
                  className="h-full flex-1 bg-transparent text-xs outline-none placeholder:text-[#9A8472]"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-2 pb-3">
              {threadList.map(({ course, idx, lastText, unread, updatedAtMs }) => {
                const selected = activeCourseId === course.id;
                return (
                  <button
                    key={course.id}
                    type="button"
                    onClick={() => setActiveCourseId(course.id)}
                    className={cn(
                      "mb-1 flex w-full items-center gap-3 rounded-2xl p-2.5 text-right transition",
                      selected
                        ? "bg-white shadow-xs ring-1 ring-[#B86A3D]/25 dark:bg-[#2A1E18]"
                        : "hover:bg-white/60 dark:hover:bg-[#231914]",
                    )}
                  >
                    <div
                      className={cn(
                        "relative grid size-11 shrink-0 place-items-center rounded-full bg-gradient-to-br text-xs font-extrabold",
                        AVATAR_TONES[idx % AVATAR_TONES.length],
                      )}
                    >
                      {getInitials(course.instructor)}
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 left-0 size-2.5 rounded-full bg-emerald-500 ring-2 ring-[#F3ECE2] dark:ring-[#17100C]"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-extrabold">
                          {effectiveRole === "instructor" ? course.title : course.instructor}
                        </span>
                        {updatedAtMs > 0 && (
                          <span className="shrink-0 text-[9.5px] font-semibold text-[#8E7664] tabular-nums">
                            {formatShortTime(updatedAtMs)}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-[10.5px] font-semibold text-[#9E522B] dark:text-[#E5B885]">
                        {effectiveRole === "instructor" ? "طالب متعلّم" : course.title}
                      </p>
                      <div className="mt-0.5 flex items-center justify-between gap-1.5">
                        <span className="truncate text-[11px] text-[#7B6454] dark:text-[#B9A38D]">
                          {lastText}
                        </span>
                        {unread > 0 && (
                          <span className="grid min-w-[18px] shrink-0 place-items-center rounded-full bg-[#B86A3D] px-1 py-0.5 font-mono text-[9.5px] font-extrabold text-white tabular-nums">
                            {unread}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Active Conversation */}
          <div
            className={cn(
              "min-w-0 flex-1 flex-col bg-[#FAF6F0] dark:bg-[#1B130F]",
              activeCourseId ? "flex" : "hidden sm:flex",
            )}
          >
            {activeCourse ? (
              <>
                <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4 sm:px-5">
                  {/* Course Context Banner */}
                  <div className="mx-auto flex max-w-sm items-center justify-center gap-1.5 rounded-full border border-[#E5D7C5] bg-white/75 px-3 py-1 text-[10.5px] font-semibold text-[#7A614F] dark:border-[#3A2A20] dark:bg-[#251A15] dark:text-[#D1B9A2]">
                    <Sparkles className="size-3 text-[#B86A3D]" />
                    <span className="truncate">محادثة مباشرة · {activeCourse.title}</span>
                  </div>

                  {(!activeThread || activeThread.messages.length === 0) && (
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                      <div className="grid size-14 place-items-center rounded-2xl bg-[#EFE5D8] text-[#B86A3D] dark:bg-[#2B1F19]">
                        <MessageSquare className="size-7" />
                      </div>
                      <p className="mt-3 text-xs font-extrabold">
                        ابدأ محادثة ودّية مع {activeCourse.instructor}
                      </p>
                      <p className="mt-1 max-w-xs text-[11px] leading-relaxed text-[#7B6454] dark:text-[#BFA892]">
                        اسأل عن أي قاعدة، نطق، أو تمرين داخل الكورس وستظهر الرسائل فوراً.
                      </p>
                    </div>
                  )}

                  {activeThread?.messages.map((msg) => {
                    const isMine = msg.sender === effectiveRole;
                    return (
                      <div
                        key={msg.id}
                        className={cn("flex", isMine ? "justify-start" : "justify-end")}
                      >
                        <div
                          className={cn(
                            "max-w-[84%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed shadow-xs",
                            isMine
                              ? "rounded-tr-sm bg-[#231914] text-[#FAF4EC] dark:bg-[#B86A3D] dark:text-white"
                              : "rounded-tl-sm border border-[#E4D6C4] bg-white text-[#231914] dark:border-[#3C2B21] dark:bg-[#281D17] dark:text-[#FAF4EC]",
                          )}
                        >
                          <p className="whitespace-pre-wrap">{msg.text}</p>
                          <div
                            className={cn(
                              "mt-1 flex items-center justify-end gap-1 text-[9.5px] font-medium tabular-nums",
                              isMine ? "text-[#E8D8C6]/75" : "text-[#8A7361] dark:text-[#B8A18B]",
                            )}
                          >
                            <span>{formatShortTime(msg.createdAtMs)}</span>
                            {isMine && <CheckCheck className="size-3 text-[#E5B885] dark:text-white/90" />}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={endRef} />
                </div>

                {/* Quick Reply Chips */}
                <div className="no-scrollbar flex shrink-0 items-center gap-1.5 overflow-x-auto border-t border-[#ECE1D3] bg-[#F5EFE6]/80 px-3.5 py-2 dark:border-[#2F221A] dark:bg-[#1E1611]">
                  {quickReplies.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => sendText(chip)}
                      className="shrink-0 rounded-full border border-[#DFCEBA] bg-white px-3 py-1 text-[11px] font-semibold text-[#5E4637] transition hover:border-[#B86A3D] hover:text-[#231914] active:scale-95 dark:border-[#3B2B21] dark:bg-[#2A1E18] dark:text-[#E5D3C2]"
                    >
                      {chip}
                    </button>
                  ))}
                </div>

                <form
                  onSubmit={handleSend}
                  className="flex shrink-0 items-center gap-2 border-t border-[#E7DAC9] bg-white px-3.5 py-3 dark:border-[#33241C] dark:bg-[#231914]"
                >
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    maxLength={COURSE_TEXT_LIMITS.MESSAGE}
                    placeholder={
                      effectiveRole === "instructor"
                        ? "اكتب ردّك كأستاذ الكورس..."
                        : "اكتب رسالتك للأستاذ..."
                    }
                    className="h-11 flex-1 rounded-2xl border border-[#DFCEBA] bg-[#FAF6F0] px-4 text-sm text-[#231914] outline-none focus:border-[#B86A3D] dark:border-[#3F2E24] dark:bg-[#1B130F] dark:text-[#FAF4EC]"
                  />
                  <button
                    type="submit"
                    disabled={!draft.trim()}
                    aria-label="إرسال الرسالة"
                    className="grid size-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#CE7D4C] to-[#A65A30] text-white shadow-sm transition hover:opacity-95 active:scale-95 disabled:opacity-40"
                  >
                    <Send className="size-4 -rotate-90" />
                  </button>
                </form>
              </>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center p-6 text-center text-[#8B7361]">
                <MessageSquare className="size-9 opacity-45" />
                <p className="mt-2 text-xs font-bold">اختر محادثة لعرض الرسائل</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
