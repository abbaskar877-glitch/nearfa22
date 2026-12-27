import React, { useMemo, useState } from "react";
import {
  BadgeCheck,
  CheckCircle2,
  Clock,
  Heart,
  Lightbulb,
  MessageCircle,
  MessageSquareText,
  Pin,
  Search,
  Send,
  ThumbsUp,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { formatVideoTimestamp, type Course } from "../../lib/coursesStore";
import {
  addQaPost,
  addQaReply,
  deleteQaPost,
  toggleQaPin,
  toggleQaReplyLike,
  toggleQaResolved,
  toggleQaUpvote,
  useCoursesSuperState,
  type CourseQaPost,
} from "../../lib/coursesSuperStore";
import { cn } from "../../lib/utils";

type BoardScope = "lesson" | "course";
type BoardFilter = "all" | "answered" | "pinned" | "mine";
type BoardSort = "popular" | "newest";
type PostCategory = "question" | "tip" | "discussion";

const CATEGORY_META: Record<
  PostCategory,
  { label: string; icon: typeof MessageCircle; tone: string }
> = {
  question: {
    label: "سؤال للمدرب",
    icon: MessageCircle,
    tone: "text-[#9E522B] dark:text-[#E5B885]",
  },
  discussion: {
    label: "نقاش",
    icon: MessageSquareText,
    tone: "text-[#3E766F] dark:text-[#7EC4BB]",
  },
  tip: {
    label: "فائدة",
    icon: Lightbulb,
    tone: "text-amber-700 dark:text-amber-300",
  },
};

function formatRelativeAr(ms: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return "الآن";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `منذ ${mins} د`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `منذ ${hrs} س`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `منذ ${days} ي`;
  return new Date(ms).toLocaleDateString("ar-IQ", { month: "short", day: "numeric" });
}

function getInitials(name?: string | null): string {
  const clean = (name || "").replace(/^(أ\.|د\.)\s*/g, "").trim();
  if (!clean) return "ط";
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2);
  return `${parts[0][0]}${parts[1][0]}`;
}

export function CourseDiscussionBoard({
  courses,
  course,
  activeLessonId,
  activeLessonTitle,
  studentName,
  canModerate = false,
  getCurrentVideoSec,
  onSeekToSec,
}: {
  courses: Course[];
  course: Course;
  activeLessonId?: string | null;
  activeLessonTitle?: string;
  studentName: string;
  canModerate?: boolean;
  getCurrentVideoSec?: () => number;
  onSeekToSec?: (sec: number) => void;
}) {
  const superState = useCoursesSuperState(courses);

  const [scope, setScope] = useState<BoardScope>(activeLessonId ? "lesson" : "course");
  const [filter, setFilter] = useState<BoardFilter>("all");
  const [sortBy, setSortBy] = useState<BoardSort>("popular");
  const [searchQuery, setSearchQuery] = useState("");

  // Composer state
  const [draft, setDraft] = useState("");
  const [category, setCategory] = useState<PostCategory>("question");
  const [attachTimestamp, setAttachTimestamp] = useState(Boolean(getCurrentVideoSec));

  // Reply state
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replyAsInstructor, setReplyAsInstructor] = useState<Record<string, boolean>>({});

  const allCoursePosts = useMemo(
    () => superState.qaPosts.filter((p) => p.courseId === course.id),
    [superState.qaPosts, course.id],
  );

  const lessonPostsCount = useMemo(() => {
    if (!activeLessonId && !activeLessonTitle) return allCoursePosts.length;
    return allCoursePosts.filter(
      (p) =>
        (activeLessonId && p.lessonId === activeLessonId) ||
        (activeLessonTitle && p.lessonTitle === activeLessonTitle),
    ).length;
  }, [allCoursePosts, activeLessonId, activeLessonTitle]);

  const visiblePosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = allCoursePosts.filter((post) => {
      if (scope === "lesson" && (activeLessonId || activeLessonTitle)) {
        const matchId = activeLessonId && post.lessonId === activeLessonId;
        const matchTitle = activeLessonTitle && post.lessonTitle === activeLessonTitle;
        if (!matchId && !matchTitle && post.lessonId) return false;
      }
      if (filter === "answered" && !post.answeredByInstructor) return false;
      if (filter === "pinned" && !post.pinned) return false;
      if (filter === "mine" && post.author !== studentName) return false;
      if (q) {
        const inQuestion = post.question.toLowerCase().includes(q);
        const inAuthor = post.author.toLowerCase().includes(q);
        const inReplies = post.replies.some((r) => r.text.toLowerCase().includes(q));
        if (!inQuestion && !inAuthor && !inReplies) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
      if (sortBy === "newest") return b.createdAtMs - a.createdAtMs;
      return b.upvotes - a.upvotes || b.createdAtMs - a.createdAtMs;
    });
  }, [allCoursePosts, scope, activeLessonId, activeLessonTitle, filter, searchQuery, sortBy, studentName]);

  const answeredCount = allCoursePosts.filter((p) => p.answeredByInstructor).length;
  const totalRepliesCount = allCoursePosts.reduce((sum, p) => sum + p.replies.length, 0);

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    const rawSec = attachTimestamp && getCurrentVideoSec ? getCurrentVideoSec() : undefined;
    const timestampSec = typeof rawSec === "number" && rawSec > 0 ? Math.floor(rawSec) : undefined;
    addQaPost(courses, {
      courseId: course.id,
      lessonId: activeLessonId ?? undefined,
      lessonTitle: activeLessonTitle,
      timestampSec,
      category,
      author: studentName,
      question: text,
    });
    setDraft("");
    toast.success("تم نشر مشاركتك في لوحة النقاش");
  };

  const handleReplySubmit = (e: React.FormEvent, post: CourseQaPost) => {
    e.preventDefault();
    const text = (replyDrafts[post.id] ?? "").trim();
    if (!text) return;
    const asInstructor = Boolean(canModerate && replyAsInstructor[post.id]);
    addQaReply(courses, post.id, {
      author: asInstructor ? course.instructor : studentName,
      isInstructor: asInstructor,
      text,
    });
    setReplyDrafts((prev) => ({ ...prev, [post.id]: "" }));
    setExpandedIds((prev) => ({ ...prev, [post.id]: true }));
    toast.success(asInstructor ? "تم نشر رد المدرب الموثّق" : "تم إضافة ردّك");
  };

  return (
    <section
      aria-label="لوحة النقاش التفاعلية"
      className="overflow-hidden rounded-[26px] border border-[#E4D6C4] bg-white shadow-xs dark:border-[#34261E] dark:bg-[#1E1510]"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8DACA] bg-[#FAF4EC] px-4 py-4 dark:border-[#34261E] dark:bg-[#241913] sm:px-5">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#231914] text-[#FAF4EC] dark:bg-[#B86A3D] dark:text-white">
              <MessageSquareText className="size-4.5" />
            </span>
            <div>
              <h2 className="font-display text-base font-extrabold leading-tight">
                لوحة النقاش والأسئلة
              </h2>
              <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                {allCoursePosts.length} مشاركات · {answeredCount} مُجابة من المدرب · {totalRepliesCount} ردود
              </p>
            </div>
          </div>
        </div>

        {/* Scope switcher */}
        <div className="inline-flex shrink-0 rounded-xl border border-[#DFCFC0] bg-white p-0.5 dark:border-[#3A2B22] dark:bg-[#1B130F]">
          {activeLessonTitle && (
            <button
              type="button"
              onClick={() => setScope("lesson")}
              className={cn(
                "rounded-lg px-3 py-1.5 text-[11px] font-extrabold transition whitespace-nowrap",
                scope === "lesson"
                  ? "bg-[#231914] text-[#FAF4EC] dark:bg-[#B86A3D] dark:text-white"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              هذا الدرس ({lessonPostsCount})
            </button>
          )}
          <button
            type="button"
            onClick={() => setScope("course")}
            className={cn(
              "rounded-lg px-3 py-1.5 text-[11px] font-extrabold transition whitespace-nowrap",
              scope === "course"
                ? "bg-[#231914] text-[#FAF4EC] dark:bg-[#B86A3D] dark:text-white"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            كل الكورس ({allCoursePosts.length})
          </button>
        </div>
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        {/* Composer */}
        <form
          onSubmit={handlePublish}
          className="space-y-3 rounded-2xl border border-[#E8DACA] bg-[#FCF8F3] p-3.5 dark:border-[#34261E] dark:bg-[#261B15]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {(["question", "discussion", "tip"] as PostCategory[]).map((cat) => {
                const meta = CATEGORY_META[cat];
                const Icon = meta.icon;
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={cn(
                      "inline-flex h-8 items-center gap-1 rounded-xl border px-2.5 text-[11px] font-extrabold transition whitespace-nowrap",
                      active
                        ? "border-[#B86A3D] bg-[#B86A3D]/14 text-[#231914] dark:text-[#FAF4EC]"
                        : "border-transparent bg-white/70 text-muted-foreground hover:text-foreground dark:bg-white/5",
                    )}
                  >
                    <Icon className="size-3.5" />
                    <span>{meta.label}</span>
                  </button>
                );
              })}
            </div>

            {getCurrentVideoSec && (
              <button
                type="button"
                onClick={() => setAttachTimestamp((v) => !v)}
                className={cn(
                  "inline-flex h-8 items-center gap-1 rounded-xl border px-2.5 text-[11px] font-bold transition whitespace-nowrap",
                  attachTimestamp
                    ? "border-[#3E766F]/45 bg-[#3E766F]/12 text-[#24524C] dark:text-[#8EE0D5]"
                    : "border-border bg-background text-muted-foreground",
                )}
              >
                <Clock className="size-3.5" />
                <span>إرفاق توقيت الفيديو</span>
              </button>
            )}
          </div>

          <textarea
            rows={2}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={
              activeLessonTitle
                ? `اطرح سؤالك حول «${activeLessonTitle}» أو شارك ملاحظتك مع ${course.instructor}...`
                : `اطرح سؤالك حول دورة «${course.title}» وتفاعل مع ${course.instructor}...`
            }
            className="w-full resize-none rounded-xl border border-input bg-background px-3.5 py-2.5 text-xs leading-relaxed outline-none focus:border-[#B86A3D] sm:text-sm"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-muted-foreground">
              {activeLessonTitle
                ? `مرتبط بالدرس: ${activeLessonTitle}`
                : `مرتبط بكامل الدورة · ${course.instructor}`}
            </p>
            <button
              type="submit"
              disabled={!draft.trim()}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#231914] px-5 text-xs font-extrabold text-[#FAF4EC] transition hover:opacity-95 active:scale-95 disabled:opacity-40 dark:bg-[#B86A3D] dark:text-white"
            >
              <Send className="size-3.5" />
              <span>نشر المشاركة</span>
            </button>
          </div>
        </form>

        {/* Filters, Search & Sort */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {(
              [
                { id: "all", label: "الكل" },
                { id: "answered", label: "مُجاب من المدرب" },
                { id: "pinned", label: "المثبّتة" },
                { id: "mine", label: "مشاركاتي" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={cn(
                  "h-8 shrink-0 rounded-xl px-3 text-[11px] font-extrabold transition whitespace-nowrap",
                  filter === f.id
                    ? "bg-[#231914] text-[#FAF4EC] dark:bg-[#FAF4EC] dark:text-[#231914]"
                    : "bg-[#F3EADF] text-[#4E3A2D] hover:bg-[#EAE0D2] dark:bg-[#2B1F18] dark:text-[#D9C7B5]",
                )}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="flex h-9 flex-1 items-center gap-1.5 rounded-xl border border-input bg-background px-2.5 sm:w-44 sm:flex-none">
              <Search className="size-3.5 shrink-0 text-muted-foreground" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="بحث..."
                className="h-full w-full bg-transparent text-xs outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="مسح البحث"
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as BoardSort)}
              aria-label="ترتيب النقاشات"
              className="h-9 shrink-0 rounded-xl border border-input bg-background px-2.5 text-[11px] font-bold outline-none"
            >
              <option value="popular">الأكثر تصويتاً</option>
              <option value="newest">الأحدث</option>
            </select>
          </div>
        </div>

        {/* Posts List */}
        {visiblePosts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DFCEBA] bg-[#FCF8F3] p-8 text-center dark:border-[#3A2B22] dark:bg-[#261B15]">
            <MessageCircle className="mx-auto size-8 text-[#B86A3D]/70" />
            <p className="mt-2.5 text-sm font-extrabold">
              {allCoursePosts.length === 0
                ? "كن أول من يفتح النقاش هنا"
                : "لا توجد مشاركات مطابقة للفلتر الحالي"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {scope === "lesson"
                ? "جرّب عرض «كل الكورس» أو اطرح سؤالك الآن مباشرة أعلاه."
                : "اطرح سؤالك وسيتفاعل معك المدرب وباقي المتعلّمين."}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {visiblePosts.map((post) => {
              const catMeta = CATEGORY_META[post.category ?? "question"];
              const isExpanded = expandedIds[post.id] ?? true;
              const isMine = post.author === studentName;

              return (
                <article
                  key={post.id}
                  className={cn(
                    "space-y-3 rounded-2xl border p-4 transition",
                    post.pinned
                      ? "border-[#B86A3D]/45 bg-[#FDF6EE] dark:border-[#B86A3D]/40 dark:bg-[#2B1D15]"
                      : "border-[#E6D9C9] bg-[#FCF8F3] dark:border-[#34261E] dark:bg-[#261B15]",
                  )}
                >
                  {/* Post header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <div className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#2C1E17] to-[#6B4229] text-[11px] font-extrabold text-[#F5CCA6]">
                        {getInitials(post.author)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
                          <span className="font-extrabold text-foreground">{post.author}</span>
                          <span className={cn("font-bold", catMeta.tone)}>{catMeta.label}</span>
                          <span className="text-muted-foreground tabular-nums">
                            {formatRelativeAr(post.createdAtMs)}
                          </span>
                          {post.pinned && (
                            <span className="inline-flex items-center gap-0.5 font-extrabold text-[#9E522B] dark:text-[#E5B885]">
                              <Pin className="size-3" />
                              مثبّت
                            </span>
                          )}
                          {post.resolved && (
                            <span className="inline-flex items-center gap-0.5 font-extrabold text-emerald-700 dark:text-emerald-300">
                              <CheckCircle2 className="size-3" />
                              محلول
                            </span>
                          )}
                        </div>
                        {(post.lessonTitle || post.timestampSec !== undefined) && (
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                            {post.lessonTitle && <span className="truncate">{post.lessonTitle}</span>}
                            {post.timestampSec !== undefined && (
                              <button
                                type="button"
                                dir="ltr"
                                onClick={() => onSeekToSec?.(post.timestampSec!)}
                                className="inline-flex items-center gap-1 rounded-md bg-[#B86A3D]/14 px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-[#9E522B] tabular-nums hover:bg-[#B86A3D]/25 dark:text-[#E5B885]"
                              >
                                <Clock className="size-3" />
                                {formatVideoTimestamp(post.timestampSec)}
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Upvote button */}
                    <button
                      type="button"
                      onClick={() => toggleQaUpvote(courses, post.id)}
                      aria-label="تصويت للمشاركة"
                      className={cn(
                        "inline-flex shrink-0 items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-extrabold tabular-nums transition active:scale-95",
                        post.upvotedByMe
                          ? "border-[#B86A3D] bg-[#B86A3D]/14 text-[#9E522B] dark:text-[#E5B885]"
                          : "border-border bg-background text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <ThumbsUp className="size-3.5" />
                      <span>{post.upvotes}</span>
                    </button>
                  </div>

                  {/* Body */}
                  <p className="text-sm font-bold leading-relaxed text-foreground">
                    {post.question}
                  </p>

                  {/* Action row */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EAE0D3]/80 pt-2.5 text-[11px] font-bold dark:border-[#3A2B22]">
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedIds((prev) => ({ ...prev, [post.id]: !isExpanded }))
                        }
                        className="inline-flex items-center gap-1 text-[#5E4637] transition hover:text-[#231914] dark:text-[#DECBB7]"
                      >
                        <MessageCircle className="size-3.5" />
                        <span className="tabular-nums">
                          {post.replies.length > 0
                            ? `${isExpanded ? "إخفاء" : "عرض"} الردود (${post.replies.length})`
                            : "أضف أول رد"}
                        </span>
                      </button>

                      {(canModerate || isMine) && (
                        <button
                          type="button"
                          onClick={() => {
                            toggleQaResolved(courses, post.id);
                            toast.info(post.resolved ? "أُعيد فتح السؤال" : "تم تمييز السؤال كمحلول");
                          }}
                          className={cn(
                            "inline-flex items-center gap-1 transition",
                            post.resolved
                              ? "text-emerald-700 dark:text-emerald-300"
                              : "text-muted-foreground hover:text-foreground",
                          )}
                        >
                          <CheckCircle2 className="size-3.5" />
                          <span>{post.resolved ? "محلول" : "تحديد كمحلول"}</span>
                        </button>
                      )}

                      {canModerate && (
                        <button
                          type="button"
                          onClick={() => {
                            toggleQaPin(courses, post.id);
                            toast.info(post.pinned ? "أُلغي تثبيت المشاركة" : "تم تثبيت المشاركة بالأعلى");
                          }}
                          className="inline-flex items-center gap-1 text-muted-foreground transition hover:text-[#B86A3D]"
                        >
                          <Pin className="size-3.5" />
                          <span>{post.pinned ? "إلغاء التثبيت" : "تثبيت"}</span>
                        </button>
                      )}
                    </div>

                    {(canModerate || isMine) && (
                      <button
                        type="button"
                        onClick={() => {
                          deleteQaPost(courses, post.id);
                          toast.info("تم حذف المشاركة");
                        }}
                        aria-label="حذف المشاركة"
                        className="inline-flex items-center gap-1 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Replies thread */}
                  {isExpanded && (
                    <div className="space-y-2.5 pt-1">
                      {post.replies.map((rep) => (
                        <div
                          key={rep.id}
                          className={cn(
                            "rounded-xl px-3.5 py-2.5 text-xs leading-relaxed",
                            rep.isInstructor
                              ? "border border-[#3E766F]/25 bg-[#3E766F]/10 text-[#193530] dark:text-[#DCF5EF]"
                              : "bg-white text-foreground dark:bg-black/25",
                          )}
                        >
                          <div className="mb-1 flex items-center justify-between gap-2">
                            <p className="inline-flex items-center gap-1 font-extrabold">
                              {rep.isInstructor && <BadgeCheck className="size-3.5 text-[#3E766F]" />}
                              <span>{rep.author}</span>
                              {rep.isInstructor && (
                                <span className="text-[10px] font-bold text-[#3E766F] dark:text-[#8EE0D5]">
                                  · رد المدرب
                                </span>
                              )}
                              <span className="ms-1 text-[10px] font-normal text-muted-foreground">
                                {formatRelativeAr(rep.createdAtMs)}
                              </span>
                            </p>
                            <button
                              type="button"
                              onClick={() => toggleQaReplyLike(courses, post.id, rep.id)}
                              className={cn(
                                "inline-flex items-center gap-1 text-[10.5px] font-bold tabular-nums transition",
                                rep.likedByMe
                                  ? "text-rose-600 dark:text-rose-400"
                                  : "text-muted-foreground hover:text-rose-500",
                              )}
                            >
                              <Heart className={cn("size-3", rep.likedByMe && "fill-current")} />
                              <span>{rep.likes ?? 0}</span>
                            </button>
                          </div>
                          <p>{rep.text}</p>
                        </div>
                      ))}

                      {/* Reply composer */}
                      <form onSubmit={(e) => handleReplySubmit(e, post)} className="space-y-2">
                        {canModerate && (
                          <div className="flex items-center gap-2 text-[11px]">
                            <span className="text-muted-foreground">الرد بصفتك:</span>
                            <button
                              type="button"
                              onClick={() =>
                                setReplyAsInstructor((prev) => ({ ...prev, [post.id]: false }))
                              }
                              className={cn(
                                "rounded-lg px-2 py-1 font-bold transition",
                                !replyAsInstructor[post.id]
                                  ? "bg-[#231914] text-[#FAF4EC] dark:bg-[#FAF4EC] dark:text-[#231914]"
                                  : "bg-muted text-muted-foreground",
                              )}
                            >
                              طالب
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setReplyAsInstructor((prev) => ({ ...prev, [post.id]: true }))
                              }
                              className={cn(
                                "inline-flex items-center gap-1 rounded-lg px-2 py-1 font-bold transition",
                                replyAsInstructor[post.id]
                                  ? "bg-[#3E766F] text-white"
                                  : "bg-muted text-muted-foreground",
                              )}
                            >
                              <BadgeCheck className="size-3" />
                              المدرب
                            </button>
                          </div>
                        )}
                        <div className="flex gap-2">
                          <input
                            value={replyDrafts[post.id] ?? ""}
                            onChange={(e) =>
                              setReplyDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                            }
                            placeholder={
                              replyAsInstructor[post.id]
                                ? `اكتب ردّ المدرب (${course.instructor})...`
                                : "اكتب ردّك أو مشاركتك..."
                            }
                            className="h-9 flex-1 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:border-[#B86A3D]"
                          />
                          <button
                            type="submit"
                            disabled={!(replyDrafts[post.id] ?? "").trim()}
                            className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl bg-[#231914] px-3.5 text-xs font-extrabold text-[#FAF4EC] transition disabled:opacity-40 dark:bg-[#B86A3D] dark:text-white"
                          >
                            <Send className="size-3" />
                            <span>رد</span>
                          </button>
                        </div>
                      </form>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
