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

export const app = !getApps().length
  ? initializeApp(ACTIVE_FIREBASE_CONFIG)
  : getApps()[0];

function createFirestoreClient(): Firestore {
  setLogLevel("silent");
  const databaseId = ACTIVE_FIREBASE_CONFIG.firestoreDatabaseId?.trim() || "(default)";
  try {
    return initializeFirestore(
      app,
      { experimentalForceLongPolling: true },
      databaseId,
    );
  } catch {
    return getFirestore(app, databaseId);
  }
}

export const db = createFirestoreClient();
export const auth = getAuth(app);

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
    msg.includes("resource-exhausted")
  );
}

export function isFirestoreOfflineOrUnavailable(error: unknown): boolean {
  if (isFirestoreQuotaExceeded(error)) return true;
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
    if (res.status === 404) {
      const body = await res.text();
      return body.includes("/documents/test/connection") && !body.includes("does not exist");
    }
    return false;
  } catch {
    return false;
  }
}

let connectionTested = false;

export async function testConnection(): Promise<void> {
  if (connectionTested) return;
  connectionTested = true;

  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return;
  }

  try {
    await getDocFromServer(doc(db, "test", "connection"));
  } catch (error) {
    if (!isFirestoreOfflineOrUnavailable(error)) {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 1500));
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      return;
    }
    try {
      await getDocFromServer(doc(db, "test", "connection"));
    } catch (retryError) {
      if (isFirestoreOfflineOrUnavailable(retryError) && navigator.onLine !== false) {
        const reachable = await isConfiguredDatabaseReachable();
        if (!reachable) {
          console.error("Please check your Firebase configuration.");
        }
      }
    }
  }
}

void testConnection();
