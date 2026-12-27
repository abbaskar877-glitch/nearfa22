import React, { useState } from "react";
import {
  Check,
  Film,
  FolderPlus,
  Image as ImageIcon,
  Layers,
  Lock,
  Palette,
  Sparkles,
  Unlock,
  X,
} from "lucide-react";
import {
  COURSE_ART_VARIANTS,
  COURSE_CATEGORIES,
  COURSE_COVER_PRESETS,
  type Course,
  type CourseArtVariant,
  type CourseLesson,
  type CourseSection,
} from "../lib/coursesStore";
import {
  COURSE_TEXT_LIMITS,
  sanitizeText,
  validateSafeMediaUrl,
} from "../lib/coursesSecurity";
import { cn } from "../lib/utils";
import { CourseEditorialArt } from "./CourseEditorialArt";

export function CourseFormModal({
  initialCourse,
  onSave,
  onClose,
}: {
  initialCourse?: Course | null;
  onSave: (data: {
    id?: string;
    title: string;
    subtitle: string;
    description: string;
    instructor: string;
    instructorRole: string;
    category: string;
    levelBadge: string;
    thumbnailUrl: string;
    artVariant: CourseArtVariant;
    useEditorialArt: boolean;
    featured: boolean;
    rating: number;
    enrolledCount: number;
  }) => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(initialCourse?.title ?? "");
  const [subtitle, setSubtitle] = useState(initialCourse?.subtitle ?? "");
  const [description, setDescription] = useState(initialCourse?.description ?? "");
  const [instructor, setInstructor] = useState(initialCourse?.instructor ?? "فريق نيرفا");
  const [instructorRole, setInstructorRole] = useState(
    initialCourse?.instructorRole ?? "مدرّب معتمد",
  );
  const [category, setCategory] = useState(
    initialCourse?.category ?? COURSE_CATEGORIES[0],
  );
  const [levelBadge, setLevelBadge] = useState(initialCourse?.levelBadge ?? "A2 – B2");
  const [useEditorialArt, setUseEditorialArt] = useState(
    initialCourse?.useEditorialArt ?? true,
  );
  const [artVariant, setArtVariant] = useState<CourseArtVariant>(
    initialCourse?.artVariant ?? "arches",
  );
  const [thumbnailUrl, setThumbnailUrl] = useState(
    initialCourse?.thumbnailUrl ?? COURSE_COVER_PRESETS[0].url,
  );
  const [featured, setFeatured] = useState(Boolean(initialCourse?.featured));
  const [rating, setRating] = useState(String(initialCourse?.rating ?? 4.9));
  const [enrolledCount, setEnrolledCount] = useState(
    String(initialCourse?.enrolledCount ?? 0),
  );
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = sanitizeText(title, COURSE_TEXT_LIMITS.TITLE);
    if (cleanTitle.length < 2) {
      setError("أدخل عنوان الكورس أولاً.");
      return;
    }
    const rawThumb = thumbnailUrl.trim();
    let cleanThumb = COURSE_COVER_PRESETS[0].url;
    if (!useEditorialArt && rawThumb) {
      const thumbCheck = validateSafeMediaUrl(rawThumb, { allowBundledRelative: true });
      if (!thumbCheck.ok) {
        setError(`صورة الغلاف غير صالحة: ${thumbCheck.error}`);
        return;
      }
      cleanThumb = thumbCheck.url;
    }
    const parsedRating = Number(rating);
    const cleanRating =
      Number.isFinite(parsedRating) && parsedRating > 0
        ? Math.min(5, Math.max(1, Number(parsedRating.toFixed(1))))
        : 4.9;
    const cleanEnrolled = Math.max(0, Math.floor(Number(enrolledCount) || 0));

    onSave({
      id: initialCourse?.id,
      title: cleanTitle,
      subtitle: sanitizeText(subtitle, COURSE_TEXT_LIMITS.SUBTITLE),
      description: sanitizeText(description, COURSE_TEXT_LIMITS.DESCRIPTION),
      instructor: sanitizeText(instructor, COURSE_TEXT_LIMITS.INSTRUCTOR, "فريق نيرفا"),
      instructorRole: sanitizeText(
        instructorRole,
        COURSE_TEXT_LIMITS.INSTRUCTOR_ROLE,
        "مدرّب معتمد",
      ),
      category: sanitizeText(category, COURSE_TEXT_LIMITS.CATEGORY, COURSE_CATEGORIES[0]),
      levelBadge: sanitizeText(levelBadge, COURSE_TEXT_LIMITS.LEVEL_BADGE, "جميع المستويات"),
      thumbnailUrl: cleanThumb,
      artVariant,
      useEditorialArt,
      featured,
      rating: cleanRating,
      enrolledCount: cleanEnrolled,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={initialCourse ? "تعديل الكورس" : "إضافة كورس جديد"}
      dir="rtl"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-xl animate-rise flex-col overflow-hidden rounded-t-3xl border border-border bg-card text-card-foreground shadow-2xl sm:rounded-3xl"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-border px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-2xl bg-[#231914] text-[#E5B885]">
              <Layers className="size-4.5" />
            </span>
            <div>
              <h2 className="font-display text-base font-extrabold">
                {initialCourse ? "تعديل بيانات الكورس" : "إضافة كورس جديد"}
              </h2>
              <p className="text-[11px] font-medium text-muted-foreground">
                للمطوّر فقط · يُحفظ محلياً للمعاينة والتجربة
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="grid size-9 place-items-center rounded-full bg-muted text-muted-foreground transition hover:text-foreground active:scale-95"
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto p-5">
          {error && (
            <p className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-bold text-destructive">
              {error}
            </p>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-bold text-foreground">
              عنوان الكورس *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setError(null);
              }}
              placeholder="مثال: هندسة المحادثة اليومية"
              className="h-11 w-full rounded-xl border border-input bg-background px-3.5 text-sm outline-none focus:border-[#B86A3D]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-foreground">
              عنوان فرعي مختصر
            </label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="مثال: من التفكير المباشر إلى حوار واثق وطبيعي"
              className="h-11 w-full rounded-xl border border-input bg-background px-3.5 text-sm outline-none focus:border-[#B86A3D]"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-foreground">
                اسم المدرّس
              </label>
              <input
                type="text"
                value={instructor}
                onChange={(e) => setInstructor(e.target.value)}
                placeholder="مثال: أ. ليلى العاني"
                className="h-11 w-full rounded-xl border border-input bg-background px-3.5 text-sm outline-none focus:border-[#B86A3D]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-foreground">
                التخصّص أو الصفة
              </label>
              <input
                type="text"
                value={instructorRole}
                onChange={(e) => setInstructorRole(e.target.value)}
                placeholder="مثال: مدرّبة نطق ومحادثة"
                className="h-11 w-full rounded-xl border border-input bg-background px-3.5 text-sm outline-none focus:border-[#B86A3D]"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-foreground">
                المستوى
              </label>
              <input
                type="text"
                value={levelBadge}
                onChange={(e) => setLevelBadge(e.target.value)}
                placeholder="A2 – B2"
                className="h-11 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none focus:border-[#B86A3D]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-foreground">
                التقييم (5)
              </label>
              <input
                type="number"
                dir="ltr"
                step="0.1"
                min={1}
                max={5}
                value={rating}
                onChange={(e) => setRating(e.target.value)}
                className="h-11 w-full rounded-xl border border-input bg-background px-3 font-mono text-xs tabular-nums outline-none focus:border-[#B86A3D]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-foreground">
                عدد الطلاب
              </label>
              <input
                type="number"
                dir="ltr"
                min={0}
                value={enrolledCount}
                onChange={(e) => setEnrolledCount(e.target.value)}
                className="h-11 w-full rounded-xl border border-input bg-background px-3 font-mono text-xs tabular-nums outline-none focus:border-[#B86A3D]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-foreground">
              التصنيف
            </label>
            <div className="flex flex-wrap gap-1.5">
              {COURSE_CATEGORIES.map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={cn(
                      "min-h-[34px] rounded-xl border px-3 text-xs font-semibold transition whitespace-nowrap",
                      active
                        ? "border-[#231914] bg-[#231914] text-[#FAF4EC] dark:border-[#E5B885] dark:bg-[#E5B885] dark:text-[#231914]"
                        : "border-border bg-background text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cover Picker: Editorial Art vs Photo */}
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-foreground">غلاف الكورس</label>
              <div className="inline-flex rounded-xl border border-border bg-muted/60 p-0.5">
                <button
                  type="button"
                  onClick={() => setUseEditorialArt(true)}
                  className={cn(
                    "inline-flex min-h-[30px] items-center gap-1 rounded-lg px-2.5 text-[11px] font-bold transition whitespace-nowrap",
                    useEditorialArt
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Palette className="size-3" />
                  <span>تصميم فني</span>
                </button>
                <button
                  type="button"
                  onClick={() => setUseEditorialArt(false)}
                  className={cn(
                    "inline-flex min-h-[30px] items-center gap-1 rounded-lg px-2.5 text-[11px] font-bold transition whitespace-nowrap",
                    !useEditorialArt
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <ImageIcon className="size-3" />
                  <span>صورة / رابط</span>
                </button>
              </div>
            </div>

            {useEditorialArt ? (
              <div className="grid grid-cols-3 gap-2.5">
                {COURSE_ART_VARIANTS.map((item) => {
                  const selected = artVariant === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setArtVariant(item.id)}
                      className={cn(
                        "group relative overflow-hidden rounded-xl border text-right transition",
                        selected
                          ? "border-[#B86A3D] ring-2 ring-[#B86A3D]/35"
                          : "border-border opacity-85 hover:opacity-100",
                      )}
                    >
                      <div className="aspect-video w-full overflow-hidden">
                        <CourseEditorialArt
                          variant={item.id}
                          tone={featured ? "dark" : "light"}
                        />
                      </div>
                      <div className="bg-background/95 px-2 py-1.5">
                        <p className="truncate text-[10.5px] font-bold text-foreground">
                          {item.label}
                        </p>
                      </div>
                      {selected && (
                        <span className="absolute top-1.5 left-1.5 grid size-5 place-items-center rounded-full bg-[#B86A3D] text-white shadow">
                          <Check className="size-3" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-2">
                <div className="grid grid-cols-3 gap-2">
                  {COURSE_COVER_PRESETS.map((preset) => {
                    const selected = thumbnailUrl === preset.url;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setThumbnailUrl(preset.url)}
                        className={cn(
                          "group relative aspect-video overflow-hidden rounded-xl border transition",
                          selected
                            ? "border-[#B86A3D] ring-2 ring-[#B86A3D]/35"
                            : "border-border opacity-80 hover:opacity-100",
                        )}
                      >
                        <img
                          src={preset.url}
                          alt={preset.label}
                          referrerPolicy="no-referrer"
                          className="size-full object-cover"
                        />
                        {selected && (
                          <span className="absolute top-1.5 left-1.5 grid size-5 place-items-center rounded-full bg-[#B86A3D] text-white shadow">
                            <Check className="size-3" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                <input
                  type="url"
                  dir="ltr"
                  value={thumbnailUrl}
                  onChange={(e) => setThumbnailUrl(e.target.value)}
                  placeholder="https://cdn.example.com/course-cover.jpg"
                  className="h-10 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none focus:border-[#B86A3D]"
                />
              </div>
            )}
          </div>

          {/* Featured Hero Toggle */}
          <button
            type="button"
            onClick={() => setFeatured((v) => !v)}
            className={cn(
              "flex min-h-[48px] w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-right transition",
              featured
                ? "border-[#B86A3D]/55 bg-[#231914] text-[#FAF4EC]"
                : "border-border bg-background/70 text-foreground hover:bg-muted/40",
            )}
          >
            <span className="flex items-center gap-2 text-xs font-bold">
              <Sparkles
                className={cn("size-4", featured ? "text-[#E5B885]" : "text-muted-foreground")}
              />
              <span>إبراز الكورس في الواجهة الرئيسية للمنصة</span>
            </span>
            <span
              className={cn(
                "text-[11px] font-bold whitespace-nowrap",
                featured ? "text-[#E5B885]" : "text-muted-foreground",
              )}
            >
              {featured ? "مميز الآن" : "غير مميز"}
            </span>
          </button>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-foreground">
              وصف الكورس
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="نبذة عن محاور الكورس وما سيتعلّمه الطالب..."
              className="w-full rounded-xl border border-input bg-background p-3 text-sm outline-none focus:border-[#B86A3D]"
            />
          </div>

          <div className="flex items-center gap-2 pt-2">
            <button
              type="submit"
              className="inline-flex h-11 flex-1 items-center justify-center rounded-xl bg-[#231914] px-5 text-sm font-extrabold text-[#FAF4EC] transition hover:opacity-95 active:scale-[0.98] dark:bg-[#B86A3D] dark:text-white"
            >
              {initialCourse ? "حفظ التعديلات" : "إنشاء الكورس"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-11 items-center justify-center rounded-xl border border-border bg-background px-4 text-xs font-bold text-foreground transition hover:bg-muted"
            >
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function LessonFormModal({
  sections,
  courses,
  defaultCourseId,
  initialLesson,
  defaultSectionId,
  onSave,
  onCreateSection,
  onClose,
}: {
  sections: CourseSection[];
  courses?: Course[];
  defaultCourseId?: string;
  initialLesson?: CourseLesson | null;
  defaultSectionId?: string;
  onSave: (data: {
    id?: string;
    courseId?: string;
    title: string;
    description: string;
    videoUrl: string;
    durationSec: number;
    sectionId: string;
    locked: boolean;
  }) => void;
  onCreateSection?: (title: string, courseId?: string) => string | null;
  onClose: () => void;
}) {
  const [selectedCourseId, setSelectedCourseId] = useState(
    defaultCourseId ?? courses?.[0]?.id ?? "",
  );
  const effectiveSections =
    courses && courses.length > 0
      ? (courses.find((c) => c.id === selectedCourseId)?.sections ?? sections)
      : sections;

  const [title, setTitle] = useState(initialLesson?.title ?? "");
  const [videoUrl, setVideoUrl] = useState(initialLesson?.videoUrl ?? "");
  const [description, setDescription] = useState(initialLesson?.description ?? "");
  const [durationMinutes, setDurationMinutes] = useState(() =>
    initialLesson?.durationSec ? String(Math.floor(initialLesson.durationSec / 60)) : "",
  );
  const [durationSeconds, setDurationSeconds] = useState(() =>
    initialLesson?.durationSec ? String(initialLesson.durationSec % 60) : "",
  );
  const [sectionId, setSectionId] = useState(
    initialLesson?.sectionId ?? defaultSectionId ?? effectiveSections[0]?.id ?? "",
  );
  const [newSectionTitle, setNewSectionTitle] = useState("");
  const [addingSection, setAddingSection] = useState(false);
  const [locked, setLocked] = useState(Boolean(initialLesson?.locked));
  const [error, setError] = useState<string | null>(null);

  const handleCourseChange = (nextCourseId: string) => {
    setSelectedCourseId(nextCourseId);
    const nextCourse = courses?.find((c) => c.id === nextCourseId);
    setSectionId(nextCourse?.sections[0]?.id ?? "");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = sanitizeText(title, COURSE_TEXT_LIMITS.LESSON_TITLE);
    if (cleanTitle.length < 2) {
      setError("أدخل عنوان الدرس أولاً.");
      return;
    }
    const videoCheck = validateSafeMediaUrl(videoUrl);
    if (!videoCheck.ok) {
      setError(videoCheck.error);
      return;
    }
    const mins = Math.max(0, Math.min(600, Math.floor(Number(durationMinutes) || 0)));
    const secs = Math.max(0, Math.min(59, Math.floor(Number(durationSeconds) || 0)));

    let finalSectionId = sectionId;
    const cleanNewSection = sanitizeText(newSectionTitle, COURSE_TEXT_LIMITS.SECTION_TITLE);
    if (addingSection && cleanNewSection && onCreateSection) {
      const createdId = onCreateSection(cleanNewSection, selectedCourseId || undefined);
      if (createdId) finalSectionId = createdId;
    }

    onSave({
      id: initialLesson?.id,
      courseId: selectedCourseId || undefined,
      title: cleanTitle,
      description: sanitizeText(description, COURSE_TEXT_LIMITS.LESSON_DESC),
      videoUrl: videoCheck.url,
      durationSec: mins * 60 + secs,
      sectionId: finalSectionId || effectiveSections[0]?.id || "sec-default",
      locked,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={initialLesson ? "تعديل الدرس" : "رفع حلقة / درس جديد"}
      dir="rtl"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-lg animate-rise flex-col overflow-hidden rounded-t-3xl border border-border bg-card text-card-foreground shadow-2xl sm:rounded-3xl"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-border px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-2xl bg-[#231914] text-[#E5B885]">
              <Film className="size-4.5" />
            </span>
            <div>
              <h2 className="font-display text-base font-extrabold">
                {initialLesson ? "تعديل بيانات الدرس" : "إضافة درس / حلقة جديدة"}
              </h2>
              <p className="text-[11px] font-medium text-muted-foreground">
                يدعم روابط HTTPS الموثوقة المباشرة بصيغة MP4 / WebM / HLS
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="grid size-9 place-items-center rounded-full bg-muted text-muted-foreground transition hover:text-foreground active:scale-95"
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto p-5">
          {error && (
            <p className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-bold text-destructive">
              {error}
            </p>
          )}

          {courses && courses.length > 0 && !initialLesson && (
            <div>
              <label className="mb-1.5 block text-xs font-bold text-foreground">
                اختر الكورس *
              </label>
              <select
                value={selectedCourseId}
                onChange={(e) => handleCourseChange(e.target.value)}
                className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none focus:border-[#B86A3D]"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-bold text-foreground">
              رابط الفيديو الخارجي المباشر *
            </label>
            <input
              type="url"
              dir="ltr"
              value={videoUrl}
              onChange={(e) => {
                setVideoUrl(e.target.value);
                setError(null);
              }}
              placeholder="https://media.example.com/lessons/lesson-01.mp4"
              className="h-11 w-full rounded-xl border border-input bg-background px-3.5 font-mono text-xs outline-none focus:border-[#B86A3D]"
            />
            <p className="mt-1 text-[11px] text-muted-foreground">
              يُقبل فقط رابط مشفّر (https://) من نطاق تخزين موثوق ومعتمد.
            </p>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-foreground">
              عنوان الدرس *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setError(null);
              }}
              placeholder="مثال: الدرس ٤ — تركيب الجمل وبناء الحوار اليومي"
              className="h-11 w-full rounded-xl border border-input bg-background px-3.5 text-sm outline-none focus:border-[#B86A3D]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-foreground">
                الدقائق
              </label>
              <input
                type="number"
                dir="ltr"
                min={0}
                max={600}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                placeholder="18"
                className="h-11 w-full rounded-xl border border-input bg-background px-3.5 font-mono text-sm tabular-nums outline-none focus:border-[#B86A3D]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-foreground">
                الثواني
              </label>
              <input
                type="number"
                dir="ltr"
                min={0}
                max={59}
                value={durationSeconds}
                onChange={(e) => setDurationSeconds(e.target.value)}
                placeholder="30"
                className="h-11 w-full rounded-xl border border-input bg-background px-3.5 font-mono text-sm tabular-nums outline-none focus:border-[#B86A3D]"
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-foreground">الفصل / القسم</label>
              {onCreateSection && (
                <button
                  type="button"
                  onClick={() => setAddingSection((v) => !v)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#9E522B] hover:underline dark:text-[#E5B885]"
                >
                  <FolderPlus className="size-3.5" />
                  <span>{addingSection ? "اختيار فصل موجود" : "إنشاء فصل جديد"}</span>
                </button>
              )}
            </div>
            {addingSection ? (
              <input
                type="text"
                value={newSectionTitle}
                onChange={(e) => setNewSectionTitle(e.target.value)}
                placeholder="اسم الفصل الجديد..."
                className="h-11 w-full rounded-xl border border-input bg-background px-3.5 text-sm outline-none focus:border-[#B86A3D]"
              />
            ) : (
              <select
                value={sectionId}
                onChange={(e) => setSectionId(e.target.value)}
                className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none focus:border-[#B86A3D]"
              >
                {effectiveSections.map((sec) => (
                  <option key={sec.id} value={sec.id}>
                    {sec.title}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-foreground">
              وصف مختصر للدرس
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="ماذا سيتعلم الطالب في هذا الفيديو؟"
              className="w-full rounded-xl border border-input bg-background p-3 text-sm outline-none focus:border-[#B86A3D]"
            />
          </div>

          <button
            type="button"
            onClick={() => setLocked((v) => !v)}
            className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-border bg-background/70 px-3.5 py-2.5 text-right transition hover:bg-muted/40"
          >
            <span className="flex items-center gap-2 text-xs font-bold">
              {locked ? (
                <Lock className="size-4 text-amber-600 dark:text-amber-400" />
              ) : (
                <Unlock className="size-4 text-emerald-600 dark:text-emerald-400" />
              )}
              <span>{locked ? "حالة الدرس: مقفل (للمعاينة)" : "حالة الدرس: مفتوح ومتاح"}</span>
            </span>
            <span className="text-[11px] font-bold text-[#9E522B] dark:text-[#E5B885]">
              {locked ? "فتح الدرس" : "قفل للمعاينة"}
            </span>
          </button>

          <div className="flex items-center gap-2 pt-2">
            <button
              type="submit"
              className="inline-flex h-11 flex-1 items-center justify-center rounded-xl bg-[#231914] px-5 text-sm font-extrabold text-[#FAF4EC] transition hover:opacity-95 active:scale-[0.98] dark:bg-[#B86A3D] dark:text-white"
            >
              {initialLesson ? "حفظ تعديلات الدرس" : "إضافة الدرس للكورس"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-11 items-center justify-center rounded-xl border border-border bg-background px-4 text-xs font-bold text-foreground transition hover:bg-muted"
            >
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
