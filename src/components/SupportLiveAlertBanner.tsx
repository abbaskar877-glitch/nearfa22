import { useCallback, useEffect, useState } from "react";
import { MessageCircle, ShieldCheck, X } from "lucide-react";
import { useAuth } from "../lib/auth";
import { toast } from "sonner";
import {
  areSupportAlertsEnabled,
  DEVELOPER_CHAT_PAUSED_FOR_USERS,
  DEVELOPER_CHAT_PAUSED_MESSAGE,
  fetchLatestSupportAlert,
  isSupportChatOpen,
  onSupportChatOpenChange,
  SUPPORT_UPDATED_EVENT,
  type SupportLiveAlert,
} from "../lib/developerChat";
import { checkIsModeratorAdmin } from "../lib/moderationAdmin";
import { SYNC_SIGNALS_UPDATED_EVENT } from "../lib/syncSignals";
import { DeveloperChatSheet } from "./DeveloperChatSheet";

const DISMISSED_ALERT_STORAGE_KEY = "nearfa-dismissed-support-alerts-v2";
const MAX_DISMISSED_ALERT_KEYS = 80;

function readDismissedAlertKeys(): string[] {
  try {
    const raw = localStorage.getItem(DISMISSED_ALERT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === "string" && x.length > 0)
      : [];
  } catch {
    return [];
  }
}

function isAlertKeyDismissed(key: string): boolean {
  return readDismissedAlertKeys().includes(key);
}

function setDismissedAlertKey(key: string): void {
  try {
    const next = readDismissedAlertKeys().filter((k) => k !== key);
    next.push(key);
    const trimmed = next.slice(-MAX_DISMISSED_ALERT_KEYS);
    localStorage.setItem(DISMISSED_ALERT_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // ignore storage errors
  }
}

export function SupportLiveAlertBanner({ blocked = false }: { blocked?: boolean }) {
  const { user } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const [roleReady, setRoleReady] = useState(false);
  const [alert, setAlert] = useState<SupportLiveAlert | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [openThreadId, setOpenThreadId] = useState<string | null>(null);
  const [sheetMountedElsewhere, setSheetMountedElsewhere] = useState(() =>
    isSupportChatOpen(),
  );

  useEffect(() => {
    let active = true;
    setRoleReady(false);
    void checkIsModeratorAdmin(user).then((res) => {
      if (!active) return;
      setIsAdmin(res);
      setRoleReady(true);
    });
    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    return onSupportChatOpenChange(() => {
      const open = isSupportChatOpen();
      setSheetMountedElsewhere(open);
      if (open) setAlert(null);
    });
  }, []);

  const refreshAlert = useCallback(async () => {
    if (blocked || !roleReady || !user || chatOpen || isSupportChatOpen()) {
      return;
    }
    if (!areSupportAlertsEnabled()) {
      setAlert(null);
      return;
    }
    const latest = await fetchLatestSupportAlert(user, isAdmin);
    if (!latest) {
      setAlert(null);
      return;
    }
    if (isAlertKeyDismissed(latest.key)) {
      setAlert(null);
      return;
    }
    setAlert(latest);
  }, [blocked, roleReady, user, isAdmin, chatOpen]);

  useEffect(() => {
    if (blocked || !roleReady || !user) {
      setAlert(null);
      return;
    }

    const firstDelay = setTimeout(() => {
      if (document.visibilityState === "visible") void refreshAlert();
    }, 2200);

    const onEvent = () => {
      if (!areSupportAlertsEnabled()) {
        setAlert(null);
        return;
      }
      void refreshAlert();
    };

    window.addEventListener(SUPPORT_UPDATED_EVENT, onEvent);
    window.addEventListener(SYNC_SIGNALS_UPDATED_EVENT, onEvent);

    return () => {
      clearTimeout(firstDelay);
      window.removeEventListener(SUPPORT_UPDATED_EVENT, onEvent);
      window.removeEventListener(SYNC_SIGNALS_UPDATED_EVENT, onEvent);
    };
  }, [blocked, roleReady, user, refreshAlert]);

  const handleDismiss = () => {
    if (alert) {
      setDismissedAlertKey(alert.key);
    }
    setAlert(null);
  };

  const handleOpen = () => {
    if (!alert) return;
    if (!isAdmin && DEVELOPER_CHAT_PAUSED_FOR_USERS) {
      toast(DEVELOPER_CHAT_PAUSED_MESSAGE);
      return;
    }
    setDismissedAlertKey(alert.key);
    setOpenThreadId(alert.role === "admin" ? alert.threadId : null);
    setAlert(null);
    setChatOpen(true);
  };

  const handleCloseChat = () => {
    setChatOpen(false);
    setOpenThreadId(null);
    window.dispatchEvent(new Event(SUPPORT_UPDATED_EVENT));
  };

  return (
    <>
      {alert && !blocked && !chatOpen && !sheetMountedElsewhere && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-x-3 top-[calc(0.75rem+env(safe-area-inset-top))] z-[115] mx-auto max-w-md animate-rise"
        >
          <div className="keep-cream-ink flex items-center gap-2.5 rounded-2xl border border-[#C99B63]/60 bg-[#FAF6EE]/95 px-3 py-2.5 text-[#3B2518] shadow-[0_14px_34px_-12px_rgba(35,20,10,0.45)] backdrop-blur-md">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#6B462B] to-[#3B2518] text-[#FAF6EE] shadow-xs">
              {alert.role === "user" ? (
                <ShieldCheck className="size-4.5" />
              ) : (
                <MessageCircle className="size-4.5" />
              )}
            </span>

            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-extrabold text-[#3B2518]">
                {alert.title}
              </p>
              <p className="truncate text-[11px] font-medium text-[#6B4F3D]">
                {alert.preview}
              </p>
            </div>

            <button
              type="button"
              onClick={handleOpen}
              className="shrink-0 rounded-xl bg-[#4A3222] px-3 py-1.5 text-xs font-bold text-[#FAF6EE] shadow-xs transition hover:bg-[#3B2518] active:scale-95"
            >
              فتح
            </button>

            <button
              type="button"
              onClick={handleDismiss}
              aria-label="إغلاق الإشعار"
              className="grid size-7 shrink-0 place-items-center rounded-full bg-[#EFE0C7] text-[#4A3222] transition hover:bg-[#E4D1B2] active:scale-95"
            >
              <X className="size-3.5" />
            </button>
          </div>
        </div>
      )}

      {chatOpen && (
        <DeveloperChatSheet
          initialThreadId={openThreadId}
          onClose={handleCloseChat}
          onStatusSync={() => {
            window.dispatchEvent(new Event(SUPPORT_UPDATED_EVENT));
          }}
        />
      )}
    </>
  );
}
