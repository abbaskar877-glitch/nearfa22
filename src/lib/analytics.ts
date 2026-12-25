import { useEffect, useState } from "react";
import {
  collection,
  doc,
  getCountFromServer,
  getDoc,
  query,
  where,
} from "firebase/firestore";
import { AUTH_CHANGE_EVENT } from "./auth";
import {
  auth,
  db,
  isFirestoreQuotaCooldownActive,
  markFirestoreQuotaExceeded,
} from "./firebase";

const ADMIN_EMAILS = new Set(["ak44801991@gmail.com", "ab4141ai@gmail.com"]);

const VISITOR_ID_KEY = "nearfa-visitor-id";
const VISITOR_REG_KEY = "nearfa-visitor-registered";
const DAILY_CHECKIN_KEY = "nearfa-daily-checkin";
const PENDING_USAGE_KEY = "nearfa-pending-usage-sec";
const STATS_CACHE_KEY = "nearfa-analytics-cache-v3";
const LEGACY_STATS_CACHE_KEY = "nearfa-analytics-cache-v2";
const ID_PATTERN = /^[a-zA-Z0-9_-]{10,80}$/;
const STATS_EVENT = "nearfa-analytics-updated";

const BASELINE_DATE = "2026-12-22";
const BASELINE_TOTAL_USERS = 288;
const BASELINE_DAILY_USERS = 0;
const BASELINE_DAILY_USAGE_SECONDS = 0;
const BASELINE_TOTAL_USAGE_SECONDS = 0;

interface ServerStatsResponse {
  dateKey: string;
  totalUsers: number;
  dailyUsers: number;
  totalUsageSeconds: number;
  dailyUsageSeconds: number;
}

function readCachedStatsSnapshot(): ServerStatsResponse | null {
  try {
    localStorage.removeItem(LEGACY_STATS_CACHE_KEY);
    const raw = localStorage.getItem(STATS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ServerStatsResponse>;
    if (!parsed || typeof parsed.dateKey !== "string") return null;
    return {
      dateKey: parsed.dateKey,
      totalUsers: Math.max(BASELINE_TOTAL_USERS, Math.floor(Number(parsed.totalUsers) || 0)),
      dailyUsers: Math.max(0, Math.floor(Number(parsed.dailyUsers) || 0)),
      totalUsageSeconds: Math.max(
        BASELINE_TOTAL_USAGE_SECONDS,
        Math.floor(Number(parsed.totalUsageSeconds) || 0),
      ),
      dailyUsageSeconds: Math.max(0, Math.floor(Number(parsed.dailyUsageSeconds) || 0)),
    };
  } catch {
    return null;
  }
}

let lastStatsSnapshot: ServerStatsResponse | null =
  typeof window !== "undefined" ? readCachedStatsSnapshot() : null;

function persistStatsSnapshot(snapshot: Partial<ServerStatsResponse>): void {
  if (!snapshot || typeof snapshot.dateKey !== "string") return;
  const nextDaily =
    lastStatsSnapshot?.dateKey === snapshot.dateKey
      ? Math.max(
          snapshot.dateKey === BASELINE_DATE ? BASELINE_DAILY_USERS : 0,
          lastStatsSnapshot.dailyUsers,
          Math.floor(Number(snapshot.dailyUsers) || 0),
        )
      : Math.max(
          snapshot.dateKey === BASELINE_DATE ? BASELINE_DAILY_USERS : 0,
          Math.floor(Number(snapshot.dailyUsers) || 0),
        );
  const merged: ServerStatsResponse = {
    dateKey: snapshot.dateKey,
    totalUsers: Math.max(
      BASELINE_TOTAL_USERS,
      lastStatsSnapshot?.totalUsers ?? 0,
      Math.floor(Number(snapshot.totalUsers) || 0),
      nextDaily,
    ),
    dailyUsers: nextDaily,
    totalUsageSeconds: Math.max(
      BASELINE_TOTAL_USAGE_SECONDS,
      lastStatsSnapshot?.totalUsageSeconds ?? 0,
      Math.floor(Number(snapshot.totalUsageSeconds) || 0),
    ),
    dailyUsageSeconds:
      lastStatsSnapshot?.dateKey === snapshot.dateKey
        ? Math.max(
            snapshot.dateKey === BASELINE_DATE ? BASELINE_DAILY_USAGE_SECONDS : 0,
            lastStatsSnapshot.dailyUsageSeconds,
            Math.floor(Number(snapshot.dailyUsageSeconds) || 0),
          )
        : Math.max(
            snapshot.dateKey === BASELINE_DATE ? BASELINE_DAILY_USAGE_SECONDS : 0,
            Math.floor(Number(snapshot.dailyUsageSeconds) || 0),
          ),
  };
  lastStatsSnapshot = merged;
  try {
    localStorage.setItem(STATS_CACHE_KEY, JSON.stringify(merged));
  } catch {
    // ignore storage errors
  }
}

function emitStatsSnapshot(snapshot: Partial<ServerStatsResponse>): void {
  if (typeof window === "undefined") return;
  persistStatsSnapshot(snapshot);
  try {
    window.dispatchEvent(new CustomEvent(STATS_EVENT, { detail: snapshot }));
  } catch {
    // ignore event dispatch errors
  }
}

export function getTodayDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function generateVisitorId(): string {
  const uid = auth.currentUser?.uid;
  if (uid && ID_PATTERN.test(`u_${uid}`)) {
    return `u_${uid}`;
  }
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `v_${crypto.randomUUID().replace(/-/g, "")}`;
  }
  const rand = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
  return `v_${rand.replace(/[^a-zA-Z0-9]/g, "")}`;
}

export function getOrCreateVisitorId(): string {
  try {
    const existing = localStorage.getItem(VISITOR_ID_KEY);
    if (existing && ID_PATTERN.test(existing)) {
      return existing;
    }
    const created = generateVisitorId();
    localStorage.setItem(VISITOR_ID_KEY, created);
    return created;
  } catch {
    return generateVisitorId();
  }
}

let inFlightVisit: Promise<void> | null = null;
let serverVisitSentForMarker = "";

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 3500,
): Promise<Response> {
  const controller = new AbortController();
  const timer = typeof window !== "undefined" ? window.setTimeout(() => controller.abort(), timeoutMs) : 0;
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    if (timer) window.clearTimeout(timer);
  }
}

async function sendVisitToServer(
  visitorId: string,
  dateKey: string,
  alreadyRegisteredLocally: boolean,
  alreadyCheckedInTodayLocally: boolean,
): Promise<boolean> {
  try {
    const res = await fetchWithTimeout("/api/analytics/visit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        visitorId,
        dateKey,
        alreadyRegisteredLocally,
        alreadyCheckedInTodayLocally,
      }),
    });
    const ct = res.headers.get("content-type") || "";
    if (!res.ok || !ct.includes("application/json")) return false;
    const data = (await res.json()) as Partial<ServerStatsResponse>;
    emitStatsSnapshot(data);
    return true;
  } catch {
    return false;
  }
}

export async function recordUserVisit(): Promise<void> {
  if (inFlightVisit) return inFlightVisit;

  inFlightVisit = (async () => {
    const visitorId = getOrCreateVisitorId();
    const dateKey = getTodayDateKey();
    const dailyMarker = `${dateKey}:${visitorId}`;

    let alreadyRegisteredLocally = false;
    let alreadyCheckedInTodayLocally = false;
    try {
      alreadyRegisteredLocally = localStorage.getItem(VISITOR_REG_KEY) === visitorId;
      alreadyCheckedInTodayLocally = localStorage.getItem(DAILY_CHECKIN_KEY) === dailyMarker;
    } catch {
      // ignore
    }

    if (serverVisitSentForMarker === dailyMarker) {
      return;
    }

    const serverOk = await sendVisitToServer(
      visitorId,
      dateKey,
      alreadyRegisteredLocally,
      alreadyCheckedInTodayLocally,
    );

    if (serverOk) {
      serverVisitSentForMarker = dailyMarker;
      try {
        localStorage.setItem(VISITOR_REG_KEY, visitorId);
        localStorage.setItem(DAILY_CHECKIN_KEY, dailyMarker);
      } catch {
        // ignore storage errors
      }
    }
  })().finally(() => {
    inFlightVisit = null;
  });

  return inFlightVisit;
}

function readPendingUsageSeconds(): number {
  try {
    const raw = Number(localStorage.getItem(PENDING_USAGE_KEY) || "0");
    if (!Number.isFinite(raw) || raw < 0) return 0;
    return Math.min(3600, Math.floor(raw));
  } catch {
    return 0;
  }
}

function writePendingUsageSeconds(sec: number): void {
  try {
    const clamped = Math.max(0, Math.min(3600, Math.floor(sec)));
    if (clamped === 0) {
      localStorage.removeItem(PENDING_USAGE_KEY);
    } else {
      localStorage.setItem(PENDING_USAGE_KEY, String(clamped));
    }
  } catch {
    // ignore storage errors
  }
}

let pendingSecondsMem = typeof window !== "undefined" ? readPendingUsageSeconds() : 0;
let inFlightUsageFlush: Promise<void> | null = null;
let harvestHook: (() => void) | null = null;

function addPendingSeconds(wholeSeconds: number): number {
  if (wholeSeconds <= 0) return pendingSecondsMem;
  pendingSecondsMem = Math.min(
    3600,
    Math.max(pendingSecondsMem, readPendingUsageSeconds()) + Math.floor(wholeSeconds),
  );
  writePendingUsageSeconds(pendingSecondsMem);
  return pendingSecondsMem;
}

export async function flushUsageTime(minThresholdSec = 1): Promise<void> {
  if (inFlightUsageFlush) return inFlightUsageFlush;

  try {
    harvestHook?.();
  } catch {
    // ignore
  }

  const currentPending = Math.max(pendingSecondsMem, readPendingUsageSeconds());
  if (currentPending < minThresholdSec) return;

  const delta = Math.min(600, Math.floor(currentPending));
  if (delta < 1) return;

  const visitorId = getOrCreateVisitorId();
  const dateKey = getTodayDateKey();

  // Optimistically reserve this chunk so parallel callers don't double-count
  pendingSecondsMem = Math.max(0, currentPending - delta);
  writePendingUsageSeconds(pendingSecondsMem);

  inFlightUsageFlush = (async () => {
    let serverSaved = false;
    try {
      const res = await fetchWithTimeout("/api/analytics/usage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        body: JSON.stringify({ visitorId, dateKey, deltaSeconds: delta }),
      });
      const ct = res.headers.get("content-type") || "";
      if (res.ok && ct.includes("application/json")) {
        serverSaved = true;
        const data = (await res.json()) as Partial<ServerStatsResponse>;
        emitStatsSnapshot(data);
      }
    } catch {
      // ignore and restore chunk below
    }

    if (!serverSaved) {
      pendingSecondsMem = Math.min(3600, pendingSecondsMem + delta);
      writePendingUsageSeconds(pendingSecondsMem);
    }
  })().finally(() => {
    inFlightUsageFlush = null;
  });

  return inFlightUsageFlush;
}

export function startUsageTimeTracking(): () => void {
  if (typeof window === "undefined") return () => {};

  let lastTickMs = document.visibilityState === "visible" ? Date.now() : 0;
  let subSecondMs = 0;

  const harvestElapsed = () => {
    if (document.visibilityState !== "visible") {
      lastTickMs = 0;
      return;
    }
    const now = Date.now();
    if (lastTickMs === 0) {
      lastTickMs = now;
      return;
    }
    const elapsedMs = Math.min(60_000, Math.max(0, now - lastTickMs));
    lastTickMs = now;
    subSecondMs += elapsedMs;
    if (subSecondMs >= 1000) {
      const wholeSec = Math.floor(subSecondMs / 1000);
      subSecondMs -= wholeSec * 1000;
      addPendingSeconds(wholeSec);
    }
  };

  harvestHook = harvestElapsed;

  if (Math.max(pendingSecondsMem, readPendingUsageSeconds()) >= 3) {
    void flushUsageTime(3).catch(() => {});
  }

  const interval = setInterval(() => {
    harvestElapsed();
    if (pendingSecondsMem >= 60) {
      void flushUsageTime(60).catch(() => {});
    }
  }, 10_000);

  const onVisibility = () => {
    if (document.visibilityState === "visible") {
      lastTickMs = Date.now();
    } else {
      harvestElapsed();
      void flushUsageTime(1).catch(() => {});
    }
  };

  const onPageHide = () => {
    harvestElapsed();
    void flushUsageTime(1).catch(() => {});
  };

  const onOnline = () => {
    void flushUsageTime(1).catch(() => {});
  };

  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("pagehide", onPageHide);
  window.addEventListener("online", onOnline);

  return () => {
    clearInterval(interval);
    harvestElapsed();
    if (harvestHook === harvestElapsed) {
      harvestHook = null;
    }
    void flushUsageTime(1).catch(() => {});
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("pagehide", onPageHide);
    window.removeEventListener("online", onOnline);
  };
}

export interface AppUserStats {
  dailyUsers: number | null;
  totalUsers: number | null;
  registeredUsersCount: number | null;
  dailyUsageSeconds: number | null;
  totalUsageSeconds: number | null;
  loading: boolean;
  error: boolean;
}

let cachedAdminFsStats: {
  at: number;
  dateKey: string;
  registeredUsersCount: number | null;
  totalUsers: number;
  dailyUsers: number;
  totalUsageSeconds: number;
  dailyUsageSeconds: number;
} | null = null;

function isVerifiedDeveloperUser(): boolean {
  const fb = auth?.currentUser;
  if (!fb || !fb.emailVerified || !fb.email) return false;
  return ADMIN_EMAILS.has(fb.email.trim().toLowerCase());
}

export function useAppUserStats(): AppUserStats {
  const [dateKey, setDateKey] = useState<string>(() => getTodayDateKey());
  const [dailyUsers, setDailyUsers] = useState<number>(() =>
    lastStatsSnapshot?.dateKey === dateKey
      ? dateKey === BASELINE_DATE
        ? Math.max(BASELINE_DAILY_USERS, lastStatsSnapshot.dailyUsers)
        : lastStatsSnapshot.dailyUsers
      : dateKey === BASELINE_DATE
        ? BASELINE_DAILY_USERS
        : 0,
  );
  const [totalUsers, setTotalUsers] = useState<number>(() =>
    lastStatsSnapshot?.totalUsers
      ? Math.max(BASELINE_TOTAL_USERS, lastStatsSnapshot.totalUsers)
      : BASELINE_TOTAL_USERS,
  );
  const [registeredUsersCount, setRegisteredUsersCount] = useState<number | null>(() =>
    cachedAdminFsStats?.registeredUsersCount ?? null,
  );
  const [dailyUsageSeconds, setDailyUsageSeconds] = useState<number>(() =>
    lastStatsSnapshot?.dateKey === dateKey
      ? dateKey === BASELINE_DATE
        ? Math.max(BASELINE_DAILY_USAGE_SECONDS, lastStatsSnapshot.dailyUsageSeconds)
        : lastStatsSnapshot.dailyUsageSeconds
      : dateKey === BASELINE_DATE
        ? BASELINE_DAILY_USAGE_SECONDS
        : 0,
  );
  const [totalUsageSeconds, setTotalUsageSeconds] = useState<number>(() =>
    lastStatsSnapshot?.totalUsageSeconds
      ? Math.max(BASELINE_TOTAL_USAGE_SECONDS, lastStatsSnapshot.totalUsageSeconds)
      : BASELINE_TOTAL_USAGE_SECONDS,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let mounted = true;

    const safetyTimer = window.setTimeout(() => {
      if (mounted) setLoading(false);
    }, 4000);

    const applySnapshot = (data: Partial<ServerStatsResponse>) => {
      if (!mounted || !data) return;
      if (data.dateKey && data.dateKey !== dateKey) return;
      const incomingDaily =
        typeof data.dailyUsers === "number" && Number.isFinite(data.dailyUsers) && data.dailyUsers >= 0
          ? Math.floor(data.dailyUsers)
          : 0;
      const incomingTotal =
        typeof data.totalUsers === "number" && Number.isFinite(data.totalUsers) && data.totalUsers >= 0
          ? Math.floor(data.totalUsers)
          : 0;
      if (incomingDaily > 0) {
        setDailyUsers((prev) => Math.max(prev, incomingDaily));
      }
      if (incomingTotal > 0 || incomingDaily > 0) {
        setTotalUsers((prev) => Math.max(prev, incomingTotal, incomingDaily));
      }
      if (
        typeof data.totalUsageSeconds === "number" &&
        Number.isFinite(data.totalUsageSeconds) &&
        data.totalUsageSeconds >= 0
      ) {
        setTotalUsageSeconds((prev) => Math.max(prev, Math.floor(data.totalUsageSeconds!)));
      }
      if (
        typeof data.dailyUsageSeconds === "number" &&
        Number.isFinite(data.dailyUsageSeconds) &&
        data.dailyUsageSeconds >= 0
      ) {
        setDailyUsageSeconds((prev) => Math.max(prev, Math.floor(data.dailyUsageSeconds!)));
      }
      setError((prev) => (prev ? false : prev));
    };

    const fetchFirestoreAdminAndPublicStats = async (force = false) => {
      if (!db || isFirestoreQuotaCooldownActive()) return;

      const isAdminNow = isVerifiedDeveloperUser();
      if (
        !force &&
        isAdminNow &&
        cachedAdminFsStats &&
        cachedAdminFsStats.dateKey === dateKey &&
        Date.now() - cachedAdminFsStats.at < 10 * 60_000
      ) {
        if (mounted && cachedAdminFsStats.registeredUsersCount !== null) {
          setRegisteredUsersCount(cachedAdminFsStats.registeredUsersCount);
        }
        applySnapshot({
          dateKey,
          totalUsers: cachedAdminFsStats.totalUsers,
          dailyUsers: cachedAdminFsStats.dailyUsers,
          totalUsageSeconds: cachedAdminFsStats.totalUsageSeconds,
          dailyUsageSeconds: cachedAdminFsStats.dailyUsageSeconds,
        });
        return;
      }

      try {
        const publicTodayCountPromise = getCountFromServer(
          query(collection(db, "leaderboard_days", dateKey, "entries"), where("isPublic", "==", true)),
        ).catch((err) => {
          markFirestoreQuotaExceeded(err);
          return null;
        });

        if (!isAdminNow) {
          const lbSnap = await Promise.race([
            publicTodayCountPromise,
            new Promise<null>((resolve) => setTimeout(() => resolve(null), 3500)),
          ]);
          const lbCount = lbSnap ? lbSnap.data().count : 0;
          if (lbCount > 0) {
            const snap: Partial<ServerStatsResponse> = {
              dateKey,
              dailyUsers: lbCount,
            };
            persistStatsSnapshot(snap);
            applySnapshot(snap);
          }
          return;
        }

        const [
          usersCountRes,
          presenceCountRes,
          lbCountRes,
          globalAnRes,
          dailyAnRes,
          globalUsageRes,
          dailyUsageRes,
        ] = await Promise.race([
          Promise.allSettled([
            getCountFromServer(collection(db, "users")),
            getCountFromServer(collection(db, "live_presence")),
            publicTodayCountPromise,
            getDoc(doc(db, "analytics", "global")),
            getDoc(doc(db, "analytics_daily", dateKey)),
            getDoc(doc(db, "analytics_usage", "global")),
            getDoc(doc(db, "analytics_usage_daily", dateKey)),
          ]),
          new Promise<never[]>((resolve) => setTimeout(() => resolve([]), 4000)),
        ]);

        for (const r of [
          usersCountRes,
          presenceCountRes,
          lbCountRes,
          globalAnRes,
          dailyAnRes,
          globalUsageRes,
          dailyUsageRes,
        ]) {
          if (r && r.status === "rejected") {
            markFirestoreQuotaExceeded(r.reason);
          }
        }

        const regCount =
          usersCountRes && usersCountRes.status === "fulfilled" && usersCountRes.value
            ? usersCountRes.value.data().count
            : null;
        const presenceCount =
          presenceCountRes && presenceCountRes.status === "fulfilled" && presenceCountRes.value
            ? presenceCountRes.value.data().count
            : 0;
        const lbCount =
          lbCountRes && lbCountRes.status === "fulfilled" && lbCountRes.value
            ? lbCountRes.value.data().count
            : 0;
        const globalTotalUsers =
          globalAnRes && globalAnRes.status === "fulfilled" && globalAnRes.value?.exists()
            ? Math.floor(Number(globalAnRes.value.data()?.totalUsers) || 0)
            : 0;
        const dailyAnUsers =
          dailyAnRes && dailyAnRes.status === "fulfilled" && dailyAnRes.value?.exists()
            ? Math.floor(Number(dailyAnRes.value.data()?.dailyUsers) || 0)
            : 0;
        const globalUsageSec =
          globalUsageRes && globalUsageRes.status === "fulfilled" && globalUsageRes.value?.exists()
            ? Math.floor(Number(globalUsageRes.value.data()?.totalUsageSeconds) || 0)
            : 0;
        const dailyUsageSec =
          dailyUsageRes && dailyUsageRes.status === "fulfilled" && dailyUsageRes.value?.exists()
            ? Math.floor(Number(dailyUsageRes.value.data()?.dailyUsageSeconds) || 0)
            : 0;

        const mergedDaily = Math.max(dailyAnUsers, lbCount, presenceCount);
        // Keep totalUsers synced to the rebased server counter (288+) rather than legacy inflated Firestore analytics/global.
        const mergedTotal = Math.max(
          BASELINE_TOTAL_USERS,
          lastStatsSnapshot?.totalUsers ?? 0,
          mergedDaily,
        );
        void globalTotalUsers;

        cachedAdminFsStats = {
          at: Date.now(),
          dateKey,
          registeredUsersCount: regCount,
          totalUsers: mergedTotal,
          dailyUsers: mergedDaily,
          totalUsageSeconds: globalUsageSec,
          dailyUsageSeconds: dailyUsageSec,
        };

        if (mounted && regCount !== null) {
          setRegisteredUsersCount(regCount);
        }

        const mergedSnap: Partial<ServerStatsResponse> = {
          dateKey,
          totalUsers: mergedTotal,
          dailyUsers: mergedDaily,
          totalUsageSeconds: globalUsageSec,
          dailyUsageSeconds: dailyUsageSec,
        };
        persistStatsSnapshot(mergedSnap);
        applySnapshot(mergedSnap);
      } catch {
        // ignore transient Firestore read glitches
      }
    };

    const fetchServerStats = async () => {
      const currentKey = getTodayDateKey();
      if (currentKey !== dateKey) {
        setDailyUsers(currentKey === BASELINE_DATE ? BASELINE_DAILY_USERS : 0);
        setDailyUsageSeconds(currentKey === BASELINE_DATE ? BASELINE_DAILY_USAGE_SECONDS : 0);
        setDateKey(currentKey);
        return;
      }

      await Promise.allSettled([
        (async () => {
          try {
            const res = await fetchWithTimeout(
              `/api/analytics/stats?date=${encodeURIComponent(dateKey)}`,
              { cache: "no-store" },
              3500,
            );
            const ct = res.headers.get("content-type") || "";
            if (res.ok && ct.includes("application/json")) {
              const data = (await res.json()) as ServerStatsResponse;
              persistStatsSnapshot(data);
              applySnapshot(data);
            }
          } catch {
            // ignore transient network glitches
          }
        })(),
        fetchFirestoreAdminAndPublicStats(false),
      ]);
    };

    const onStatsEvent = (event: Event) => {
      const detail = (event as CustomEvent<Partial<ServerStatsResponse>>).detail;
      if (detail) applySnapshot(detail);
    };

    const onAuthChanged = () => {
      void fetchFirestoreAdminAndPublicStats(true);
    };

    const onFocusOrVisible = () => {
      if (document.visibilityState === "visible") {
        void fetchServerStats();
      }
    };

    window.addEventListener(STATS_EVENT, onStatsEvent);
    window.addEventListener(AUTH_CHANGE_EVENT, onAuthChanged);
    window.addEventListener("focus", onFocusOrVisible);
    document.addEventListener("visibilitychange", onFocusOrVisible);

    void (async () => {
      await Promise.allSettled([recordUserVisit(), fetchServerStats()]);
      if (mounted) {
        window.clearTimeout(safetyTimer);
        setLoading(false);
      }
    })();

    const pollInterval = setInterval(() => {
      if (document.visibilityState === "visible") {
        void fetchServerStats();
      }
    }, 60_000);

    return () => {
      mounted = false;
      window.clearTimeout(safetyTimer);
      window.removeEventListener(STATS_EVENT, onStatsEvent);
      window.removeEventListener(AUTH_CHANGE_EVENT, onAuthChanged);
      window.removeEventListener("focus", onFocusOrVisible);
      document.removeEventListener("visibilitychange", onFocusOrVisible);
      clearInterval(pollInterval);
    };
  }, [dateKey]);

  return {
    dailyUsers,
    totalUsers: Math.max(BASELINE_TOTAL_USERS, totalUsers, dailyUsers),
    registeredUsersCount,
    dailyUsageSeconds,
    totalUsageSeconds,
    loading,
    error,
  };
}
