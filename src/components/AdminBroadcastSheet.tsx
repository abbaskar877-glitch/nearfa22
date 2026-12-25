import { useCallback, useEffect, useState } from "react";
import {
  BarChart2,
  BellRing,
  Eye,
  EyeOff,
  ImagePlus,
  Link2,
  LoaderCircle,
  Plus,
  Search,
  Send,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  createBroadcastAdminClient,
  deleteBroadcastAdminClient,
  listBroadcastsAdminClient,
  pushBroadcastsSyncNow,
  toggleBroadcastActiveAdminClient,
  type AdminBroadcastItem,
  type BroadcastTargetMode,
} from "../lib/broadcasts";
import { searchUsersForGiftAdmin, type GiftSearchCandidate } from "../lib/developerGifts";
import { compressEventBannerImage, getCachedAppEvents } from "../lib/eventsStore";
import { cn } from "../lib/utils";
import { Button } from "./ui/button";

function formatBroadcastTime(ts: number): string {
  try {
    return new Date(ts).toLocaleString("ar-IQ", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export interface AdminBroadcastDraft {
  title?: string;
  body?: string;
  imageDataUrl?: string;
  actionLabel?: string;
  actionUrl?: string;
}

export function AdminBroadcastSheet({
  onClose,
  initialDraft,
}: {
  onClose: () => void;
  initialDraft?: AdminBroadcastDraft;
}) {
  const [title, setTitle] = useState(initialDraft?.title ?? "");
  const [body, setBody] = useState(initialDraft?.body ?? "");
  const [imageDataUrl, setImageDataUrl] = useState(initialDraft?.imageDataUrl ?? "");
  const [actionLabel, setActionLabel] = useState(initialDraft?.actionLabel ?? "");
  const [actionUrl, setActionUrl] = useState(initialDraft?.actionUrl ?? "");
  const [targetMode, setTargetMode] = useState<BroadcastTargetMode>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [candidates, setCandidates] = useState<GiftSearchCandidate[]>([]);
  const [searching, setSearching] = useState(false);
  const [selectedUsers, setSelectedUsers] = useState<GiftSearchCandidate[]>([]);

  const [withPoll, setWithPoll] = useState(false);
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptions, setPollOptions] = useState<string[]>(["", ""]);
  const [compressingImg, setCompressingImg] = useState(false);

  const [notifyUsersNow, setNotifyUsersNow] = useState(true);
  const [pushingSync, setPushingSync] = useState(false);
  const [sending, setSending] = useState(false);
  const [history, setHistory] = useState<AdminBroadcastItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const quickEvents = getCachedAppEvents(true).slice(0, 8);

  const loadHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const list = await listBroadcastsAdminClient();
      setHistory(list);
    } catch {
      // ignore initial error
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    if (targetMode !== "users") return;
    let cancelled = false;
    const timer = setTimeout(() => {
      setSearching(true);
      void searchUsersForGiftAdmin(searchQuery.trim())
        .then((res) => {
          if (!cancelled) setCandidates(res);
        })
        .catch(() => {
          if (!cancelled) setCandidates([]);
        })
        .finally(() => {
          if (!cancelled) setSearching(false);
        });
    }, 220);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery, targetMode]);

  const toggleUserSelection = (u: GiftSearchCandidate) => {
    setSelectedUsers((prev) => {
      const exists = prev.some((x) => x.userId === u.userId);
      if (exists) return prev.filter((x) => x.userId !== u.userId);
      return [...prev, u];
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending) return;
    if (!title.trim() && !body.trim()) {
      toast.error("اكتب عنواناً أو نصاً للإشعار أولاً.");
      return;
    }
    if (targetMode === "users" && selectedUsers.length === 0) {
      toast.error("اختر مستخدماً واحداً على الأقل أو اختر الإرسال للجميع.");
      return;
    }
    const cleanOptions = withPoll ? pollOptions.map((o) => o.trim()).filter(Boolean) : [];
    if (withPoll && cleanOptions.length < 2) {
      toast.error("أضف خيارين على الأقل للتصويت.");
      return;
    }

    setSending(true);
    try {
      const created = await createBroadcastAdminClient({
        title: title.trim(),
        body: body.trim(),
        imageDataUrl: imageDataUrl || undefined,
        actionLabel: actionLabel.trim() || undefined,
        actionUrl: actionUrl.trim() || undefined,
        targetMode,
        targetUserIds: targetMode === "users" ? selectedUsers.map((u) => u.userId) : [],
        targetEmails:
          targetMode === "users"
            ? selectedUsers.map((u) => u.email || "").filter(Boolean)
            : [],
        pollQuestion: withPoll ? pollQuestion.trim() : undefined,
        pollOptions: withPoll ? cleanOptions : undefined,
        notifyUsers: notifyUsersNow,
      });
      setHistory((prev) => [created, ...prev]);
      setTitle("");
      setBody("");
      setImageDataUrl("");
      setActionLabel("");
      setActionUrl("");
      setSelectedUsers([]);
      setSearchQuery("");
      setWithPoll(false);
      setPollQuestion("");
      setPollOptions(["", ""]);
      toast.success("تم نشر الإشعار داخل التطبيق بنجاح!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر نشر الإشعار.");
    } finally {
      setSending(false);
    }
  };

  const handleToggleActive = async (item: AdminBroadcastItem) => {
    if (busyId) return;
    setBusyId(item.id);
    try {
      const updated = await toggleBroadcastActiveAdminClient(item.id, !item.active);
      setHistory((prev) => prev.map((x) => (x.id === item.id ? updated : x)));
      toast.success(updated.active ? "تم تفعيل الإشعار" : "تم إخفاء الإشعار");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر التحديث.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item: AdminBroadcastItem) => {
    if (busyId) return;
    setBusyId(item.id);
    try {
      await deleteBroadcastAdminClient(item.id);
      setHistory((prev) => prev.filter((x) => x.id !== item.id));
      toast.success("تم حذف الإشعار");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر الحذف.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="إرسال إشعار داخل التطبيق"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-stretch justify-center bg-background/80 backdrop-blur-sm sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="surface mx-auto flex h-[100dvh] w-full max-w-md animate-rise flex-col overflow-hidden sm:h-[calc(100dvh-2rem)] sm:rounded-3xl sm:border sm:border-border/70 sm:shadow-2xl"
      >
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border/60 px-4 pb-3 pt-[calc(1rem+env(safe-area-inset-top))]">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-[#4A3222] text-[#F1CFA0]">
              <BellRing className="size-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-base font-bold">إرسال إشعار وتصويت</h2>
              <p className="truncate text-[11px] text-muted-foreground">
                يظهر فوق مسار التعلّم ويُترجم تلقائياً للغة كل مستخدم
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="grid size-9 shrink-0 place-items-center rounded-full bg-muted transition active:scale-95"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
            {/* Audience selector */}
            <div>
              <label className="mb-1.5 block text-xs font-bold text-foreground">
                الفئة المستهدفة
              </label>
              <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-muted/65 p-1">
                <button
                  type="button"
                  onClick={() => setTargetMode("all")}
                  className={cn(
                    "flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition",
                    targetMode === "all"
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground",
                  )}
                >
                  <Users className="size-3.5" />
                  <span>جميع المستخدمين</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTargetMode("users")}
                  className={cn(
                    "flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition",
                    targetMode === "users"
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground",
                  )}
                >
                  <Search className="size-3.5" />
                  <span>أشخاص محدّدون</span>
                </button>
              </div>
            </div>

            {targetMode === "users" && (
              <div className="space-y-2 rounded-2xl border border-border/60 bg-muted/25 p-2.5">
                {selectedUsers.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedUsers.map((u) => (
                      <button
                        key={u.userId}
                        type="button"
                        onClick={() => toggleUserSelection(u)}
                        className="inline-flex items-center gap-1 rounded-full bg-[#4A3222] px-2.5 py-1 text-[10.5px] font-bold text-[#FAF6EE]"
                      >
                        <span>{u.displayName}</span>
                        <X className="size-3" />
                      </button>
                    ))}
                  </div>
                )}

                <div className="relative">
                  <Search className="pointer-events-none absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ابحث بالاسم أو البريد أو UID..."
                    className="h-9 w-full rounded-xl border border-input bg-background pr-8 pl-3 text-xs outline-none focus:border-primary"
                  />
                </div>

                <div className="max-h-36 overflow-y-auto space-y-1">
                  {searching ? (
                    <div className="grid h-12 place-items-center">
                      <LoaderCircle className="size-4 animate-spin text-primary" />
                    </div>
                  ) : candidates.length === 0 ? (
                    <p className="py-2 text-center text-[11px] text-muted-foreground">
                      لا توجد نتائج مطابقة
                    </p>
                  ) : (
                    candidates.slice(0, 8).map((c) => {
                      const picked = selectedUsers.some((x) => x.userId === c.userId);
                      return (
                        <button
                          key={c.userId}
                          type="button"
                          onClick={() => toggleUserSelection(c)}
                          className={cn(
                            "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-right text-xs transition",
                            picked ? "bg-primary/12 text-primary" : "hover:bg-card",
                          )}
                        >
                          <div className="min-w-0">
                            <p className="truncate font-bold">{c.displayName}</p>
                            <p dir="ltr" className="truncate text-[10px] text-muted-foreground">
                              {c.email || c.userId}
                            </p>
                          </div>
                          <span className="shrink-0 text-[10px] font-bold">
                            {picked ? "محدّد ✓" : "إضافة"}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* Title & body */}
            <div className="space-y-2">
              <input
                type="text"
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="عنوان الإشعار (مثال: تحديث جديد في التطبيق!)"
                className="h-10 w-full rounded-xl border border-input bg-background px-3 text-xs font-semibold outline-none focus:border-primary"
              />
              <textarea
                rows={3}
                maxLength={1000}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="اكتب رسالة الإشعار هنا — ستُترجم تلقائياً حسب لغة كل مستخدم..."
                className="w-full resize-none rounded-xl border border-input bg-background px-3 py-2 text-xs outline-none focus:border-primary"
              />
            </div>

            {/* Optional event banner image from phone */}
            <div className="space-y-2 rounded-2xl border border-border/60 bg-muted/20 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground">
                  <ImagePlus className="size-4 text-[#9E6E46]" />
                  <span>صورة الإشعار أو الحدث (اختياري)</span>
                </span>
                <label className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full bg-[#4A3222] px-3 text-[11px] font-bold text-[#FAF6EE] transition active:scale-95">
                  {compressingImg ? (
                    <LoaderCircle className="size-3.5 animate-spin" />
                  ) : (
                    <ImagePlus className="size-3.5" />
                  )}
                  <span>{imageDataUrl ? "تغيير الصورة" : "من الهاتف"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (!f) return;
                      setCompressingImg(true);
                      void compressEventBannerImage(f, 920, 240_000)
                        .then((url) => {
                          setImageDataUrl(url);
                          toast.success("تم تجهيز الصورة للإشعار");
                        })
                        .catch((err) => {
                          toast.error(err instanceof Error ? err.message : "تعذّر رفع الصورة");
                        })
                        .finally(() => setCompressingImg(false));
                    }}
                  />
                </label>
              </div>
              {imageDataUrl && (
                <div className="relative overflow-hidden rounded-xl border border-border">
                  <img
                    src={imageDataUrl}
                    alt="معاينة صورة الإشعار"
                    className="max-h-44 w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setImageDataUrl("")}
                    aria-label="إزالة الصورة"
                    className="absolute end-2 top-2 grid size-7 place-items-center rounded-full bg-black/65 text-white"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Optional CTA button linking to an event */}
            <div className="space-y-2 rounded-2xl border border-border/60 bg-muted/20 p-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                <Link2 className="size-4 text-[#9E6E46]" />
                <span>زر الذهاب للحدث (اختياري)</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  maxLength={60}
                  value={actionLabel}
                  onChange={(e) => setActionLabel(e.target.value)}
                  placeholder="نص الزر (مثال: الذهاب للحدث)"
                  className="h-9 rounded-xl border border-input bg-background px-2.5 text-xs outline-none focus:border-primary"
                />
                <input
                  type="text"
                  maxLength={160}
                  dir="ltr"
                  value={actionUrl}
                  onChange={(e) => setActionUrl(e.target.value)}
                  placeholder="/events/..."
                  className="h-9 rounded-xl border border-input bg-background px-2.5 text-xs outline-none focus:border-primary"
                />
              </div>
              {quickEvents.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {quickEvents.map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => {
                        setActionLabel((prev) => prev || "الذهاب للحدث");
                        setActionUrl(`/events/${ev.id}`);
                        if (!imageDataUrl && ev.decor.bannerImageUrl) {
                          setImageDataUrl(ev.decor.bannerImageUrl);
                        }
                      }}
                      className="rounded-full border border-[#C99B63]/45 bg-background px-2.5 py-1 text-[10px] font-bold text-foreground hover:border-[#4A3222]"
                    >
                      {ev.title}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Optional poll */}
            <div className="rounded-2xl border border-border/60 bg-muted/20 p-3">
              <button
                type="button"
                onClick={() => setWithPoll((v) => !v)}
                className="flex w-full items-center justify-between text-xs font-bold text-foreground"
              >
                <span className="inline-flex items-center gap-1.5">
                  <BarChart2 className="size-4 text-[#9E6E46]" />
                  <span>إرفاق تصويت اختياري</span>
                </span>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[10px] font-extrabold",
                    withPoll
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  {withPoll ? "مفعّل" : "إضافة"}
                </span>
              </button>

              {withPoll && (
                <div className="mt-3 space-y-2">
                  <input
                    type="text"
                    maxLength={200}
                    value={pollQuestion}
                    onChange={(e) => setPollQuestion(e.target.value)}
                    placeholder="سؤال التصويت (اختياري)"
                    className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none focus:border-primary"
                  />
                  {pollOptions.map((opt, idx) => (
                    <div key={idx} className="flex items-center gap-1.5">
                      <input
                        type="text"
                        maxLength={120}
                        value={opt}
                        onChange={(e) =>
                          setPollOptions((prev) =>
                            prev.map((v, i) => (i === idx ? e.target.value : v)),
                          )
                        }
                        placeholder={`الخيار ${idx + 1}`}
                        className="h-9 flex-1 rounded-xl border border-input bg-background px-3 text-xs outline-none focus:border-primary"
                      />
                      {pollOptions.length > 2 && (
                        <button
                          type="button"
                          onClick={() =>
                            setPollOptions((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label="حذف الخيار"
                          className="grid size-9 place-items-center rounded-xl bg-destructive/10 text-destructive"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                  {pollOptions.length < 6 && (
                    <button
                      type="button"
                      onClick={() => setPollOptions((prev) => [...prev, ""])}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-primary"
                    >
                      <Plus className="size-3.5" />
                      <span>إضافة خيار آخر</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-[#9E6E46]/35 bg-[#FAF6EE]/60 px-3.5 py-2.5 dark:bg-muted/25">
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-foreground">
                  تحديث الإشعارات عند المستخدمين عند الإرسال
                </p>
                <p className="mt-0.5 text-[10.5px] text-muted-foreground">
                  لن يستهلك تطبيق المستخدمين أي قراءة إلا عند تفعيل هذا الخيار
                </p>
              </div>
              <input
                type="checkbox"
                checked={notifyUsersNow}
                onChange={(e) => setNotifyUsersNow(e.target.checked)}
                className="size-4 shrink-0 accent-[#4A3222]"
              />
            </label>

            <Button
              type="submit"
              disabled={sending}
              className="h-11 w-full gap-2 rounded-2xl bg-[#4A3222] text-sm font-bold text-[#FAF6EE] hover:bg-[#3B2518]"
            >
              {sending ? <LoaderCircle className="size-4 animate-spin" /> : <Send className="size-4" />}
              <span>نشر الإشعار الآن</span>
            </Button>
          </form>

          {/* Sent History */}
          <section className="border-t border-border/60 pt-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-foreground">
                الإشعارات السابقة ({history.length})
              </h3>
              <button
                type="button"
                disabled={pushingSync}
                onClick={async () => {
                  setPushingSync(true);
                  try {
                    await pushBroadcastsSyncNow();
                    toast.success("تم إرسال إشارة تحديث الإشعارات للمستخدمين");
                  } catch {
                    toast.error("تعذّر إرسال إشارة التحديث");
                  } finally {
                    setPushingSync(false);
                  }
                }}
                className="inline-flex h-7 items-center gap-1 rounded-lg bg-[#4A3222]/12 px-2.5 text-[10.5px] font-bold text-[#4A3222] transition hover:bg-[#4A3222]/20 dark:bg-primary/15 dark:text-primary disabled:opacity-60"
              >
                {pushingSync ? <LoaderCircle className="size-3 animate-spin" /> : <BellRing className="size-3" />}
                <span>تحديث عند المستخدمين الآن</span>
              </button>
            </div>
            {loadingHistory ? (
              <div className="grid h-16 place-items-center">
                <LoaderCircle className="size-4 animate-spin text-primary" />
              </div>
            ) : history.length === 0 ? (
              <p className="rounded-xl bg-muted/40 py-4 text-center text-[11px] text-muted-foreground">
                لم يُنشر أي إشعار بعد
              </p>
            ) : (
              <ul className="space-y-2.5">
                {history.map((item) => {
                  const busy = busyId === item.id;
                  return (
                    <li
                      key={item.id}
                      className={cn(
                        "rounded-2xl border p-3 text-xs transition",
                        item.active
                          ? "border-[#9E6E46]/35 bg-card"
                          : "border-border/50 bg-muted/35 opacity-75",
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h4 className="truncate font-extrabold text-foreground">{item.title}</h4>
                          <p className="mt-0.5 text-[10px] text-muted-foreground tabular-nums">
                            {item.targetMode === "all"
                              ? "الجميع"
                              : `${item.targetUserIds.length + item.targetEmails.length} مستخدم محدّد`}{" "}
                            · إخفاء: {item.dismissCount} · {formatBroadcastTime(item.createdAt)}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleToggleActive(item)}
                            title={item.active ? "إخفاء الإشعار" : "إعادة تفعيل"}
                            className="grid size-8 place-items-center rounded-lg bg-muted text-foreground"
                          >
                            {item.active ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleDelete(item)}
                            title="حذف الإشعار"
                            className="grid size-8 place-items-center rounded-lg bg-destructive/12 text-destructive"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </div>

                      {item.body && (
                        <p className="mt-1.5 whitespace-pre-wrap text-[11.5px] leading-relaxed text-muted-foreground">
                          {item.body}
                        </p>
                      )}

                      {item.pollOptions.length > 0 && (
                        <div className="mt-2 space-y-1.5 border-t border-border/50 pt-2">
                          <p className="text-[10.5px] font-bold text-foreground">
                            {item.pollQuestion || "نتائج التصويت"} ({item.totalVotes} صوت)
                          </p>
                          {item.pollOptions.map((opt) => {
                            const count = item.voteCounts[opt.id] ?? 0;
                            const pct =
                              item.totalVotes > 0
                                ? Math.round((count / item.totalVotes) * 100)
                                : 0;
                            return (
                              <div key={opt.id} className="space-y-0.5">
                                <div className="flex items-center justify-between text-[10.5px]">
                                  <span className="truncate font-semibold">{opt.label}</span>
                                  <span className="tabular-nums text-muted-foreground">
                                    {count} ({pct}%)
                                  </span>
                                </div>
                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                  <div
                                    className="h-full rounded-full bg-[#9E6E46]"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
