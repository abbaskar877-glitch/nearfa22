import { initializeApp, getApps } from "firebase/app";
import { getAuth } from "firebase/auth";
import {
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  setLogLevel,
  type Firestore,
} from "firebase/firestore";
import { ACTIVE_FIREBASE_CONFIG } from "./permanentBackend";

function hasUsableConfig(): boolean {
  const pid = ACTIVE_FIREBASE_CONFIG?.projectId?.trim();
  const key = ACTIVE_FIREBASE_CONFIG?.apiKey?.trim();
  return Boolean(pid && key && pid !== "remixed-project-id");
}

function initFirebaseAppSafe() {
  if (!hasUsableConfig()) return null;
  try {
    return !getApps().length ? initializeApp(ACTIVE_FIREBASE_CONFIG) : getApps()[0];
  } catch (err) {
    console.warn("Firebase app init skipped:", err);
    return null;
  }
}

export const app = initFirebaseAppSafe()!;

function createFirestoreClient(): Firestore {
  try {
    setLogLevel("silent");
  } catch {
    // ignore
  }
  const databaseId = ACTIVE_FIREBASE_CONFIG?.firestoreDatabaseId?.trim() || "(default)";
  if (!app) {
    return null as unknown as Firestore;
  }
  try {
    return initializeFirestore(
      app,
      { experimentalForceLongPolling: true },
      databaseId,
    );
  } catch {
    try {
      return getFirestore(app, databaseId);
    } catch {
      return null as unknown as Firestore;
    }
  }
}

export const db = createFirestoreClient();
export const auth = (() => {
  if (!app) return null as unknown as ReturnType<typeof getAuth>;
  try {
    return getAuth(app);
  } catch (err) {
    console.warn("Firebase auth init skipped:", err);
    return null as unknown as ReturnType<typeof getAuth>;
  }
})();

export function hasFirebaseCloudAccess(
  fbUser: {
    isAnonymous?: boolean;
    emailVerified?: boolean;
    providerData?: Array<{ providerId?: string } | null>;
  } | null | undefined = auth?.currentUser,
): boolean {
  if (!fbUser || fbUser.isAnonymous) return false;
  if (fbUser.emailVerified) return true;
  return Boolean(
    fbUser.providerData?.some(
      (p) => p?.providerId === "password" || p?.providerId === "phone",
    ),
  );
}

export enum OperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write",
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

const QUOTA_COOLDOWN_KEY = "nearfa-fs-quota-until-v1";
const QUOTA_COOLDOWN_MS = 15 * 60 * 1000;
let quotaCooldownUntilMem = 0;

export function isFirestoreQuotaCooldownActive(): boolean {
  const now = Date.now();
  if (quotaCooldownUntilMem > now) return true;
  if (typeof window !== "undefined") {
    try {
      const stored = Number(window.localStorage.getItem(QUOTA_COOLDOWN_KEY) || "0");
      if (Number.isFinite(stored) && stored > now) {
        quotaCooldownUntilMem = stored;
        return true;
      }
    } catch {
      // ignore storage errors
    }
  }
  return false;
}

export function markFirestoreQuotaExceeded(error?: unknown): boolean {
  if (error !== undefined && !isFirestoreQuotaExceeded(error)) {
    return false;
  }
  const until = Date.now() + QUOTA_COOLDOWN_MS;
  quotaCooldownUntilMem = Math.max(quotaCooldownUntilMem, until);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(QUOTA_COOLDOWN_KEY, String(quotaCooldownUntilMem));
    } catch {
      // ignore storage errors
    }
  }
  return true;
}

export function isFirestoreQuotaExceeded(error: unknown): boolean {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code?: unknown }).code)
      : "";
  const msg = error instanceof Error ? error.message : String(error ?? "");
  return (
    code === "resource-exhausted" ||
    msg.includes("Quota limit exceeded") ||
    msg.includes("Quota exceeded") ||
    msg.includes("RESOURCE_EXHAUSTED") ||
    msg.includes("resource-exhausted") ||
    msg.includes("429")
  );
}

export function isFirestoreOfflineOrUnavailable(error: unknown): boolean {
  if (isFirestoreQuotaExceeded(error)) {
    markFirestoreQuotaExceeded();
    return true;
  }
  const code = typeof error === "object" && error !== null && "code" in error
    ? String((error as { code?: unknown }).code)
    : "";
  const msg = error instanceof Error ? error.message : String(error ?? "");
  return (
    code === "unavailable" ||
    msg.includes("the client is offline") ||
    msg.includes("Could not reach Cloud Firestore backend") ||
    msg.includes("Failed to get document because the client is offline")
  );
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  if (isFirestoreQuotaExceeded(error)) {
    markFirestoreQuotaExceeded();
  }
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error("Firestore Error: ", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function isConfiguredDatabaseReachable(): Promise<boolean> {
  const projectId = ACTIVE_FIREBASE_CONFIG.projectId?.trim();
  const apiKey = ACTIVE_FIREBASE_CONFIG.apiKey?.trim();
  const databaseId = ACTIVE_FIREBASE_CONFIG.firestoreDatabaseId?.trim() || "(default)";
  if (!projectId || !apiKey || projectId === "remixed-project-id") {
    return false;
  }
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/${encodeURIComponent(databaseId)}/documents/test/connection?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, { cache: "no-store" });
    if (res.ok) return true;
    if (res.status === 429) {
      markFirestoreQuotaExceeded();
      return true;
    }
    if (res.status === 404) {
      const body = await res.text();
      return body.includes("/documents/test/connection") && !body.includes("does not exist");
    }
    return false;
  } catch {
    return false;
  }
}

const CONN_CHECK_CACHE_KEY = "nearfa-fs-conn-checked-v1";
const CONN_CHECK_COOLDOWN_MS = 6 * 60 * 60 * 1000;
let connectionTested = false;

export async function testConnection(force = false): Promise<void> {
  if (!db) return;
  if (!force && (connectionTested || isFirestoreQuotaCooldownActive())) return;

  if (!force && typeof window !== "undefined") {
    try {
      const lastOk = Number(localStorage.getItem(CONN_CHECK_CACHE_KEY) || "0");
      if (Number.isFinite(lastOk) && lastOk > 0 && Date.now() - lastOk < CONN_CHECK_COOLDOWN_MS) {
        connectionTested = true;
        return;
      }
    } catch {
      // ignore storage errors
    }
  }

  connectionTested = true;

  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return;
  }

  const markOk = () => {
    try {
      localStorage.setItem(CONN_CHECK_CACHE_KEY, String(Date.now()));
    } catch {
      // ignore
    }
  };

  try {
    await getDocFromServer(doc(db, "test", "connection"));
    markOk();
  } catch (error) {
    if (isFirestoreQuotaExceeded(error)) {
      markFirestoreQuotaExceeded();
      return;
    }
    if (!isFirestoreOfflineOrUnavailable(error)) {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 1500));
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      return;
    }
    try {
      await getDocFromServer(doc(db, "test", "connection"));
      markOk();
    } catch (retryError) {
      if (isFirestoreQuotaExceeded(retryError)) {
        markFirestoreQuotaExceeded();
        return;
      }
      if (isFirestoreOfflineOrUnavailable(retryError) && navigator.onLine !== false) {
        const reachable = await isConfiguredDatabaseReachable();
        if (!reachable) {
          console.warn("Firebase database is currently unreachable.");
        }
      }
    }
  }
}

if (typeof window !== "undefined") {
  window.setTimeout(() => {
    void testConnection(false).catch(() => {});
  }, 500);
}
