import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, MessageSquare, Send, X } from "lucide-react";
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
  const [activeCourseId, setActiveCourseId] = useState<string | null>(() => {
    if (initialCourseId) return initialCourseId;
    if (role === "student") return courses[0]?.id ?? null;
    const threads = Object.values(messagesMap).sort((a, b) => b.updatedAtMs - a.updatedAtMs);
    return threads[0]?.courseId ?? courses[0]?.id ?? null;
  });
  const [draft, setDraft] = useState("");
  const endRef = useRef<HTMLDivElement | null>(null);

  const threadList = useMemo(() => {
    return courses
      .map((course) => {
        const existing = messagesMap[course.id];
        return {
          course,
          thread: existing,
          lastText:
            existing?.messages[existing.messages.length - 1]?.text ??
            (role === "student" ? "ابدأ محادثة مع أستاذ الكورس" : "لا توجد رسائل بعد"),
          unread:
            role === "instructor"
              ? (existing?.unreadByInstructor ?? 0)
              : (existing?.unreadByStudent ?? 0),
          updatedAtMs: existing?.updatedAtMs ?? 0,
        };
      })
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  }, [courses, messagesMap, role]);

  const activeCourse = courses.find((c) => c.id === activeCourseId) ?? null;
  const activeThread = activeCourseId ? messagesMap[activeCourseId] : undefined;

  useEffect(() => {
    if (activeCourseId) {
      markCourseThreadRead(activeCourseId, role);
    }
  }, [activeCourseId, role, activeThread?.messages.length]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeThread?.messages.length]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCourse || !draft.trim()) return;
    sendCourseMessage({
      course: activeCourse,
      sender: role,
      text: draft.trim(),
      studentName,
    });
    setDraft("");
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={role === "instructor" ? "رسائل الطلاب" : "مراسلة الأستاذ"}
      dir="rtl"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-[84dvh] max-h-[680px] w-full max-w-2xl animate-rise flex-col overflow-hidden rounded-t-3xl border border-border bg-card text-foreground shadow-2xl sm:rounded-3xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            {role === "instructor" && activeCourse && initialCourseId === undefined && (
              <button
                type="button"
                onClick={() => setActiveCourseId(null)}
                aria-label="كل المحادثات"
                className="grid size-9 shrink-0 place-items-center rounded-xl border border-border bg-background text-foreground sm:hidden"
              >
                <ArrowRight className="size-4" />
              </button>
            )}
            <div className="grid size-10 shrink-0 place-items-center rounded-2xl bg-[#231914] text-[#E5B885]">
              <MessageSquare className="size-4.5" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate font-display text-base font-extrabold">
                {activeCourse
                  ? role === "instructor"
                    ? `${activeCourse.title}`
                    : activeCourse.instructor
                  : role === "instructor"
                    ? "صندوق رسائل الأستاذ"
                    : "مراسلة الأساتذة"}
              </h2>
              <p className="truncate text-[11px] font-medium text-muted-foreground">
                {activeCourse
                  ? role === "instructor"
                    ? `محادثة مع ${activeThread?.studentName ?? "متعلّم نيرفا"} · تجربة محلية`
                    : `${activeCourse.title} · تجربة محلية`
                  : "اختر كورساً لعرض المحادثة والرد"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="grid size-9 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground transition hover:text-foreground active:scale-95"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex min-h-0 flex-1 overflow-hidden">
          {/* Threads Sidebar */}
          {(role === "instructor" || courses.length > 1) && (
            <aside
              className={cn(
                "w-full shrink-0 overflow-y-auto border-l border-border bg-muted/25 sm:block sm:w-60",
                activeCourseId ? "hidden" : "block",
              )}
            >
              <div className="divide-y divide-border/70">
                {threadList.map(({ course, lastText, unread }) => {
                  const selected = activeCourseId === course.id;
                  return (
                    <button
                      key={course.id}
                      type="button"
                      onClick={() => setActiveCourseId(course.id)}
                      className={cn(
                        "flex w-full flex-col gap-1 px-4 py-3.5 text-right transition",
                        selected ? "bg-background" : "hover:bg-background/60",
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-extrabold text-foreground">
                          {course.title}
                        </span>
                        {unread > 0 && (
                          <span className="grid min-w-[20px] place-items-center rounded-full bg-[#B86A3D] px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-white tabular-nums">
                            {unread}
                          </span>
                        )}
                      </div>
                      <span className="truncate text-[11px] text-muted-foreground">
                        {lastText}
                      </span>
                    </button>
                  );
                })}
              </div>
            </aside>
          )}

          {/* Active Conversation */}
          <div
            className={cn(
              "min-w-0 flex-1 flex-col",
              activeCourseId ? "flex" : "hidden sm:flex",
            )}
          >
            {activeCourse ? (
              <>
                <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
                  {(!activeThread || activeThread.messages.length === 0) && (
                    <div className="flex h-full flex-col items-center justify-center py-8 text-center">
                      <MessageSquare className="size-8 text-muted-foreground/45" />
                      <p className="mt-2 text-xs font-bold text-foreground">
                        لا توجد رسائل في هذه المحادثة بعد
                      </p>
                      <p className="mt-1 max-w-xs text-[11px] leading-relaxed text-muted-foreground">
                        {role === "student"
                          ? "اكتب سؤالك للأستاذ وسيتصلك الرد مباشرة داخل لوحة الأستاذ."
                          : "عند إرسال رسالة من صفحة الطالب ستظهر هنا ويمكنك الرد عليها فوراً."}
                      </p>
                    </div>
                  )}

                  {activeThread?.messages.map((msg) => {
                    const isMine = msg.sender === role;
                    return (
                      <div
                        key={msg.id}
                        className={cn("flex", isMine ? "justify-start" : "justify-end")}
                      >
                        <div
                          className={cn(
                            "max-w-[82%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed",
                            isMine
                              ? "rounded-tr-sm bg-[#231914] text-[#FAF4EC]"
                              : "rounded-tl-sm border border-border bg-background text-foreground",
                          )}
                        >
                          <p className="mb-1 text-[10px] font-bold opacity-65">
                            {msg.sender === "instructor"
                              ? activeCourse.instructor
                              : (activeThread.studentName || "الطالب")}
                            <span className="mx-1.5" aria-hidden="true">
                              ·
                            </span>
                            <span className="tabular-nums">{formatShortTime(msg.createdAtMs)}</span>
                          </p>
                          <p className="whitespace-pre-wrap">{msg.text}</p>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={endRef} />
                </div>

                <form
                  onSubmit={handleSend}
                  className="flex shrink-0 items-center gap-2 border-t border-border bg-background/80 p-3.5"
                >
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={
                      role === "instructor"
                        ? "اكتب ردّك كأستاذ الكورس..."
                        : "اكتب سؤالك أو استفسارك للأستاذ..."
                    }
                    className="h-11 flex-1 rounded-xl border border-input bg-card px-3.5 text-sm outline-none focus:border-[#B86A3D]"
                  />
                  <button
                    type="submit"
                    disabled={!draft.trim()}
                    aria-label="إرسال الرسالة"
                    className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#B86A3D] text-white transition hover:opacity-95 active:scale-95 disabled:opacity-40"
                  >
                    <Send className="size-4 -rotate-90" />
                  </button>
                </form>
              </>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center p-6 text-center text-muted-foreground">
                <MessageSquare className="size-8 opacity-40" />
                <p className="mt-2 text-xs font-semibold">اختر كورساً لبدء المحادثة</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
