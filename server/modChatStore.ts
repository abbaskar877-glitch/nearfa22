import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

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

interface ModChatStoreData {
  messages: ModChatMessage[];
  devLastReadAt: number;
  modLastReadAt: number;
}

const DATA_DIR = path.resolve(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "dev-mod-chat.json");
const MAX_MESSAGES = 300;
const MAX_TEXT_LEN = 2000;
const MAX_IMAGE_DATA_URL_LEN = 480_000;
const SAFE_IMAGE_DATA_URL_RE = /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/;

function emptyStore(): ModChatStoreData {
  return { messages: [], devLastReadAt: 0, modLastReadAt: 0 };
}

function readStore(): ModChatStoreData {
  try {
    if (!fs.existsSync(STORE_PATH)) return emptyStore();
    const raw = fs.readFileSync(STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<ModChatStoreData>;
    return {
      messages: Array.isArray(parsed.messages)
        ? parsed.messages.filter(
            (m): m is ModChatMessage =>
              Boolean(
                m &&
                  typeof m.id === "string" &&
                  (m.senderRole === "dev" || m.senderRole === "mod") &&
                  typeof m.createdAt === "number",
              ),
          )
        : [],
      devLastReadAt: typeof parsed.devLastReadAt === "number" ? parsed.devLastReadAt : 0,
      modLastReadAt: typeof parsed.modLastReadAt === "number" ? parsed.modLastReadAt : 0,
    };
  } catch {
    return emptyStore();
  }
}

function writeStore(data: ModChatStoreData): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpPath = `${STORE_PATH}.${crypto.randomBytes(6).toString("hex")}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), "utf8");
  fs.renameSync(tmpPath, STORE_PATH);
}

export function getModChatUnreadCount(role: ModChatRole): number {
  const store = readStore();
  const lastRead = role === "dev" ? store.devLastReadAt : store.modLastReadAt;
  const otherRole: ModChatRole = role === "dev" ? "mod" : "dev";
  return store.messages.filter((m) => m.senderRole === otherRole && m.createdAt > lastRead).length;
}

export function getModChatSnapshot(role: ModChatRole): {
  messages: ModChatMessage[];
  unreadCount: number;
  otherLastReadAt: number;
  myRole: ModChatRole;
} {
  const store = readStore();
  const lastRead = role === "dev" ? store.devLastReadAt : store.modLastReadAt;
  const otherLastReadAt = role === "dev" ? store.modLastReadAt : store.devLastReadAt;
  const otherRole: ModChatRole = role === "dev" ? "mod" : "dev";
  const unreadCount = store.messages.filter(
    (m) => m.senderRole === otherRole && m.createdAt > lastRead,
  ).length;
  return {
    messages: store.messages.slice(-MAX_MESSAGES),
    unreadCount,
    otherLastReadAt,
    myRole: role,
  };
}

export function markModChatRead(role: ModChatRole): { ok: true; readAt: number } {
  const store = readStore();
  const now = Date.now();
  if (role === "dev") {
    store.devLastReadAt = Math.max(store.devLastReadAt, now);
  } else {
    store.modLastReadAt = Math.max(store.modLastReadAt, now);
  }
  writeStore(store);
  return { ok: true, readAt: now };
}

export function appendModChatMessage(input: {
  senderRole: ModChatRole;
  senderEmail: string;
  senderName: string;
  text: unknown;
  imageDataUrl?: unknown;
}): { ok: true; message: ModChatMessage } | { ok: false; status: number; error: string } {
  const cleanText = typeof input.text === "string" ? input.text.trim().slice(0, MAX_TEXT_LEN) : "";
  let cleanImage: string | undefined;

  if (typeof input.imageDataUrl === "string" && input.imageDataUrl.trim()) {
    const candidate = input.imageDataUrl.trim();
    if (candidate.length > MAX_IMAGE_DATA_URL_LEN) {
      return { ok: false, status: 413, error: "حجم الصورة كبير جداً، يرجى اختيار صورة أصغر." };
    }
    if (!SAFE_IMAGE_DATA_URL_RE.test(candidate)) {
      return { ok: false, status: 400, error: "صيغة الصورة غير مدعومة." };
    }
    cleanImage = candidate;
  }

  if (!cleanText && !cleanImage) {
    return { ok: false, status: 400, error: "اكتب رسالة أو أرفق صورة أولاً." };
  }

  const now = Date.now();
  const message: ModChatMessage = {
    id: `mc_${now.toString(36)}_${crypto.randomBytes(4).toString("hex")}`,
    senderRole: input.senderRole,
    senderEmail: input.senderEmail,
    senderName:
      (typeof input.senderName === "string" ? input.senderName.trim().slice(0, 60) : "") ||
      (input.senderRole === "dev" ? "المطوّر" : "مشرف البلاغات"),
    text: cleanText,
    ...(cleanImage ? { imageDataUrl: cleanImage } : {}),
    createdAt: now,
  };

  const store = readStore();
  store.messages.push(message);
  if (store.messages.length > MAX_MESSAGES) {
    store.messages = store.messages.slice(-MAX_MESSAGES);
  }
  if (input.senderRole === "dev") {
    store.devLastReadAt = now;
  } else {
    store.modLastReadAt = now;
  }
  writeStore(store);

  return { ok: true, message };
}
