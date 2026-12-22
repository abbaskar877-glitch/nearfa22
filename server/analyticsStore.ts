import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getApps, initializeApp } from "firebase/app";
import {
  doc,
  getDoc,
  getFirestore,
  initializeFirestore,
  runTransaction,
  serverTimestamp,
  setLogLevel,
  type Firestore,
} from "firebase/firestore";

import { getServerPermanentFirebaseConfig } from "./permanentFirebaseConfig.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "../data");
const STATE_FILE = path.join(DATA_DIR, "analytics-state.json");

const BASELINE_DATE = "2026-11-27";
const BASELINE_TOTAL_USERS = 4279;
const BASELINE_DAILY_USERS = 132;
const BASELINE_DAILY_USAGE_SECONDS = 32580; // 9 hours 3 minutes
const BASELINE_TOTAL_USAGE_SECONDS = 1584180; // 440 hours 3 minutes

const ID_PATTERN = /^[a-zA-Z0-9_-]{10,80}$/;
const DATE_PATTERN = /^20[0-9]{2}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$/;

const FIRESTORE_READ_INTERVAL_MS = 30 * 60 * 1000;
const FIRESTORE_WRITE_INTERVAL_MS = 30 * 60 * 1000;
const FIRESTORE_QUOTA_COOLDOWN_MS = 60 * 60 * 1000;

interface DailyBucket {
  users: number;
  usageSeconds: number;
  visitors: string[];
}

interface PendingFirestoreDeltas {
  newUsers: number;
  totalUsageSeconds: number;
  dailyUsers: Record<string, number>;
  dailyUsageSeconds: Record<string, number>;
}

interface PersistedAnalyticsState {
  totalUsers: number;
  totalUsageSeconds: number;
  knownVisitors: string[];
  daily: Record<string, DailyBucket>;
  pendingFirestoreDeltas?: PendingFirestoreDeltas;
}

export interface AnalyticsStatsSnapshot {
  dateKey: string;
  totalUsers: number;
  dailyUsers: number;
  totalUsageSeconds: number;
  dailyUsageSeconds: number;
}

export function getTodayDateKeyServer(): string {
  return new Date().toISOString().slice(0, 10);
}

function emptyPendingDeltas(): PendingFirestoreDeltas {
  return {
    newUsers: 0,
    totalUsageSeconds: 0,
    dailyUsers: {},
    dailyUsageSeconds: {},
  };
}

function sanitizePendingDeltas(raw: unknown): PendingFirestoreDeltas {
  const clean = emptyPendingDeltas();
  if (!raw || typeof raw !== "object") return clean;
  const r = raw as Partial<PendingFirestoreDeltas>;
  clean.newUsers = Math.max(0, Math.floor(Number(r.newUsers) || 0));
  clean.totalUsageSeconds = Math.max(0, Math.floor(Number(r.totalUsageSeconds) || 0));
  if (r.dailyUsers && typeof r.dailyUsers === "object") {
    for (const [k, v] of Object.entries(r.dailyUsers)) {
      const n = Math.floor(Number(v) || 0);
      if (DATE_PATTERN.test(k) && n > 0) clean.dailyUsers[k] = n;
    }
  }
  if (r.dailyUsageSeconds && typeof r.dailyUsageSeconds === "object") {
    for (const [k, v] of Object.entries(r.dailyUsageSeconds)) {
      const n = Math.floor(Number(v) || 0);
      if (DATE_PATTERN.test(k) && n > 0) clean.dailyUsageSeconds[k] = n;
    }
  }
  return clean;
}

function defaultState(): PersistedAnalyticsState {
  return {
    totalUsers: BASELINE_TOTAL_USERS,
    totalUsageSeconds: BASELINE_TOTAL_USAGE_SECONDS,
    knownVisitors: [],
    daily: {
      [BASELINE_DATE]: {
        users: BASELINE_DAILY_USERS,
        usageSeconds: BASELINE_DAILY_USAGE_SECONDS,
        visitors: [],
      },
    },
    pendingFirestoreDeltas: emptyPendingDeltas(),
  };
}

function loadInitialState(): { state: PersistedAnalyticsState; needsInitialPersist: boolean } {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const raw = JSON.parse(fs.readFileSync(STATE_FILE, "utf8")) as Partial<PersistedAnalyticsState>;
      const daily: Record<string, DailyBucket> = {};
      if (raw.daily && typeof raw.daily === "object") {
        for (const [k, v] of Object.entries(raw.daily)) {
          if (DATE_PATTERN.test(k) && v && typeof v === "object") {
            daily[k] = {
              users: Math.max(0, Math.floor(Number(v.users) || 0)),
              usageSeconds: Math.max(0, Math.floor(Number(v.usageSeconds) || 0)),
              visitors: Array.isArray(v.visitors)
                ? v.visitors.filter((id): id is string => typeof id === "string" && ID_PATTERN.test(id)).slice(-20000)
                : [],
            };
          }
        }
      }
      let needsInitialPersist = false;
      if (!daily[BASELINE_DATE]) {
        daily[BASELINE_DATE] = {
          users: BASELINE_DAILY_USERS,
          usageSeconds: BASELINE_DAILY_USAGE_SECONDS,
          visitors: [],
        };
        needsInitialPersist = true;
      } else {
        if (daily[BASELINE_DATE].users < BASELINE_DAILY_USERS) {
          daily[BASELINE_DATE].users = BASELINE_DAILY_USERS;
          needsInitialPersist = true;
        }
        if (daily[BASELINE_DATE].usageSeconds < BASELINE_DAILY_USAGE_SECONDS) {
          daily[BASELINE_DATE].usageSeconds = BASELINE_DAILY_USAGE_SECONDS;
          needsInitialPersist = true;
        }
      }
      const totalUsers = Math.max(BASELINE_TOTAL_USERS, Math.floor(Number(raw.totalUsers) || 0));
      const totalUsageSeconds = Math.max(
        BASELINE_TOTAL_USAGE_SECONDS,
        Math.floor(Number(raw.totalUsageSeconds) || 0),
      );
      if (totalUsers !== Number(raw.totalUsers) || totalUsageSeconds !== Number(raw.totalUsageSeconds)) {
        needsInitialPersist = true;
      }
      return {
        state: {
          totalUsers,
          totalUsageSeconds,
          knownVisitors: Array.isArray(raw.knownVisitors)
            ? raw.knownVisitors.filter((id): id is string => typeof id === "string" && ID_PATTERN.test(id)).slice(-50000)
            : [],
          daily,
          pendingFirestoreDeltas: sanitizePendingDeltas(raw.pendingFirestoreDeltas),
        },
        needsInitialPersist,
      };
    }
  } catch {
    // ignore corrupt cache file and recreate from defaults
  }
  return { state: defaultState(), needsInitialPersist: true };
}

const initial = loadInitialState();
const state: PersistedAnalyticsState = initial.state;
const pending: PendingFirestoreDeltas = state.pendingFirestoreDeltas ?? emptyPendingDeltas();
state.pendingFirestoreDeltas = pending;

const knownVisitorSet = new Set<string>(state.knownVisitors);
const dailyVisitorSets = new Map<string, Set<string>>();

for (const [k, bucket] of Object.entries(state.daily)) {
  dailyVisitorSets.set(k, new Set(bucket.visitors));
}

let flushTimer: ReturnType<typeof setTimeout> | null = null;

function persistStateNowSync(): void {
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const sortedKeys = Object.keys(state.daily).sort();
    while (sortedKeys.length > 14) {
      const oldest = sortedKeys.shift();
      if (oldest) {
        delete state.daily[oldest];
        dailyVisitorSets.delete(oldest);
      }
    }
    state.knownVisitors = Array.from(knownVisitorSet).slice(-50000);
    for (const [k, set] of dailyVisitorSets.entries()) {
      if (state.daily[k]) {
        state.daily[k].visitors = Array.from(set).slice(-20000);
      }
    }
    state.pendingFirestoreDeltas = pending;
    fs.writeFileSync(STATE_FILE, JSON.stringify(state), "utf8");
  } catch {
    // ignore ephemeral FS errors
  }
}

function schedulePersist(): void {
  if (flushTimer) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    persistStateNowSync();
  }, 300);
}

if (initial.needsInitialPersist) {
  persistStateNowSync();
}

function getBaselineDailyUsers(dateKey: string): number {
  return dateKey === BASELINE_DATE ? BASELINE_DAILY_USERS : 0;
}

function getBaselineDailyUsageSeconds(dateKey: string): number {
  return dateKey === BASELINE_DATE ? BASELINE_DAILY_USAGE_SECONDS : 0;
}

function ensureDailyBucket(dateKey: string): DailyBucket {
  const safeKey = DATE_PATTERN.test(dateKey) ? dateKey : getTodayDateKeyServer();
  if (!state.daily[safeKey]) {
    state.daily[safeKey] = {
      users: getBaselineDailyUsers(safeKey),
      usageSeconds: getBaselineDailyUsageSeconds(safeKey),
      visitors: [],
    };
  }
  if (!dailyVisitorSets.has(safeKey)) {
    dailyVisitorSets.set(safeKey, new Set(state.daily[safeKey].visitors));
  }
  return state.daily[safeKey];
}

// ---------- Low-quota Server-side Firestore Sync ----------

let serverDb: Firestore | null = null;
let firestoreCooldownUntil = 0;
let firestorePermissionBlocked = false;
let lastFirestoreReadAt = 0;
let inFlightFirestoreRead: Promise<void> | null = null;
let inFlightFirestoreWrite: Promise<void> | null = null;

function getServerFirestore(): Firestore | null {
  if (serverDb) return serverDb;
  try {
    const cfg = getServerPermanentFirebaseConfig();
    if (!cfg?.projectId || !cfg?.apiKey) return null;
    setLogLevel("silent");
    const existing = getApps().find((a) => a.name === "nearfa-analytics-server");
    const app = existing ?? initializeApp(cfg, "nearfa-analytics-server");
    try {
      serverDb = cfg.firestoreDatabaseId
        ? initializeFirestore(
            app,
            { experimentalAutoDetectLongPolling: true },
            cfg.firestoreDatabaseId,
          )
        : initializeFirestore(app, { experimentalAutoDetectLongPolling: true });
    } catch {
      serverDb = cfg.firestoreDatabaseId
        ? getFirestore(app, cfg.firestoreDatabaseId)
        : getFirestore(app);
    }
    return serverDb;
  } catch {
    return null;
  }
}

function isQuotaExceededError(error: unknown): boolean {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code?: unknown }).code)
      : "";
  const msg = error instanceof Error ? error.message : String(error ?? "");
  return (
    code === "resource-exhausted" ||
    msg.includes("Quota limit exceeded") ||
    msg.includes("Quota exceeded") ||
    msg.includes("resource-exhausted")
  );
}

function isPermissionDeniedError(error: unknown): boolean {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code?: unknown }).code)
      : "";
  const msg = error instanceof Error ? error.message : String(error ?? "");
  return (
    code === "permission-denied" ||
    msg.includes("PERMISSION_DENIED") ||
    msg.includes("Missing or insufficient permissions")
  );
}

function hasPendingDeltas(): boolean {
  if (pending.newUsers > 0 || pending.totalUsageSeconds > 0) return true;
  for (const val of Object.values(pending.dailyUsers)) {
    if (val > 0) return true;
  }
  for (const val of Object.values(pending.dailyUsageSeconds)) {
    if (val > 0) return true;
  }
  return false;
}

export function triggerFirestoreReadSyncIfDue(dateKey = getTodayDateKeyServer()): void {
  const now = Date.now();
  if (firestorePermissionBlocked) return;
  if (now < firestoreCooldownUntil) return;
  if (now - lastFirestoreReadAt < FIRESTORE_READ_INTERVAL_MS) return;
  if (inFlightFirestoreRead) return;

  const db = getServerFirestore();
  if (!db) return;

  const safeKey = DATE_PATTERN.test(dateKey) ? dateKey : getTodayDateKeyServer();
  lastFirestoreReadAt = now;

  inFlightFirestoreRead = (async () => {
    try {
      const [globalSnap, dailySnap, usageGlobalSnap, usageDailySnap] = await Promise.all([
        getDoc(doc(db, "analytics", "global")),
        getDoc(doc(db, "analytics_daily", safeKey)),
        getDoc(doc(db, "analytics_usage", "global")),
        getDoc(doc(db, "analytics_usage_daily", safeKey)),
      ]);

      const fsTotalUsers = globalSnap.exists() ? Math.floor(Number(globalSnap.data()?.totalUsers) || 0) : 0;
      const fsDailyUsers = dailySnap.exists() ? Math.floor(Number(dailySnap.data()?.count) || 0) : 0;
      const fsTotalSec = usageGlobalSnap.exists()
        ? Math.floor(Number(usageGlobalSnap.data()?.totalSeconds) || 0)
        : 0;
      const fsDailySec = usageDailySnap.exists()
        ? Math.floor(Number(usageDailySnap.data()?.totalSeconds) || 0)
        : 0;

      const bucket = ensureDailyBucket(safeKey);
      let changed = false;

      if (fsTotalUsers > state.totalUsers) {
        state.totalUsers = fsTotalUsers;
        changed = true;
      }
      if (fsDailyUsers > bucket.users) {
        bucket.users = fsDailyUsers;
        changed = true;
      }
      if (fsTotalSec > state.totalUsageSeconds) {
        state.totalUsageSeconds = fsTotalSec;
        changed = true;
      }
      if (fsDailySec > bucket.usageSeconds) {
        bucket.usageSeconds = fsDailySec;
        changed = true;
      }

      if (changed) {
        schedulePersist();
      }
    } catch (error) {
      if (isPermissionDeniedError(error)) {
        firestorePermissionBlocked = true;
      } else if (isQuotaExceededError(error)) {
        firestoreCooldownUntil = Date.now() + FIRESTORE_QUOTA_COOLDOWN_MS;
      }
    } finally {
      inFlightFirestoreRead = null;
    }
  })();
}

export async function flushPendingAnalyticsToFirestore(): Promise<void> {
  if (firestorePermissionBlocked) return;
  if (inFlightFirestoreWrite) return inFlightFirestoreWrite;
  if (Date.now() < firestoreCooldownUntil) return;
  if (!hasPendingDeltas()) return;

  const db = getServerFirestore();
  if (!db) return;

  // Snapshot and clear pending deltas optimistically
  const snapDeltas: PendingFirestoreDeltas = {
    newUsers: pending.newUsers,
    totalUsageSeconds: pending.totalUsageSeconds,
    dailyUsers: { ...pending.dailyUsers },
    dailyUsageSeconds: { ...pending.dailyUsageSeconds },
  };
  pending.newUsers = 0;
  pending.totalUsageSeconds = 0;
  pending.dailyUsers = {};
  pending.dailyUsageSeconds = {};
  schedulePersist();

  inFlightFirestoreWrite = (async () => {
    try {
      const dateKeys = Array.from(
        new Set([
          ...Object.keys(snapDeltas.dailyUsers),
          ...Object.keys(snapDeltas.dailyUsageSeconds),
        ]),
      ).filter((k) => (snapDeltas.dailyUsers[k] || 0) > 0 || (snapDeltas.dailyUsageSeconds[k] || 0) > 0);

      await runTransaction(db, async (tx) => {
        const globalRef = doc(db, "analytics", "global");
        const usageGlobalRef = doc(db, "analytics_usage", "global");

        const [globalSnap, usageGlobalSnap] = await Promise.all([
          snapDeltas.newUsers > 0 ? tx.get(globalRef) : Promise.resolve(null),
          snapDeltas.totalUsageSeconds > 0 ? tx.get(usageGlobalRef) : Promise.resolve(null),
        ]);

        const dailyUserSnaps = await Promise.all(
          dateKeys
            .filter((k) => (snapDeltas.dailyUsers[k] || 0) > 0)
            .map(async (k) => ({
              dateKey: k,
              ref: doc(db, "analytics_daily", k),
              snap: await tx.get(doc(db, "analytics_daily", k)),
            })),
        );

        const dailyUsageSnaps = await Promise.all(
          dateKeys
            .filter((k) => (snapDeltas.dailyUsageSeconds[k] || 0) > 0)
            .map(async (k) => ({
              dateKey: k,
              ref: doc(db, "analytics_usage_daily", k),
              snap: await tx.get(doc(db, "analytics_usage_daily", k)),
            })),
        );

        if (globalSnap && snapDeltas.newUsers > 0) {
          const fsVal = globalSnap.exists() ? Math.floor(Number(globalSnap.data()?.totalUsers) || 0) : 0;
          const nextVal = Math.max(fsVal, BASELINE_TOTAL_USERS) + snapDeltas.newUsers;
          if (nextVal > state.totalUsers) state.totalUsers = nextVal;
          tx.set(
            globalRef,
            {
              totalUsers: nextVal,
              updatedAt: serverTimestamp(),
            },
            { merge: true },
          );
        }

        if (usageGlobalSnap && snapDeltas.totalUsageSeconds > 0) {
          const fsVal = usageGlobalSnap.exists()
            ? Math.floor(Number(usageGlobalSnap.data()?.totalSeconds) || 0)
            : 0;
          const nextVal = Math.max(fsVal, BASELINE_TOTAL_USAGE_SECONDS) + snapDeltas.totalUsageSeconds;
          if (nextVal > state.totalUsageSeconds) state.totalUsageSeconds = nextVal;
          tx.set(
            usageGlobalRef,
            {
              totalSeconds: nextVal,
              updatedAt: serverTimestamp(),
            },
            { merge: true },
          );
        }

        for (const item of dailyUserSnaps) {
          const delta = snapDeltas.dailyUsers[item.dateKey] || 0;
          if (delta <= 0) continue;
          const fsVal = item.snap.exists() ? Math.floor(Number(item.snap.data()?.count) || 0) : 0;
          const nextVal = Math.max(fsVal, getBaselineDailyUsers(item.dateKey)) + delta;
          const bucket = ensureDailyBucket(item.dateKey);
          if (nextVal > bucket.users) bucket.users = nextVal;
          tx.set(
            item.ref,
            {
              dateKey: item.dateKey,
              count: nextVal,
              updatedAt: serverTimestamp(),
            },
            { merge: true },
          );
        }

        for (const item of dailyUsageSnaps) {
          const delta = snapDeltas.dailyUsageSeconds[item.dateKey] || 0;
          if (delta <= 0) continue;
          const fsVal = item.snap.exists() ? Math.floor(Number(item.snap.data()?.totalSeconds) || 0) : 0;
          const nextVal = Math.max(fsVal, getBaselineDailyUsageSeconds(item.dateKey)) + delta;
          const bucket = ensureDailyBucket(item.dateKey);
          if (nextVal > bucket.usageSeconds) bucket.usageSeconds = nextVal;
          tx.set(
            item.ref,
            {
              dateKey: item.dateKey,
              totalSeconds: nextVal,
              updatedAt: serverTimestamp(),
            },
            { merge: true },
          );
        }
      });

      schedulePersist();
    } catch (error) {
      if (isPermissionDeniedError(error)) {
        firestorePermissionBlocked = true;
      } else {
        // Restore deltas so no counts are lost across cooldowns or transient failures
        pending.newUsers += snapDeltas.newUsers;
        pending.totalUsageSeconds += snapDeltas.totalUsageSeconds;
        for (const [k, v] of Object.entries(snapDeltas.dailyUsers)) {
          pending.dailyUsers[k] = (pending.dailyUsers[k] || 0) + v;
        }
        for (const [k, v] of Object.entries(snapDeltas.dailyUsageSeconds)) {
          pending.dailyUsageSeconds[k] = (pending.dailyUsageSeconds[k] || 0) + v;
        }
        if (isQuotaExceededError(error)) {
          firestoreCooldownUntil = Date.now() + FIRESTORE_QUOTA_COOLDOWN_MS;
        }
      }
      schedulePersist();
    } finally {
      inFlightFirestoreWrite = null;
    }
  })();

  return inFlightFirestoreWrite;
}

const syncInterval = setInterval(() => {
  void flushPendingAnalyticsToFirestore();
  triggerFirestoreReadSyncIfDue(getTodayDateKeyServer());
}, FIRESTORE_WRITE_INTERVAL_MS);
syncInterval.unref?.();

// Kick initial Firestore read shortly after startup
setTimeout(() => {
  triggerFirestoreReadSyncIfDue(getTodayDateKeyServer());
}, 1500).unref?.();

const handleProcessShutdown = () => {
  persistStateNowSync();
};
process.once("beforeExit", handleProcessShutdown);
process.once("SIGINT", handleProcessShutdown);
process.once("SIGTERM", handleProcessShutdown);

// ---------- Public Store API ----------

export function getAnalyticsStats(dateKey = getTodayDateKeyServer()): AnalyticsStatsSnapshot {
  const safeKey = DATE_PATTERN.test(dateKey) ? dateKey : getTodayDateKeyServer();
  triggerFirestoreReadSyncIfDue(safeKey);
  const bucket = ensureDailyBucket(safeKey);
  return {
    dateKey: safeKey,
    totalUsers: state.totalUsers,
    dailyUsers: bucket.users,
    totalUsageSeconds: state.totalUsageSeconds,
    dailyUsageSeconds: bucket.usageSeconds,
  };
}

export function recordServerVisit(params: {
  visitorId?: string;
  dateKey?: string;
  alreadyRegisteredLocally?: boolean;
  alreadyCheckedInTodayLocally?: boolean;
}): AnalyticsStatsSnapshot & { countedNewTotal: boolean; countedNewDaily: boolean } {
  const safeKey =
    typeof params.dateKey === "string" && DATE_PATTERN.test(params.dateKey)
      ? params.dateKey
      : getTodayDateKeyServer();
  const visitorId =
    typeof params.visitorId === "string" && ID_PATTERN.test(params.visitorId)
      ? params.visitorId
      : "";

  const bucket = ensureDailyBucket(safeKey);
  const dailySet = dailyVisitorSets.get(safeKey)!;

  let countedNewTotal = false;
  let countedNewDaily = false;

  if (visitorId) {
    if (!knownVisitorSet.has(visitorId)) {
      knownVisitorSet.add(visitorId);
      if (!params.alreadyRegisteredLocally) {
        state.totalUsers += 1;
        pending.newUsers += 1;
        countedNewTotal = true;
      }
    }
    if (!dailySet.has(visitorId)) {
      dailySet.add(visitorId);
      if (!params.alreadyCheckedInTodayLocally) {
        bucket.users += 1;
        pending.dailyUsers[safeKey] = (pending.dailyUsers[safeKey] || 0) + 1;
        countedNewDaily = true;
      }
    }
    schedulePersist();
  }

  return {
    ...getAnalyticsStats(safeKey),
    countedNewTotal,
    countedNewDaily,
  };
}

export function recordServerUsage(params: {
  visitorId?: string;
  dateKey?: string;
  deltaSeconds?: number;
}): AnalyticsStatsSnapshot {
  const safeKey =
    typeof params.dateKey === "string" && DATE_PATTERN.test(params.dateKey)
      ? params.dateKey
      : getTodayDateKeyServer();
  const rawDelta = Number(params.deltaSeconds);
  const delta = Number.isFinite(rawDelta)
    ? Math.max(0, Math.min(600, Math.floor(rawDelta)))
    : 0;

  const bucket = ensureDailyBucket(safeKey);
  if (delta > 0) {
    state.totalUsageSeconds += delta;
    bucket.usageSeconds += delta;
    pending.totalUsageSeconds += delta;
    pending.dailyUsageSeconds[safeKey] = (pending.dailyUsageSeconds[safeKey] || 0) + delta;
    schedulePersist();
  }

  return getAnalyticsStats(safeKey);
}

export function mergeExternalAnalyticsStats(params: {
  dateKey?: string;
  totalUsers?: number;
  dailyUsers?: number;
  totalUsageSeconds?: number;
  dailyUsageSeconds?: number;
}): AnalyticsStatsSnapshot {
  const safeKey =
    typeof params.dateKey === "string" && DATE_PATTERN.test(params.dateKey)
      ? params.dateKey
      : getTodayDateKeyServer();
  const bucket = ensureDailyBucket(safeKey);

  let changed = false;
  const extTotalUsers = Math.floor(Number(params.totalUsers) || 0);
  const extDailyUsers = Math.floor(Number(params.dailyUsers) || 0);
  const extTotalSec = Math.floor(Number(params.totalUsageSeconds) || 0);
  const extDailySec = Math.floor(Number(params.dailyUsageSeconds) || 0);

  if (extTotalUsers > state.totalUsers) {
    state.totalUsers = extTotalUsers;
    changed = true;
  }
  if (extDailyUsers > bucket.users) {
    bucket.users = extDailyUsers;
    changed = true;
  }
  if (extTotalSec > state.totalUsageSeconds) {
    state.totalUsageSeconds = extTotalSec;
    changed = true;
  }
  if (extDailySec > bucket.usageSeconds) {
    bucket.usageSeconds = extDailySec;
    changed = true;
  }

  if (changed) {
    schedulePersist();
  }
  return getAnalyticsStats(safeKey);
}
