import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
} from "firebase/firestore";
import { isPrimaryAdminEmail, STORY_REPORTS_MODERATOR_EMAIL } from "./communityStories";
import { auth, db, isFirestoreBlocked, recordFirestoreError } from "./firebase";

export type ModChatRole = "dev" | "mod";

export interface ModChatMessage {
  id: string;
  senderRole: ModChatRole;
  senderEmail: string;
  senderName: string;
  text: string;
  imageDataUrl?: string;
  createdAt: number;
}

export interface ModChatSnapshot {
  messages: ModChatMessage[];
  unreadCount: number;
  otherLastReadAt: number;
  myRole: ModChatRole;
}

const MOD_EMAIL = STORY_REPORTS_MODERATOR_EMAIL;
const CHAT_META_DOC = () => doc(db, "dev_mod_chat", "main");
const CHAT_MESSAGES_COL = () => collection(db, "dev_mod_chat", "main", "messages");
const SAFE_IMAGE_DATA_URL_RE = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i;
const MAX_IMAGE_DATA_URL_LEN = 480_000;
const MAX_TEXT_LEN = 2000;

function toEpochMs(val: unknown): number {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (val instanceof Timestamp) return val.toMillis();
  if (val && typeof val === "object" && "toMillis" in val && typeof (val as { toMillis?: unknown }).toMillis === "function") {
    return Number((val as { toMillis: () => number }).toMillis()) || 0;
  }
  return 0;
}

function resolveVerifiedChatIdentity(): { role: ModChatRole; email: string } | null {
  const fb = auth.currentUser;
  if (!fb || !fb.emailVerified) return null;
  const email = (fb.email || "").trim().toLowerCase();
  if (isPrimaryAdminEmail(email)) return { role: "dev", email };
  if (email === MOD_EMAIL) return { role: "mod", email };
  return null;
}

function makeMessageId(): string {
  const rand =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  return `m_${Date.now()}_${rand}`;
}

const MOD_CHAT_UNREAD_CACHE_KEY = "nearfa-mod-chat-unread-v1";
const MOD_CHAT_UNREAD_TTL_MS = 60 * 60 * 1000;

function readModUnreadCache(email: string): { at: number; email: string; count: number } | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(MOD_CHAT_UNREAD_CACHE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as { at?: unknown; email?: unknown; count?: unknown };
    if (typeof p?.at === "number" && p.email === email && typeof p.count === "number") {
      return { at: p.at, email: p.email, count: p.count };
    }
  } catch {
    // ignore
  }
  return null;
}

function writeModUnreadCache(email: string, count: number): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      MOD_CHAT_UNREAD_CACHE_KEY,
      JSON.stringify({ at: Date.now(), email, count }),
    );
  } catch {
    // ignore
  }
}

export async function fetchModChatUnreadCount(force = false): Promise<number> {
  const identity = resolveVerifiedChatIdentity();
  if (!identity || !db || isFirestoreBlocked("dev_mod_chat")) return 0;
  if (!force) {
    const cached = readModUnreadCache(identity.email);
    if (cached && Date.now() - cached.at < MOD_CHAT_UNREAD_TTL_MS) {
      return cached.count;
    }
  }
  try {
    const metaSnap = await getDoc(CHAT_META_DOC());
    if (!metaSnap.exists()) {
      writeModUnreadCache(identity.email, 0);
      return 0;
    }
    const data = metaSnap.data() as Record<string, unknown>;
    const lastMessageAt = toEpochMs(data.lastMessageAt);
    const lastSenderRole = data.lastSenderRole === "mod" ? "mod" : data.lastSenderRole === "dev" ? "dev" : null;
    if (!lastSenderRole || lastSenderRole === identity.role || lastMessageAt <= 0) {
      writeModUnreadCache(identity.email, 0);
      return 0;
    }
    const myLastReadAt =
      identity.role === "dev" ? toEpochMs(data.devLastReadAt) : toEpochMs(data.modLastReadAt);
    const count = lastMessageAt > myLastReadAt ? 1 : 0;
    writeModUnreadCache(identity.email, count);
    return count;
  } catch (err) {
    recordFirestoreError(err, "dev_mod_chat");
    return 0;
  }
}

export async function fetchModChatMetaTimestamp(): Promise<number | null> {
  const identity = resolveVerifiedChatIdentity();
  if (!identity || !db || isFirestoreBlocked("dev_mod_chat")) return null;
  try {
    const metaSnap = await getDoc(CHAT_META_DOC());
    if (!metaSnap.exists()) return 0;
    const data = metaSnap.data() as Record<string, unknown>;
    return toEpochMs(data.lastMessageAt);
  } catch (err) {
    recordFirestoreError(err, "dev_mod_chat");
    return null;
  }
}

export async function fetchModChatMessages(): Promise<ModChatSnapshot> {
  const identity = resolveVerifiedChatIdentity();
  if (!identity) {
    throw new Error("المحادثة الخاصة متاحة فقط للمطوّر ومشرف البلاغات بحساب موثّق.");
  }
  if (!db || isFirestoreBlocked("dev_mod_chat")) {
    throw new Error("تم إيقاف التحميل مؤقتاً لتوفير حصة Firestore أو لعدم توفر الصلاحية.");
  }

  try {
    const [metaSnap, msgsSnap] = await Promise.all([
      getDoc(CHAT_META_DOC()),
      getDocs(query(CHAT_MESSAGES_COL(), orderBy("createdAt", "asc"), limit(120))),
    ]);

    const metaData = metaSnap.exists() ? (metaSnap.data() as Record<string, unknown>) : {};
    const myLastReadAt =
      identity.role === "dev" ? toEpochMs(metaData.devLastReadAt) : toEpochMs(metaData.modLastReadAt);
    const otherLastReadAt =
      identity.role === "dev" ? toEpochMs(metaData.modLastReadAt) : toEpochMs(metaData.devLastReadAt);

    const messages: ModChatMessage[] = [];
    let unreadCount = 0;

    for (const snap of msgsSnap.docs) {
      const d = snap.data() as Record<string, unknown>;
      const senderRole: ModChatRole = d.senderRole === "mod" ? "mod" : "dev";
      const createdAt = toEpochMs(d.createdAt) || Date.now();
      const rawImg = typeof d.imageDataUrl === "string" ? d.imageDataUrl : "";
      const safeImg =
        rawImg.length > 0 && rawImg.length <= MAX_IMAGE_DATA_URL_LEN && SAFE_IMAGE_DATA_URL_RE.test(rawImg)
          ? rawImg
          : undefined;
      const msg: ModChatMessage = {
        id: snap.id,
        senderRole,
        senderEmail: typeof d.senderEmail === "string" ? d.senderEmail.slice(0, 120) : "",
        senderName: typeof d.senderName === "string" ? d.senderName.slice(0, 60) : "",
        text: typeof d.text === "string" ? d.text.slice(0, MAX_TEXT_LEN) : "",
        ...(safeImg ? { imageDataUrl: safeImg } : {}),
        createdAt,
      };
      messages.push(msg);
      if (senderRole !== identity.role && createdAt > myLastReadAt) {
        unreadCount += 1;
      }
    }

    return {
      messages,
      unreadCount,
      otherLastReadAt,
      myRole: identity.role,
    };
  } catch (err) {
    const kind = recordFirestoreError(err, "dev_mod_chat");
    if (kind === "permission") {
      throw new Error("قواعد Firestore الحالية تمنع المحادثة الخاصة. حدّث قواعد الأمان في Firebase Console.");
    }
    throw new Error("تعذّر تحميل المحادثة الخاصة حالياً.");
  }
}

export async function markModChatAsRead(): Promise<void> {
  const identity = resolveVerifiedChatIdentity();
  if (!identity || !db || isFirestoreBlocked("dev_mod_chat")) return;
  writeModUnreadCache(identity.email, 0);
  try {
    await setDoc(
      CHAT_META_DOC(),
      {
        [identity.role === "dev" ? "devLastReadAt" : "modLastReadAt"]: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
  } catch (err) {
    recordFirestoreError(err, "dev_mod_chat");
    // non-fatal
  }
}

export async function compressModChatImage(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("تعذّر قراءة الصورة."));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("تعذّر معالجة الصورة."));
    el.src = dataUrl;
  });

  const maxDim = 960;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return dataUrl;
  ctx.drawImage(img, 0, 0, w, h);
  let out = canvas.toDataURL("image/jpeg", 0.78);
  if (out.length > 440_000) {
    out = canvas.toDataURL("image/jpeg", 0.56);
  }
  return out;
}

export async function sendModChatMessage(input: {
  senderName?: string;
  text: string;
  imageFile?: File | null;
}): Promise<ModChatMessage> {
  const identity = resolveVerifiedChatIdentity();
  if (!identity) {
    throw new Error("يرجى تسجيل الدخول بحساب المطوّر أو المشرف الموثّق.");
  }

  const cleanText = String(input.text || "").trim().slice(0, MAX_TEXT_LEN);
  let imageDataUrl: string | undefined;
  if (input.imageFile) {
    const compressed = await compressModChatImage(input.imageFile);
    if (compressed.length > MAX_IMAGE_DATA_URL_LEN || !SAFE_IMAGE_DATA_URL_RE.test(compressed)) {
      throw new Error("صيغة أو حجم الصورة غير مدعوم.");
    }
    imageDataUrl = compressed;
  }

  if (!cleanText && !imageDataUrl) {
    throw new Error("اكتب رسالة أو اختر صورة قبل الإرسال.");
  }

  const messageId = makeMessageId();
  const cleanName = String(input.senderName || (identity.role === "dev" ? "المطوّر" : "مشرف البلاغات"))
    .trim()
    .slice(0, 60);

  try {
    await setDoc(doc(CHAT_MESSAGES_COL(), messageId), {
      senderRole: identity.role,
      senderEmail: identity.email,
      senderName: cleanName,
      text: cleanText,
      ...(imageDataUrl ? { imageDataUrl } : {}),
      createdAt: serverTimestamp(),
    });

    await setDoc(
      CHAT_META_DOC(),
      {
        lastMessageAt: serverTimestamp(),
        lastSenderRole: identity.role,
        [identity.role === "dev" ? "devLastReadAt" : "modLastReadAt"]: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );

    return {
      id: messageId,
      senderRole: identity.role,
      senderEmail: identity.email,
      senderName: cleanName,
      text: cleanText,
      ...(imageDataUrl ? { imageDataUrl } : {}),
      createdAt: Date.now(),
    };
  } catch (err) {
    const kind = recordFirestoreError(err, "dev_mod_chat");
    if (kind === "permission") {
      throw new Error("قواعد Firestore الحالية تمنع الإرسال. حدّث قواعد الأمان في Firebase Console.");
    }
    throw new Error("تعذّر إرسال الرسالة حالياً.");
  }
}
