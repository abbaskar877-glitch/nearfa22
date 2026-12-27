import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  CheckCheck,
  ImagePlus,
  LoaderCircle,
  Lock,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "../lib/auth";
import { isFirestoreBlocked } from "../lib/firebase";
import {
  fetchModChatMessages,
  fetchModChatMetaTimestamp,
  markModChatAsRead,
  sendModChatMessage,
  type ModChatMessage,
  type ModChatRole,
} from "../lib/modChat";
import { cn } from "../lib/utils";
import { Button } from "./ui/button";

function formatMsgTime(ts: number): string {
  try {
    const d = new Date(ts);
    const now = new Date();
    const sameDay =
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate();
    if (sameDay) {
      return d.toLocaleTimeString("ar-IQ", { hour: "2-digit", minute: "2-digit" });
    }
    return d.toLocaleDateString("ar-IQ", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function DevModChatSheet({
  myRole,
  onClose,
  onReadSync,
}: {
  myRole: ModChatRole;
  onClose: () => void;
  onReadSync?: () => void;
}) {
  const { profile } = useAuth();
  const [messages, setMessages] = useState<ModChatMessage[]>([]);
  const [otherLastReadAt, setOtherLastReadAt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [previewFull, setPreviewFull] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const endRef = useRef<HTMLDivElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const onReadSyncRef = useRef(onReadSync);
  const lastKnownMsgAtRef = useRef(0);

  useEffect(() => {
    onReadSyncRef.current = onReadSync;
  }, [onReadSync]);

  const load = useCallback(async (markRead = false) => {
    try {
      const snap = await fetchModChatMessages();
      setMessages(snap.messages);
      setOtherLastReadAt(snap.otherLastReadAt);
      const latestTs = snap.messages.reduce((max, m) => Math.max(max, m.createdAt || 0), 0);
      lastKnownMsgAtRef.current = Math.max(lastKnownMsgAtRef.current, latestTs);
      setError(null);
      if (markRead || snap.unreadCount > 0) {
        await markModChatAsRead();
        onReadSyncRef.current?.();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذّر تحميل المحادثة الخاصة.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(true);
    const interval = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      if (isFirestoreBlocked("dev_mod_chat")) return;
      void fetchModChatMetaTimestamp().then((remoteLastAt) => {
        if (remoteLastAt !== null && remoteLastAt > lastKnownMsgAtRef.current) {
          void load(false);
        }
      });
    }, 60_000);
    return () => window.clearInterval(interval);
  }, [load]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  useEffect(() => {
    return () => {
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    };
  }, [imagePreviewUrl]);

  const clearImage = () => {
    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    setImagePreviewUrl(null);
    setImageFile(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  const handlePickImage = (file?: File) => {
    if (!file) return;
    if (!/^image\/(jpeg|jpg|png|webp|gif)$/i.test(file.type)) {
      toast.error("اختر صورة بصيغة JPG أو PNG أو WebP");
      return;
    }
    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    setImageFile(file);
    setImagePreviewUrl(URL.createObjectURL(file));
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending || (!text.trim() && !imageFile)) return;
    setSending(true);
    try {
      const msg = await sendModChatMessage({
        senderName: profile?.name || (myRole === "dev" ? "المطوّر" : "مشرف البلاغات"),
        text,
        imageFile,
      });
      setMessages((prev) => [...prev, msg]);
      setText("");
      clearImage();
      onReadSyncRef.current?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر إرسال الرسالة.");
    } finally {
      setSending(false);
    }
  };

  const title = myRole === "dev" ? "محادثة خاصة · مشرف البلاغات" : "محادثة خاصة · المطوّر";
  const subtitle =
    myRole === "dev"
      ? "قناة سرية معزولة تماماً بينك وبين roorozozo966@gmail.com"
      : "قناة سرية مباشرة بينك وبين مطوّر التطبيق فقط";

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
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
              <Lock className="size-4.5" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="truncate text-sm font-extrabold text-foreground">{title}</h2>
                <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[9.5px] font-bold text-emerald-700 dark:text-emerald-300">
                  <ShieldCheck className="size-2.5" /> خاصة
                </span>
              </div>
              <p className="truncate text-[10.5px] text-muted-foreground">{subtitle}</p>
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

        <div className="flex-1 overflow-y-auto px-4 py-3">
          {loading ? (
            <div className="grid h-48 place-items-center">
              <LoaderCircle className="size-6 animate-spin text-primary" />
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-center text-xs text-destructive">
              {error}
            </div>
          ) : messages.length === 0 ? (
            <div className="my-8 rounded-2xl border border-dashed border-border/80 bg-muted/25 p-5 text-center">
              <div className="mx-auto mb-2 grid size-11 place-items-center rounded-2xl bg-[#4A3222]/10 text-[#4A3222] dark:text-[#F1CFA0]">
                <Lock className="size-5" />
              </div>
              <p className="text-sm font-bold text-foreground">محادثة خاصة ومشفّرة بالصلاحيات</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                لا تظهر هذه الرسائل لأي مستخدم أو مشرف آخر داخل التطبيق — فقط بين المطوّر ومشرف البلاغات.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {messages.map((msg) => {
                const isSelf = msg.senderRole === myRole;
                const seen = isSelf && otherLastReadAt >= msg.createdAt;
                return (
                  <div
                    key={msg.id}
                    className={cn("flex flex-col", isSelf ? "items-start" : "items-end")}
                  >
                    <div
                      className={cn(
                        "max-w-[85%] rounded-2xl px-3.5 py-2.5 shadow-xs",
                        isSelf
                          ? "rounded-tr-md bg-[#4A3222] text-[#FAF6EE]"
                          : "rounded-tl-md border border-border bg-card text-foreground",
                      )}
                    >
                      <div
                        className={cn(
                          "mb-1 flex items-center justify-between gap-3 text-[10px]",
                          isSelf ? "text-[#E7D4BC]" : "text-muted-foreground",
                        )}
                      >
                        <span className="font-bold">
                          {msg.senderRole === "dev" ? "المطوّر" : "مشرف البلاغات"}
                        </span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          {formatMsgTime(msg.createdAt)}
                          {isSelf && seen && <CheckCheck className="size-3 text-emerald-300" />}
                        </span>
                      </div>

                      {msg.imageDataUrl && (
                        <button
                          type="button"
                          onClick={() => setPreviewFull(msg.imageDataUrl || null)}
                          className="mb-1.5 block overflow-hidden rounded-xl border border-black/10"
                        >
                          <img
                            src={msg.imageDataUrl}
                            alt="صورة مرفقة"
                            className="max-h-56 w-auto max-w-full object-cover"
                          />
                        </button>
                      )}

                      {msg.text && (
                        <p className="whitespace-pre-wrap break-words text-[13px] leading-relaxed">
                          {msg.text}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
              <div ref={endRef} />
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => void handleSend(e)}
          className="shrink-0 border-t border-border/60 bg-background/80 px-3 pt-2.5 pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
        >
          {imagePreviewUrl && (
            <div className="mb-2 flex items-center gap-2 rounded-xl border border-border/70 bg-muted/40 p-2">
              <img
                src={imagePreviewUrl}
                alt="معاينة الصورة"
                className="size-12 rounded-lg object-cover"
              />
              <span className="flex-1 text-xs font-medium text-muted-foreground">
                صورة جاهزة للإرسال
              </span>
              <button
                type="button"
                onClick={clearImage}
                aria-label="إزالة الصورة"
                className="grid size-8 place-items-center rounded-full bg-background"
              >
                <X className="size-3.5" />
              </button>
            </div>
          )}

          <div className="flex items-end gap-2">
            <label className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-xl border border-border bg-muted/60 text-muted-foreground transition hover:bg-muted hover:text-foreground">
              <ImagePlus className="size-4" />
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => handlePickImage(e.target.files?.[0])}
              />
            </label>

            <textarea
              rows={1}
              value={text}
              maxLength={2000}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  if (text.trim() || imageFile) {
                    e.preventDefault();
                    e.currentTarget.form?.requestSubmit();
                  }
                }
              }}
              placeholder="اكتب رسالتك الخاصة..."
              className="max-h-28 min-h-[40px] flex-1 resize-none rounded-xl border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />

            <Button
              type="submit"
              size="icon"
              disabled={sending || (!text.trim() && !imageFile)}
              aria-label="إرسال"
              className="size-10 shrink-0 rounded-xl"
            >
              {sending ? <LoaderCircle className="size-4 animate-spin" /> : <Send className="size-4" />}
            </Button>
          </div>
        </form>
      </div>

      {previewFull && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            e.stopPropagation();
            setPreviewFull(null);
          }}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-4"
        >
          <button
            type="button"
            onClick={() => setPreviewFull(null)}
            aria-label="إغلاق المعاينة"
            className="absolute right-4 top-[calc(1rem+env(safe-area-inset-top))] grid size-10 place-items-center rounded-full bg-white/15 text-white"
          >
            <X className="size-5" />
          </button>
          <img
            src={previewFull}
            alt="صورة مرفقة"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[86dvh] max-w-full rounded-2xl object-contain"
          />
        </div>
      )}
    </div>,
    document.body,
  );
}
