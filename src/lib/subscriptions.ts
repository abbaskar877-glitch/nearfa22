import { useCallback, useEffect, useState } from "react";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from "firebase/firestore";
import { getOrCreateQuickUid, useAuth, type AuthUser } from "./auth";
import {
  auth,
  db,
  hasFirebaseCloudAccess,
  isFirestoreBlocked,
  recordFirestoreError,
} from "./firebase";
import { fetchWithAdminToken, getAdminIdToken } from "./moderationAdmin";
import { getVerifiedCallerAuthHeaders } from "./callerAuth";
import { useSpecialFullLearningAccess } from "./userHandle";

export type SubscriptionPlan = "free" | "monthly" | "yearly" | "lifetime";
export type SubscriptionStatus = "active" | "expired" | "revoked";

export interface UserSubscription {
  userId: string;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  expiresAt: number; // 0 for lifetime or free
  userName?: string;
  note?: string;
  grantedBy: string;
  createdAt: number;
  updatedAt: number;
}

const SUBSCRIPTIONS_COL = "subscriptions";
const LEGACY_CACHE_KEY_PREFIX = "nearfa-sub-cache-v1:";
const QUICK_ID_RE = /^u_[a-zA-Z0-9_-]{8,78}$/;
const SUBSCRIPTION_CHANGED_EVENT = "nearfa-subscription-updated";

function toEpochMs(val: unknown): number {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (val instanceof Timestamp) return val.toMillis();
  if (
    val &&
    typeof val === "object" &&
    "toMillis" in val &&
    typeof (val as { toMillis: unknown }).toMillis === "function"
  ) {
    return (val as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

function mapSubDoc(docId: string, data: Record<string, unknown>): UserSubscription {
  const plan = (["free", "monthly", "yearly", "lifetime"].includes(String(data.plan))
    ? String(data.plan)
    : "free") as SubscriptionPlan;
  const status = (["active", "expired", "revoked"].includes(String(data.status))
    ? String(data.status)
    : "revoked") as SubscriptionStatus;
  return {
    userId: String(data.userId ?? docId),
    plan,
    status,
    expiresAt: Math.max(0, Math.floor(Number(data.expiresAt ?? 0) || 0)),
    ...(typeof data.userName === "string" && data.userName ? { userName: data.userName } : {}),
    ...(typeof data.note === "string" && data.note ? { note: data.note } : {}),
    grantedBy: String(data.grantedBy ?? ""),
    createdAt: toEpochMs(data.createdAt),
    updatedAt: toEpochMs(data.updatedAt),
  };
}

export function resolveSubscriptionAccountId(user: AuthUser | null): {
  userId: string;
  isGoogle: boolean;
} {
  const fbUser = auth.currentUser;
  if (
    user &&
    (user.provider === "google" || user.provider === "email" || user.provider === "phone") &&
    fbUser &&
    fbUser.uid === user.id &&
    hasFirebaseCloudAccess(fbUser)
  ) {
    return { userId: fbUser.uid, isGoogle: true };
  }
  if (user && QUICK_ID_RE.test(user.id)) {
    return { userId: user.id, isGoogle: false };
  }
  return { userId: getOrCreateQuickUid(), isGoogle: false };
}

export function isSubscriptionActive(sub: UserSubscription | null): boolean {
  if (!sub) return false;
  if (sub.status !== "active" || sub.plan === "free") return false;
  if (sub.plan === "lifetime" || sub.expiresAt === 0) return true;
  return sub.expiresAt > Date.now();
}

export function formatSubscriptionPlanAr(plan: SubscriptionPlan): string {
  switch (plan) {
    case "monthly":
      return "Pro شهري";
    case "yearly":
      return "Pro سنوي";
    case "lifetime":
      return "Pro مدى الحياة";
    default:
      return "مجاني";
  }
}

export function formatSubscriptionExpiryAr(sub: UserSubscription | null): string {
  if (!sub || !isSubscriptionActive(sub)) return "غير مشترك";
  if (sub.plan === "lifetime" || sub.expiresAt === 0) return "دائم · مدى الحياة";
  try {
    return `ينتهي ${new Date(sub.expiresAt).toLocaleDateString("ar-IQ", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })}`;
  } catch {
    return "نشط";
  }
}

function purgeLegacyCachedSub(userId: string): void {
  try {
    localStorage.removeItem(`${LEGACY_CACHE_KEY_PREFIX}${userId}`);
  } catch {
    // ignore storage errors
  }
}

const SUB_FIRESTORE_TTL_MS = 6 * 60 * 60 * 1000;
const SUB_READ_META_PREFIX = "nearfa-sub-fs-meta-v1:";
const subFirestoreLastReadByUid = new Map<string, { at: number; sub: UserSubscription | null }>();

function readPersistedSubCheck(userId: string): { at: number; sub: UserSubscription | null } | null {
  const mem = subFirestoreLastReadByUid.get(userId);
  if (mem) return mem;
  try {
    const raw = localStorage.getItem(`${SUB_READ_META_PREFIX}${userId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { at?: number; sub?: UserSubscription | null };
    if (typeof parsed.at === "number") {
      const entry = { at: parsed.at, sub: parsed.sub ?? null };
      subFirestoreLastReadByUid.set(userId, entry);
      return entry;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function writePersistedSubCheck(userId: string, sub: UserSubscription | null): void {
  const entry = { at: Date.now(), sub };
  subFirestoreLastReadByUid.set(userId, entry);
  try {
    localStorage.setItem(`${SUB_READ_META_PREFIX}${userId}`, JSON.stringify(entry));
  } catch {
    // ignore storage errors
  }
}

export async function getMySubscription(
  user: AuthUser | null,
  forceCloud = false,
): Promise<UserSubscription | null> {
  await auth.authStateReady().catch(() => {});
  const { userId, isGoogle } = resolveSubscriptionAccountId(user);
  purgeLegacyCachedSub(userId);

  let fsSub: UserSubscription | null = null;
  let srvSub: UserSubscription | null = null;
  let serverAnswered = false;

  try {
    const headers = await getVerifiedCallerAuthHeaders(user, userId);
    if (headers.Authorization) {
      const res = await fetch(
        `/api/subscriptions/me?userId=${encodeURIComponent(userId)}`,
        { headers, cache: "no-store" },
      );
      if (res.ok) {
        serverAnswered = true;
        const payload = (await res.json()) as {
          subscription?: UserSubscription | null;
          isPro?: boolean;
        };
        if (payload.subscription) {
          srvSub =
            payload.isPro === false && payload.subscription.status === "active"
              ? { ...payload.subscription, status: "expired" }
              : payload.subscription;
        }
      }
    }
  } catch {
    // ignore transient network failure
  }

  if (isGoogle) {
    const cachedFs = readPersistedSubCheck(userId);
    const cacheFresh = Boolean(cachedFs && Date.now() - cachedFs.at < SUB_FIRESTORE_TTL_MS);
    if (!forceCloud && (cacheFresh || serverAnswered)) {
      fsSub = cachedFs?.sub ?? null;
    } else if (!db || isFirestoreBlocked("subscriptions")) {
      fsSub = cachedFs?.sub ?? null;
    } else {
      try {
        const snap = await getDoc(doc(db, SUBSCRIPTIONS_COL, userId));
        if (snap.exists()) {
          fsSub = mapSubDoc(snap.id, snap.data() as Record<string, unknown>);
        }
        writePersistedSubCheck(userId, fsSub);
      } catch (err) {
        recordFirestoreError(err, "subscriptions");
        fsSub = cachedFs?.sub ?? null;
      }
    }
  }

  const chosen =
    fsSub && srvSub
      ? fsSub.updatedAt >= srvSub.updatedAt
        ? fsSub
        : srvSub
      : (fsSub ?? srvSub);

  return chosen;
}

export function useSubscription() {
  const { user } = useAuth();
  const hasFullLearningAccess = useSpecialFullLearningAccess(user);
  const [subscription, setSubscription] = useState<UserSubscription | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const next = await getMySubscription(user);
      setSubscription(next);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void refresh();
    const onUpdated = () => {
      void refresh();
    };
    window.addEventListener(SUBSCRIPTION_CHANGED_EVENT, onUpdated);
    return () => window.removeEventListener(SUBSCRIPTION_CHANGED_EVENT, onUpdated);
  }, [refresh]);

  const effectiveSubscription: UserSubscription | null =
    hasFullLearningAccess && user?.id && !isSubscriptionActive(subscription)
      ? {
          userId: user.id,
          plan: "lifetime",
          status: "active",
          expiresAt: 0,
          grantedBy: "system-unlock",
          createdAt: Date.now(),
          updatedAt: Date.now(),
        }
      : subscription;

  return {
    subscription: effectiveSubscription,
    isPro: hasFullLearningAccess || isSubscriptionActive(subscription),
    loading,
    refresh,
  };
}

/* ---------- Developer Admin Subscription Management ---------- */

export async function listSubscriptionsAdmin(): Promise<UserSubscription[]> {
  const byId = new Map<string, UserSubscription>();

  try {
    const res = await fetchWithAdminToken("/api/admin/subscriptions", {
      cache: "no-store",
    });
    if (res.ok) {
      const payload = (await res.json()) as { subscriptions?: UserSubscription[] };
      if (Array.isArray(payload.subscriptions)) {
        for (const item of payload.subscriptions) {
          byId.set(item.userId, item);
        }
      }
    }
  } catch {
    // ignore transient error
  }

  if (db && byId.size === 0 && !isFirestoreBlocked("subscriptions")) {
    try {
      const snap = await getDocs(query(collection(db, SUBSCRIPTIONS_COL), limit(200)));
      snap.forEach((d) => {
        const mapped = mapSubDoc(d.id, d.data() as Record<string, unknown>);
        const prev = byId.get(mapped.userId);
        if (!prev || mapped.updatedAt >= prev.updatedAt) {
          byId.set(mapped.userId, mapped);
        }
      });
    } catch (err) {
      recordFirestoreError(err, "subscriptions");
    }
  }

  return Array.from(byId.values()).sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function grantSubscriptionAdmin(params: {
  userId: string;
  plan: Exclude<SubscriptionPlan, "free">;
  durationDays?: number;
  userName?: string;
  note?: string;
}): Promise<UserSubscription> {
  await getAdminIdToken();
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) {
    throw new Error("يجب تسجيل الدخول بحساب المطوّر عبر Google أولاً.");
  }

  const cleanUid = params.userId.trim();
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(cleanUid) || cleanUid === "guest") {
    throw new Error("معرّف الحساب غير صالح لتفعيل الاشتراك.");
  }

  const defaultDays =
    params.plan === "monthly" ? 30 : params.plan === "yearly" ? 365 : 0;
  const days = params.plan === "lifetime" ? 0 : (params.durationDays ?? defaultDays);
  const expiresAt =
    params.plan === "lifetime" || days <= 0
      ? 0
      : Date.now() + days * 24 * 60 * 60 * 1000;
  const cleanName = params.userName?.replace(/@.*/g, "").trim().slice(0, 40);
  const cleanNote = params.note?.trim().slice(0, 200);

  let serverResult: UserSubscription | null = null;
  let serverError: string | null = null;
  try {
    const res = await fetchWithAdminToken("/api/admin/subscriptions/grant", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        userId: cleanUid,
        plan: params.plan,
        status: "active",
        expiresAt,
        userName: cleanName,
        note: cleanNote,
      }),
    });
    if (res.ok) {
      const payload = (await res.json()) as { subscription?: UserSubscription };
      serverResult = payload.subscription ?? null;
    } else if (res.status === 403 || res.status === 401 || res.status === 400) {
      const errBody = (await res.json().catch(() => ({}))) as { error?: string };
      serverError = errBody.error || "صلاحية تفعيل الاشتراكات حصرية لمالك التطبيق الأساسي فقط.";
    }
  } catch {
    // fallback to Firestore
  }
  if (serverError) {
    throw new Error(serverError);
  }

  let fsOk = false;
  if (db && !isFirestoreBlocked("subscriptions")) {
    try {
      const subRef = doc(db, SUBSCRIPTIONS_COL, cleanUid);
      const existingSnap = await getDoc(subRef);
      const fields: Record<string, unknown> = {
        userId: cleanUid,
        plan: params.plan,
        status: "active",
        expiresAt,
        ...(cleanName ? { userName: cleanName } : {}),
        ...(cleanNote ? { note: cleanNote } : {}),
        grantedBy: fbUser.uid,
        updatedAt: serverTimestamp(),
      };
      if (!existingSnap.exists()) {
        await setDoc(subRef, { ...fields, createdAt: serverTimestamp() });
      } else {
        const updatePayload = { ...fields };
        delete updatePayload.userId;
        await updateDoc(subRef, updatePayload);
      }
      fsOk = true;
    } catch (err) {
      recordFirestoreError(err, "subscriptions");
    }
  }

  if (!serverResult && !fsOk) {
    throw new Error("تعذّر تفعيل الاشتراك حالياً، حاول مرة أخرى.");
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(SUBSCRIPTION_CHANGED_EVENT));
  }

  return (
    serverResult ?? {
      userId: cleanUid,
      plan: params.plan,
      status: "active",
      expiresAt,
      ...(cleanName ? { userName: cleanName } : {}),
      ...(cleanNote ? { note: cleanNote } : {}),
      grantedBy: fbUser.uid,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }
  );
}

export async function revokeSubscriptionAdmin(userId: string): Promise<void> {
  await getAdminIdToken();
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) {
    throw new Error("يجب تسجيل الدخول بحساب المطوّر عبر Google أولاً.");
  }
  const cleanUid = userId.trim();
  if (!cleanUid) return;

  let serverOk = false;
  let serverError: string | null = null;
  try {
    const res = await fetchWithAdminToken(
      `/api/admin/subscriptions/${encodeURIComponent(cleanUid)}/revoke`,
      {
        method: "POST",
      },
    );
    serverOk = res.ok;
    if (!res.ok && (res.status === 403 || res.status === 401)) {
      const errBody = (await res.json().catch(() => ({}))) as { error?: string };
      serverError = errBody.error || "صلاحية إلغاء الاشتراكات حصرية لمالك التطبيق الأساسي فقط.";
    }
  } catch {
    // continue
  }
  if (serverError) {
    throw new Error(serverError);
  }

  let fsOk = false;
  if (db && !isFirestoreBlocked("subscriptions")) {
    try {
      const subRef = doc(db, SUBSCRIPTIONS_COL, cleanUid);
      const snap = await getDoc(subRef);
      if (snap.exists()) {
        await updateDoc(subRef, {
          status: "revoked",
          grantedBy: fbUser.uid,
          updatedAt: serverTimestamp(),
        });
      }
      fsOk = true;
    } catch (err) {
      recordFirestoreError(err, "subscriptions");
    }
  }

  if (!serverOk && !fsOk) {
    throw new Error("تعذّر إلغاء الاشتراك حالياً.");
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(SUBSCRIPTION_CHANGED_EVENT));
  }
}
