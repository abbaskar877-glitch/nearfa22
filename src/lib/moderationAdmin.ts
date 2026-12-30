import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  writeBatch,
} from "firebase/firestore";
import type { AuthUser } from "./auth";
import {
  type CommunityStorySummary,
  isDeveloperAdmin,
  isPrimaryAdminEmail,
} from "./communityStories";
import {
  auth,
  db,
  handleFirestoreError,
  isFirestoreOfflineOrUnavailable,
  OperationType,
} from "./firebase";

export interface BannedAuthorEntry {
  authorId: string;
  authorName: string;
  reason: string;
  bannedBy: string;
  bannedByEmail?: string;
  createdAt: number;
  updatedAt: number;
}

export interface ExtraAdminEntry {
  userId: string;
  email?: string;
  addedBy: string;
  createdAt: number;
}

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

export async function getAdminIdToken(forceRefresh = false): Promise<string> {
  await Promise.race([
    auth.authStateReady().catch(() => {}),
    new Promise((resolve) => setTimeout(resolve, 2500)),
  ]);
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) {
    throw new Error("يجب تسجيل الدخول بحساب Google الموثق أولاً.");
  }
  return fbUser.getIdToken(forceRefresh);
}

export async function fetchWithAdminToken(
  url: string,
  init: RequestInit = {},
): Promise<Response> {
  const token = await getAdminIdToken(false);
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${token}`);
  const firstRes = await fetch(url, { ...init, headers });
  if (firstRes.status === 401 || firstRes.status === 403) {
    try {
      const freshToken = await getAdminIdToken(true);
      const retryHeaders = new Headers(init.headers);
      retryHeaders.set("Authorization", `Bearer ${freshToken}`);
      return await fetch(url, { ...init, headers: retryHeaders });
    } catch {
      return firstRes;
    }
  }
  return firstRes;
}

const MOD_ADMIN_CACHE_KEY = "nearfa-mod-admin-check-v1";
const MOD_ADMIN_TTL_MS = 24 * 60 * 60 * 1000;

export async function checkIsModeratorAdmin(user: AuthUser | null): Promise<boolean> {
  if (!user || user.id === "guest") return false;
  await auth.authStateReady().catch(() => {});
  if (isDeveloperAdmin(user)) return true;

  const fbUser = auth.currentUser;
  if (!fbUser || fbUser.uid !== user.id || !fbUser.emailVerified) return false;
  if (isPrimaryAdminEmail(fbUser.email)) return true;

  try {
    const raw = localStorage.getItem(MOD_ADMIN_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { uid?: string; isAdmin?: boolean; at?: number };
      if (
        parsed.uid === fbUser.uid &&
        typeof parsed.isAdmin === "boolean" &&
        typeof parsed.at === "number" &&
        Date.now() - parsed.at < MOD_ADMIN_TTL_MS
      ) {
        return parsed.isAdmin;
      }
    }
  } catch {
    // ignore storage errors
  }

  try {
    const snap = await getDoc(doc(db, "admins", fbUser.uid));
    const isAdmin = snap.exists();
    try {
      localStorage.setItem(
        MOD_ADMIN_CACHE_KEY,
        JSON.stringify({ uid: fbUser.uid, isAdmin, at: Date.now() }),
      );
    } catch {
      // ignore storage errors
    }
    return isAdmin;
  } catch {
    return false;
  }
}

export async function listBannedAuthorsAdmin(): Promise<BannedAuthorEntry[]> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return [];

  const byId = new Map<string, BannedAuthorEntry>();

  try {
    const snap = await getDocs(query(collection(db, "banned_authors"), limit(200)));
    snap.forEach((d) => {
      const data = d.data() as Record<string, unknown>;
      const authorId = String(data.authorId ?? d.id);
      byId.set(authorId, {
        authorId,
        authorName: String(data.authorName ?? "مستخدم"),
        reason: String(data.reason ?? "مخالفة معايير المحتوى."),
        bannedBy: String(data.bannedBy ?? ""),
        ...(typeof data.bannedByEmail === "string"
          ? { bannedByEmail: data.bannedByEmail }
          : {}),
        createdAt: toEpochMs(data.createdAt),
        updatedAt: toEpochMs(data.updatedAt),
      });
    });
  } catch (err) {
    if (!isFirestoreOfflineOrUnavailable(err)) {
      handleFirestoreError(err, OperationType.LIST, "banned_authors");
    }
  }

  try {
    const token = await fbUser.getIdToken();
    const res = await fetch("/api/admin/moderation/bans", {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (res.ok) {
      const payload = (await res.json()) as { bans?: BannedAuthorEntry[] };
      if (Array.isArray(payload.bans)) {
        for (const item of payload.bans) {
          if (!byId.has(item.authorId)) {
            byId.set(item.authorId, item);
          }
        }
      }
    }
  } catch {
    // ignore transient server fetch failure
  }

  return Array.from(byId.values()).sort((a, b) => b.updatedAt - a.updatedAt);
}

async function deleteFirestoreAuthorStories(
  collectionName: "community_stories" | "community_stories_quick",
  authorId: string,
): Promise<number> {
  let deleted = 0;
  try {
    const snap = await getDocs(
      query(collection(db, collectionName), where("authorId", "==", authorId), limit(100)),
    );
    for (const storyDoc of snap.docs) {
      const chSnap = await getDocs(
        collection(db, collectionName, storyDoc.id, "chapters"),
      );
      const batch = writeBatch(db);
      chSnap.docs.forEach((ch) => batch.delete(ch.ref));
      batch.delete(storyDoc.ref);
      await batch.commit();
      deleted += 1;
    }
  } catch (err) {
    if (!isFirestoreOfflineOrUnavailable(err)) {
      handleFirestoreError(err, OperationType.DELETE, `${collectionName}/by-author/${authorId}`);
    }
  }
  return deleted;
}

export async function adminDeleteAnyCommunityStory(
  story: Pick<CommunityStorySummary, "storyId" | "storage">,
): Promise<void> {
  const token = await getAdminIdToken();

  if (story.storage === "firestore" || story.storage === "firestore_quick") {
    const colName =
      story.storage === "firestore" ? "community_stories" : "community_stories_quick";
    try {
      const chSnap = await getDocs(collection(db, colName, story.storyId, "chapters"));
      const batch = writeBatch(db);
      chSnap.docs.forEach((d) => batch.delete(d.ref));
      batch.delete(doc(db, colName, story.storyId));
      await batch.commit();
    } catch (err) {
      if (!isFirestoreOfflineOrUnavailable(err)) {
        handleFirestoreError(err, OperationType.DELETE, `${colName}/${story.storyId}`);
      }
    }
  }

  await fetch(`/api/admin/moderation/stories/${encodeURIComponent(story.storyId)}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  }).catch(() => {});
}

export async function banAuthorAndCleanupAdmin(params: {
  authorId: string;
  authorName: string;
  reason: string;
  removeStories?: boolean;
}): Promise<{ removedStoriesCount: number }> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) {
    throw new Error("يجب تسجيل الدخول بحساب المطوّر عبر Google أولاً.");
  }
  const cleanAuthorId = params.authorId.trim();
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(cleanAuthorId) || cleanAuthorId === "guest") {
    throw new Error("معرّف الكاتب غير صالح للحظر.");
  }
  if (cleanAuthorId === fbUser.uid) {
    throw new Error("لا يمكنك حظر حساب المطوّر نفسه.");
  }

  const cleanName =
    params.authorName.replace(/@.*/g, "").trim().slice(0, 40) || "مستخدم";
  const cleanReason =
    params.reason.trim().slice(0, 300) ||
    "مخالفة معايير المحتوى والأدب العام في نشر القصص.";

  const banRef = doc(db, "banned_authors", cleanAuthorId);
  try {
    const existingSnap = await getDoc(banRef);
    const baseData: Record<string, unknown> = {
      authorId: cleanAuthorId,
      authorName: cleanName,
      reason: cleanReason,
      bannedBy: fbUser.uid,
      ...(fbUser.email ? { bannedByEmail: fbUser.email.slice(0, 160) } : {}),
      createdAt: existingSnap.exists()
        ? existingSnap.data()?.createdAt ?? serverTimestamp()
        : serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(banRef, baseData);
  } catch (err) {
    if (!isFirestoreOfflineOrUnavailable(err)) {
      handleFirestoreError(err, OperationType.WRITE, `banned_authors/${cleanAuthorId}`);
    }
  }

  const token = await fbUser.getIdToken();
  let removedStoriesCount = 0;

  const res = await fetch("/api/admin/moderation/bans", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      authorId: cleanAuthorId,
      authorName: cleanName,
      reason: cleanReason,
      removeStories: params.removeStories !== false,
    }),
  });
  if (res.ok) {
    const payload = (await res.json().catch(() => ({}))) as {
      removedStoriesCount?: number;
    };
    removedStoriesCount += payload.removedStoriesCount ?? 0;
  }

  if (params.removeStories !== false) {
    removedStoriesCount += await deleteFirestoreAuthorStories(
      "community_stories",
      cleanAuthorId,
    );
    removedStoriesCount += await deleteFirestoreAuthorStories(
      "community_stories_quick",
      cleanAuthorId,
    );
  }

  return { removedStoriesCount };
}

export async function unbanAuthorAdmin(authorId: string): Promise<void> {
  const token = await getAdminIdToken();
  const cleanAuthorId = authorId.trim();
  if (!cleanAuthorId) return;

  try {
    await deleteDoc(doc(db, "banned_authors", cleanAuthorId));
  } catch (err) {
    if (!isFirestoreOfflineOrUnavailable(err)) {
      handleFirestoreError(err, OperationType.DELETE, `banned_authors/${cleanAuthorId}`);
    }
  }

  await fetch(`/api/admin/moderation/bans/${encodeURIComponent(cleanAuthorId)}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  }).catch(() => {});
}

export async function listExtraModeratorsAdmin(): Promise<ExtraAdminEntry[]> {
  const fbUser = auth.currentUser;
  if (
    !fbUser ||
    !fbUser.emailVerified ||
    !isPrimaryAdminEmail(fbUser.email)
  ) {
    return [];
  }
  try {
    const snap = await getDocs(query(collection(db, "admins"), limit(50)));
    const rows: ExtraAdminEntry[] = [];
    snap.forEach((d) => {
      const data = d.data() as Record<string, unknown>;
      rows.push({
        userId: String(data.userId ?? d.id),
        ...(typeof data.email === "string" && data.email ? { email: data.email } : {}),
        addedBy: String(data.addedBy ?? ""),
        createdAt: toEpochMs(data.createdAt),
      });
    });
    return rows.sort((a, b) => b.createdAt - a.createdAt);
  } catch (err) {
    if (!isFirestoreOfflineOrUnavailable(err)) {
      handleFirestoreError(err, OperationType.LIST, "admins");
    }
    return [];
  }
}

export async function addExtraModeratorAdmin(params: {
  userId: string;
  email?: string;
}): Promise<void> {
  const fbUser = auth.currentUser;
  if (
    !fbUser ||
    !fbUser.emailVerified ||
    !isPrimaryAdminEmail(fbUser.email)
  ) {
    throw new Error("فقط المطوّر الأساسي يملك صلاحية إضافة مشرفين.");
  }
  const cleanUid = params.userId.trim();
  if (!/^[a-zA-Z0-9_-]{3,128}$/.test(cleanUid)) {
    throw new Error("معرّف المستخدم (UID) غير صالح.");
  }
  try {
    await setDoc(doc(db, "admins", cleanUid), {
      userId: cleanUid,
      ...(params.email?.trim() ? { email: params.email.trim().slice(0, 160) } : {}),
      addedBy: fbUser.uid,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `admins/${cleanUid}`);
  }
}

export async function removeExtraModeratorAdmin(userId: string): Promise<void> {
  const fbUser = auth.currentUser;
  if (
    !fbUser ||
    !fbUser.emailVerified ||
    !isPrimaryAdminEmail(fbUser.email)
  ) {
    throw new Error("فقط المطوّر الأساسي يملك صلاحية إزالة المشرفين.");
  }
  try {
    await deleteDoc(doc(db, "admins", userId.trim()));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `admins/${userId}`);
  }
}
