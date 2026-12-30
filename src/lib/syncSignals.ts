import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { isPrimaryAdminEmail } from "./communityStories";
import {
  auth,
  db,
  isFirestoreBlocked,
  recordFirestoreError,
} from "./firebase";
import {
  getPublicAppConfigBundle,
  invalidateServerPublicBundleCache,
} from "./publicBundleClient";

export type SyncSignalChannel = "broadcasts" | "gifts" | "support" | "events";

export interface SyncSignalsState {
  broadcastsVersion: number;
  giftsVersion: number;
  supportVersion: number;
  eventsVersion: number;
  updatedAtMs: number;
}

const DEFAULT_SIGNALS: SyncSignalsState = {
  broadcastsVersion: 0,
  giftsVersion: 0,
  supportVersion: 0,
  eventsVersion: 0,
  updatedAtMs: 0,
};

const SIGNALS_CACHE_KEY = "nearfa-sync-signals-doc-v1";
const SEEN_VERSIONS_KEY = "nearfa-sync-signals-seen-v1";
const SESSION_FETCHED_KEY = "nearfa-sync-signals-session-fetched-v1";
// Also guard against frequent page reloads: re-check sync_signals at most once per 3 hours
// unless developer bumps locally or caller explicitly forces.
const SIGNAL_MIN_COOLDOWN_MS = 3 * 60 * 60 * 1000;
export const SYNC_SIGNALS_UPDATED_EVENT = "nearfa-sync-signals-updated";

let memorySignals: { at: number; data: SyncSignalsState } | null = null;
let inFlightFetch: Promise<SyncSignalsState> | null = null;

function toNonNegInt(val: unknown): number {
  const n = Math.floor(Number(val) || 0);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function readCachedRemoteSignals(): { at: number; data: SyncSignalsState } | null {
  if (memorySignals) return memorySignals;
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(SIGNALS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { at?: unknown; data?: Partial<SyncSignalsState> };
    const at = typeof parsed?.at === "number" ? parsed.at : 0;
    const d = parsed?.data;
    if (!d) return null;
    const entry = {
      at,
      data: {
        broadcastsVersion: toNonNegInt(d.broadcastsVersion),
        giftsVersion: toNonNegInt(d.giftsVersion),
        supportVersion: toNonNegInt(d.supportVersion),
        eventsVersion: toNonNegInt(d.eventsVersion),
        updatedAtMs: toNonNegInt(d.updatedAtMs),
      },
    };
    memorySignals = entry;
    return entry;
  } catch {
    return null;
  }
}

function writeCachedRemoteSignals(data: SyncSignalsState): void {
  const entry = { at: Date.now(), data };
  memorySignals = entry;
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(SIGNALS_CACHE_KEY, JSON.stringify(entry));
    sessionStorage.setItem(SESSION_FETCHED_KEY, "1");
  } catch {
    // ignore storage quota errors
  }
}

function readSeenVersions(): Record<SyncSignalChannel, number> {
  if (typeof window === "undefined") {
    return { broadcasts: 0, gifts: 0, support: 0, events: 0 };
  }
  try {
    const raw = localStorage.getItem(SEEN_VERSIONS_KEY);
    if (!raw) return { broadcasts: 0, gifts: 0, support: 0, events: 0 };
    const p = JSON.parse(raw) as Partial<Record<SyncSignalChannel, unknown>>;
    return {
      broadcasts: toNonNegInt(p.broadcasts),
      gifts: toNonNegInt(p.gifts),
      support: toNonNegInt(p.support),
      events: toNonNegInt(p.events),
    };
  } catch {
    return { broadcasts: 0, gifts: 0, support: 0, events: 0 };
  }
}

export function getSeenSignalVersion(channel: SyncSignalChannel): number {
  return readSeenVersions()[channel];
}

export function getChannelVersion(
  signals: SyncSignalsState,
  channel: SyncSignalChannel,
): number {
  switch (channel) {
    case "broadcasts":
      return signals.broadcastsVersion;
    case "gifts":
      return signals.giftsVersion;
    case "support":
      return signals.supportVersion;
    case "events":
      return signals.eventsVersion;
  }
}

export function hasSignalAdvanced(
  signals: SyncSignalsState,
  channel: SyncSignalChannel,
): boolean {
  const remote = getChannelVersion(signals, channel);
  if (remote <= 0) return false;
  const seen = getSeenSignalVersion(channel);
  return remote > seen;
}

export function acknowledgeSignalVersion(
  channel: SyncSignalChannel,
  version: number,
): void {
  const clean = toNonNegInt(version);
  if (clean <= 0 || typeof window === "undefined") return;
  try {
    const cur = readSeenVersions();
    if (clean <= cur[channel]) return;
    cur[channel] = clean;
    localStorage.setItem(SEEN_VERSIONS_KEY, JSON.stringify(cur));
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Fetches `app_config/sync_signals` (a single small Firestore doc) at most ONCE per session/cooldown.
 * All heavy client modules (notifications, gifts, support alerts, events) inspect this single result
 * instead of scanning collections or running background timers.
 */
export async function fetchSyncSignals(force = false): Promise<SyncSignalsState> {
  const cached = readCachedRemoteSignals();
  if (!force && typeof window !== "undefined") {
    const sessionHit = sessionStorage.getItem(SESSION_FETCHED_KEY) === "1";
    const freshInLocal = Boolean(cached && Date.now() - cached.at < SIGNAL_MIN_COOLDOWN_MS);
    if (cached && (sessionHit || freshInLocal)) {
      return cached.data;
    }
  }

  if (!db || isFirestoreBlocked("sync_signals")) {
    return cached?.data ?? { ...DEFAULT_SIGNALS };
  }

  if (!force && inFlightFetch) return inFlightFetch;

  let task: Promise<SyncSignalsState> | null = null;
  task = (async (): Promise<SyncSignalsState> => {
    try {
      const bundle = await getPublicAppConfigBundle(force);
      if (bundle?.ok) {
        const d = bundle.syncSignals ?? {};
        const next: SyncSignalsState = {
          broadcastsVersion: toNonNegInt(d.broadcastsVersion),
          giftsVersion: toNonNegInt(d.giftsVersion),
          supportVersion: toNonNegInt(d.supportVersion),
          eventsVersion: toNonNegInt(d.eventsVersion),
          updatedAtMs: toNonNegInt(d.updatedAtMs),
        };
        writeCachedRemoteSignals(next);
        return next;
      }

      const snap = await getDoc(doc(db, "app_config", "sync_signals"));
      const d = snap.exists() ? (snap.data() as Record<string, unknown>) : {};
      const next: SyncSignalsState = {
        broadcastsVersion: toNonNegInt(d.broadcastsVersion),
        giftsVersion: toNonNegInt(d.giftsVersion),
        supportVersion: toNonNegInt(d.supportVersion),
        eventsVersion: toNonNegInt(d.eventsVersion),
        updatedAtMs: toNonNegInt(d.updatedAtMs),
      };
      writeCachedRemoteSignals(next);
      return next;
    } catch (err) {
      recordFirestoreError(err, "sync_signals");
      return cached?.data ?? { ...DEFAULT_SIGNALS };
    } finally {
      if (task && inFlightFetch === task) {
        inFlightFetch = null;
      }
    }
  })();

  if (!force) {
    inFlightFetch = task;
  }
  return task;
}

/**
 * Developer-only write to `app_config/sync_signals` when the developer opts to push a refresh
 * to users (sending a broadcast/gift with "تحديث المستخدمين" enabled, or sending a support reply).
 * Does 0 Firestore reads before writing (uses monotonic Date.now()).
 */
export async function bumpSyncSignal(
  channels: SyncSignalChannel | SyncSignalChannel[],
): Promise<boolean> {
  const fb = auth?.currentUser;
  if (!fb || !fb.emailVerified || !isPrimaryAdminEmail(fb.email)) {
    return false;
  }
  if (!db || isFirestoreBlocked("sync_signals")) {
    return false;
  }
  const list = Array.isArray(channels) ? channels : [channels];
  if (list.length === 0) return false;

  const nowMs = Math.max(Date.now(), (memorySignals?.data.updatedAtMs ?? 0) + 1);
  const patch: Record<string, unknown> = {
    updatedAtMs: nowMs,
    updatedBy: fb.uid,
    updatedAt: serverTimestamp(),
  };

  const prev = readCachedRemoteSignals()?.data ?? { ...DEFAULT_SIGNALS };
  const nextLocal: SyncSignalsState = { ...prev, updatedAtMs: nowMs };

  for (const ch of list) {
    if (ch === "broadcasts") {
      patch.broadcastsVersion = nowMs;
      nextLocal.broadcastsVersion = nowMs;
    } else if (ch === "gifts") {
      patch.giftsVersion = nowMs;
      nextLocal.giftsVersion = nowMs;
    } else if (ch === "support") {
      patch.supportVersion = nowMs;
      nextLocal.supportVersion = nowMs;
    } else if (ch === "events") {
      patch.eventsVersion = nowMs;
      nextLocal.eventsVersion = nowMs;
    }
  }

  try {
    await setDoc(doc(db, "app_config", "sync_signals"), patch, { merge: true });
    writeCachedRemoteSignals(nextLocal);
    void invalidateServerPublicBundleCache();
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(SYNC_SIGNALS_UPDATED_EVENT));
    }
    return true;
  } catch (err) {
    recordFirestoreError(err, "sync_signals");
    return false;
  }
}
