import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bell,
  ArrowLeft,
  BarChart3,
  LoaderCircle,
  MessageCircle,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "../lib/auth";
import {
  BROADCASTS_UPDATED_EVENT,
  deleteBroadcastAdminClient,
  getCachedActiveBroadcasts,
  syncActiveBroadcastsIfSignaled,
  voteOnBroadcast,
  type PublicBroadcastItem,
} from "../lib/broadcasts";
import { useDevUserPreview } from "../lib/communityStories";
import {
  DEVELOPER_CHAT_PAUSED_FOR_USERS,
  DEVELOPER_CHAT_PAUSED_MESSAGE,
  getMySupportUnreadStatus,
  invalidateMySupportUnreadCache,
  SUPPORT_UPDATED_EVENT,
} from "../lib/developerChat";
import { sanitizeUserFacingErrorAr } from "../lib/firebase";
import { SYNC_SIGNALS_UPDATED_EVENT } from "../lib/syncSignals";
import { cn } from "../lib/utils";
import { AppleEmojiText } from "./AppleEmojiText";
import { DeveloperChatSheet } from "./DeveloperChatSheet";
import { SEEN_BROADCASTS_EVENT } from "../lib/unreadBadge";

const SEEN_BROADCASTS_KEY = "nearfa-seen-broadcasts-v1";

function readSeenBroadcastIds(): Set<string> {
  try {
    const raw = localStorage.getItem(SEEN_BROADCASTS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    return new Set(
      Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [],
    );
  } catch {
    return new Set();
  }
}

function saveSeenBroadcastIds(ids: Set<string>): void {
  try {
    localStorage.setItem(SEEN_BROADCASTS_KEY, JSON.stringify(Array.from(ids).slice(-200)));
    window.dispatchEvent(new Event(SEEN_BROADCASTS_EVENT));
  } catch {
    // ignore storage quota errors
  }
}

function formatArabicDateTime(ts: number): string {
  if (!ts || ts <= 0) return "";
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

export function NotificationsBell({
  uiLang = "ar",
  uiLangName = "العربية",
  variant = "cream",
  hideTrigger = false,
  externalOpen = false,
  onExternalClose,
}: {
  uiLang?: string;
  uiLangName?: string;
  variant?: "cream" | "glass";
  hideTrigger?: boolean;
  externalOpen?: boolean;
  onExternalClose?: () => void;
}) {
  const { user } = useAuth();
  const { isDev } = useDevUserPreview(user);

  const [internalOpen, setInternalOpen] = useState(false);
  const open = hideTrigger ? externalOpen : internalOpen;
  const setOpen = (next: boolean) => {
    if (hideTrigger) {
      if (!next) onExternalClose?.();
    } else {
      setInternalOpen(next);
    }
  };
  const [chatOpen, setChatOpen] = useState(false);
  const [broadcasts, setBroadcasts] = useState<PublicBroadcastItem[]>(() =>
    getCachedActiveBroadcasts(true),
  );
  const [hasUnreadDevMessage, setHasUnreadDevMessage] = useState(false);
  const [seenIds, setSeenIds] = useState<Set<string>>(() => readSeenBroadcastIds());
  const [loading, setLoading] = useState(false);
  const [votingKey, setVotingKey] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const refresh = useCallback(
    async (forceCloud = false) => {
      try {
        const [items, devUnread] = await Promise.all([
          syncActiveBroadcastsIfSignaled({
            user,
            uiLang,
            uiLangName,
            includeDismissed: true,
            force: forceCloud,
          }).catch(() => getCachedActiveBroadcasts(true)),
          user
            ? getMySupportUnreadStatus(user, forceCloud).catch(() => false)
            : Promise.resolve(false),
        ]);
        setBroadcasts(items);
        setHasUnreadDevMessage(Boolean(devUnread));
      } catch {
        // ignore transient refresh failure
      }
    },
    [user, uiLang, uiLangName],
  );

  useEffect(() => {
    void refresh(false);
    const onBroadcastUpdate = () => void refresh(false);
    const onSupportUpdate = () => {
      invalidateMySupportUnreadCache(user?.id);
      void refresh(false);
    };
    const onSignalUpdate = () => void refresh(false);

    window.addEventListener(BROADCASTS_UPDATED_EVENT, onBroadcastUpdate);
    window.addEventListener(SUPPORT_UPDATED_EVENT, onSupportUpdate);
    window.addEventListener(SYNC_SIGNALS_UPDATED_EVENT, onSignalUpdate);
    return () => {
      window.removeEventListener(BROADCASTS_UPDATED_EVENT, onBroadcastUpdate);
      window.removeEventListener(SUPPORT_UPDATED_EVENT, onSupportUpdate);
      window.removeEventListener(SYNC_SIGNALS_UPDATED_EVENT, onSignalUpdate);
    };
  }, [refresh, user?.id]);

  const unseenBroadcastCount = useMemo(
    () => broadcasts.reduce((acc, item) => acc + (seenIds.has(item.id) ? 0 : 1), 0),
    [broadcasts, seenIds],
  );

  const badgeCount = unseenBroadcastCount + (hasUnreadDevMessage ? 1 : 0);

  const handleOpen = () => {
    setOpen(true);
    if (broadcasts.length > 0) {
      const next = new Set(seenIds);
      broadcasts.forEach((b) => next.add(b.id));
      setSeenIds(next);
      saveSeenBroadcastIds(next);
    }
  };

  const handleManualRefresh = () => {
    if (loading) return;
    setLoading(true);
    void refresh(true).finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!open || broadcasts.length === 0) return;
    let changed = false;
    const next = new Set(seenIds);
    for (const b of broadcasts) {
      if (!next.has(b.id)) {
        next.add(b.id);
        changed = true;
      }
    }
    if (changed) {
      setSeenIds(next);
      saveSeenBroadcastIds(next);
    }
  }, [open, broadcasts, seenIds]);

  const handleVote = async (broadcastId: string, optionId: string) => {
    if (votingKey) return;
    setVotingKey(`${broadcastId}:${optionId}`);
    try {
      const updated = await voteOnBroadcast({
        user,
        broadcastId,
        optionId,
        uiLang,
      });
      setBroadcasts((prev) => prev.map((b) => (b.id === broadcastId ? updated : b)));
      toast.success("تم تسجيل تصويتك بنجاح");
    } catch (err) {
      toast.error(sanitizeUserFacingErrorAr(err, "تعذّر تسجيل التصويت"));
    } finally {
      setVotingKey(null);
    }
  };

  const handleDeleteBroadcast = async (id: string) => {
    if (!isDev || deletingId) return;
    setDeletingId(id);
    try {
      await deleteBroadcastAdminClient(id);
      setBroadcasts((prev) => prev.filter((b) => b.id !== id));
      toast.success("تم حذف الإشعار نهائياً");
    } catch (err) {
      toast.error(sanitizeUserFacingErrorAr(err, "تعذّر حذف الإشعار"));
    } finally {
      setDeletingId(null);
    }
  };

  const handleOpenDevChat = () => {
    if (!isDev && DEVELOPER_CHAT_PAUSED_FOR_USERS) {
      toast(DEVELOPER_CHAT_PAUSED_MESSAGE);
      return;
    }
    setOpen(false);
    setChatOpen(true);
  };

  return (
    <>
      {!hideTrigger && (
        <button
          type="button"
          onClick={handleOpen}
          aria-label={
            badgeCount > 0 ? `الإشعارات (${badgeCount} جديد)` : "الإشعارات"
          }
          className={cn(
            "glass-pill relative inline-flex shrink-0 items-center justify-center rounded-full border transition active:scale-95",
            variant === "glass"
              ? "size-9 border-white/45 bg-white/18 text-white backdrop-blur-md shadow-[0_6px_16px_-8px_rgba(0,0,0,0.3)] hover:bg-white/28"
              : cn(
                  "size-8 shadow-xs",
                  badgeCount > 0
                    ? "border-[#B43B3B]/45 bg-[#FDF2F2] text-[#B43B3B]"
                    : "border-[#9E6E46]/35 bg-[#F7F1E3]/95 text-[#3B2518] hover:border-[#9E6E46]/65",
                ),
          )}
        >
          <Bell
            className={cn("size-4", badgeCount > 0 && "bell-shake")}
            strokeWidth={2.2}
          />
          {badgeCount > 0 && (
            <span
              className={cn(
                "absolute -left-1 -top-1 inline-flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#E53935] px-1 font-display text-[10px] font-black leading-none text-white ring-2",
                variant === "glass" ? "ring-white/60" : "ring-[#FAF6EE]",
              )}
            >
              {badgeCount > 99 ? "99+" : badgeCount}
            </span>
          )}
        </button>
      )}

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="الإشعارات"
          dir="rtl"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[85dvh] w-full max-w-md animate-rise flex-col overflow-hidden rounded-t-3xl border border-[#9E6E46]/35 bg-[#FAF6EE] text-[#3B2518] shadow-2xl sm:rounded-3xl"
          >
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#9E6E46]/25 bg-[#F7F1E3] px-4 pb-3 pt-4">
              <div className="flex items-center gap-2">
                <div className="grid size-8 place-items-center rounded-xl bg-[#4A3222] text-[#FAF6EE]">
                  <Bell className="size-4" />
                </div>
                <div>
                  <h2 className="font-display text-sm font-extrabold text-[#3B2518]">
                    الإشعارات
                  </h2>
                  <p className="text-[10.5px] text-[#755B4A]">
                    تبقى الإشعارات محفوظة هنا حتى يحذفها المطوّر
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleManualRefresh}
                  aria-label="تحديث الإشعارات"
                  title="تحديث الإشعارات"
                  className="grid size-9 place-items-center rounded-full bg-[#EFE6D5] text-[#3B2518] transition active:scale-95 disabled:opacity-60"
                >
                  <RefreshCw className={cn("size-4", loading && "animate-spin")} />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="إغلاق الإشعارات"
                  className="grid size-9 place-items-center rounded-full bg-[#EFE6D5] text-[#3B2518] transition active:scale-95"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
              {hasUnreadDevMessage && (
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#C93636]/35 bg-[#FDF2F2] p-3.5 shadow-xs">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="relative grid size-10 shrink-0 place-items-center rounded-xl bg-[#C93636] text-white">
                      <MessageCircle className="size-5" />
                      <span className="absolute -left-1 -top-1 size-3 rounded-full bg-[#FF4D4F] ring-2 ring-[#FDF2F2]" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-display text-xs font-extrabold text-[#7F1D1D]">
                        أرسل لك المطور رسالة
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#991B1B]/80">
                        لديك رسالة جديدة غير مقروءة من المطوّر
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenDevChat}
                    className="inline-flex h-9 shrink-0 items-center justify-center rounded-xl bg-[#C93636] px-3.5 font-display text-xs font-extrabold text-white transition hover:bg-[#B02A2A] active:scale-95"
                  >
                    فتح
                  </button>
                </div>
              )}

              {loading && broadcasts.length === 0 ? (
                <div className="grid h-36 place-items-center">
                  <LoaderCircle className="size-6 animate-spin text-[#9E6E46]" />
                </div>
              ) : broadcasts.length === 0 && !hasUnreadDevMessage ? (
                <div className="rounded-2xl border border-[#9E6E46]/25 bg-[#F7F1E3] px-4 py-10 text-center">
                  <Bell className="mx-auto size-7 text-[#9E6E46]/65" />
                  <p className="mt-2.5 text-xs font-bold text-[#3B2518]">
                    لا توجد إشعارات حالياً
                  </p>
                  <p className="mt-1 text-[11px] text-[#755B4A]">
                    ستظهر هنا جميع رسائل وإشعارات المطوّر وتصويتاته فور نشرها
                  </p>
                </div>
              ) : (
                broadcasts.map((item) => {
                  const hasPoll = item.pollOptions.length > 0;
                  const totalVotes = Math.max(
                    item.totalVotes,
                    item.pollOptions.reduce((sum, o) => sum + o.votes, 0),
                  );
                  return (
                    <article
                      key={item.id}
                      className="rounded-2xl border border-[#9E6E46]/30 bg-[#F7F1E3] p-3.5 shadow-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          {item.title && (
                            <h3 className="font-display text-[13px] font-extrabold leading-snug text-[#3B2518]">
                              {item.title}
                            </h3>
                          )}
                          {item.createdAt > 0 && (
                            <span className="mt-0.5 block text-[10px] font-medium text-[#755B4A] tabular-nums">
                              {formatArabicDateTime(item.createdAt)}
                            </span>
                          )}
                        </div>
                        {isDev && (
                          <button
                            type="button"
                            disabled={deletingId === item.id}
                            onClick={() => void handleDeleteBroadcast(item.id)}
                            aria-label="حذف الإشعار"
                            className="inline-flex size-8 shrink-0 items-center justify-center rounded-xl border border-[#B43B3B]/25 bg-[#FDF2F2] text-[#B43B3B] transition hover:bg-[#FEE2E2] active:scale-95 disabled:opacity-50"
                          >
                            {deletingId === item.id ? (
                              <LoaderCircle className="size-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="size-3.5" />
                            )}
                          </button>
                        )}
                      </div>

                      {item.imageDataUrl && (
                        <div className="mt-2.5 overflow-hidden rounded-xl border border-[#C99B63]/40">
                          <img
                            src={item.imageDataUrl}
                            alt={item.title || ""}
                            className="max-h-52 w-full object-cover"
                          />
                        </div>
                      )}

                      {item.body && (
                        <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-[#4A3222]">
                          <AppleEmojiText text={item.body} emojiSize={16} />
                        </p>
                      )}

                      {item.actionLabel && item.actionUrl && (
                        <div className="mt-2.5">
                          <Link
                            to={item.actionUrl}
                            onClick={() => setOpen(false)}
                            className="inline-flex h-8.5 items-center gap-1.5 rounded-full bg-[#4A3222] px-3.5 text-[11.5px] font-extrabold text-[#FAF6EE] transition hover:bg-[#3B2518] active:scale-95"
                          >
                            <span>{item.actionLabel}</span>
                            <ArrowLeft className="size-3.5" />
                          </Link>
                        </div>
                      )}

                      {hasPoll && (
                        <div className="mt-3 space-y-1.5 rounded-xl border border-[#9E6E46]/20 bg-[#FAF6EE] p-2.5">
                          <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#3B2518]">
                            <BarChart3 className="size-3.5 text-[#9E6E46]" />
                            <span>{item.pollQuestion || "تصويت"}</span>
                          </div>
                          {item.pollOptions.map((opt) => {
                            const selected = item.myVote === opt.id;
                            const pct =
                              totalVotes > 0
                                ? Math.round((opt.votes / totalVotes) * 100)
                                : 0;
                            const busy = votingKey === `${item.id}:${opt.id}`;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                disabled={Boolean(votingKey)}
                                onClick={() => void handleVote(item.id, opt.id)}
                                className={cn(
                                  "relative flex w-full items-center justify-between gap-2 overflow-hidden rounded-lg border px-2.5 py-2 text-right text-[11.5px] font-semibold transition active:scale-[0.99]",
                                  selected
                                    ? "border-[#4A3222] bg-[#4A3222] text-[#FAF6EE]"
                                    : "border-[#9E6E46]/30 bg-[#F7F1E3] text-[#3B2518] hover:border-[#9E6E46]",
                                )}
                              >
                                <span className="relative z-10 truncate">{opt.label}</span>
                                <span className="relative z-10 shrink-0 text-[10.5px] tabular-nums opacity-85">
                                  {busy ? (
                                    <LoaderCircle className="size-3.5 animate-spin" />
                                  ) : selected ? (
                                    "✓ تم"
                                  ) : totalVotes > 0 ? (
                                    `${pct}%`
                                  ) : null}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </article>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {chatOpen && (
        <DeveloperChatSheet
          onClose={() => {
            setChatOpen(false);
            invalidateMySupportUnreadCache(user?.id);
            void refresh(false);
          }}
          onStatusSync={() => {
            invalidateMySupportUnreadCache(user?.id);
            void refresh(false);
          }}
        />
      )}
    </>
  );
}
