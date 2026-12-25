import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Ban,
  BarChart3,
  Bell,
  BellOff,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronRight,
  Crown,
  ExternalLink,
  Flag,
  ImagePlus,
  Inbox,
  LoaderCircle,
  MessageCircle,
  RefreshCw,
  Send,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "../lib/auth";
import {
  areSupportAlertsEnabled,
  DEVELOPER_CHAT_PAUSED_FOR_USERS,
  DEVELOPER_CHAT_PAUSED_MESSAGE,
  deleteSupportThreadAdmin,
  fetchAllSupportThreadsAdminNow,
  fetchMySupportThreadNow,
  fetchThreadMessagesAdminNow,
  getCachedMySupportThread,
  markSupportThreadReadByAdmin,
  markSupportThreadReadByUser,
  sendDeveloperReply,
  sendUserSupportMessage,
  setSupportAlertsEnabled,
  setSupportChatOpen,
  setSupportThreadStatusAdmin,
  subscribeAllSupportThreadsAdmin,
  subscribeMySupportThread,
  subscribeThreadMessagesAdmin,
  SUPPORT_UPDATED_EVENT,
  toggleSupportMessageReaction,
  type SupportMessage,
  type SupportThread,
} from "../lib/developerChat";
import { classifySupportSpeakerLanguage } from "../lib/countryRegions";
import { banAuthorAndCleanupAdmin, checkIsModeratorAdmin } from "../lib/moderationAdmin";
import { STORY_SOURCE_LABELS } from "../lib/storyLibrary";
import {
  deleteStoryReportAdmin,
  fetchAllStoryReportsAdmin,
  getCachedStoryReportsAdmin,
  setStoryReportStatusAdmin,
  STORY_REPORT_REASON_LABELS,
  type StoryReport,
} from "../lib/storyReports";
import { grantSubscriptionAdmin } from "../lib/subscriptions";
import { usePrefs } from "../lib/prefs";
import { cn } from "../lib/utils";
import { AdminUserInspectorSheet } from "./AdminUserInspectorSheet";
import {
  AppleEmojiIcon,
  AppleEmojiText,
  CHAT_REACTION_OPTIONS,
  isEmojiOnlyText,
} from "./AppleEmojiText";
import { Button } from "./ui/button";
import { UserAvatar } from "./UserAvatar";

function mergeUniqueMessages(
  base: SupportMessage[],
  extra: SupportMessage[],
): SupportMessage[] {
  const map = new Map<string, SupportMessage>();
  for (const m of base) map.set(m.messageId, m);
  for (const m of extra) {
    const prev = map.get(m.messageId);
    if (!prev) {
      map.set(m.messageId, m);
    } else {
      map.set(m.messageId, {
        ...prev,
        ...m,
        imageDataUrl: m.imageDataUrl || prev.imageDataUrl,
        text: m.text || prev.text,
      });
    }
  }
  return Array.from(map.values()).sort((a, b) => a.createdAt - b.createdAt);
}

function formatChatTime(ts: number): string {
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

function ChatAlertsToggleButton() {
  const [enabled, setEnabled] = useState<boolean>(() => areSupportAlertsEnabled());

  useEffect(() => {
    const sync = () => setEnabled(areSupportAlertsEnabled());
    window.addEventListener(SUPPORT_UPDATED_EVENT, sync);
    return () => window.removeEventListener(SUPPORT_UPDATED_EVENT, sync);
  }, []);

  const handleToggle = () => {
    const next = !enabled;
    setSupportAlertsEnabled(next);
    setEnabled(next);
    toast.success(
      next
        ? "تم تفعيل إشعارات الدردشة أعلى الشاشة"
        : "تم إيقاف إشعارات الدردشة أعلى الشاشة",
    );
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={enabled ? "إيقاف إشعارات الدردشة" : "تفعيل إشعارات الدردشة"}
      aria-pressed={enabled}
      title={enabled ? "إشعارات الدردشة مفعّلة (اضغط للإيقاف)" : "إشعارات الدردشة متوقفة (اضغط للتفعيل)"}
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-full transition active:scale-95",
        enabled
          ? "bg-primary/14 text-primary hover:bg-primary/20"
          : "bg-muted text-muted-foreground hover:text-foreground",
      )}
    >
      {enabled ? <Bell className="size-4" /> : <BellOff className="size-4" />}
    </button>
  );
}

export function DeveloperChatSheet({
  onClose,
  onStatusSync,
  initialThreadId = null,
}: {
  onClose: () => void;
  onStatusSync?: () => void;
  initialThreadId?: string | null;
}) {
  const { user, profile } = useAuth();
  const [prefs] = usePrefs();
  const [isAdmin, setIsAdmin] = useState(false);
  const [roleChecked, setRoleChecked] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  useEffect(() => {
    setSupportChatOpen(true);
    return () => setSupportChatOpen(false);
  }, []);

  useEffect(() => {
    let active = true;
    void checkIsModeratorAdmin(user).then((res) => {
      if (!active) return;
      setIsAdmin(res);
      setRoleChecked(true);
    });
    return () => {
      active = false;
    };
  }, [user]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isAdmin ? "رسائل المستخدمين للمطور" : "تكلّم مع المطور"}
      className="fixed inset-0 z-50 flex items-stretch justify-center bg-background/80 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="surface mx-auto flex h-[100dvh] w-full max-w-md animate-rise flex-col overflow-hidden sm:h-[calc(100dvh-2rem)] sm:rounded-3xl sm:border sm:border-border/70 sm:shadow-2xl"
      >
        {!roleChecked ? (
          <div className="flex flex-1 flex-col">
            <div className="flex shrink-0 items-center justify-between border-b border-border/60 px-5 pb-3.5 pt-[calc(1rem+env(safe-area-inset-top))]">
              <h2 className="text-base font-bold">تكلّم مع المطور</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق"
                className="grid size-10 place-items-center rounded-full bg-muted transition active:scale-95"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="grid flex-1 place-items-center p-8 text-muted-foreground">
              <LoaderCircle className="size-6 animate-spin text-primary" />
            </div>
          </div>
        ) : isAdmin ? (
          <AdminSupportInboxView
            initialThreadId={initialThreadId}
            onClose={onClose}
            onStatusSync={onStatusSync}
            onPreviewImage={setPreviewImage}
          />
        ) : DEVELOPER_CHAT_PAUSED_FOR_USERS ? (
          <div className="flex flex-1 flex-col">
            <div className="flex shrink-0 items-center justify-between border-b border-border/60 px-5 pb-3.5 pt-[calc(1rem+env(safe-area-inset-top))]">
              <h2 className="text-base font-bold">راسل المطور</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق"
                className="grid size-10 place-items-center rounded-full bg-muted transition active:scale-95"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="grid flex-1 place-items-center p-6 text-center">
              <div className="rounded-2xl border border-border bg-muted/40 p-5">
                <p className="text-sm font-bold text-foreground">{DEVELOPER_CHAT_PAUSED_MESSAGE}</p>
              </div>
            </div>
          </div>
        ) : (
          <UserSupportChatView
            user={user}
            profile={profile}
            activeLang={prefs.active}
            onClose={onClose}
            onStatusSync={onStatusSync}
            onPreviewImage={setPreviewImage}
          />
        )}
      </div>

      {previewImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="معاينة الصورة"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-4"
          onClick={(e) => {
            e.stopPropagation();
            setPreviewImage(null);
          }}
        >
          <button
            type="button"
            onClick={() => setPreviewImage(null)}
            aria-label="إغلاق المعاينة"
            className="absolute right-4 top-[calc(1rem+env(safe-area-inset-top))] grid size-11 place-items-center rounded-full bg-white/15 text-white backdrop-blur-xs transition hover:bg-white/25"
          >
            <X className="size-5" />
          </button>
          <img
            src={previewImage}
            alt="صورة مرفقة"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[86dvh] max-w-full rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}

/* ---------- Regular User View ---------- */

function UserSupportChatView({
  user,
  profile,
  activeLang,
  onClose,
  onStatusSync,
  onPreviewImage,
}: {
  user: ReturnType<typeof useAuth>["user"];
  profile: ReturnType<typeof useAuth>["profile"];
  activeLang: string;
  onClose: () => void;
  onStatusSync?: () => void;
  onPreviewImage: (src: string) => void;
}) {
  const initialCachedChat = useMemo(() => getCachedMySupportThread(user), [user]);
  const [thread, setThread] = useState<SupportThread | null>(() => initialCachedChat?.thread ?? null);
  const [messages, setMessages] = useState<SupportMessage[]>(() => initialCachedChat?.messages ?? []);
  const [loading, setLoading] = useState(() => !initialCachedChat);
  const [refreshingChat, setRefreshingChat] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const onStatusSyncRef = useRef(onStatusSync);
  const sentLocalRef = useRef<SupportMessage[]>([]);

  const threadRef = useRef<SupportThread | null>(null);
  const markedReadKeyRef = useRef<string>("");

  useEffect(() => {
    onStatusSyncRef.current = onStatusSync;
  }, [onStatusSync]);

  useEffect(() => {
    sentLocalRef.current = [];
    threadRef.current = null;
    markedReadKeyRef.current = "";
    setLoading(true);
    setLoadError(null);
    const markReadOnce = (t: SupportThread) => {
      const key = `${t.threadId}:${t.updatedAt}:${t.messageCount}`;
      if (markedReadKeyRef.current === key) return;
      markedReadKeyRef.current = key;
      void markSupportThreadReadByUser(t.threadId, user).then(() => {
        setThread((prev) => (prev ? { ...prev, unreadByUser: false } : prev));
        onStatusSyncRef.current?.();
      });
    };
    const unsub = subscribeMySupportThread(user, {
      onThread: (t) => {
        if (!t) {
          // Thread deleted by developer (or not yet started): clear both sides cleanly
          if (sentLocalRef.current.length === 0) {
            threadRef.current = null;
            setThread(null);
            setMessages([]);
          }
          setLoading(false);
          return;
        }
        threadRef.current =
          !threadRef.current || t.updatedAt >= threadRef.current.updatedAt
            ? t
            : threadRef.current;
        setThread((prev) => {
          if (!prev) return t;
          return t.updatedAt >= prev.updatedAt ? t : prev;
        });
        setLoading(false);
        if (t.unreadByUser) {
          markReadOnce(t);
        }
      },
      onMessages: (msgs) => {
        setMessages(mergeUniqueMessages(msgs, sentLocalRef.current));
        setLoading(false);
        const cur = threadRef.current;
        if (cur?.unreadByUser) {
          markReadOnce(cur);
        }
      },
      onError: (msg) => {
        setLoadError(msg);
        setLoading(false);
      },
    });
    return () => unsub();
  }, [user]);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  useEffect(() => {
    return () => {
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    };
  }, [imagePreviewUrl]);

  const clearAttachment = () => {
    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    setImagePreviewUrl(null);
    setImageFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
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
    if (sending) return;
    if (!text.trim() && !imageFile) {
      toast.error("اكتب رسالتك أو أرفق صورة أولاً");
      return;
    }
    setSending(true);
    try {
      const { message, thread: nextThread } = await sendUserSupportMessage({
        user,
        profile,
        activeLang,
        text,
        imageFile,
      });
      sentLocalRef.current = mergeUniqueMessages(sentLocalRef.current, [message]);
      setMessages((prev) => mergeUniqueMessages(prev, [message]));
      setThread(nextThread);
      setLoading(false);
      setText("");
      clearAttachment();
      onStatusSyncRef.current?.();
      requestAnimationFrame(() => {
        textareaRef.current?.focus();
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر إرسال الرسالة حالياً");
    } finally {
      setSending(false);
    }
  };

  const handleRefreshUserChat = async () => {
    if (refreshingChat) return;
    setRefreshingChat(true);
    setLoadError(null);
    try {
      const { thread: latestThread, messages: latestMsgs } = await fetchMySupportThreadNow(user, true);
      setThread(latestThread);
      setMessages(mergeUniqueMessages(latestMsgs, sentLocalRef.current));
      setLoading(false);
      if (latestThread?.unreadByUser) {
        void markSupportThreadReadByUser(latestThread.threadId, user).then(() => {
          setThread((prev) => (prev ? { ...prev, unreadByUser: false } : prev));
          onStatusSyncRef.current?.();
        });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر تحديث المحادثة حالياً");
    } finally {
      setRefreshingChat(false);
    }
  };

  return (
    <>
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border/60 px-4 pb-3 pt-[calc(1rem+env(safe-area-inset-top))]">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-primary/12 text-primary">
            <MessageCircle className="size-5" />
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-base font-bold">تكلّم مع المطور</h2>
            <p className="truncate text-[11px] text-muted-foreground">
              أرسل اقتراحاً أو تعديلاً أو صورة، ويصلك رد المطوّر هنا
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <ChatAlertsToggleButton />
          <button
            type="button"
            disabled={refreshingChat}
            onClick={() => void handleRefreshUserChat()}
            aria-label="تحديث المحادثة"
            title="تحديث المحادثة"
            className="grid size-10 shrink-0 place-items-center rounded-full bg-muted transition active:scale-95 disabled:opacity-60"
          >
            <RefreshCw className={cn("size-4", refreshingChat && "animate-spin")} />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="grid size-10 shrink-0 place-items-center rounded-full bg-muted transition active:scale-95"
          >
            <X className="size-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3">
        {loading ? (
          <div className="grid h-48 place-items-center text-muted-foreground">
            <LoaderCircle className="size-6 animate-spin text-primary" />
          </div>
        ) : loadError ? (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-center text-xs text-destructive">
            {loadError}
          </div>
        ) : messages.length === 0 ? (
          <div className="my-6 rounded-2xl border border-dashed border-border/80 bg-muted/25 p-5 text-center">
            <div className="mx-auto mb-2.5 grid size-12 place-items-center rounded-2xl bg-primary/12 text-primary">
              <MessageCircle className="size-6" />
            </div>
            <p className="text-sm font-bold text-foreground">تواصل مباشر مع مطوّر التطبيق</p>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              إذا عندك فكرة، تعديل على درس أو قصة، أو مشكلة وتحب ترفق لقطة شاشة — اكتبها هنا
              وتوصل مباشرةً لحساب المطوّر الخاص ويرد عليك داخل نفس المحادثة.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {thread?.status === "resolved" && (
              <div className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500/12 px-3 py-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                <CheckCheck className="size-3.5" />
                <span>تمت معالجة طلبك — يمكنك إرسال رسالة جديدة بأي وقت</span>
              </div>
            )}
            {messages.map((msg) => (
              <MessageBubble
                key={msg.messageId}
                msg={msg}
                isSelf={msg.senderRole === "user"}
                myRole="user"
                onPreviewImage={onPreviewImage}
                onReact={(emoji) => {
                  const current = msg.reactions?.user === emoji ? "" : emoji;
                  setMessages((prev) =>
                    prev.map((m) => {
                      if (m.messageId !== msg.messageId) return m;
                      const nextReactions = { ...(m.reactions ?? {}) };
                      if (!current) delete nextReactions.user;
                      else nextReactions.user = current;
                      return {
                        ...m,
                        reactions:
                          Object.keys(nextReactions).length > 0 ? nextReactions : undefined,
                      };
                    }),
                  );
                  void toggleSupportMessageReaction({
                    user,
                    threadId: msg.threadId || thread?.threadId || "",
                    messageId: msg.messageId,
                    role: "user",
                    emoji: current,
                  });
                }}
              />
            ))}
            <div ref={listEndRef} />
          </div>
        )}
      </div>

      <ChatComposer
        text={text}
        onTextChange={setText}
        imagePreviewUrl={imagePreviewUrl}
        fileInputRef={fileInputRef}
        textareaRef={textareaRef}
        onPickImage={handlePickImage}
        onClearAttachment={clearAttachment}
        onSubmit={handleSend}
        sending={sending}
        placeholder="اكتب رسالتك أو التعديل المطلوب..."
      />
    </>
  );
}

/* ---------- Developer Admin Inbox & Reply View ---------- */

function AdminSupportInboxView({
  initialThreadId = null,
  onClose,
  onStatusSync,
  onPreviewImage,
}: {
  initialThreadId?: string | null;
  onClose: () => void;
  onStatusSync?: () => void;
  onPreviewImage: (src: string) => void;
}) {
  const navigate = useNavigate();
  const [threads, setThreads] = useState<SupportThread[]>([]);
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [inboxError, setInboxError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"arab" | "foreign" | "reports">("arab");
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(initialThreadId);

  const [reports, setReports] = useState<StoryReport[]>(() => getCachedStoryReportsAdmin());
  const [loadingReports, setLoadingReports] = useState(false);
  const [reportBusyId, setReportBusyId] = useState<string | null>(null);

  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [refreshingThread, setRefreshingThread] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [replyImageFile, setReplyImageFile] = useState<File | null>(null);
  const [replyImagePreview, setReplyImagePreview] = useState<string | null>(null);
  const [sendingReply, setSendingReply] = useState(false);

  const [confirmAction, setConfirmAction] = useState<"ban" | "delete" | "pro" | null>(null);
  const [proPlan, setProPlan] = useState<"monthly" | "yearly" | "lifetime">("monthly");
  const [banReason, setBanReason] = useState("إساءة استخدام رسائل الدعم أو مخالفة الأدب العام.");
  const [actionBusy, setActionBusy] = useState(false);
  const [refreshingInbox, setRefreshingInbox] = useState(false);
  const [inspectingUser, setInspectingUser] = useState<{
    userId: string;
    displayName?: string;
    avatarUrl?: string;
    accountType?: "google" | "quick";
  } | null>(null);

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const onStatusSyncRef = useRef(onStatusSync);
  const sentLocalByThreadRef = useRef<Map<string, SupportMessage[]>>(new Map());

  useEffect(() => {
    onStatusSyncRef.current = onStatusSync;
  }, [onStatusSync]);

  useEffect(() => {
    setInboxError(null);
    const unsub = subscribeAllSupportThreadsAdmin({
      onThreads: (items) => {
        setThreads(items);
        setLoadingThreads(false);
      },
      onError: (msg) => {
        setInboxError(msg);
        setLoadingThreads(false);
      },
    });
    return () => unsub();
  }, []);

  const selectedThread = useMemo(
    () => threads.find((t) => t.threadId === selectedThreadId) ?? null,
    [threads, selectedThreadId],
  );

  useEffect(() => {
    if (!selectedThreadId) {
      setMessages([]);
      setConfirmAction(null);
      return;
    }
    const unsub = subscribeThreadMessagesAdmin(selectedThreadId, {
      onMessages: (msgs) => {
        const localSent = sentLocalByThreadRef.current.get(selectedThreadId) ?? [];
        setMessages(mergeUniqueMessages(msgs, localSent));
        setLoadingMsgs(false);
      },
      onError: () => setLoadingMsgs(false),
    });
    return () => unsub();
  }, [selectedThreadId]);

  useEffect(() => {
    if (selectedThread?.unreadByAdmin) {
      void markSupportThreadReadByAdmin(selectedThread.threadId).then(() =>
        onStatusSyncRef.current?.(),
      );
    }
  }, [selectedThread?.threadId, selectedThread?.unreadByAdmin]);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, selectedThreadId]);

  useEffect(() => {
    return () => {
      if (replyImagePreview) URL.revokeObjectURL(replyImagePreview);
    };
  }, [replyImagePreview]);

  const classifiedThreads = useMemo(
    () =>
      threads.map((t) => ({
        thread: t,
        lang: classifySupportSpeakerLanguage(t),
      })),
    [threads],
  );

  const tabStats = useMemo(() => {
    let arab = 0;
    let arabUnread = 0;
    let foreign = 0;
    let foreignUnread = 0;
    for (const item of classifiedThreads) {
      if (item.lang.group === "arab") {
        arab += 1;
        if (item.thread.unreadByAdmin) arabUnread += 1;
      } else {
        foreign += 1;
        if (item.thread.unreadByAdmin) foreignUnread += 1;
      }
    }
    const openReports = reports.filter((r) => r.status === "open").length;
    return { arab, arabUnread, foreign, foreignUnread, openReports };
  }, [classifiedThreads, reports]);

  const visibleThreads = useMemo(() => {
    if (activeTab === "reports") return [];
    return classifiedThreads.filter((item) => item.lang.group === activeTab);
  }, [classifiedThreads, activeTab]);

  const selectedThreadLang = useMemo(
    () => (selectedThread ? classifySupportSpeakerLanguage(selectedThread) : null),
    [selectedThread],
  );

  const clearAttachment = () => {
    if (replyImagePreview) URL.revokeObjectURL(replyImagePreview);
    setReplyImagePreview(null);
    setReplyImageFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handlePickImage = (file?: File) => {
    if (!file) return;
    if (!/^image\/(jpeg|jpg|png|webp|gif)$/i.test(file.type)) {
      toast.error("اختر صورة بصيغة JPG أو PNG أو WebP");
      return;
    }
    if (replyImagePreview) URL.revokeObjectURL(replyImagePreview);
    setReplyImageFile(file);
    setReplyImagePreview(URL.createObjectURL(file));
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedThread || sendingReply) return;
    if (!replyText.trim() && !replyImageFile) {
      toast.error("اكتب رداً أو أرفق صورة أولاً");
      return;
    }
    const targetThreadId = selectedThread.threadId;
    setSendingReply(true);
    try {
      const { message, thread: nextThread } = await sendDeveloperReply({
        threadId: targetThreadId,
        text: replyText,
        imageFile: replyImageFile,
      });
      const prevLocal = sentLocalByThreadRef.current.get(targetThreadId) ?? [];
      sentLocalByThreadRef.current.set(
        targetThreadId,
        mergeUniqueMessages(prevLocal, [message]),
      );
      setMessages((prev) => mergeUniqueMessages(prev, [message]));
      setThreads((prev) =>
        prev.map((t) =>
          t.threadId !== targetThreadId
            ? t
            : nextThread ?? {
                ...t,
                lastMessagePreview: message.text || "📷 صورة مرفقة",
                lastSenderRole: "admin",
                messageCount: t.messageCount + 1,
                unreadByAdmin: false,
                unreadByUser: true,
                updatedAt: message.createdAt,
              },
        ),
      );
      setReplyText("");
      clearAttachment();
      onStatusSyncRef.current?.();
      requestAnimationFrame(() => {
        textareaRef.current?.focus();
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر إرسال الرد");
    } finally {
      setSendingReply(false);
    }
  };

  const handleRefreshInbox = async () => {
    if (refreshingInbox) return;
    setRefreshingInbox(true);
    setLoadingReports(true);
    setInboxError(null);
    try {
      const [latestThreads, latestReports] = await Promise.all([
        fetchAllSupportThreadsAdminNow(),
        fetchAllStoryReportsAdmin(true),
      ]);
      setThreads(latestThreads);
      setReports(latestReports);
      onStatusSync?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر تحديث الصندوق");
    } finally {
      setLoadingReports(false);
      setRefreshingInbox(false);
    }
  };

  const handleRefreshThread = async () => {
    if (!selectedThreadId || refreshingThread) return;
    setRefreshingThread(true);
    setLoadingMsgs(true);
    try {
      const latest = await fetchThreadMessagesAdminNow(selectedThreadId);
      const localSent = sentLocalByThreadRef.current.get(selectedThreadId) ?? [];
      setMessages(mergeUniqueMessages(latest, localSent));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر تحميل رسائل المحادثة");
    } finally {
      setLoadingMsgs(false);
      setRefreshingThread(false);
    }
  };

  const handleToggleReportResolved = async (report: StoryReport) => {
    if (reportBusyId) return;
    const nextStatus = report.status === "resolved" ? "open" : "resolved";
    setReportBusyId(report.reportId);
    try {
      await setStoryReportStatusAdmin(report.reportId, nextStatus);
      setReports((prev) =>
        prev.map((r) =>
          r.reportId === report.reportId
            ? { ...r, status: nextStatus, updatedAt: Date.now() }
            : r,
        ),
      );
      toast.success(nextStatus === "resolved" ? "تم وسم البلاغ كمُراجع" : "تمت إعادة فتح البلاغ");
    } catch {
      toast.error("تعذّر تحديث حالة البلاغ");
    } finally {
      setReportBusyId(null);
    }
  };

  const handleDeleteReport = async (report: StoryReport) => {
    if (reportBusyId) return;
    setReportBusyId(report.reportId);
    try {
      await deleteStoryReportAdmin(report.reportId);
      setReports((prev) => prev.filter((r) => r.reportId !== report.reportId));
      toast.success("تم حذف البلاغ");
    } catch {
      toast.error("تعذّر حذف البلاغ");
    } finally {
      setReportBusyId(null);
    }
  };

  const handleOpenReportedStory = (report: StoryReport) => {
    onClose();
    navigate(report.storyUrl || "/stories");
  };

  const handleConfirmGrantPro = async () => {
    if (!selectedThread || actionBusy) return;
    setActionBusy(true);
    try {
      await grantSubscriptionAdmin({
        userId: selectedThread.userId,
        plan: proPlan,
        userName: selectedThread.userName,
        note: "تفعيل من صندوق الدعم",
      });
      setConfirmAction(null);
      toast.success(`تم تفعيل اشتراك Pro لحساب «${selectedThread.userName}»`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر تفعيل الاشتراك");
    } finally {
      setActionBusy(false);
    }
  };

  const handleToggleResolved = async () => {
    if (!selectedThread || actionBusy) return;
    setActionBusy(true);
    try {
      const nextStatus = selectedThread.status === "resolved" ? "open" : "resolved";
      await setSupportThreadStatusAdmin(selectedThread.threadId, nextStatus);
      onStatusSync?.();
      toast.success(nextStatus === "resolved" ? "تم وسم المحادثة كمحلولة" : "تمت إعادة فتح المحادثة");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر تحديث الحالة");
    } finally {
      setActionBusy(false);
    }
  };

  const handleConfirmBan = async () => {
    if (!selectedThread || actionBusy) return;
    setActionBusy(true);
    try {
      await banAuthorAndCleanupAdmin({
        authorId: selectedThread.userId,
        authorName: selectedThread.userName,
        reason: banReason,
        removeStories: true,
      });
      await setSupportThreadStatusAdmin(selectedThread.threadId, "resolved").catch(() => {});
      setConfirmAction(null);
      onStatusSync?.();
      toast.success(`تم حظر «${selectedThread.userName}» من النشر والمراسلة`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر حظر المستخدم");
    } finally {
      setActionBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!selectedThread || actionBusy) return;
    const deletedId = selectedThread.threadId;
    setActionBusy(true);
    try {
      await deleteSupportThreadAdmin(deletedId);
      sentLocalByThreadRef.current.delete(deletedId);
      setThreads((prev) => prev.filter((t) => t.threadId !== deletedId));
      setMessages([]);
      setSelectedThreadId(null);
      setConfirmAction(null);
      onStatusSync?.();
      toast.success("تم حذف المحادثة من الطرفين");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر حذف المحادثة");
    } finally {
      setActionBusy(false);
    }
  };

  if (!selectedThread) {
    return (
      <>
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border/60 px-4 pb-3 pt-[calc(1rem+env(safe-area-inset-top))]">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-primary/12 text-primary">
              <Inbox className="size-5" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="truncate text-base font-bold">صندوق المطوّر</h2>
                <span className="inline-flex items-center gap-0.5 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-bold text-primary">
                  <ShieldCheck className="size-3" /> المطوّر
                </span>
              </div>
              <p className="truncate text-[11px] text-muted-foreground tabular-nums">
                {threads.length} محادثة · {tabStats.openReports} بلاغ مفتوح
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <ChatAlertsToggleButton />
            <button
              type="button"
              disabled={refreshingInbox}
              onClick={handleRefreshInbox}
              aria-label="تحديث الصندوق"
              title="تحديث الصندوق"
              className="grid size-10 shrink-0 place-items-center rounded-full bg-muted transition active:scale-95 disabled:opacity-60"
            >
              <RefreshCw className={cn("size-4", refreshingInbox && "animate-spin")} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="grid size-10 shrink-0 place-items-center rounded-full bg-muted transition active:scale-95"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {/* Single clean 3-tab row: Arab speakers | Foreign speakers | Story Reports */}
        <div className="shrink-0 border-b border-border/50 px-3.5 py-2.5">
          <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-muted/65 p-1">
            {(
              [
                {
                  id: "arab" as const,
                  label: "العرب",
                  count: tabStats.arab,
                  badge: tabStats.arabUnread,
                  badgeTone: "primary" as const,
                },
                {
                  id: "foreign" as const,
                  label: "الأجانب",
                  count: tabStats.foreign,
                  badge: tabStats.foreignUnread,
                  badgeTone: "primary" as const,
                },
                {
                  id: "reports" as const,
                  label: "إبلاغات",
                  count: reports.length,
                  badge: tabStats.openReports,
                  badgeTone: "rose" as const,
                },
              ]
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "flex h-9 items-center justify-center gap-1 rounded-lg px-2 text-xs font-bold transition whitespace-nowrap",
                    active
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <span>{tab.label}</span>
                  <span className="font-display text-[11px] opacity-75 tabular-nums">
                    ({tab.count})
                  </span>
                  {tab.badge > 0 && (
                    <span
                      className={cn(
                        "inline-flex min-w-[16px] items-center justify-center rounded-full px-1 text-[9.5px] font-extrabold tabular-nums",
                        tab.badgeTone === "rose"
                          ? "bg-rose-500 text-white"
                          : "bg-primary text-primary-foreground",
                      )}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-2.5">
          {activeTab === "reports" ? (
            loadingReports ? (
              <div className="grid h-48 place-items-center text-muted-foreground">
                <LoaderCircle className="size-6 animate-spin text-primary" />
              </div>
            ) : reports.length === 0 ? (
              <div className="space-y-3 py-14 text-center">
                <Flag className="mx-auto size-7 text-muted-foreground/45" />
                <p className="text-xs text-muted-foreground">اضغط تحديث لجلب الإبلاغات الحالية</p>
                <button
                  type="button"
                  disabled={refreshingInbox}
                  onClick={handleRefreshInbox}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-bold text-primary-foreground shadow-xs transition active:scale-95 disabled:opacity-60"
                >
                  <RefreshCw className={cn("size-3.5", refreshingInbox && "animate-spin")} />
                  <span>تحديث وجلب الإبلاغات</span>
                </button>
              </div>
            ) : (
              <ul className="space-y-2">
                {reports.map((rep) => {
                  const busy = reportBusyId === rep.reportId;
                  const resolved = rep.status === "resolved";
                  return (
                    <li
                      key={rep.reportId}
                      className={cn(
                        "rounded-2xl border p-3 transition",
                        resolved
                          ? "border-border/55 bg-background/50 opacity-80"
                          : "border-rose-500/30 bg-rose-500/[0.04]",
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <Flag
                              className={cn(
                                "size-3.5 shrink-0",
                                resolved ? "text-muted-foreground" : "text-rose-500",
                              )}
                            />
                            <h3 className="truncate text-sm font-bold text-foreground">
                              {rep.storyTitle}
                            </h3>
                          </div>
                          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                            <span>{STORY_REPORT_REASON_LABELS[rep.reason]}</span>
                            <span> · {STORY_SOURCE_LABELS[rep.storyKind]}</span>
                            <span> · من {rep.reporterName}</span>
                          </p>
                        </div>
                        <span className="shrink-0 text-[10px] text-muted-foreground tabular-nums">
                          {formatChatTime(rep.createdAt)}
                        </span>
                      </div>

                      <p className="mt-2 whitespace-pre-wrap break-words rounded-xl bg-muted/50 px-2.5 py-2 text-xs leading-relaxed text-foreground/90">
                        {rep.details}
                      </p>

                      <div className="mt-2.5 flex items-center justify-between gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenReportedStory(rep)}
                          className="inline-flex h-8 items-center gap-1 rounded-xl bg-primary/12 px-2.5 text-[11px] font-bold text-primary transition hover:bg-primary/20 whitespace-nowrap"
                        >
                          <ExternalLink className="size-3.5" />
                          <span>فتح القصة</span>
                        </button>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleToggleReportResolved(rep)}
                            className={cn(
                              "inline-flex h-8 items-center gap-1 rounded-xl px-2.5 text-[11px] font-semibold transition whitespace-nowrap disabled:opacity-50",
                              resolved
                                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                : "bg-muted text-foreground hover:bg-muted/80",
                            )}
                          >
                            <CheckCircle2 className="size-3.5" />
                            <span>{resolved ? "تمت المراجعة" : "تحديد كمُراجع"}</span>
                          </button>

                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleDeleteReport(rep)}
                            aria-label="حذف البلاغ"
                            title="حذف البلاغ"
                            className="grid size-8 place-items-center rounded-xl bg-destructive/12 text-destructive transition hover:bg-destructive/20 disabled:opacity-50"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )
          ) : loadingThreads ? (
            <div className="grid h-48 place-items-center text-muted-foreground">
              <LoaderCircle className="size-6 animate-spin text-primary" />
            </div>
          ) : inboxError ? (
            <div className="m-2 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-center text-xs text-destructive">
              {inboxError}
            </div>
          ) : visibleThreads.length === 0 ? (
            <div className="space-y-3 py-14 text-center text-xs text-muted-foreground">
              <p>
                {activeTab === "arab"
                  ? "لا توجد رسائل محفوظة في هذا التبويب حالياً"
                  : "لا توجد رسائل محفوظة بلغات أجنبية حالياً"}
              </p>
              <button
                type="button"
                disabled={refreshingInbox}
                onClick={handleRefreshInbox}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-bold text-primary-foreground shadow-xs transition active:scale-95 disabled:opacity-60"
              >
                <RefreshCw className={cn("size-3.5", refreshingInbox && "animate-spin")} />
                <span>تحديث الصندوق وجلب الرسائل</span>
              </button>
            </div>
          ) : (
            <ul className="space-y-1.5">
              {visibleThreads.map(({ thread: t, lang }) => (
                <li key={t.threadId}>
                  <button
                    type="button"
                    onClick={() => setSelectedThreadId(t.threadId)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-2xl border px-3 py-2.5 text-right transition active:scale-[0.99]",
                      t.unreadByAdmin
                        ? "border-primary/40 bg-primary/8"
                        : "border-border/60 bg-background/60 hover:bg-muted/50",
                    )}
                  >
                    <UserAvatar
                      src={t.userAvatar}
                      name={t.userName}
                      className="size-10 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <span className="truncate text-sm font-bold">{t.userName}</span>
                          {activeTab === "foreign" && (
                            <span className="shrink-0 text-[10px] font-semibold text-primary">
                              · {lang.langNameAr}
                            </span>
                          )}
                          {t.status === "resolved" && (
                            <span className="shrink-0 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                              · تم الحل
                            </span>
                          )}
                        </div>
                        <span className="shrink-0 text-[10px] text-muted-foreground tabular-nums">
                          {formatChatTime(t.updatedAt)}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center justify-between gap-2">
                        <p className="truncate text-xs text-muted-foreground">
                          {t.lastSenderRole === "admin" ? "أنت: " : ""}
                          {t.lastMessagePreview}
                        </p>
                        {t.unreadByAdmin ? (
                          <span
                            aria-label="رسالة جديدة"
                            className="size-2.5 shrink-0 rounded-full bg-primary"
                          />
                        ) : t.lastSenderRole === "admin" ? (
                          <span
                            className={cn(
                              "inline-flex shrink-0 items-center gap-0.5 text-[10px] font-semibold",
                              !t.unreadByUser
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-muted-foreground",
                            )}
                          >
                            {!t.unreadByUser ? (
                              <>
                                <CheckCheck className="size-3" />
                                <span>قرأها</span>
                              </>
                            ) : (
                              <>
                                <Check className="size-3" />
                                <span>لم يقرأها</span>
                              </>
                            )}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </>
    );
  }

  return (
    <>
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border/60 px-3 pb-3 pt-[calc(1rem+env(safe-area-inset-top))]">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedThreadId(null)}
            aria-label="الرجوع إلى الصندوق"
            className="grid size-9 shrink-0 place-items-center rounded-full bg-muted transition active:scale-95"
          >
            <ChevronRight className="size-4" />
          </button>
          <button
            type="button"
            onClick={() =>
              setInspectingUser({
                userId: selectedThread.userId,
                displayName: selectedThread.userName,
                avatarUrl: selectedThread.userAvatar,
                accountType: selectedThread.accountType,
              })
            }
            title="عرض إحصائيات وتقدّم هذا الحساب"
            className="flex min-w-0 items-center gap-2 rounded-xl px-1 py-0.5 text-right transition hover:bg-muted/60 active:scale-[0.98]"
          >
            <UserAvatar
              src={selectedThread.userAvatar}
              name={selectedThread.userName}
              className="size-9 shrink-0"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold">{selectedThread.userName}</p>
              <p className="truncate text-[10px] font-medium text-muted-foreground">
                {selectedThreadLang ? (
                  <>
                    <span>{selectedThreadLang.langNameAr}</span>
                    <span> · </span>
                  </>
                ) : null}
                <span className="text-primary">عرض التقدّم والإحصائيات</span>
              </p>
            </div>
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            disabled={refreshingThread}
            onClick={() => void handleRefreshThread()}
            aria-label="تحديث الرسائل"
            title="تحديث الرسائل"
            className="grid size-8 place-items-center rounded-xl bg-muted text-foreground transition hover:bg-muted/80 disabled:opacity-60"
          >
            <RefreshCw className={cn("size-3.5", refreshingThread && "animate-spin")} />
          </button>
          <button
            type="button"
            onClick={() =>
              setInspectingUser({
                userId: selectedThread.userId,
                displayName: selectedThread.userName,
                avatarUrl: selectedThread.userAvatar,
                accountType: selectedThread.accountType,
              })
            }
            aria-label="إحصائيات وتقدّم الحساب"
            title="إحصائيات وتقدّم الحساب"
            className="grid size-8 place-items-center rounded-xl bg-primary/15 text-primary transition hover:bg-primary/25"
          >
            <BarChart3 className="size-3.5" />
          </button>
          <button
            type="button"
            disabled={actionBusy}
            onClick={handleToggleResolved}
            title={selectedThread.status === "resolved" ? "إعادة فتح" : "تم الحل"}
            className={cn(
              "inline-flex h-8 items-center gap-1 rounded-xl px-2 text-[11px] font-semibold transition",
              selectedThread.status === "resolved"
                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                : "bg-muted text-foreground hover:bg-muted/80",
            )}
          >
            <CheckCheck className="size-3.5" />
            <span className="hidden xs:inline">
              {selectedThread.status === "resolved" ? "محلولة" : "تم الحل"}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setConfirmAction(confirmAction === "pro" ? null : "pro")}
            aria-label="تفعيل اشتراك Pro"
            title="تفعيل اشتراك Pro"
            className="grid size-8 place-items-center rounded-xl bg-emerald-500/15 text-emerald-700 transition hover:bg-emerald-500/25 dark:text-emerald-300"
          >
            <Crown className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setConfirmAction(confirmAction === "ban" ? null : "ban")}
            aria-label="حظر المستخدم"
            title="حظر المستخدم"
            className="grid size-8 place-items-center rounded-xl bg-amber-500/12 text-amber-700 transition hover:bg-amber-500/20 dark:text-amber-300"
          >
            <Ban className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setConfirmAction(confirmAction === "delete" ? null : "delete")}
            aria-label="حذف المحادثة"
            title="حذف المحادثة"
            className="grid size-8 place-items-center rounded-xl bg-destructive/12 text-destructive transition hover:bg-destructive/20"
          >
            <Trash2 className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="grid size-8 place-items-center rounded-full bg-muted transition active:scale-95"
          >
            <X className="size-4" />
          </button>
        </div>
      </div>

      {confirmAction === "pro" && (
        <div className="shrink-0 border-b border-emerald-500/30 bg-emerald-500/10 px-4 py-3">
          <p className="text-xs font-bold text-foreground">
            تفعيل اشتراك Pro لحساب «{selectedThread.userName}»
          </p>
          <div className="mt-2 grid grid-cols-3 gap-1.5">
            {(
              [
                { id: "monthly", label: "شهري (30 يوم)" },
                { id: "yearly", label: "سنوي (365 يوم)" },
                { id: "lifetime", label: "مدى الحياة" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setProPlan(opt.id)}
                className={cn(
                  "h-8 rounded-xl text-[11px] font-semibold transition",
                  proPlan === opt.id
                    ? "bg-emerald-600 text-white shadow-xs"
                    : "border border-border bg-background text-foreground",
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <div className="mt-2 flex justify-end gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setConfirmAction(null)}
              className="h-8 rounded-xl text-xs"
            >
              إلغاء
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={actionBusy}
              onClick={handleConfirmGrantPro}
              className="h-8 rounded-xl bg-emerald-600 text-xs text-white hover:bg-emerald-700"
            >
              {actionBusy ? <LoaderCircle className="size-3.5 animate-spin" /> : "تفعيل الآن"}
            </Button>
          </div>
        </div>
      )}

      {confirmAction === "ban" && (
        <div className="shrink-0 border-b border-amber-500/30 bg-amber-500/10 px-4 py-3">
          <p className="text-xs font-bold text-foreground">
            حظر «{selectedThread.userName}» من النشر والمراسلة وحذف قصصه؟
          </p>
          <input
            type="text"
            value={banReason}
            maxLength={300}
            onChange={(e) => setBanReason(e.target.value)}
            placeholder="سبب الحظر"
            className="mt-2 h-9 w-full rounded-xl border border-input bg-background px-2.5 text-xs outline-none focus:border-primary"
          />
          <div className="mt-2 flex justify-end gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setConfirmAction(null)}
              className="h-8 rounded-xl text-xs"
            >
              إلغاء
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={actionBusy}
              onClick={handleConfirmBan}
              className="h-8 rounded-xl bg-destructive text-xs text-destructive-foreground hover:bg-destructive/90"
            >
              {actionBusy ? <LoaderCircle className="size-3.5 animate-spin" /> : "تأكيد الحظر"}
            </Button>
          </div>
        </div>
      )}

      {confirmAction === "delete" && (
        <div className="shrink-0 border-b border-destructive/30 bg-destructive/10 px-4 py-3">
          <p className="text-xs font-bold text-destructive">
            حذف هذه المحادثة وكل رسائلها نهائياً؟
          </p>
          <div className="mt-2 flex justify-end gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setConfirmAction(null)}
              className="h-8 rounded-xl text-xs"
            >
              إلغاء
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={actionBusy}
              onClick={handleConfirmDelete}
              className="h-8 rounded-xl bg-destructive text-xs text-destructive-foreground hover:bg-destructive/90"
            >
              {actionBusy ? <LoaderCircle className="size-3.5 animate-spin" /> : "نعم، احذف"}
            </Button>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-4 py-3">
        {loadingMsgs ? (
          <div className="grid h-48 place-items-center text-muted-foreground">
            <LoaderCircle className="size-6 animate-spin text-primary" />
          </div>
        ) : messages.length === 0 ? (
          <div className="my-10 space-y-3 rounded-2xl border border-dashed border-border/80 bg-muted/25 p-5 text-center">
            <p className="text-xs font-medium text-muted-foreground">
              اضغط للتحديث وعرض رسائل هذه المحادثة
            </p>
            <button
              type="button"
              disabled={refreshingThread}
              onClick={() => void handleRefreshThread()}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-bold text-primary-foreground shadow-xs transition active:scale-95 disabled:opacity-60"
            >
              <RefreshCw className={cn("size-3.5", refreshingThread && "animate-spin")} />
              <span>تحديث وجلب الرسائل</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {messages.map((msg) => (
              <MessageBubble
                key={msg.messageId}
                msg={msg}
                isSelf={msg.senderRole === "admin"}
                myRole="admin"
                onPreviewImage={onPreviewImage}
                onReact={(emoji) => {
                  const current = msg.reactions?.admin === emoji ? "" : emoji;
                  setMessages((prev) =>
                    prev.map((m) => {
                      if (m.messageId !== msg.messageId) return m;
                      const nextReactions = { ...(m.reactions ?? {}) };
                      if (!current) delete nextReactions.admin;
                      else nextReactions.admin = current;
                      return {
                        ...m,
                        reactions:
                          Object.keys(nextReactions).length > 0 ? nextReactions : undefined,
                      };
                    }),
                  );
                  void toggleSupportMessageReaction({
                    user: null,
                    threadId: selectedThread.threadId,
                    messageId: msg.messageId,
                    role: "admin",
                    emoji: current,
                  });
                }}
              />
            ))}
            {selectedThread.lastSenderRole === "admin" && messages.length > 0 && (
              <div className="flex justify-end px-1">
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold",
                    !selectedThread.unreadByUser
                      ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  {!selectedThread.unreadByUser ? (
                    <>
                      <CheckCheck className="size-3" />
                      <span>قرأها المستخدم</span>
                    </>
                  ) : (
                    <>
                      <Check className="size-3" />
                      <span>لم يقرأها المستخدم بعد</span>
                    </>
                  )}
                </span>
              </div>
            )}
            <div ref={listEndRef} />
          </div>
        )}
      </div>

      <ChatComposer
        text={replyText}
        onTextChange={setReplyText}
        imagePreviewUrl={replyImagePreview}
        fileInputRef={fileInputRef}
        textareaRef={textareaRef}
        onPickImage={handlePickImage}
        onClearAttachment={clearAttachment}
        onSubmit={handleSendReply}
        sending={sendingReply}
        placeholder="اكتب رد المطوّر هنا..."
      />

      {inspectingUser && (
        <AdminUserInspectorSheet
          initialUserId={inspectingUser.userId}
          initialHint={inspectingUser}
          onClose={() => setInspectingUser(null)}
        />
      )}
    </>
  );
}

/* ---------- Shared Message Bubble & Composer ---------- */

function MessageBubble({
  msg,
  isSelf,
  myRole,
  onPreviewImage,
  onReact,
}: {
  msg: SupportMessage;
  isSelf: boolean;
  myRole: "user" | "admin";
  onPreviewImage: (src: string) => void;
  onReact?: (emoji: string) => void;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const lastTapRef = useRef(0);
  const isDevReply = msg.senderRole === "admin";
  const emojiOnly = Boolean(msg.text && !msg.imageDataUrl && isEmojiOnlyText(msg.text));

  const reactionCounts = useMemo(() => {
    const counts = new Map<string, { emoji: string; count: number; mine: boolean }>();
    const entries: Array<["user" | "admin", string | undefined]> = [
      ["user", msg.reactions?.user],
      ["admin", msg.reactions?.admin],
    ];
    for (const [role, emoji] of entries) {
      if (!emoji) continue;
      const prev = counts.get(emoji);
      if (prev) {
        prev.count += 1;
        if (role === myRole) prev.mine = true;
      } else {
        counts.set(emoji, { emoji, count: 1, mine: role === myRole });
      }
    }
    return Array.from(counts.values());
  }, [msg.reactions, myRole]);

  const handleBubbleTap = () => {
    if (!onReact) return;
    const now = Date.now();
    if (now - lastTapRef.current < 280) {
      onReact("❤️");
      setPickerOpen(false);
      lastTapRef.current = 0;
      return;
    }
    lastTapRef.current = now;
    setPickerOpen((v) => !v);
  };

  return (
    <div className={cn("group flex flex-col", isSelf ? "items-end" : "items-start")}>
      {pickerOpen && onReact && (
        <div
          className={cn(
            "mb-1 flex items-center gap-1 rounded-full border border-border/80 bg-background/95 px-2 py-1 shadow-lg backdrop-blur-sm animate-rise",
            isSelf ? "origin-bottom-right" : "origin-bottom-left",
          )}
        >
          {CHAT_REACTION_OPTIONS.map((emoji) => {
            const active = msg.reactions?.[myRole] === emoji;
            return (
              <button
                key={emoji}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onReact(emoji);
                  setPickerOpen(false);
                }}
                aria-label={`تفاعل ${emoji}`}
                className={cn(
                  "grid size-8 place-items-center rounded-full transition hover:scale-115 active:scale-95",
                  active ? "bg-primary/18 ring-1 ring-primary/40" : "hover:bg-muted",
                )}
              >
                <AppleEmojiIcon emoji={emoji} size={20} />
              </button>
            );
          })}
        </div>
      )}

      <div
        onClick={handleBubbleTap}
        className={cn(
          "max-w-[85%] cursor-pointer select-text rounded-2xl px-3.5 py-2.5 shadow-xs transition",
          emojiOnly
            ? "border border-border/40 bg-transparent shadow-none px-2 py-1"
            : isSelf
              ? "rounded-ee-md bg-primary text-primary-foreground"
              : isDevReply
                ? "rounded-es-md border border-primary/35 bg-primary/10 text-foreground"
                : "rounded-es-md border border-border/70 bg-muted/60 text-foreground",
        )}
      >
        {!emojiOnly && (
          <div className="mb-1 flex items-center gap-1.5 text-[10px] opacity-85">
            {isDevReply && (
              <span
                className={cn(
                  "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-bold",
                  isSelf ? "bg-white/20 text-white" : "bg-primary/15 text-primary",
                )}
              >
                <ShieldCheck className="size-2.5" /> المطوّر
              </span>
            )}
            <span className="font-semibold">
              {isDevReply ? "المطوّر" : msg.senderName}
            </span>
            <span className="tabular-nums">· {formatChatTime(msg.createdAt)}</span>
          </div>
        )}

        {msg.imageDataUrl && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPreviewImage(msg.imageDataUrl!);
            }}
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
          <p
            className={cn(
              "whitespace-pre-wrap break-words leading-relaxed",
              emojiOnly ? "flex items-center gap-1 text-3xl" : "text-[13px]",
            )}
          >
            <AppleEmojiText text={msg.text} emojiSize={emojiOnly ? 40 : 19} />
          </p>
        )}

        {emojiOnly && (
          <div className={cn("mt-0.5 text-[10px] text-muted-foreground tabular-nums", isSelf ? "text-left" : "text-right")}>
            {formatChatTime(msg.createdAt)}
          </div>
        )}
      </div>

      {reactionCounts.length > 0 && (
        <div className={cn("mt-1 flex flex-wrap items-center gap-1", isSelf ? "justify-end" : "justify-start")}>
          {reactionCounts.map((r) => (
            <button
              key={r.emoji}
              type="button"
              onClick={() => onReact?.(r.emoji)}
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-bold shadow-2xs transition active:scale-95",
                r.mine
                  ? "border-primary/45 bg-primary/14 text-primary"
                  : "border-border/80 bg-background/90 text-foreground",
              )}
            >
              <AppleEmojiIcon emoji={r.emoji} size={14} />
              {r.count > 1 && <span className="tabular-nums">{r.count}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function ChatComposer({
  text,
  onTextChange,
  imagePreviewUrl,
  fileInputRef,
  textareaRef,
  onPickImage,
  onClearAttachment,
  onSubmit,
  sending,
  placeholder,
}: {
  text: string;
  onTextChange: (value: string) => void;
  imagePreviewUrl: string | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  textareaRef?: React.RefObject<HTMLTextAreaElement | null>;
  onPickImage: (file?: File) => void;
  onClearAttachment: () => void;
  onSubmit: (e: React.FormEvent) => void;
  sending: boolean;
  placeholder: string;
}) {
  return (
    <form
      onSubmit={onSubmit}
      className="shrink-0 border-t border-border/60 bg-background/80 px-3 pt-2.5 pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
    >
      {imagePreviewUrl && (
        <div className="mb-2 flex items-center gap-2 rounded-xl border border-border/70 bg-muted/40 p-2">
          <img
            src={imagePreviewUrl}
            alt="معاينة الصورة المرفقة"
            className="size-12 rounded-lg object-cover"
          />
          <span className="flex-1 text-xs font-medium text-muted-foreground">
            صورة جاهزة للإرسال (تُضغط تلقائياً)
          </span>
          <button
            type="button"
            onClick={onClearAttachment}
            aria-label="إزالة الصورة"
            className="grid size-8 place-items-center rounded-full bg-background text-muted-foreground hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        </div>
      )}

      <div className="flex items-end gap-2">
        <label className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-xl border border-border bg-muted/60 text-muted-foreground transition hover:bg-muted hover:text-foreground active:scale-95">
          <ImagePlus className="size-4" />
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              onPickImage(f);
            }}
          />
        </label>

        <textarea
          ref={textareaRef}
          rows={1}
          value={text}
          maxLength={2000}
          onChange={(e) => onTextChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              if (text.trim() || imagePreviewUrl) {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }
          }}
          placeholder={placeholder}
          className="max-h-28 min-h-[40px] flex-1 resize-none rounded-xl border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary"
        />

        <Button
          type="submit"
          size="icon"
          disabled={sending || (!text.trim() && !imagePreviewUrl)}
          aria-label="إرسال"
          className="size-10 shrink-0 rounded-xl"
        >
          {sending ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : (
            <Send className="size-4" />
          )}
        </Button>
      </div>
    </form>
  );
}
