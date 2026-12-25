import {
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { getOrCreateQuickUid, type AuthUser, type UserProfile } from "./auth";
import { checkAuthorBanStatus } from "./communityStories";
import { detectBrowserCountryCode, normalizeCountryCode } from "./countryRegions";
import {
  auth,
  db,
  hasFirebaseCloudAccess,
  isFirestoreQuotaCooldownActive,
  markFirestoreQuotaExceeded,
} from "./firebase";
import {
  checkIsModeratorAdmin,
  fetchWithAdminToken,
  getAdminIdToken,
} from "./moderationAdmin";
import { getVerifiedCallerAuthHeaders } from "./callerAuth";

export type SupportAccountType = "google" | "quick";
export type SupportThreadStatus = "open" | "resolved";
export type SupportSenderRole = "user" | "admin";

export interface SupportThread {
  threadId: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  userLang?: string;
  userCountry?: string;
  accountType: SupportAccountType;
  status: SupportThreadStatus;
  lastMessagePreview: string;
  lastSenderRole: SupportSenderRole;
  messageCount: number;
  unreadByAdmin: boolean;
  unreadByUser: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface SupportMessageReactions {
  user?: string;
  admin?: string;
}

export interface SupportMessage {
  messageId: string;
  threadId: string;
  senderId: string;
  senderName: string;
  senderRole: SupportSenderRole;
  text: string;
  imageDataUrl?: string;
  reactions?: SupportMessageReactions;
  createdAt: number;
}

export interface SupportIdentity {
  threadId: string;
  senderId: string;
  accountType: SupportAccountType;
}

const SUPPORT_COLLECTION = "support_threads";
const QUICK_ID_RE = /^u_[a-zA-Z0-9_-]{8,78}$/;
const MAX_IMAGE_DATA_URL_CHARS = 340_000;
const MAX_SOURCE_FILE_BYTES = 15 * 1024 * 1024;
const VALID_IMAGE_URL_RE = /^data:image\/(jpeg|png|webp);base64,/i;
const SUPPORT_FS_READ_TTL_MS = 10 * 60 * 1000;

const myUnreadFsCache = new Map<string, { at: number; unread: boolean }>();
let adminUnreadFsCache: { at: number; ids: string[] } | null = null;
const myThreadFsCache = new Map<
  string,
  { at: number; thread: SupportThread | null; messages: SupportMessage[] }
>();
let adminThreadsFsCache: { at: number; threads: SupportThread[] } | null = null;
const adminMsgsFsCache = new Map<string, { at: number; messages: SupportMessage[] }>();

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

function makeMessageId(): string {
  const rand =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 14)
      : Math.random().toString(36).slice(2, 12);
  return `msg_${Date.now().toString(36)}_${rand}`;
}

function cleanDisplayName(profile: UserProfile | null, user: AuthUser | null): string {
  const raw = profile?.name?.trim() || user?.email?.split("@")[0]?.trim() || "متعلّم nearfa";
  const noAt = raw.replace(/@.*/g, "").trim();
  return (noAt || "متعلّم nearfa").slice(0, 40);
}

function cleanUserAvatar(profile: UserProfile | null): string | undefined {
  const src = profile?.avatarSrc?.trim();
  if (!src || src.length > 16_000) return undefined;
  return src;
}

function cleanMessagePreview(text: string, hasImage: boolean): string {
  const trimmed = text.replace(/\s+/g, " ").trim();
  if (trimmed) {
    return trimmed.slice(0, 180);
  }
  return hasImage ? "📷 صورة مرفقة" : "رسالة جديدة";
}

function mapThreadDoc(docId: string, data: Record<string, unknown>): SupportThread {
  return {
    threadId: String(data.threadId ?? docId),
    userId: String(data.userId ?? docId),
    userName: String(data.userName ?? "متعلّم"),
    ...(typeof data.userAvatar === "string" && data.userAvatar
      ? { userAvatar: data.userAvatar }
      : {}),
    ...(typeof data.userLang === "string" && data.userLang
      ? { userLang: data.userLang }
      : {}),
    ...(typeof data.userCountry === "string" && normalizeCountryCode(data.userCountry)
      ? { userCountry: normalizeCountryCode(data.userCountry) }
      : {}),
    accountType: data.accountType === "google" ? "google" : "quick",
    status: data.status === "resolved" ? "resolved" : "open",
    lastMessagePreview: String(data.lastMessagePreview ?? ""),
    lastSenderRole: data.lastSenderRole === "admin" ? "admin" : "user",
    messageCount: Math.max(0, Number(data.messageCount ?? 0) || 0),
    unreadByAdmin: Boolean(data.unreadByAdmin),
    unreadByUser: Boolean(data.unreadByUser),
    createdAt: toEpochMs(data.createdAt),
    updatedAt: toEpochMs(data.updatedAt),
  };
}

function sanitizeReactionsMap(raw: unknown): SupportMessageReactions | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const obj = raw as Record<string, unknown>;
  const out: SupportMessageReactions = {};
  if (typeof obj.user === "string" && obj.user.trim()) out.user = obj.user.trim();
  if (typeof obj.admin === "string" && obj.admin.trim()) out.admin = obj.admin.trim();
  return out.user || out.admin ? out : undefined;
}

function mapMessageDoc(docId: string, data: Record<string, unknown>): SupportMessage {
  const reactions = sanitizeReactionsMap(data.reactions);
  return {
    messageId: String(data.messageId ?? docId),
    threadId: String(data.threadId ?? ""),
    senderId: String(data.senderId ?? ""),
    senderName: String(data.senderName ?? "مستخدم"),
    senderRole: data.senderRole === "admin" ? "admin" : "user",
    text: String(data.text ?? ""),
    ...(typeof data.imageDataUrl === "string" && data.imageDataUrl
      ? { imageDataUrl: data.imageDataUrl }
      : {}),
    ...(reactions ? { reactions } : {}),
    createdAt: toEpochMs(data.createdAt),
  };
}

function mergeThreads(
  a: SupportThread[],
  b: SupportThread[],
): SupportThread[] {
  const byId = new Map<string, SupportThread>();
  for (const item of [...a, ...b]) {
    const prev = byId.get(item.threadId);
    if (!prev) {
      byId.set(item.threadId, item);
    } else if (item.updatedAt >= prev.updatedAt) {
      byId.set(item.threadId, {
        ...item,
        userCountry: item.userCountry || prev.userCountry,
      });
    } else if (!prev.userCountry && item.userCountry) {
      byId.set(item.threadId, { ...prev, userCountry: item.userCountry });
    }
  }
  return Array.from(byId.values()).sort((x, y) => y.updatedAt - x.updatedAt);
}

function mergeMessages(
  a: SupportMessage[],
  b: SupportMessage[],
): SupportMessage[] {
  const byId = new Map<string, SupportMessage>();
  for (const item of [...a, ...b]) {
    const prev = byId.get(item.messageId);
    if (!prev) {
      byId.set(item.messageId, item);
    } else {
      const mergedReactions =
        prev.reactions || item.reactions
          ? { ...(prev.reactions ?? {}), ...(item.reactions ?? {}) }
          : undefined;
      byId.set(item.messageId, {
        ...prev,
        ...item,
        imageDataUrl: item.imageDataUrl || prev.imageDataUrl,
        text: item.text || prev.text,
        ...(mergedReactions && (mergedReactions.user || mergedReactions.admin)
          ? { reactions: mergedReactions }
          : {}),
      });
    }
  }
  return Array.from(byId.values()).sort((x, y) => x.createdAt - y.createdAt);
}

function mirrorSupportToServerAdmin(payload: {
  threads?: SupportThread[];
  threadId?: string;
  messages?: SupportMessage[];
}): void {
  if (
    (!payload.threads || payload.threads.length === 0) &&
    (!payload.messages || payload.messages.length === 0)
  ) {
    return;
  }
  void fetchWithAdminToken("/api/admin/support/mirror", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  }).catch(() => {});
}

async function getOptionalUserBearerHeaders(
  identity: SupportIdentity,
): Promise<Record<string, string>> {
  return getVerifiedCallerAuthHeaders(undefined, identity.threadId);
}

export function resolveSupportThreadIdentity(user: AuthUser | null): SupportIdentity {
  const fbUser = auth.currentUser;
  if (
    user &&
    (user.provider === "google" || user.provider === "email" || user.provider === "phone") &&
    fbUser &&
    fbUser.uid === user.id &&
    hasFirebaseCloudAccess(fbUser)
  ) {
    return {
      threadId: fbUser.uid,
      senderId: fbUser.uid,
      accountType: "google",
    };
  }
  const quickUid =
    user && QUICK_ID_RE.test(user.id) ? user.id : getOrCreateQuickUid();
  return {
    threadId: quickUid,
    senderId: quickUid,
    accountType: "quick",
  };
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("تعذّرت قراءة ملف الصورة المختار."));
    reader.readAsDataURL(file);
  });
}

function renderCompressedCanvas(
  img: HTMLImageElement,
  maxDim: number,
  quality: number,
): string {
  const naturalW = img.naturalWidth || maxDim;
  const naturalH = img.naturalHeight || maxDim;
  const scale = Math.min(1, maxDim / Math.max(naturalW, naturalH));
  const width = Math.max(1, Math.round(naturalW * scale));
  const height = Math.max(1, Math.round(naturalH * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("تعذّر تجهيز الصورة للإرسال.");
  }
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL("image/jpeg", quality);
}

export async function compressSupportImage(file: File): Promise<string> {
  if (!file.type || !/^image\/(jpeg|jpg|png|webp|gif)$/i.test(file.type)) {
    throw new Error("يُسمح بإرفاق صور بصيغة JPG أو PNG أو WebP فقط.");
  }
  if (file.size > MAX_SOURCE_FILE_BYTES) {
    throw new Error("حجم الصورة كبير جداً، اختر صورة أقل من 15 ميجابايت.");
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  return new Promise<string>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      try {
        const attempts: Array<[number, number]> = [
          [1080, 0.82],
          [920, 0.72],
          [760, 0.6],
          [600, 0.5],
          [480, 0.42],
        ];
        for (const [maxDim, quality] of attempts) {
          const out = renderCompressedCanvas(img, maxDim, quality);
          if (out.length <= MAX_IMAGE_DATA_URL_CHARS && VALID_IMAGE_URL_RE.test(out)) {
            resolve(out);
            return;
          }
        }
        reject(new Error("تعذّر ضغط الصورة للحجم المطلوب، جرّب صورة أصغر."));
      } catch (err) {
        reject(
          err instanceof Error ? err : new Error("تعذّرت معالجة الصورة المختارة."),
        );
      }
    };
    img.onerror = () =>
      reject(new Error("تعذّرت قراءة هذه الصورة، اختر ملف صورة صالحاً."));
    img.src = rawDataUrl;
  });
}

export const SUPPORT_UPDATED_EVENT = "nearfa-support-updated";
export const SUPPORT_ALERTS_PREF_KEY = "nearfa-support-alerts-enabled-v1";
const SUPPORT_CHAT_OPEN_EVENT = "nearfa-support-chat-open";
let openSupportChatCount = 0;

export function areSupportAlertsEnabled(): boolean {
  try {
    const raw = localStorage.getItem(SUPPORT_ALERTS_PREF_KEY);
    if (raw === null) return true;
    return raw !== "0" && raw !== "false";
  } catch {
    return true;
  }
}

export function setSupportAlertsEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(SUPPORT_ALERTS_PREF_KEY, enabled ? "1" : "0");
  } catch {
    // ignore storage errors
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(SUPPORT_UPDATED_EVENT));
  }
}

export function setSupportChatOpen(isOpen: boolean): void {
  openSupportChatCount = Math.max(0, openSupportChatCount + (isOpen ? 1 : -1));
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(SUPPORT_CHAT_OPEN_EVENT));
  }
}

export function isSupportChatOpen(): boolean {
  return openSupportChatCount > 0;
}

export function onSupportChatOpenChange(cb: () => void): () => void {
  window.addEventListener(SUPPORT_CHAT_OPEN_EVENT, cb);
  return () => window.removeEventListener(SUPPORT_CHAT_OPEN_EVENT, cb);
}

export interface SupportLiveAlert {
  key: string;
  role: "user" | "admin";
  threadId: string;
  title: string;
  preview: string;
  updatedAt: number;
}

export function invalidateMySupportUnreadCache(threadId?: string): void {
  if (threadId) myUnreadFsCache.delete(threadId);
  else myUnreadFsCache.clear();
}

export async function getMySupportUnreadStatus(
  user: AuthUser | null,
  force = false,
): Promise<boolean> {
  await auth.authStateReady().catch(() => {});
  const identity = resolveSupportThreadIdentity(user);
  let unread = false;

  try {
    const headers = await getOptionalUserBearerHeaders(identity);
    const res = await fetch(
      `/api/support/my-thread?threadId=${encodeURIComponent(identity.threadId)}`,
      { headers, cache: "no-store" },
    );
    const ct = res.headers.get("content-type") || "";
    if (res.ok && ct.includes("application/json")) {
      const data = (await res.json()) as { thread?: SupportThread | null };
      if (data.thread?.unreadByUser) unread = true;
    }
  } catch {
    // ignore transient network error
  }

  if (unread) return true;

  if (
    identity.accountType !== "google" ||
    auth.currentUser?.uid !== identity.threadId ||
    !hasFirebaseCloudAccess(auth.currentUser)
  ) {
    return false;
  }

  if (!force) {
    const cached = myUnreadFsCache.get(identity.threadId);
    if (cached && Date.now() - cached.at < SUPPORT_FS_READ_TTL_MS) {
      return cached.unread;
    }
  }

  try {
    const snap = await getDoc(doc(db, SUPPORT_COLLECTION, identity.threadId));
    const fsUnread = snap.exists()
      ? Boolean((snap.data() as Record<string, unknown>).unreadByUser)
      : false;
    myUnreadFsCache.set(identity.threadId, { at: Date.now(), unread: fsUnread });
    return fsUnread;
  } catch {
    return false;
  }
}

export async function getAdminSupportUnreadCount(user: AuthUser | null): Promise<number> {
  const isAdmin = await checkIsModeratorAdmin(user);
  if (!isAdmin) return 0;

  const unreadThreadIds = new Set<string>();

  try {
    const res = await fetchWithAdminToken("/api/admin/support/threads", {
      cache: "no-store",
    });
    if (res.ok) {
      const data = (await res.json()) as { threads?: SupportThread[] };
      if (Array.isArray(data.threads)) {
        for (const t of data.threads) {
          if (t.unreadByAdmin) unreadThreadIds.add(t.threadId);
        }
      }
    }
  } catch {
    // ignore transient fetch failure
  }

  if (adminUnreadFsCache && Date.now() - adminUnreadFsCache.at < SUPPORT_FS_READ_TTL_MS) {
    adminUnreadFsCache.ids.forEach((id) => unreadThreadIds.add(id));
  } else if (db && !isFirestoreQuotaCooldownActive()) {
    try {
      const snap = await getDocs(
        query(
          collection(db, SUPPORT_COLLECTION),
          where("unreadByAdmin", "==", true),
          limit(50),
        ),
      );
      const ids = snap.docs.map((d) => d.id);
      adminUnreadFsCache = { at: Date.now(), ids };
      ids.forEach((id) => unreadThreadIds.add(id));
    } catch (err) {
      markFirestoreQuotaExceeded(err);
    }
  }

  return unreadThreadIds.size;
}

export async function fetchLatestSupportAlert(
  user: AuthUser | null,
  isAdmin: boolean,
): Promise<SupportLiveAlert | null> {
  if (!areSupportAlertsEnabled()) return null;
  await auth.authStateReady().catch(() => {});

  if (isAdmin) {
    let newest: SupportThread | null = null;
    try {
      const res = await fetchWithAdminToken("/api/admin/support/threads", {
        cache: "no-store",
      });
      if (res.ok) {
        const data = (await res.json()) as { threads?: SupportThread[] };
        if (Array.isArray(data.threads)) {
          for (const t of data.threads) {
            if (t.unreadByAdmin && (!newest || t.updatedAt > newest.updatedAt)) {
              newest = t;
            }
          }
        }
      }
    } catch {
      // ignore transient error
    }

    if (!newest && db && !isFirestoreQuotaCooldownActive()) {
      const now = Date.now();
      const needFs = !adminThreadsFsCache || now - adminThreadsFsCache.at >= 45_000;
      let fsList = adminThreadsFsCache?.threads ?? [];
      if (needFs) {
        try {
          const snap = await getDocs(
            query(
              collection(db, SUPPORT_COLLECTION),
              where("unreadByAdmin", "==", true),
              limit(20),
            ),
          );
          fsList = snap.docs.map((d) =>
            mapThreadDoc(d.id, d.data() as Record<string, unknown>),
          );
          adminThreadsFsCache = { at: now, threads: fsList };
          adminUnreadFsCache = { at: now, ids: fsList.map((t) => t.threadId) };
          if (fsList.length > 0) mirrorSupportToServerAdmin({ threads: fsList });
        } catch (err) {
          markFirestoreQuotaExceeded(err);
        }
      }
      for (const t of fsList) {
        if (t.unreadByAdmin && (!newest || t.updatedAt > newest.updatedAt)) {
          newest = t;
        }
      }
    }

    if (!newest) return null;
    return {
      key: `admin:${newest.threadId}:${newest.updatedAt}:${newest.messageCount}`,
      role: "admin",
      threadId: newest.threadId,
      title: `رسالة جديدة من ${newest.userName || "مستخدم"}`,
      preview: newest.lastMessagePreview || "اضغط لفتح المحادثة والرد",
      updatedAt: newest.updatedAt,
    };
  }

  const identity = resolveSupportThreadIdentity(user);
  let thread: SupportThread | null = null;
  try {
    const headers = await getOptionalUserBearerHeaders(identity);
    const res = await fetch(
      `/api/support/my-thread?threadId=${encodeURIComponent(identity.threadId)}`,
      { headers, cache: "no-store" },
    );
    const ct = res.headers.get("content-type") || "";
    if (res.ok && ct.includes("application/json")) {
      const data = (await res.json()) as { thread?: SupportThread | null };
      if (data.thread?.unreadByUser) thread = data.thread;
    }
  } catch {
    // ignore transient error
  }

  if (
    !thread &&
    identity.accountType === "google" &&
    auth.currentUser?.uid === identity.threadId &&
    hasFirebaseCloudAccess(auth.currentUser)
  ) {
    const cached = myUnreadFsCache.get(identity.threadId);
    const shouldQuery = !cached || Date.now() - cached.at >= 45_000;
    if (shouldQuery) {
      try {
        const snap = await getDoc(doc(db, SUPPORT_COLLECTION, identity.threadId));
        if (snap.exists()) {
          const mapped = mapThreadDoc(snap.id, snap.data() as Record<string, unknown>);
          myUnreadFsCache.set(identity.threadId, {
            at: Date.now(),
            unread: mapped.unreadByUser,
          });
          if (mapped.unreadByUser) thread = mapped;
        } else {
          myUnreadFsCache.set(identity.threadId, { at: Date.now(), unread: false });
        }
      } catch {
        // ignore
      }
    }
  }

  if (!thread || !thread.unreadByUser) return null;
  return {
    key: `user:${thread.threadId}:${thread.updatedAt}:${thread.messageCount}`,
    role: "user",
    threadId: thread.threadId,
    title: "ردّ عليك المطوّر",
    preview: thread.lastMessagePreview || "لديك رد جديد من المطوّر",
    updatedAt: thread.updatedAt,
  };
}

export function subscribeMySupportThread(
  user: AuthUser | null,
  callbacks: {
    onThread: (thread: SupportThread | null) => void;
    onMessages: (messages: SupportMessage[]) => void;
    onError?: (message: string) => void;
  },
): () => void {
  const identity = resolveSupportThreadIdentity(user);
  const { threadId } = identity;

  let disposed = false;
  let fsThread: SupportThread | null = null;
  let srvThread: SupportThread | null = null;
  let fsMessages: SupportMessage[] = [];
  let srvMessages: SupportMessage[] = [];

  const emitMerged = () => {
    if (disposed) return;
    const latestThread =
      fsThread && srvThread
        ? fsThread.updatedAt >= srvThread.updatedAt
          ? fsThread
          : srvThread
        : (srvThread ?? fsThread);
    callbacks.onThread(latestThread);
    callbacks.onMessages(mergeMessages(fsMessages, srvMessages));
  };

  const fetchServerThread = async () => {
    try {
      const headers = await getOptionalUserBearerHeaders(identity);
      const res = await fetch(
        `/api/support/my-thread?threadId=${encodeURIComponent(threadId)}`,
        { headers, cache: "no-store" },
      );
      if (!res.ok || disposed) return;
      const payload = (await res.json()) as {
        thread?: SupportThread | null;
        messages?: SupportMessage[];
      };
      srvThread = payload.thread ?? null;
      srvMessages = Array.isArray(payload.messages) ? payload.messages : [];
      emitMerged();
    } catch {
      // ignore transient network failure
    }
  };

  // One-time cached Firestore hydration (verified Google accounts only; quick accounts use authenticated server routes)
  const hydrateFirestoreOnce = async () => {
    if (
      identity.accountType !== "google" ||
      auth.currentUser?.uid !== threadId ||
      !hasFirebaseCloudAccess(auth.currentUser) ||
      !db ||
      isFirestoreQuotaCooldownActive()
    ) {
      return;
    }
    const cached = myThreadFsCache.get(threadId);
    if (cached && Date.now() - cached.at < SUPPORT_FS_READ_TTL_MS) {
      fsThread = cached.thread;
      fsMessages = cached.messages;
      emitMerged();
      return;
    }
    try {
      const snap = await getDoc(doc(db, SUPPORT_COLLECTION, threadId));
      if (disposed) return;
      if (!snap.exists()) {
        fsThread = null;
        fsMessages = [];
        myThreadFsCache.set(threadId, { at: Date.now(), thread: null, messages: [] });
        emitMerged();
        return;
      }
      fsThread = mapThreadDoc(snap.id, snap.data() as Record<string, unknown>);
      const msgSnap = await getDocs(
        query(
          collection(db, SUPPORT_COLLECTION, threadId, "messages"),
          orderBy("createdAt", "asc"),
          limit(100),
        ),
      );
      if (disposed) return;
      fsMessages = msgSnap.docs.map((d) =>
        mapMessageDoc(d.id, d.data() as Record<string, unknown>),
      );
      myThreadFsCache.set(threadId, { at: Date.now(), thread: fsThread, messages: fsMessages });
      emitMerged();
    } catch (err) {
      markFirestoreQuotaExceeded(err);
      emitMerged();
    }
  };

  void fetchServerThread();
  void hydrateFirestoreOnce();

  const pollTimer = setInterval(() => {
    if (document.visibilityState === "visible") {
      void fetchServerThread();
    }
  }, 12_000);

  return () => {
    disposed = true;
    clearInterval(pollTimer);
  };
}

export async function markSupportThreadReadByUser(
  threadId: string,
  user: AuthUser | null = null,
): Promise<void> {
  if (!threadId) return;
  const identity = resolveSupportThreadIdentity(user);
  myUnreadFsCache.set(threadId, { at: Date.now(), unread: false });

  const cachedThread = myThreadFsCache.get(threadId);
  if (cachedThread?.thread) {
    myThreadFsCache.set(threadId, {
      ...cachedThread,
      thread: { ...cachedThread.thread, unreadByUser: false },
    });
  }
  adminThreadsFsCache = null;

  const headers = await getOptionalUserBearerHeaders(identity);
  await fetch("/api/support/my-thread/read", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify({ threadId }),
  }).catch(() => {});

  if (
    identity.accountType === "google" &&
    auth.currentUser?.uid === threadId &&
    hasFirebaseCloudAccess(auth.currentUser)
  ) {
    await updateDoc(doc(db, SUPPORT_COLLECTION, threadId), {
      unreadByUser: false,
      updatedAt: serverTimestamp(),
    }).catch(() => {});
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(SUPPORT_UPDATED_EVENT));
  }
}

export async function sendUserSupportMessage(params: {
  user: AuthUser | null;
  profile: UserProfile | null;
  activeLang?: string;
  text: string;
  imageFile?: File | null;
}): Promise<{ message: SupportMessage; thread: SupportThread }> {
  await auth.authStateReady().catch(() => {});
  const cleanText = params.text.trim().slice(0, 2000);
  if (!cleanText && !params.imageFile) {
    throw new Error("اكتب رسالتك أو أرفق صورة قبل الإرسال.");
  }

  // Fast-timeout client ban check (server also enforces bans authoritatively in <1ms)
  const banCheck = await Promise.race([
    checkAuthorBanStatus(params.user).catch(() => ({ banned: false, reason: "" })),
    new Promise<{ banned: boolean; reason?: string }>((resolve) =>
      setTimeout(() => resolve({ banned: false }), 1500),
    ),
  ]);
  if (banCheck.banned) {
    throw new Error(
      `حسابك محظور من المراسلة والنشر (${banCheck.reason || "مخالفة معايير التطبيق"}).`,
    );
  }

  let imageDataUrl: string | undefined;
  if (params.imageFile) {
    imageDataUrl = await compressSupportImage(params.imageFile);
  }

  const identity = resolveSupportThreadIdentity(params.user);
  const userName = cleanDisplayName(params.profile, params.user);
  const userAvatar = cleanUserAvatar(params.profile);
  const userLang = params.activeLang?.trim().slice(0, 12);
  const userCountry = detectBrowserCountryCode();
  const preview = cleanMessagePreview(cleanText, Boolean(imageDataUrl));
  const messageId = makeMessageId();
  const now = Date.now();

  // 1) Guaranteed fast delivery to unified backend server route (~20ms)
  let serverDelivered = false;
  let serverErrorMessage: string | null = null;
  let returnedThread: SupportThread | null = null;
  let returnedMessage: SupportMessage | null = null;

  try {
    const headers = await getOptionalUserBearerHeaders(identity);
    const res = await fetch("/api/support/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify({
        threadId: identity.threadId,
        userName,
        userAvatar,
        userLang,
        userCountry,
        text: cleanText,
        imageDataUrl,
        messageId,
      }),
    });
    if (res.ok) {
      serverDelivered = true;
      const body = (await res.json().catch(() => ({}))) as {
        thread?: SupportThread;
        message?: SupportMessage;
      };
      if (body.thread) returnedThread = body.thread;
      if (body.message) returnedMessage = body.message;
    } else {
      const errBody = (await res.json().catch(() => ({}))) as { error?: string };
      serverErrorMessage = errBody.error || null;
      if (res.status === 403 && serverErrorMessage) {
        throw new Error(serverErrorMessage);
      }
    }
  } catch (err) {
    if (err instanceof Error && serverErrorMessage && err.message === serverErrorMessage) {
      throw err;
    }
  }

  const mirrorToFirestore = async (includeHeavyMediaInFs: boolean): Promise<boolean> => {
    if (
      identity.accountType !== "google" ||
      auth.currentUser?.uid !== identity.threadId ||
      !hasFirebaseCloudAccess(auth.currentUser)
    ) {
      return false;
    }
    try {
      const threadRef = doc(db, SUPPORT_COLLECTION, identity.threadId);
      const msgRef = doc(db, SUPPORT_COLLECTION, identity.threadId, "messages", messageId);
      const existingSnap = await getDoc(threadRef);
      const batch = writeBatch(db);

      const fsMsgText =
        cleanText ||
        (imageDataUrl && !includeHeavyMediaInFs ? "📷 صورة مرفقة" : "");

      const resolvedCountry = returnedThread?.userCountry || userCountry;

      if (!existingSnap.exists()) {
        batch.set(threadRef, {
          threadId: identity.threadId,
          userId: identity.threadId,
          userName,
          ...(includeHeavyMediaInFs && userAvatar ? { userAvatar } : {}),
          ...(userLang ? { userLang } : {}),
          ...(resolvedCountry ? { userCountry: resolvedCountry } : {}),
          accountType: identity.accountType,
          status: "open",
          lastMessagePreview: preview,
          lastSenderRole: "user",
          messageCount: 1,
          unreadByAdmin: true,
          unreadByUser: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.update(threadRef, {
          userName,
          ...(includeHeavyMediaInFs && userAvatar ? { userAvatar } : {}),
          ...(userLang ? { userLang } : {}),
          ...(resolvedCountry ? { userCountry: resolvedCountry } : {}),
          status: "open",
          lastMessagePreview: preview,
          lastSenderRole: "user",
          messageCount: increment(1),
          unreadByAdmin: true,
          unreadByUser: false,
          updatedAt: serverTimestamp(),
        });
      }

      batch.set(msgRef, {
        messageId,
        threadId: identity.threadId,
        senderId: identity.senderId,
        senderName: userName,
        senderRole: "user",
        text: fsMsgText,
        ...(includeHeavyMediaInFs && imageDataUrl ? { imageDataUrl } : {}),
        createdAt: serverTimestamp(),
      });

      await batch.commit();
      myThreadFsCache.delete(identity.threadId);
      adminThreadsFsCache = null;
      adminUnreadFsCache = null;
      return true;
    } catch {
      return false;
    }
  };

  // 2) If Express server already persisted the message, mirror compact text to Firestore in the background
  // so consecutive messages NEVER block or stall on Firestore retries.
  let firestoreDelivered = false;
  if (serverDelivered) {
    void mirrorToFirestore(false);
  } else {
    firestoreDelivered = await Promise.race([
      mirrorToFirestore(true),
      new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 6000)),
    ]);
  }

  if (!serverDelivered && !firestoreDelivered) {
    throw new Error(
      serverErrorMessage || "تعذّر إرسال رسالتك حالياً، تحقق من اتصال الإنترنت وحاول مرة أخرى.",
    );
  }

  const finalMessage: SupportMessage = returnedMessage ?? {
    messageId,
    threadId: identity.threadId,
    senderId: identity.senderId,
    senderName: userName,
    senderRole: "user",
    text: cleanText,
    ...(imageDataUrl ? { imageDataUrl } : {}),
    createdAt: now,
  };

  const finalThread: SupportThread = returnedThread ?? {
    threadId: identity.threadId,
    userId: identity.threadId,
    userName,
    ...(userAvatar ? { userAvatar } : {}),
    ...(userLang ? { userLang } : {}),
    ...(userCountry ? { userCountry } : {}),
    accountType: identity.accountType,
    status: "open",
    lastMessagePreview: preview,
    lastSenderRole: "user",
    messageCount: 1,
    unreadByAdmin: true,
    unreadByUser: false,
    createdAt: now,
    updatedAt: now,
  };

  return { message: finalMessage, thread: finalThread };
}

/* ---------- Developer Admin Inbox & Reply Operations ---------- */

export async function fetchAllSupportThreadsAdminNow(): Promise<SupportThread[]> {
  let srvThreads: SupportThread[] = [];
  let fsThreads: SupportThread[] = [];
  let serverOk = false;
  let fsOk = false;
  let lastErrorMsg: string | null = null;

  try {
    const res = await fetchWithAdminToken("/api/admin/support/threads", {
      cache: "no-store",
    });
    if (res.ok) {
      serverOk = true;
      const data = (await res.json()) as { threads?: SupportThread[] };
      if (Array.isArray(data.threads)) srvThreads = data.threads;
    } else {
      const errBody = (await res.json().catch(() => null)) as { error?: string } | null;
      if (errBody?.error) lastErrorMsg = errBody.error;
    }
  } catch (err) {
    if (err instanceof Error && err.message) lastErrorMsg = err.message;
  }

  if (db && !isFirestoreQuotaCooldownActive()) {
    try {
      const snap = await getDocs(
        query(collection(db, SUPPORT_COLLECTION), orderBy("updatedAt", "desc"), limit(80)),
      );
      fsOk = true;
      fsThreads = snap.docs.map((d) =>
        mapThreadDoc(d.id, d.data() as Record<string, unknown>),
      );
      if (fsThreads.length > 0) {
        adminThreadsFsCache = { at: Date.now(), threads: fsThreads };
        mirrorSupportToServerAdmin({ threads: fsThreads });
      }
    } catch (err) {
      markFirestoreQuotaExceeded(err);
    }
  }

  if (!serverOk && !fsOk) {
    throw new Error(lastErrorMsg || "تعذّر تحميل محادثات المستخدمين حالياً.");
  }

  return mergeThreads(fsThreads, srvThreads);
}

export function subscribeAllSupportThreadsAdmin(callbacks: {
  onThreads: (threads: SupportThread[]) => void;
  onError?: (message: string) => void;
}): () => void {
  let disposed = false;
  let fsThreads: SupportThread[] = [];
  let srvThreads: SupportThread[] = [];
  let serverSettled = false;
  let fsSettled = false;
  let serverOk = false;
  let fsOk = false;
  let lastErrorMsg: string | null = null;

  const emitOrReport = () => {
    if (disposed) return;
    if (serverOk || fsOk) {
      callbacks.onThreads(mergeThreads(fsThreads, srvThreads));
      return;
    }
    if (serverSettled && fsSettled) {
      callbacks.onError?.(lastErrorMsg || "تعذّر تحميل محادثات المستخدمين حالياً.");
    }
  };

  const fetchServerInbox = async () => {
    try {
      const res = await fetchWithAdminToken("/api/admin/support/threads", {
        cache: "no-store",
      });
      if (disposed) return;
      serverSettled = true;
      if (res.ok) {
        serverOk = true;
        const payload = (await res.json()) as { threads?: SupportThread[] };
        srvThreads = Array.isArray(payload.threads) ? payload.threads : [];
      } else {
        const errBody = (await res.json().catch(() => null)) as { error?: string } | null;
        if (errBody?.error) lastErrorMsg = errBody.error;
      }
    } catch (err) {
      if (disposed) return;
      serverSettled = true;
      if (err instanceof Error && err.message) {
        lastErrorMsg = lastErrorMsg || err.message;
      }
    }
    emitOrReport();
  };

  // Single cached Firestore hydration (no continuous onSnapshot listener)
  const hydrateFirestoreInboxOnce = async () => {
    if (adminThreadsFsCache && Date.now() - adminThreadsFsCache.at < SUPPORT_FS_READ_TTL_MS) {
      fsSettled = true;
      fsOk = true;
      fsThreads = adminThreadsFsCache.threads;
      emitOrReport();
      return;
    }
    if (!db || isFirestoreQuotaCooldownActive()) {
      fsSettled = true;
      emitOrReport();
      return;
    }
    try {
      const snap = await getDocs(
        query(collection(db, SUPPORT_COLLECTION), orderBy("updatedAt", "desc"), limit(80)),
      );
      if (disposed) return;
      fsSettled = true;
      fsOk = true;
      fsThreads = snap.docs.map((d) =>
        mapThreadDoc(d.id, d.data() as Record<string, unknown>),
      );
      adminThreadsFsCache = { at: Date.now(), threads: fsThreads };
      if (fsThreads.length > 0) {
        mirrorSupportToServerAdmin({ threads: fsThreads });
      }
    } catch (err) {
      if (disposed) return;
      fsSettled = true;
      markFirestoreQuotaExceeded(err);
    }
    emitOrReport();
  };

  void fetchServerInbox();
  void hydrateFirestoreInboxOnce();
  const pollTimer = setInterval(() => {
    if (document.visibilityState === "visible") {
      void fetchServerInbox();
    }
  }, 12_000);

  return () => {
    disposed = true;
    clearInterval(pollTimer);
  };
}

export function subscribeThreadMessagesAdmin(
  threadId: string,
  callbacks: {
    onMessages: (messages: SupportMessage[]) => void;
    onError?: (message: string) => void;
  },
): () => void {
  let disposed = false;
  let fsMessages: SupportMessage[] = [];
  let srvMessages: SupportMessage[] = [];
  let serverSettled = false;
  let fsSettled = false;
  let serverOk = false;
  let fsOk = false;
  let lastErrorMsg: string | null = null;

  const emitOrReport = () => {
    if (disposed) return;
    if (serverOk || fsOk) {
      callbacks.onMessages(mergeMessages(fsMessages, srvMessages));
      return;
    }
    if (serverSettled && fsSettled) {
      callbacks.onError?.(lastErrorMsg || "تعذّر تحميل رسائل هذه المحادثة.");
    }
  };

  const fetchServerMsgs = async () => {
    try {
      const res = await fetchWithAdminToken(
        `/api/admin/support/threads/${encodeURIComponent(threadId)}/messages`,
        {
          cache: "no-store",
        },
      );
      if (disposed) return;
      serverSettled = true;
      if (res.ok) {
        serverOk = true;
        const payload = (await res.json()) as { messages?: SupportMessage[] };
        srvMessages = Array.isArray(payload.messages) ? payload.messages : [];
      } else {
        const errBody = (await res.json().catch(() => null)) as { error?: string } | null;
        if (errBody?.error) lastErrorMsg = errBody.error;
      }
    } catch (err) {
      if (disposed) return;
      serverSettled = true;
      if (err instanceof Error && err.message) {
        lastErrorMsg = lastErrorMsg || err.message;
      }
    }
    emitOrReport();
  };

  const hydrateFirestoreMsgsOnce = async () => {
    const cached = adminMsgsFsCache.get(threadId);
    if (cached && Date.now() - cached.at < SUPPORT_FS_READ_TTL_MS) {
      fsSettled = true;
      fsOk = true;
      fsMessages = cached.messages;
      emitOrReport();
      return;
    }
    if (!db || isFirestoreQuotaCooldownActive()) {
      fsSettled = true;
      emitOrReport();
      return;
    }
    try {
      const snap = await getDocs(
        query(
          collection(db, SUPPORT_COLLECTION, threadId, "messages"),
          orderBy("createdAt", "asc"),
          limit(100),
        ),
      );
      if (disposed) return;
      fsSettled = true;
      fsOk = true;
      fsMessages = snap.docs.map((d) =>
        mapMessageDoc(d.id, d.data() as Record<string, unknown>),
      );
      adminMsgsFsCache.set(threadId, { at: Date.now(), messages: fsMessages });
      if (fsMessages.length > 0) {
        mirrorSupportToServerAdmin({ threadId, messages: fsMessages });
      }
    } catch (err) {
      if (disposed) return;
      fsSettled = true;
      markFirestoreQuotaExceeded(err);
    }
    emitOrReport();
  };

  void fetchServerMsgs();
  void hydrateFirestoreMsgsOnce();
  const pollTimer = setInterval(() => {
    if (document.visibilityState === "visible") {
      void fetchServerMsgs();
    }
  }, 10_000);

  return () => {
    disposed = true;
    clearInterval(pollTimer);
  };
}

export async function markSupportThreadReadByAdmin(threadId: string): Promise<void> {
  if (adminUnreadFsCache) {
    adminUnreadFsCache = {
      at: adminUnreadFsCache.at,
      ids: adminUnreadFsCache.ids.filter((id) => id !== threadId),
    };
  }
  adminThreadsFsCache = null;
  try {
    await fetchWithAdminToken(`/api/admin/support/threads/${encodeURIComponent(threadId)}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ unreadByAdmin: false }),
    }).catch(() => {});
  } catch {
    // ignore
  }
  if (db && !isFirestoreQuotaCooldownActive()) {
    await updateDoc(doc(db, SUPPORT_COLLECTION, threadId), {
      unreadByAdmin: false,
      updatedAt: serverTimestamp(),
    }).catch((err) => {
      markFirestoreQuotaExceeded(err);
    });
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(SUPPORT_UPDATED_EVENT));
  }
}

export async function setSupportThreadStatusAdmin(
  threadId: string,
  status: SupportThreadStatus,
): Promise<void> {
  let serverOk = false;
  try {
    const res = await fetchWithAdminToken(`/api/admin/support/threads/${encodeURIComponent(threadId)}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ status, unreadByAdmin: false }),
    });
    serverOk = res.ok;
  } catch {
    // fallback to Firestore below
  }

  let fsOk = false;
  if (db && !isFirestoreQuotaCooldownActive()) {
    try {
      await updateDoc(doc(db, SUPPORT_COLLECTION, threadId), {
        status,
        unreadByAdmin: false,
        updatedAt: serverTimestamp(),
      });
      fsOk = true;
    } catch (err) {
      markFirestoreQuotaExceeded(err);
    }
  }

  if (!serverOk && !fsOk) {
    throw new Error("تعذّر تحديث حالة المحادثة حالياً.");
  }
}

export async function sendDeveloperReply(params: {
  threadId: string;
  text: string;
  imageFile?: File | null;
}): Promise<{ message: SupportMessage; thread: SupportThread | null }> {
  await getAdminIdToken();
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) {
    throw new Error("يجب تسجيل الدخول بحساب المطوّر عبر Google للرد.");
  }

  const cleanText = params.text.trim().slice(0, 2000);
  if (!cleanText && !params.imageFile) {
    throw new Error("اكتب رداً أو أرفق صورة قبل الإرسال.");
  }

  let imageDataUrl: string | undefined;
  if (params.imageFile) {
    imageDataUrl = await compressSupportImage(params.imageFile);
  }

  const preview = cleanMessagePreview(cleanText, Boolean(imageDataUrl));
  const messageId = makeMessageId();
  const now = Date.now();

  let serverDelivered = false;
  let returnedThread: SupportThread | null = null;
  let returnedMessage: SupportMessage | null = null;
  try {
    const res = await fetchWithAdminToken(
      `/api/admin/support/threads/${encodeURIComponent(params.threadId)}/reply`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: cleanText,
          imageDataUrl,
          messageId,
        }),
      },
    );
    if (res.ok) {
      serverDelivered = true;
      const body = (await res.json().catch(() => ({}))) as {
        thread?: SupportThread;
        message?: SupportMessage;
      };
      if (body.thread) returnedThread = body.thread;
      if (body.message) returnedMessage = body.message;
    }
  } catch {
    // fallback to Firestore
  }

  const mirrorReplyToFirestore = async (includeHeavyMediaInFs: boolean): Promise<boolean> => {
    if (!db || isFirestoreQuotaCooldownActive()) return false;
    try {
      const threadRef = doc(db, SUPPORT_COLLECTION, params.threadId);
      const msgRef = doc(db, SUPPORT_COLLECTION, params.threadId, "messages", messageId);
      const fsReplyText =
        cleanText ||
        (imageDataUrl && !includeHeavyMediaInFs ? "📷 صورة مرفقة" : "");
      const batch = writeBatch(db);
      batch.set(msgRef, {
        messageId,
        threadId: params.threadId,
        senderId: fbUser.uid,
        senderName: "المطوّر",
        senderRole: "admin",
        text: fsReplyText,
        ...(includeHeavyMediaInFs && imageDataUrl ? { imageDataUrl } : {}),
        createdAt: serverTimestamp(),
      });
      batch.update(threadRef, {
        lastMessagePreview: preview,
        lastSenderRole: "admin",
        messageCount: increment(1),
        unreadByAdmin: false,
        unreadByUser: true,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      adminMsgsFsCache.delete(params.threadId);
      adminThreadsFsCache = null;
      return true;
    } catch (err) {
      markFirestoreQuotaExceeded(err);
      return false;
    }
  };

  let fsDelivered = false;
  if (serverDelivered) {
    void mirrorReplyToFirestore(false);
  } else {
    fsDelivered = await Promise.race([
      mirrorReplyToFirestore(true),
      new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 6000)),
    ]);
  }

  if (!serverDelivered && !fsDelivered) {
    throw new Error("تعذّر إرسال رد المطوّر حالياً، حاول مرة أخرى.");
  }

  const finalMessage: SupportMessage = returnedMessage ?? {
    messageId,
    threadId: params.threadId,
    senderId: fbUser.uid,
    senderName: "المطوّر",
    senderRole: "admin",
    text: cleanText,
    ...(imageDataUrl ? { imageDataUrl } : {}),
    createdAt: now,
  };

  return { message: finalMessage, thread: returnedThread };
}

export async function toggleSupportMessageReaction(params: {
  user: AuthUser | null;
  threadId: string;
  messageId: string;
  role: SupportSenderRole;
  emoji: string;
}): Promise<boolean> {
  const nextEmoji = params.emoji.trim();
  const isAdminRole = params.role === "admin";
  let serverOk = false;

  try {
    if (isAdminRole) {
      const res = await fetchWithAdminToken(
        `/api/admin/support/threads/${encodeURIComponent(params.threadId)}/messages/${encodeURIComponent(params.messageId)}/react`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ emoji: nextEmoji }),
        },
      );
      serverOk = res.ok;
    } else {
      const identity = resolveSupportThreadIdentity(params.user);
      const headers = await getOptionalUserBearerHeaders(identity);
      const res = await fetch(
        `/api/support/messages/${encodeURIComponent(params.messageId)}/react`,
        {
          method: "POST",
          headers: { ...headers, "Content-Type": "application/json" },
          body: JSON.stringify({ threadId: params.threadId, emoji: nextEmoji }),
        },
      );
      serverOk = res.ok;
    }
  } catch {
    // fallback to Firestore
  }

  let fsOk = false;
  if (
    db &&
    !isFirestoreQuotaCooldownActive() &&
    (isAdminRole ||
      (auth.currentUser?.uid === params.threadId && hasFirebaseCloudAccess(auth.currentUser)))
  ) {
    try {
      const msgRef = doc(db, SUPPORT_COLLECTION, params.threadId, "messages", params.messageId);
      await updateDoc(msgRef, {
        [`reactions.${params.role}`]: nextEmoji,
      });
      adminMsgsFsCache.delete(params.threadId);
      myThreadFsCache.delete(params.threadId);
      fsOk = true;
    } catch (err) {
      markFirestoreQuotaExceeded(err);
    }
  }

  if (serverOk || fsOk) {
    adminMsgsFsCache.delete(params.threadId);
    myThreadFsCache.delete(params.threadId);
  }
  return serverOk || fsOk;
}

export async function deleteSupportThreadAdmin(threadId: string): Promise<void> {
  let serverOk = false;
  try {
    const res = await fetchWithAdminToken(`/api/admin/support/threads/${encodeURIComponent(threadId)}`, {
      method: "DELETE",
    });
    serverOk = res.ok;
  } catch {
    // continue
  }

  let fsOk = false;
  if (db && !isFirestoreQuotaCooldownActive()) {
    try {
      const msgsSnap = await getDocs(
        query(collection(db, SUPPORT_COLLECTION, threadId, "messages"), limit(450)),
      );
      const batch = writeBatch(db);
      msgsSnap.docs.forEach((d) => batch.delete(d.ref));
      batch.delete(doc(db, SUPPORT_COLLECTION, threadId));
      await batch.commit();
      fsOk = true;
    } catch (err) {
      markFirestoreQuotaExceeded(err);
    }
  }

  // Clear all local caches immediately even if one backend already had the thread deleted
  adminMsgsFsCache.delete(threadId);
  myThreadFsCache.delete(threadId);
  myUnreadFsCache.delete(threadId);
  adminThreadsFsCache = adminThreadsFsCache
    ? {
        at: adminThreadsFsCache.at,
        threads: adminThreadsFsCache.threads.filter((t) => t.threadId !== threadId),
      }
    : null;
  adminUnreadFsCache = adminUnreadFsCache
    ? {
        at: adminUnreadFsCache.at,
        ids: adminUnreadFsCache.ids.filter((id) => id !== threadId),
      }
    : null;

  if (!serverOk && !fsOk) {
    throw new Error("تعذّر حذف المحادثة حالياً.");
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(SUPPORT_UPDATED_EVENT));
  }
}

export async function sendDirectMessageToUserAdmin(params: {
  targetUserId: string;
  targetName: string;
  targetAvatar?: string;
  targetLang?: string;
  accountType?: SupportAccountType;
  text: string;
}): Promise<{ message: SupportMessage; thread: SupportThread | null }> {
  await getAdminIdToken();
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) {
    throw new Error("يجب تسجيل الدخول بحساب المطوّر عبر Google لإرسال رسالة.");
  }

  const targetUid = params.targetUserId.trim();
  if (!/^[a-zA-Z0-9_-]{3,128}$/.test(targetUid) || targetUid === "guest") {
    throw new Error("معرّف المستخدم غير صالح.");
  }

  const cleanText = params.text.trim().slice(0, 2000);
  if (!cleanText) {
    throw new Error("اكتب نص الرسالة قبل الإرسال.");
  }

  const messageId = makeMessageId();
  const preview = cleanMessagePreview(cleanText, false);
  const safeUserName =
    (params.targetName.replace(/@.*/g, "").replace(/[\r\n\t]+/g, " ").trim() || "متعلّم nearfa").slice(0, 40);
  const safeAvatar =
    params.targetAvatar && params.targetAvatar.length <= 16_000
      ? params.targetAvatar
      : undefined;
  const safeLang =
    typeof params.targetLang === "string" && params.targetLang.trim()
      ? params.targetLang.trim().slice(0, 12)
      : "en";
  const accountType: SupportAccountType =
    params.accountType ?? (QUICK_ID_RE.test(targetUid) ? "quick" : "google");

  // 1) Guaranteed Express server persistence first (0 Firestore read dependency)
  let serverDelivered = false;
  let returnedThread: SupportThread | null = null;
  let returnedMessage: SupportMessage | null = null;
  try {
    const res = await fetchWithAdminToken(
      `/api/admin/support/threads/${encodeURIComponent(targetUid)}/reply`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: cleanText,
          messageId,
          userName: safeUserName,
          userAvatar: safeAvatar,
          userLang: safeLang,
          accountType,
        }),
      },
    );
    if (res.ok) {
      serverDelivered = true;
      const body = (await res.json().catch(() => ({}))) as {
        thread?: SupportThread;
        message?: SupportMessage;
      };
      if (body.thread) returnedThread = body.thread;
      if (body.message) returnedMessage = body.message;
    }
  } catch {
    // fallback to Firestore
  }

  // 2) Best-effort Firestore mirror (non-blocking if Express succeeded)
  const mirrorToFirestore = async (): Promise<boolean> => {
    if (!db || isFirestoreQuotaCooldownActive()) return false;
    try {
      const threadRef = doc(db, SUPPORT_COLLECTION, targetUid);
      const existingSnap = await getDoc(threadRef).catch(() => null);
      const batch = writeBatch(db);
      if (existingSnap && existingSnap.exists()) {
        batch.update(threadRef, {
          lastMessagePreview: preview,
          lastSenderRole: "admin",
          messageCount: increment(1),
          unreadByAdmin: false,
          unreadByUser: true,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(threadRef, {
          threadId: targetUid,
          userId: targetUid,
          userName: safeUserName,
          ...(safeAvatar ? { userAvatar: safeAvatar } : {}),
          userLang: safeLang,
          accountType,
          status: "open",
          lastMessagePreview: preview,
          lastSenderRole: "admin",
          messageCount: 1,
          unreadByAdmin: false,
          unreadByUser: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      batch.set(doc(db, SUPPORT_COLLECTION, targetUid, "messages", messageId), {
        messageId,
        threadId: targetUid,
        senderId: fbUser.uid,
        senderName: "المطوّر",
        senderRole: "admin",
        text: cleanText,
        createdAt: serverTimestamp(),
      });
      await batch.commit();
      adminMsgsFsCache.delete(targetUid);
      adminThreadsFsCache = null;
      myUnreadFsCache.delete(targetUid);
      return true;
    } catch (err) {
      markFirestoreQuotaExceeded(err);
      return false;
    }
  };

  let fsDelivered = false;
  if (serverDelivered) {
    void mirrorToFirestore();
  } else {
    fsDelivered = await mirrorToFirestore();
  }

  if (!serverDelivered && !fsDelivered) {
    throw new Error("تعذّر إرسال الرسالة للمستخدم حالياً، حاول مرة أخرى.");
  }

  window.dispatchEvent(new Event(SUPPORT_UPDATED_EVENT));

  const now = Date.now();
  return {
    message: returnedMessage ?? {
      messageId,
      threadId: targetUid,
      senderId: fbUser.uid,
      senderName: "المطوّر",
      senderRole: "admin",
      text: cleanText,
      createdAt: now,
    },
    thread: returnedThread ?? {
      threadId: targetUid,
      userId: targetUid,
      userName: safeUserName,
      ...(safeAvatar ? { userAvatar: safeAvatar } : {}),
      userLang: safeLang,
      accountType,
      status: "open",
      lastMessagePreview: preview,
      lastSenderRole: "admin",
      messageCount: 1,
      unreadByAdmin: false,
      unreadByUser: true,
      createdAt: now,
      updatedAt: now,
    },
  };
}
