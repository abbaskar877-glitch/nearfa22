import { useState } from "react";
import {
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Flag,
  Heart,
  LoaderCircle,
  Share2,
  Star,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "../lib/auth";
import {
  setStoryReadingStatus,
  shareStoryLink,
  toggleStoryLibraryFlag,
  useStoryLibraryItem,
  type StoryLibraryEntry,
  type StoryLibraryMeta,
  type StoryReadingStatus,
} from "../lib/storyLibrary";
import {
  STORY_REPORT_REASON_LABELS,
  submitStoryReport,
  type StoryReportReason,
} from "../lib/storyReports";
import { cn } from "../lib/utils";
import { Button } from "./ui/button";

interface StoryActionBarProps {
  meta: StoryLibraryMeta;
  /** Optional public likes count (e.g. community stories) */
  likesCount?: number;
  /** Optional override for liked state when backed by public likes */
  likedOverride?: boolean;
  /** Optional custom handler for like button (e.g. syncs public like + personal library) */
  onLikeClick?: () => void;
  likeBusy?: boolean;
  /** Compact spacing for tighter headers (kept for backwards compatibility) */
  compact?: boolean;
  className?: string;
}

const SHORT_STATUS_LABELS: Record<StoryReadingStatus, string> = {
  read_later: "لاحقاً",
  reading: "حالياً",
  completed: "مقروءة",
};

const REPORT_REASONS: StoryReportReason[] = [
  "inappropriate",
  "offensive",
  "text_error",
  "technical",
  "other",
];

export function StoryActionBar({
  meta,
  likesCount,
  likedOverride,
  onLikeClick,
  likeBusy = false,
  className,
}: StoryActionBarProps) {
  const { user, profile } = useAuth();
  const entry = useStoryLibraryItem(meta.key);
  const [sharedRecently, setSharedRecently] = useState(false);
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState<StoryReportReason>("inappropriate");
  const [reportDetails, setReportDetails] = useState("");
  const [reportBusy, setReportBusy] = useState(false);

  const isLiked =
    likedOverride !== undefined ? likedOverride || Boolean(entry?.liked) : Boolean(entry?.liked);
  const isFavorite = Boolean(entry?.favorite);
  const isSaved = Boolean(entry?.saved);
  const status = entry?.status ?? null;

  const handleLike = () => {
    if (onLikeClick) {
      onLikeClick();
      return;
    }
    const next = toggleStoryLibraryFlag(meta, "liked");
    toast.success(next ? "أُضيفت إلى الإعجابات" : "أُزيلت من الإعجابات");
  };

  const handleFavorite = () => {
    const next = toggleStoryLibraryFlag(meta, "favorite");
    toast.success(next ? "أُضيفت إلى المفضلة" : "أُزيلت من المفضلة");
  };

  const handleSave = () => {
    const next = toggleStoryLibraryFlag(meta, "saved");
    toast.success(next ? "تم الحفظ في قائمتك" : "أُزيلت من المحفوظات");
  };

  const handleStatus = (target: StoryReadingStatus) => {
    const next = setStoryReadingStatus(meta, target);
    setStatusMenuOpen(false);
    if (!next) {
      toast.success("تم إلغاء حالة القراءة");
      return;
    }
    if (next === "completed") toast.success("تم التحديد كـ «تمت القراءة»");
    else if (next === "read_later") toast.success("أُضيفت إلى «أقرؤها لاحقاً»");
    else toast.success("أُضيفت إلى «أقرؤها حالياً»");
  };

  const handleShare = async () => {
    const result = await shareStoryLink({
      title: meta.title,
      arabicTitle: meta.arabicTitle,
      authorName: meta.authorName,
      to: meta.to,
    });
    if (result === "copied") {
      setSharedRecently(true);
      toast.success("تم نسخ رابط القصة للمشاركة");
      setTimeout(() => setSharedRecently(false), 1800);
    } else if (result === "shared") {
      setSharedRecently(true);
      setTimeout(() => setSharedRecently(false), 1800);
    } else {
      toast.error("تعذّر نسخ الرابط");
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reportBusy) return;
    if (reportDetails.trim().length < 3) {
      toast.error("اكتب المشكلة باختصار أولاً");
      return;
    }
    setReportBusy(true);
    try {
      await submitStoryReport({
        meta,
        user,
        profile,
        reason: reportReason,
        details: reportDetails,
      });
      toast.success("تم إرسال البلاغ للمطوّر، شكراً لمساعدتك");
      setReportDetails("");
      setReportReason("inappropriate");
      setReportOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر إرسال البلاغ حالياً");
    } finally {
      setReportBusy(false);
    }
  };

  const pillBtn =
    "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold transition active:scale-[0.97] whitespace-nowrap";

  return (
    <div className={cn("w-full", className)}>
      {/* Single clean horizontal action row */}
      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
        <button
          type="button"
          disabled={likeBusy}
          onClick={handleLike}
          aria-pressed={isLiked}
          className={cn(
            pillBtn,
            isLiked
              ? "bg-rose-500/14 text-rose-600 dark:text-rose-400"
              : "bg-muted/65 text-foreground/85 hover:bg-muted",
          )}
        >
          <Heart className={cn("size-3.5 shrink-0", isLiked && "fill-current")} />
          <span>إعجاب</span>
          {typeof likesCount === "number" && (
            <span className="tabular-nums opacity-80">{likesCount}</span>
          )}
        </button>

        <button
          type="button"
          onClick={handleFavorite}
          aria-pressed={isFavorite}
          className={cn(
            pillBtn,
            isFavorite
              ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
              : "bg-muted/65 text-foreground/85 hover:bg-muted",
          )}
        >
          <Star className={cn("size-3.5 shrink-0", isFavorite && "fill-current")} />
          <span>مفضلة</span>
        </button>

        <button
          type="button"
          onClick={handleSave}
          aria-pressed={isSaved}
          className={cn(
            pillBtn,
            isSaved
              ? "bg-primary/15 text-primary"
              : "bg-muted/65 text-foreground/85 hover:bg-muted",
          )}
        >
          <Bookmark className={cn("size-3.5 shrink-0", isSaved && "fill-current")} />
          <span>{isSaved ? "محفوظة" : "حفظ"}</span>
        </button>

        <button
          type="button"
          onClick={() => setStatusMenuOpen((v) => !v)}
          aria-expanded={statusMenuOpen}
          className={cn(
            pillBtn,
            status === "completed"
              ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
              : status === "read_later"
                ? "bg-sky-500/15 text-sky-600 dark:text-sky-400"
                : status === "reading"
                  ? "bg-primary/15 text-primary"
                  : "bg-muted/65 text-foreground/85 hover:bg-muted",
          )}
        >
          {status === "completed" ? (
            <CheckCircle2 className="size-3.5 shrink-0" />
          ) : status === "read_later" ? (
            <Clock className="size-3.5 shrink-0" />
          ) : (
            <BookOpen className="size-3.5 shrink-0" />
          )}
          <span>{status ? SHORT_STATUS_LABELS[status] : "الحالة"}</span>
          <ChevronDown
            className={cn("size-3 opacity-70 transition-transform", statusMenuOpen && "rotate-180")}
          />
        </button>

        <button
          type="button"
          onClick={() => void handleShare()}
          className={cn(
            pillBtn,
            sharedRecently
              ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
              : "bg-muted/65 text-foreground/85 hover:bg-muted",
          )}
        >
          {sharedRecently ? (
            <Check className="size-3.5 shrink-0" />
          ) : (
            <Share2 className="size-3.5 shrink-0" />
          )}
          <span>{sharedRecently ? "نُسخ" : "مشاركة"}</span>
        </button>

        <button
          type="button"
          onClick={() => setReportOpen(true)}
          aria-label="إبلاغ عن مشكلة في القصة"
          className={cn(
            pillBtn,
            "bg-muted/65 text-muted-foreground hover:bg-destructive/12 hover:text-destructive",
          )}
        >
          <Flag className="size-3.5 shrink-0" />
          <span>إبلاغ</span>
        </button>
      </div>

      {/* On-demand compact reading status selector (only shown when user taps الحالة) */}
      {statusMenuOpen && (
        <div className="mt-2 flex items-center gap-1.5 border-t border-border/40 pt-2">
          <button
            type="button"
            onClick={() => handleStatus("read_later")}
            className={cn(
              "inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-lg text-[11px] font-bold transition whitespace-nowrap",
              status === "read_later"
                ? "bg-sky-600 text-white"
                : "bg-muted/70 text-foreground/85 hover:bg-muted",
            )}
          >
            <Clock className="size-3" />
            <span>أقرؤها لاحقاً</span>
          </button>
          <button
            type="button"
            onClick={() => handleStatus("reading")}
            className={cn(
              "inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-lg text-[11px] font-bold transition whitespace-nowrap",
              status === "reading"
                ? "bg-primary text-primary-foreground"
                : "bg-muted/70 text-foreground/85 hover:bg-muted",
            )}
          >
            <BookOpen className="size-3" />
            <span>أقرؤها حالياً</span>
          </button>
          <button
            type="button"
            onClick={() => handleStatus("completed")}
            className={cn(
              "inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-lg text-[11px] font-bold transition whitespace-nowrap",
              status === "completed"
                ? "bg-emerald-600 text-white"
                : "bg-muted/70 text-foreground/85 hover:bg-muted",
            )}
          >
            <CheckCircle2 className="size-3" />
            <span>تمت القراءة</span>
          </button>
        </div>
      )}

      {/* Clean Story Report Dialog */}
      {reportOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="إبلاغ عن القصة"
          className="fixed inset-0 z-50 flex items-end justify-center bg-background/80 p-3 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => !reportBusy && setReportOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="surface w-full max-w-md animate-rise rounded-3xl border border-border p-4 shadow-2xl sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="grid size-9 place-items-center rounded-xl bg-destructive/12 text-destructive">
                  <Flag className="size-4" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold text-foreground">إبلاغ عن القصة</h3>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {meta.arabicTitle || meta.title}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={reportBusy}
                onClick={() => setReportOpen(false)}
                aria-label="إغلاق"
                className="grid size-9 place-items-center rounded-full bg-muted text-foreground transition hover:bg-muted/80"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSubmitReport(e)} className="mt-3.5 space-y-3">
              <div>
                <p className="mb-1.5 text-xs font-bold text-foreground">نوع المشكلة</p>
                <div className="flex flex-wrap gap-1.5">
                  {REPORT_REASONS.map((r) => {
                    const active = reportReason === r;
                    return (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setReportReason(r)}
                        className={cn(
                          "h-8 rounded-xl px-2.5 text-[11.5px] font-semibold transition whitespace-nowrap",
                          active
                            ? "bg-destructive text-destructive-foreground"
                            : "bg-muted/75 text-foreground/85 hover:bg-muted",
                        )}
                      >
                        {STORY_REPORT_REASON_LABELS[r]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="story-report-details"
                  className="mb-1.5 block text-xs font-bold text-foreground"
                >
                  اشرح المشكلة باختصار
                </label>
                <textarea
                  id="story-report-details"
                  rows={3}
                  maxLength={1000}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="مثال: يوجد كلام غير لائق في الفصل الثاني، أو خطأ في الترجمة..."
                  className="w-full resize-none rounded-2xl border border-input bg-background px-3 py-2.5 text-xs leading-relaxed outline-none focus:border-primary"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={reportBusy}
                  onClick={() => setReportOpen(false)}
                  className="h-10 rounded-xl px-4 text-xs font-bold"
                >
                  إلغاء
                </Button>
                <Button
                  type="submit"
                  variant="destructive"
                  size="sm"
                  disabled={reportBusy || reportDetails.trim().length < 3}
                  className="h-10 gap-1.5 rounded-xl px-4 text-xs font-bold"
                >
                  {reportBusy ? (
                    <LoaderCircle className="size-3.5 animate-spin" />
                  ) : (
                    <Flag className="size-3.5" />
                  )}
                  <span>إرسال البلاغ</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Compact unboxed status icon row for story cards (zero pill clutter).
 */
export function StoryLibraryMiniIndicators({
  entry,
  className,
}: {
  entry: StoryLibraryEntry | undefined | null;
  className?: string;
}) {
  if (!entry) return null;
  const hasAny = entry.favorite || entry.saved || entry.liked || entry.status !== null;
  if (!hasAny) return null;

  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      {entry.favorite && (
        <Star
          aria-label="في المفضلة"
          className="size-3.5 fill-amber-500 text-amber-500"
        />
      )}
      {entry.saved && (
        <Bookmark
          aria-label="محفوظة"
          className="size-3.5 fill-primary text-primary"
        />
      )}
      {entry.liked && (
        <Heart
          aria-label="معجب بها"
          className="size-3.5 fill-rose-500 text-rose-500"
        />
      )}
      {entry.status === "completed" && (
        <CheckCircle2
          aria-label="تمت القراءة"
          className="size-3.5 text-emerald-500"
        />
      )}
      {entry.status === "read_later" && (
        <Clock
          aria-label="أقرؤها لاحقاً"
          className="size-3.5 text-sky-500"
        />
      )}
      {entry.status === "reading" && (
        <BookOpen
          aria-label="أقرؤها حالياً"
          className="size-3.5 text-primary"
        />
      )}
    </span>
  );
}
