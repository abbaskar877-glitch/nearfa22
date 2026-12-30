import { initializeApp, getApps } from "firebase/app";
import {
  ReCaptchaEnterpriseProvider,
  getToken as getAppCheckToken,
  initializeAppCheck,
  type AppCheck,
} from "firebase/app-check";
import { browserLocalPersistence, getAuth, setPersistence } from "firebase/auth";
import {
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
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

function initAppCheckSafe(): AppCheck | null {
  if (!app || typeof window === "undefined") return null;
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
  const siteKey =
    ACTIVE_FIREBASE_CONFIG?.recaptchaSiteKey?.trim() ||
    env.VITE_RECAPTCHA_SITE_KEY?.trim() ||
    env.VITE_FIREBASE_RECAPTCHA_SITE_KEY?.trim() ||
    "";
  if (!siteKey) return null;
  try {
    return initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(siteKey),
      isTokenAutoRefreshEnabled: true,
    });
  } catch {
    return null;
  }
}

export const appCheck = initAppCheckSafe();

export async function getOptionalAppCheckHeader(): Promise<Record<string, string>> {
  if (!appCheck) return {};
  try {
    const tokenRes = await getAppCheckToken(appCheck, false);
    if (tokenRes?.token) {
      return { "X-Firebase-AppCheck": tokenRes.token };
    }
  } catch {
    // Non-fatal: keep app usable when App Check is optional or offline
  }
  return {};
}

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
      {
        experimentalAutoDetectLongPolling: true,
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
      },
      databaseId,
    );
  } catch {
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

export const authPersistenceReady: Promise<void> = auth
  ? setPersistence(auth, browserLocalPersistence).catch(() => {})
  : Promise.resolve();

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
const QUOTA_COOLDOWN_MS = 60 * 60 * 1000;
let quotaCooldownUntilMem = 0;

const PERM_BLOCK_KEY = "nearfa-fs-perm-blocks-v1";
const PERM_BLOCK_MS = 30 * 60 * 1000;
const permBlockedUntilMem = new Map<string, number>();
let permBlocksLoaded = false;

function loadPermBlocks(): void {
  if (permBlocksLoaded) return;
  permBlocksLoaded = true;
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(PERM_BLOCK_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const now = Date.now();
    for (const [k, v] of Object.entries(parsed)) {
      const ts = Number(v);
      if (Number.isFinite(ts) && ts > now) {
        permBlockedUntilMem.set(k, ts);
      }
    }
  } catch {
    // ignore storage errors
  }
}

function savePermBlocks(): void {
  if (typeof window === "undefined") return;
  try {
    const now = Date.now();
    const out: Record<string, number> = {};
    for (const [k, v] of permBlockedUntilMem.entries()) {
      if (v > now) out[k] = v;
    }
    window.localStorage.setItem(PERM_BLOCK_KEY, JSON.stringify(out));
  } catch {
    // ignore storage errors
  }
}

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

export function isFirestorePermissionDenied(error: unknown): boolean {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code?: unknown }).code)
      : "";
  const msg = error instanceof Error ? error.message : String(error ?? "");
  return (
    code === "permission-denied" ||
    code === "PERMISSION_DENIED" ||
    msg.includes("PERMISSION_DENIED") ||
    msg.includes("permission-denied") ||
    msg.includes("Missing or insufficient permissions")
  );
}

export function isFirestorePermissionBlocked(scope = "global"): boolean {
  loadPermBlocks();
  const now = Date.now();
  const globalUntil = permBlockedUntilMem.get("global") ?? 0;
  if (globalUntil > now) return true;
  if (scope !== "global") {
    const scopeUntil = permBlockedUntilMem.get(scope) ?? 0;
    if (scopeUntil > now) return true;
  }
  return false;
}

export function markFirestorePermissionDenied(error?: unknown, scope = "global"): boolean {
  if (error !== undefined && !isFirestorePermissionDenied(error)) {
    return false;
  }
  loadPermBlocks();
  const key = scope.trim() || "global";
  const until = Date.now() + PERM_BLOCK_MS;
  permBlockedUntilMem.set(key, Math.max(permBlockedUntilMem.get(key) ?? 0, until));
  savePermBlocks();
  return true;
}

export function clearFirestorePermissionBlock(scope?: string): void {
  loadPermBlocks();
  if (!scope) {
    permBlockedUntilMem.clear();
  } else {
    permBlockedUntilMem.delete(scope);
  }
  savePermBlocks();
}

export function isFirestoreBlocked(scope = "global"): boolean {
  return isFirestoreQuotaCooldownActive() || isFirestorePermissionBlocked(scope);
}

export function recordFirestoreError(
  error: unknown,
  scope = "global",
): "quota" | "permission" | "other" {
  if (isFirestoreQuotaExceeded(error)) {
    markFirestoreQuotaExceeded();
    return "quota";
  }
  if (isFirestorePermissionDenied(error)) {
    markFirestorePermissionDenied(error, scope);
    return "permission";
  }
  return "other";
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

export function sanitizeUserFacingErrorAr(err: unknown, fallback: string): string {
  let raw = "";
  if (typeof err === "string") {
    raw = err.trim();
  } else if (err instanceof Error) {
    raw = String(err.message || "").trim();
  } else if (err && typeof err === "object" && "message" in err) {
    raw = String((err as { message?: unknown }).message || "").trim();
  }

  if (!raw) return fallback;

  if (raw.startsWith("{") && raw.endsWith("}")) {
    try {
      const parsed = JSON.parse(raw) as { error?: unknown };
      if (typeof parsed.error === "string" && parsed.error.trim()) {
        raw = parsed.error.trim();
      }
    } catch {
      // ignore JSON parse failure
    }
  }

  const lower = raw.toLowerCase();
  const code =
    err && typeof err === "object" && "code" in err
      ? String((err as { code?: unknown }).code || "").toLowerCase()
      : "";

  if (
    code.includes("permission-denied") ||
    lower.includes("missing or insufficient permissions") ||
    lower.includes("insufficient permissions") ||
    lower.includes("permission-denied") ||
    lower.includes("permission_denied")
  ) {
    return "تعذّرت المزامنة مؤقتاً؛ بياناتك وتقدّمك محفوظان بأمان.";
  }

  if (
    code.includes("resource-exhausted") ||
    lower.includes("quota exceeded") ||
    lower.includes("resource-exhausted") ||
    lower.includes("too many requests") ||
    lower.includes("http 429")
  ) {
    return "الخدمة مزدحمة مؤقتاً الآن؛ تم حفظ تقدّمك محلياً وسيتم التحديث لاحقاً.";
  }

  if (
    code.includes("unauthenticated") ||
    lower.includes("unauthenticated") ||
    lower.includes("requires authentication") ||
    lower.includes("auth/requires-recent-login")
  ) {
    return "تحتاج هذه العملية لتأكيد تسجيل الدخول أولاً.";
  }

  if (
    code.includes("unavailable") ||
    code.includes("deadline-exceeded") ||
    lower.includes("client is offline") ||
    lower.includes("network error") ||
    lower.includes("failed to fetch") ||
    lower.includes("firestore request timed out") ||
    lower.includes("network-request-failed") ||
    lower.includes("unavailable")
  ) {
    return "تعذّر الاتصال بالخادم حالياً؛ تأكد من الإنترنت وحاول مجدداً.";
  }

  const hasArabic = /[\u0600-\u06FF]/.test(raw);
  const looksTechnicalEnglish =
    lower.includes("firebaseerror") ||
    lower.includes("firestore") ||
    lower.includes("typeerror:") ||
    lower.includes("syntaxerror:") ||
    lower.includes("referenceerror:") ||
    lower.includes("cannot read properties") ||
    lower.includes("chunkloaderror") ||
    /\bat\s+https?:\/\//.test(lower);

  if (hasArabic && !looksTechnicalEnglish) {
    return raw;
  }

  return fallback;
}

const CONN_CHECK_CACHE_KEY = "nearfa-fs-conn-checked-v1";
const CONN_CHECK_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;
let connectionTested = false;

export async function testConnection(force = false): Promise<void> {
  if (!db) return;
  if (!force && (connectionTested || isFirestoreBlocked("conn_check"))) return;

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
    const kind = recordFirestoreError(error, "conn_check");
    if (kind === "quota" || kind === "permission") {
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
      const retryKind = recordFirestoreError(retryError, "conn_check");
      if (retryKind === "quota" || retryKind === "permission") {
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
  }, 1500);
}
