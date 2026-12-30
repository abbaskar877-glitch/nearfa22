import { useCallback, useEffect, useMemo, useState } from "react";
import type { AuthUser } from "./auth";
import {
  BROADCASTS_UPDATED_EVENT,
  getCachedActiveBroadcasts,
  syncActiveBroadcastsIfSignaled,
  type PublicBroadcastItem,
} from "./broadcasts";
import {
  getMySupportUnreadStatus,
  invalidateMySupportUnreadCache,
  SUPPORT_UPDATED_EVENT,
} from "./developerChat";
import { SYNC_SIGNALS_UPDATED_EVENT } from "./syncSignals";

export const SEEN_BROADCASTS_KEY = "nearfa-seen-broadcasts-v1";
export const SEEN_BROADCASTS_EVENT = "nearfa-seen-broadcasts-change";

export function readSeenBroadcastIds(): Set<string> {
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

export function saveSeenBroadcastIds(ids: Set<string>): void {
  try {
    localStorage.setItem(SEEN_BROADCASTS_KEY, JSON.stringify(Array.from(ids).slice(-200)));
    window.dispatchEvent(new Event(SEEN_BROADCASTS_EVENT));
  } catch {
    // ignore storage quota errors
  }
}

export function useInboxUnreadCount(
  user: AuthUser | null | undefined,
  uiLang = "ar",
  uiLangName = "العربية",
) {
  const [broadcasts, setBroadcasts] = useState<PublicBroadcastItem[]>(() =>
    getCachedActiveBroadcasts(true),
  );
  const [hasUnreadDevMessage, setHasUnreadDevMessage] = useState(false);
  const [seenIds, setSeenIds] = useState<Set<string>>(() => readSeenBroadcastIds());

  const refresh = useCallback(
    async (forceCloud = false) => {
      try {
        const [items, devUnread] = await Promise.all([
          syncActiveBroadcastsIfSignaled({
            user: user ?? null,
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
        // ignore transient errors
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
    const onSeenChange = () => setSeenIds(readSeenBroadcastIds());

    window.addEventListener(BROADCASTS_UPDATED_EVENT, onBroadcastUpdate);
    window.addEventListener(SUPPORT_UPDATED_EVENT, onSupportUpdate);
    window.addEventListener(SYNC_SIGNALS_UPDATED_EVENT, onSignalUpdate);
    window.addEventListener(SEEN_BROADCASTS_EVENT, onSeenChange);
    return () => {
      window.removeEventListener(BROADCASTS_UPDATED_EVENT, onBroadcastUpdate);
      window.removeEventListener(SUPPORT_UPDATED_EVENT, onSupportUpdate);
      window.removeEventListener(SYNC_SIGNALS_UPDATED_EVENT, onSignalUpdate);
      window.removeEventListener(SEEN_BROADCASTS_EVENT, onSeenChange);
    };
  }, [refresh, user?.id]);

  const unseenBroadcastCount = useMemo(
    () => broadcasts.reduce((acc, item) => acc + (seenIds.has(item.id) ? 0 : 1), 0),
    [broadcasts, seenIds],
  );

  const unreadDevCount = hasUnreadDevMessage ? 1 : 0;
  const totalUnread = unseenBroadcastCount + unreadDevCount;

  const markAllBroadcastsRead = useCallback(() => {
    if (broadcasts.length === 0) return;
    const next = readSeenBroadcastIds();
    let changed = false;
    for (const b of broadcasts) {
      if (!next.has(b.id)) {
        next.add(b.id);
        changed = true;
      }
    }
    if (changed) {
      saveSeenBroadcastIds(next);
      setSeenIds(next);
    }
  }, [broadcasts]);

  return {
    broadcasts,
    unseenBroadcastCount,
    hasUnreadDevMessage,
    unreadDevCount,
    totalUnread,
    refresh,
    markAllBroadcastsRead,
  };
}
