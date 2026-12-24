import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "../data");
const STORE_FILE = path.join(DATA_DIR, "support-chat.json");

const THREAD_ID_RE = /^[a-zA-Z0-9_-]{4,128}$/;
const VALID_IMAGE_DATA_URL_RE = /^data:image\/(jpeg|png|webp);base64,/i;
const MAX_TEXT_LEN = 2000;
const MAX_IMAGE_CHARS = 350_000;
const MAX_THREADS = 1500;
const MAX_MESSAGES_PER_THREAD = 200;

export interface ServerSupportMessage {
  messageId: string;
  threadId: string;
  senderId: string;
  senderName: string;
  senderRole: "user" | "admin";
  text: string;
  imageDataUrl?: string;
  createdAt: number;
}

export interface ServerSupportThread {
  threadId: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  userLang?: string;
  userCountry?: string;
  accountType: "google" | "quick";
  status: "open" | "resolved";
  lastMessagePreview: string;
  lastSenderRole: "user" | "admin";
  messageCount: number;
  unreadByAdmin: boolean;
  unreadByUser: boolean;
  createdAt: number;
  updatedAt: number;
}

interface PersistedSupportStore {
  threads: Record<string, ServerSupportThread>;
  messagesByThread: Record<string, ServerSupportMessage[]>;
}

function loadStore(): PersistedSupportStore {
  try {
    if (fs.existsSync(STORE_FILE)) {
      const parsed = JSON.parse(
        fs.readFileSync(STORE_FILE, "utf8"),
      ) as Partial<PersistedSupportStore>;
      return {
        threads:
          parsed.threads && typeof parsed.threads === "object" ? parsed.threads : {},
        messagesByThread:
          parsed.messagesByThread && typeof parsed.messagesByThread === "object"
            ? parsed.messagesByThread
            : {},
      };
    }
  } catch {
    // ignore corrupt/empty store
  }
  return { threads: {}, messagesByThread: {} };
}

const store: PersistedSupportStore = loadStore();
let persistTimer: ReturnType<typeof setTimeout> | null = null;

function flushPersistNow(): void {
  if (persistTimer) {
    clearTimeout(persistTimer);
    persistTimer = null;
  }
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const entries = Object.values(store.threads);
    if (entries.length > MAX_THREADS) {
      entries.sort((a, b) => b.updatedAt - a.updatedAt);
      const keep = new Set(entries.slice(0, MAX_THREADS).map((t) => t.threadId));
      for (const tid of Object.keys(store.threads)) {
        if (!keep.has(tid)) {
          delete store.threads[tid];
          delete store.messagesByThread[tid];
        }
      }
    }
    fs.writeFileSync(STORE_FILE, JSON.stringify(store), "utf8");
  } catch {
    // ignore ephemeral FS errors
  }
}

function schedulePersist(): void {
  if (persistTimer) return;
  persistTimer = setTimeout(flushPersistNow, 300);
}

function makeMessageId(): string {
  return `msg_${Date.now().toString(36)}_${crypto.randomBytes(6).toString("hex")}`;
}

function makePreview(text: string, hasImage: boolean): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean) return clean.slice(0, 180);
  return hasImage ? "📷 صورة مرفقة" : "رسالة جديدة";
}

function sanitizeImageDataUrl(raw?: string): string | undefined {
  if (!raw || typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (trimmed.length > MAX_IMAGE_CHARS) return undefined;
  if (!VALID_IMAGE_DATA_URL_RE.test(trimmed)) return undefined;
  return trimmed;
}

export function getServerSupportThread(threadId: string): {
  thread: ServerSupportThread | null;
  messages: ServerSupportMessage[];
} {
  const cleanId = threadId.trim();
  if (!THREAD_ID_RE.test(cleanId)) return { thread: null, messages: [] };
  const thread = store.threads[cleanId] ?? null;
  const messages = store.messagesByThread[cleanId] ?? [];
  return { thread, messages };
}

export function listAllServerSupportThreads(): ServerSupportThread[] {
  return Object.values(store.threads).sort((a, b) => b.updatedAt - a.updatedAt);
}

export function appendServerUserSupportMessage(input: {
  threadId: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  userLang?: string;
  userCountry?: string;
  accountType: "google" | "quick";
  text: string;
  imageDataUrl?: string;
  messageId?: string;
}):
  | { ok: true; thread: ServerSupportThread; message: ServerSupportMessage }
  | { ok: false; status: number; error: string } {
  const threadId = input.threadId.trim();
  const userId = input.userId.trim();
  if (!THREAD_ID_RE.test(threadId) || threadId !== userId) {
    return { ok: false, status: 400, error: "معرّف المحادثة غير صالح." };
  }

  const text = String(input.text ?? "").trim().slice(0, MAX_TEXT_LEN);
  const imageDataUrl = sanitizeImageDataUrl(input.imageDataUrl);
  if (input.imageDataUrl && !imageDataUrl) {
    return { ok: false, status: 400, error: "الصورة المرفقة غير صالحة أو كبيرة جداً." };
  }
  if (!text && !imageDataUrl) {
    return { ok: false, status: 400, error: "اكتب رسالتك أو أرفق صورة قبل الإرسال." };
  }

  const userName =
    String(input.userName ?? "")
      .replace(/@.*/g, "")
      .trim()
      .slice(0, 40) || "متعلّم nearfa";
  const userAvatar =
    typeof input.userAvatar === "string" && input.userAvatar.trim().length <= 16_000
      ? input.userAvatar.trim() || undefined
      : undefined;
  const userLang =
    typeof input.userLang === "string" && input.userLang.trim().length <= 12
      ? input.userLang.trim() || undefined
      : undefined;
  const rawCountry =
    typeof input.userCountry === "string" ? input.userCountry.trim().toUpperCase() : "";
  const userCountry =
    /^[A-Z]{2}$/.test(rawCountry) && rawCountry !== "ZZ" && rawCountry !== "XX"
      ? rawCountry
      : undefined;

  const now = Date.now();
  const existing = store.threads[threadId];
  const msgId =
    input.messageId && /^[a-zA-Z0-9_-]{2,64}$/.test(input.messageId)
      ? input.messageId
      : makeMessageId();

  const list = store.messagesByThread[threadId] ?? [];
  const existingMsg = list.find((m) => m.messageId === msgId);
  const message: ServerSupportMessage = existingMsg ?? {
    messageId: msgId,
    threadId,
    senderId: userId,
    senderName: userName,
    senderRole: "user",
    text,
    ...(imageDataUrl ? { imageDataUrl } : {}),
    createdAt: now,
  };

  if (!existingMsg) {
    list.push(message);
    if (list.length > MAX_MESSAGES_PER_THREAD) {
      list.splice(0, list.length - MAX_MESSAGES_PER_THREAD);
    }
    store.messagesByThread[threadId] = list;
  }

  const thread: ServerSupportThread = {
    threadId,
    userId,
    userName,
    ...(userAvatar ? { userAvatar } : existing?.userAvatar ? { userAvatar: existing.userAvatar } : {}),
    ...(userLang ? { userLang } : existing?.userLang ? { userLang: existing.userLang } : {}),
    ...(userCountry
      ? { userCountry }
      : existing?.userCountry
        ? { userCountry: existing.userCountry }
        : {}),
    accountType: input.accountType === "google" ? "google" : "quick",
    status: "open",
    lastMessagePreview: makePreview(text, Boolean(imageDataUrl)),
    lastSenderRole: "user",
    messageCount: existingMsg ? existing?.messageCount ?? list.length : (existing?.messageCount ?? 0) + 1,
    unreadByAdmin: true,
    unreadByUser: false,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };

  store.threads[threadId] = thread;
  flushPersistNow();
  return { ok: true, thread, message };
}

export function appendServerDeveloperReply(input: {
  threadId: string;
  adminUid: string;
  text: string;
  imageDataUrl?: string;
  messageId?: string;
  userName?: string;
  userAvatar?: string;
  userLang?: string;
  accountType?: "google" | "quick";
}):
  | { ok: true; thread: ServerSupportThread; message: ServerSupportMessage }
  | { ok: false; status: number; error: string } {
  const threadId = input.threadId.trim();
  if (!THREAD_ID_RE.test(threadId)) {
    return { ok: false, status: 400, error: "معرّف المحادثة غير صالح." };
  }
  const text = String(input.text ?? "").trim().slice(0, MAX_TEXT_LEN);
  const imageDataUrl = sanitizeImageDataUrl(input.imageDataUrl);
  if (input.imageDataUrl && !imageDataUrl) {
    return { ok: false, status: 400, error: "الصورة المرفقة غير صالحة أو كبيرة جداً." };
  }
  if (!text && !imageDataUrl) {
    return { ok: false, status: 400, error: "اكتب رداً أو أرفق صورة قبل الإرسال." };
  }

  const now = Date.now();
  const existing = store.threads[threadId];
  const msgId =
    input.messageId && /^[a-zA-Z0-9_-]{2,64}$/.test(input.messageId)
      ? input.messageId
      : makeMessageId();

  const list = store.messagesByThread[threadId] ?? [];
  const existingMsg = list.find((m) => m.messageId === msgId);
  const message: ServerSupportMessage = existingMsg ?? {
    messageId: msgId,
    threadId,
    senderId: input.adminUid,
    senderName: "المطوّر",
    senderRole: "admin",
    text,
    ...(imageDataUrl ? { imageDataUrl } : {}),
    createdAt: now,
  };

  if (!existingMsg) {
    list.push(message);
    if (list.length > MAX_MESSAGES_PER_THREAD) {
      list.splice(0, list.length - MAX_MESSAGES_PER_THREAD);
    }
    store.messagesByThread[threadId] = list;
  }

  const cleanIncomingName =
    typeof input.userName === "string"
      ? input.userName.replace(/@.*/g, "").replace(/[\r\n\t]+/g, " ").trim().slice(0, 40)
      : "";
  const cleanIncomingAvatar =
    typeof input.userAvatar === "string" && input.userAvatar.trim().length <= 16_000
      ? input.userAvatar.trim() || undefined
      : undefined;
  const cleanIncomingLang =
    typeof input.userLang === "string" && input.userLang.trim().length <= 12
      ? input.userLang.trim() || undefined
      : undefined;

  const resolvedUserName =
    existing?.userName && existing.userName !== "متعلّم nearfa"
      ? existing.userName
      : cleanIncomingName || existing?.userName || "متعلّم nearfa";
  const resolvedAvatar = existing?.userAvatar || cleanIncomingAvatar;
  const resolvedLang = existing?.userLang || cleanIncomingLang;

  const thread: ServerSupportThread = {
    threadId,
    userId: existing?.userId ?? threadId,
    userName: resolvedUserName,
    ...(resolvedAvatar ? { userAvatar: resolvedAvatar } : {}),
    ...(resolvedLang ? { userLang: resolvedLang } : {}),
    ...(existing?.userCountry ? { userCountry: existing.userCountry } : {}),
    accountType:
      existing?.accountType ??
      (input.accountType === "google" || input.accountType === "quick"
        ? input.accountType
        : threadId.startsWith("u_")
          ? "quick"
          : "google"),
    status: existing?.status ?? "open",
    lastMessagePreview: makePreview(text, Boolean(imageDataUrl)),
    lastSenderRole: "admin",
    messageCount: existingMsg ? existing?.messageCount ?? list.length : (existing?.messageCount ?? 0) + 1,
    unreadByAdmin: false,
    unreadByUser: true,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };

  store.threads[threadId] = thread;
  flushPersistNow();
  return { ok: true, thread, message };
}

export function upsertMirrorSupportThreads(
  threads: Array<Partial<ServerSupportThread>>,
): number {
  let changed = 0;
  for (const raw of threads) {
    const threadId = typeof raw.threadId === "string" ? raw.threadId.trim() : "";
    if (!THREAD_ID_RE.test(threadId)) continue;
    const userId =
      typeof raw.userId === "string" && raw.userId.trim() ? raw.userId.trim() : threadId;
    const incomingUpdated =
      typeof raw.updatedAt === "number" && Number.isFinite(raw.updatedAt) ? raw.updatedAt : 0;
    const existing = store.threads[threadId];

    if (existing && existing.updatedAt >= incomingUpdated) {
      if (!existing.userCountry && typeof raw.userCountry === "string" && raw.userCountry) {
        store.threads[threadId] = { ...existing, userCountry: raw.userCountry };
        changed++;
      }
      continue;
    }

    const userName =
      typeof raw.userName === "string"
        ? raw.userName.replace(/@.*/g, "").trim().slice(0, 40) || "متعلّم nearfa"
        : existing?.userName || "متعلّم nearfa";
    const userAvatar =
      typeof raw.userAvatar === "string" && raw.userAvatar.trim().length <= 16_000
        ? raw.userAvatar.trim()
        : existing?.userAvatar;
    const userLang =
      typeof raw.userLang === "string" && raw.userLang.trim().length <= 12
        ? raw.userLang.trim()
        : existing?.userLang;
    const userCountry =
      typeof raw.userCountry === "string" && /^[A-Z]{2}$/i.test(raw.userCountry.trim())
        ? raw.userCountry.trim().toUpperCase()
        : existing?.userCountry;

    store.threads[threadId] = {
      threadId,
      userId,
      userName,
      ...(userAvatar ? { userAvatar } : {}),
      ...(userLang ? { userLang } : {}),
      ...(userCountry ? { userCountry } : {}),
      accountType: raw.accountType === "google" ? "google" : existing?.accountType ?? "quick",
      status: raw.status === "resolved" ? "resolved" : "open",
      lastMessagePreview: String(raw.lastMessagePreview ?? existing?.lastMessagePreview ?? "").slice(0, 180),
      lastSenderRole: raw.lastSenderRole === "admin" ? "admin" : "user",
      messageCount: Math.max(
        existing?.messageCount ?? 0,
        Number(raw.messageCount ?? 0) || 0,
        (store.messagesByThread[threadId] ?? []).length,
      ),
      unreadByAdmin: Boolean(raw.unreadByAdmin),
      unreadByUser: Boolean(raw.unreadByUser),
      createdAt:
        typeof raw.createdAt === "number" && Number.isFinite(raw.createdAt)
          ? raw.createdAt
          : existing?.createdAt ?? (incomingUpdated || Date.now()),
      updatedAt: incomingUpdated || existing?.updatedAt || Date.now(),
    };
    changed++;
  }
  if (changed > 0) schedulePersist();
  return changed;
}

export function upsertMirrorSupportMessages(
  threadIdInput: string,
  messages: Array<Partial<ServerSupportMessage>>,
): number {
  const threadId = threadIdInput.trim();
  if (!THREAD_ID_RE.test(threadId) || !Array.isArray(messages) || messages.length === 0) return 0;
  const list = store.messagesByThread[threadId] ?? [];
  const byId = new Map<string, ServerSupportMessage>();
  for (const m of list) byId.set(m.messageId, m);

  let changed = 0;
  for (const raw of messages) {
    const messageId =
      typeof raw.messageId === "string" && /^[a-zA-Z0-9_-]{2,64}$/.test(raw.messageId)
        ? raw.messageId
        : "";
    if (!messageId) continue;
    const prev = byId.get(messageId);
    const img = sanitizeImageDataUrl(raw.imageDataUrl);
    if (prev) {
      if (!prev.imageDataUrl && img) {
        byId.set(messageId, { ...prev, imageDataUrl: img });
        changed++;
      }
      continue;
    }
    const text = typeof raw.text === "string" ? raw.text.trim().slice(0, MAX_TEXT_LEN) : "";
    if (!text && !img) continue;
    byId.set(messageId, {
      messageId,
      threadId,
      senderId: typeof raw.senderId === "string" ? raw.senderId.slice(0, 128) : threadId,
      senderName:
        typeof raw.senderName === "string"
          ? raw.senderName.slice(0, 40) || "مستخدم"
          : raw.senderRole === "admin"
            ? "المطوّر"
            : "مستخدم",
      senderRole: raw.senderRole === "admin" ? "admin" : "user",
      text,
      ...(img ? { imageDataUrl: img } : {}),
      createdAt:
        typeof raw.createdAt === "number" && Number.isFinite(raw.createdAt)
          ? raw.createdAt
          : Date.now(),
    });
    changed++;
  }
  if (changed > 0) {
    const merged = Array.from(byId.values()).sort((a, b) => a.createdAt - b.createdAt);
    store.messagesByThread[threadId] =
      merged.length > MAX_MESSAGES_PER_THREAD
        ? merged.slice(merged.length - MAX_MESSAGES_PER_THREAD)
        : merged;
    schedulePersist();
  }
  return changed;
}

export function updateServerSupportThread(
  threadId: string,
  patch: {
    status?: "open" | "resolved";
    unreadByAdmin?: boolean;
    unreadByUser?: boolean;
  },
): ServerSupportThread | null {
  const cleanId = threadId.trim();
  const existing = store.threads[cleanId];
  if (!existing) return null;
  const next: ServerSupportThread = {
    ...existing,
    ...(patch.status === "open" || patch.status === "resolved"
      ? { status: patch.status }
      : {}),
    ...(typeof patch.unreadByAdmin === "boolean"
      ? { unreadByAdmin: patch.unreadByAdmin }
      : {}),
    ...(typeof patch.unreadByUser === "boolean"
      ? { unreadByUser: patch.unreadByUser }
      : {}),
    updatedAt: Date.now(),
  };
  store.threads[cleanId] = next;
  schedulePersist();
  return next;
}

export function deleteServerSupportThread(threadId: string): boolean {
  const cleanId = threadId.trim();
  const existed = Boolean(store.threads[cleanId] || store.messagesByThread[cleanId]);
  delete store.threads[cleanId];
  delete store.messagesByThread[cleanId];
  if (existed) flushPersistNow();
  return existed;
}
