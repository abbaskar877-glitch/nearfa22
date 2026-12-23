import { getAdminIdToken } from "./moderationAdmin";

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

async function getAuthHeader(): Promise<Record<string, string>> {
  const token = await getAdminIdToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function fetchModChatUnreadCount(): Promise<number> {
  const headers = await getAuthHeader();
  if (!headers.Authorization) return 0;
  try {
    const res = await fetch("/api/mod-chat/unread", { headers, cache: "no-store" });
    if (!res.ok) return 0;
    const data = (await res.json()) as { unreadCount?: number };
    return Math.max(0, Number(data.unreadCount) || 0);
  } catch {
    return 0;
  }
}

export async function fetchModChatMessages(): Promise<ModChatSnapshot> {
  const headers = await getAuthHeader();
  if (!headers.Authorization) throw new Error("يرجى تسجيل الدخول بحسابك أولاً.");
  const res = await fetch("/api/mod-chat/messages", { headers, cache: "no-store" });
  const data = (await res.json().catch(() => ({}))) as Partial<ModChatSnapshot> & {
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || "تعذّر تحميل المحادثة الخاصة.");
  }
  return {
    messages: Array.isArray(data.messages) ? data.messages : [],
    unreadCount: Math.max(0, Number(data.unreadCount) || 0),
    otherLastReadAt: typeof data.otherLastReadAt === "number" ? data.otherLastReadAt : 0,
    myRole: data.myRole === "mod" ? "mod" : "dev",
  };
}

export async function markModChatAsRead(): Promise<void> {
  const headers = await getAuthHeader();
  if (!headers.Authorization) return;
  await fetch("/api/mod-chat/read", {
    method: "POST",
    headers,
  }).catch(() => {});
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
  const headers = await getAuthHeader();
  if (!headers.Authorization) throw new Error("يرجى تسجيل الدخول بحسابك أولاً.");
  let imageDataUrl: string | undefined;
  if (input.imageFile) {
    imageDataUrl = await compressModChatImage(input.imageFile);
  }
  const res = await fetch("/api/mod-chat/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    body: JSON.stringify({
      senderName: input.senderName || "",
      text: input.text,
      ...(imageDataUrl ? { imageDataUrl } : {}),
    }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    message?: ModChatMessage;
    error?: string;
  };
  if (!res.ok || !data.message) {
    throw new Error(data.error || "تعذّر إرسال الرسالة.");
  }
  return data.message;
}
