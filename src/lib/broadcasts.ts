import type { AuthUser } from "./auth";
import { getVerifiedCallerAuthHeaders } from "./callerAuth";
import { getAdminIdToken } from "./moderationAdmin";

export type BroadcastTargetMode = "all" | "users";

export interface PublicBroadcastPollOption {
  id: string;
  label: string;
  votes: number;
}

export interface PublicBroadcastItem {
  id: string;
  title: string;
  body: string;
  pollQuestion?: string;
  pollOptions: PublicBroadcastPollOption[];
  totalVotes: number;
  myVote: string | null;
  createdAt: number;
}

export interface AdminBroadcastItem {
  id: string;
  title: string;
  body: string;
  targetMode: BroadcastTargetMode;
  targetUserIds: string[];
  targetEmails: string[];
  pollQuestion?: string;
  pollOptions: Array<{ id: string; label: string }>;
  voteCounts: Record<string, number>;
  totalVotes: number;
  dismissCount: number;
  active: boolean;
  createdAt: number;
}

const GUEST_DISMISSED_KEY = "nearfa-dismissed-broadcasts-v1";
export const BROADCASTS_UPDATED_EVENT = "nearfa-broadcasts-updated";

function readGuestDismissed(): string[] {
  try {
    const raw = localStorage.getItem(GUEST_DISMISSED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function addGuestDismissed(id: string): void {
  try {
    const list = readGuestDismissed();
    if (!list.includes(id)) {
      list.push(id);
      localStorage.setItem(GUEST_DISMISSED_KEY, JSON.stringify(list.slice(-100)));
    }
  } catch {
    // ignore
  }
}

async function getAdminHeaders(): Promise<Record<string, string>> {
  const token = await getAdminIdToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function fetchActiveBroadcasts(params: {
  user: AuthUser | null;
  uiLang: string;
  uiLangName?: string;
}): Promise<PublicBroadcastItem[]> {
  const headers = params.user ? await getVerifiedCallerAuthHeaders(params.user) : {};
  const qs = new URLSearchParams({
    lang: params.uiLang || "ar",
    ...(params.uiLangName ? { langName: params.uiLangName } : {}),
  });
  try {
    const res = await fetch(`/api/broadcasts/active?${qs.toString()}`, {
      headers,
      cache: "no-store",
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { broadcasts?: PublicBroadcastItem[] };
    const list = Array.isArray(data.broadcasts) ? data.broadcasts : [];
    const guestDismissed = new Set(readGuestDismissed());
    return list.filter((b) => !guestDismissed.has(b.id));
  } catch {
    return [];
  }
}

export async function dismissBroadcast(user: AuthUser | null, broadcastId: string): Promise<void> {
  addGuestDismissed(broadcastId);
  if (!user) return;
  const headers = await getVerifiedCallerAuthHeaders(user);
  if (!headers.Authorization) return;
  await fetch(`/api/broadcasts/${encodeURIComponent(broadcastId)}/dismiss`, {
    method: "POST",
    headers,
  }).catch(() => {});
}

export async function voteOnBroadcast(params: {
  user: AuthUser | null;
  broadcastId: string;
  optionId: string;
  uiLang: string;
}): Promise<PublicBroadcastItem> {
  if (!params.user) {
    throw new Error("سجّل الدخول للمشاركة في التصويت.");
  }
  const headers = await getVerifiedCallerAuthHeaders(params.user);
  if (!headers.Authorization) {
    throw new Error("يرجى تسجيل الدخول للمشاركة في التصويت.");
  }
  const res = await fetch(`/api/broadcasts/${encodeURIComponent(params.broadcastId)}/vote`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    body: JSON.stringify({
      optionId: params.optionId,
      lang: params.uiLang || "ar",
    }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    broadcast?: PublicBroadcastItem;
    error?: string;
  };
  if (!res.ok || !data.broadcast) {
    throw new Error(data.error || "تعذّر تسجيل التصويت حالياً.");
  }
  return data.broadcast;
}

export async function listBroadcastsAdminClient(): Promise<AdminBroadcastItem[]> {
  const headers = await getAdminHeaders();
  if (!headers.Authorization) throw new Error("صلاحية المطوّر غير مفعّلة.");
  const res = await fetch("/api/admin/broadcasts", { headers, cache: "no-store" });
  const data = (await res.json().catch(() => ({}))) as {
    broadcasts?: AdminBroadcastItem[];
    error?: string;
  };
  if (!res.ok) throw new Error(data.error || "تعذّر تحميل الإشعارات.");
  return Array.isArray(data.broadcasts) ? data.broadcasts : [];
}

export async function createBroadcastAdminClient(payload: {
  title: string;
  body: string;
  targetMode: BroadcastTargetMode;
  targetUserIds?: string[];
  targetEmails?: string[];
  pollQuestion?: string;
  pollOptions?: string[];
}): Promise<AdminBroadcastItem> {
  const headers = await getAdminHeaders();
  if (!headers.Authorization) throw new Error("صلاحية المطوّر غير مفعّلة.");
  const res = await fetch("/api/admin/broadcasts", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as {
    broadcast?: AdminBroadcastItem;
    error?: string;
  };
  if (!res.ok || !data.broadcast) {
    throw new Error(data.error || "تعذّر إرسال الإشعار.");
  }
  window.dispatchEvent(new Event(BROADCASTS_UPDATED_EVENT));
  return data.broadcast;
}

export async function toggleBroadcastActiveAdminClient(
  id: string,
  active: boolean,
): Promise<AdminBroadcastItem> {
  const headers = await getAdminHeaders();
  if (!headers.Authorization) throw new Error("صلاحية المطوّر غير مفعّلة.");
  const res = await fetch(`/api/admin/broadcasts/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    body: JSON.stringify({ active }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    broadcast?: AdminBroadcastItem;
    error?: string;
  };
  if (!res.ok || !data.broadcast) throw new Error(data.error || "تعذّر تحديث حالة الإشعار.");
  window.dispatchEvent(new Event(BROADCASTS_UPDATED_EVENT));
  return data.broadcast;
}

export async function deleteBroadcastAdminClient(id: string): Promise<void> {
  const headers = await getAdminHeaders();
  if (!headers.Authorization) throw new Error("صلاحية المطوّر غير مفعّلة.");
  const res = await fetch(`/api/admin/broadcasts/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers,
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error || "تعذّر حذف الإشعار.");
  }
  window.dispatchEvent(new Event(BROADCASTS_UPDATED_EVENT));
}
