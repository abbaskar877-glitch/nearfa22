import type { AuthUser } from "./auth";
import { getVerifiedCallerAuthHeaders } from "./callerAuth";
import {
  writeCachedCustomCosmetics,
  type CustomCompanionItem,
} from "./companionAppearance";
import { auth } from "./firebase";

export type AppEventType =
  | "daily"
  | "weekly"
  | "monthly"
  | "personal"
  | "public"
  | "coop"
  | "goal";

export type AppEventMetric =
  | "xp"
  | "tasks"
  | "words"
  | "reviews"
  | "stories"
  | "streak"
  | "checkin";

export interface AppEventReward {
  xp?: number;
  normalKeys?: number;
  goldenKeys?: number;
  cosmeticId?: string;
  badgeTitleAr?: string;
  customNoteAr?: string;
}

export type AppEventStatus = "draft" | "published" | "paused";

export interface AppEventDraftSnapshot {
  titleAr: string;
  descriptionAr: string;
  eventType: AppEventType;
  metric: AppEventMetric;
  targetCount: number;
  startsAt: number;
  endsAt: number;
  coopGoal?: number;
  targetUserId?: string;
  reward: AppEventReward;
  devNotesAr?: string;
  savedAt: number;
}

export interface ClientAppEvent {
  id: string;
  titleAr: string;
  descriptionAr: string;
  eventType: AppEventType;
  metric: AppEventMetric;
  targetCount: number;
  startsAt: number;
  endsAt: number;
  active: boolean;
  status?: AppEventStatus;
  devNotesAr?: string;
  pendingDraft?: AppEventDraftSnapshot;
  coopGoal?: number;
  coopProgress: number;
  participantsCount: number;
  targetUserId?: string;
  reward: AppEventReward;
  createdBy: string;
  createdAt: number;
  updatedAt: number;
  isExpired?: boolean;
  isUpcoming?: boolean;
  userClaimedAt: number | null;
  userCheckins: number;
}

export interface EventsFeedResponse {
  events: ClientAppEvent[];
  cosmetics: CustomCompanionItem[];
  serverNow: number;
}

async function resolveFlexibleAuthHeaders(user: AuthUser | null): Promise<Record<string, string>> {
  const headers = await getVerifiedCallerAuthHeaders(user);
  if (headers.Authorization) return headers;
  try {
    await auth.authStateReady().catch(() => {});
    const fb = auth.currentUser;
    if (fb) {
      const token = await fb.getIdToken();
      if (token) return { Authorization: `Bearer ${token}` };
    }
  } catch {
    // ignore
  }
  return {};
}

export async function fetchEventsFeed(
  user: AuthUser | null,
  adminMode = false,
): Promise<EventsFeedResponse> {
  const headers = await resolveFlexibleAuthHeaders(user);
  const endpoint = adminMode ? "/api/admin/events" : "/api/events";
  const res = await fetch(endpoint, { headers, cache: "no-store" });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || "تعذّر تحميل قائمة الفعاليات.");
  }
  const data = (await res.json()) as EventsFeedResponse;
  if (Array.isArray(data.cosmetics)) {
    writeCachedCustomCosmetics(data.cosmetics);
  }
  return data;
}

export async function checkinEventApi(
  user: AuthUser | null,
  eventId: string,
): Promise<{ event: ClientAppEvent; checkins: number }> {
  const headers = await resolveFlexibleAuthHeaders(user);
  if (!headers.Authorization) {
    throw new Error("يرجى تسجيل الدخول للمشاركة في الفعاليات.");
  }
  const res = await fetch(`/api/events/${encodeURIComponent(eventId)}/checkin`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify({}),
  });
  const data = (await res.json().catch(() => ({}))) as {
    event?: ClientAppEvent;
    checkins?: number;
    error?: string;
  };
  if (!res.ok || !data.event) {
    throw new Error(data.error || "تعذّر تسجيل المشاركة.");
  }
  return { event: data.event, checkins: data.checkins ?? 1 };
}

export async function claimEventRewardApi(
  user: AuthUser | null,
  eventId: string,
  metricValue: number,
): Promise<{ event: ClientAppEvent; reward: AppEventReward; cosmeticItem?: CustomCompanionItem }> {
  const headers = await resolveFlexibleAuthHeaders(user);
  if (!headers.Authorization) {
    throw new Error("يرجى تسجيل الدخول لاستلام الجائزة.");
  }
  const res = await fetch(`/api/events/${encodeURIComponent(eventId)}/claim`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify({ metricValue }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    event?: ClientAppEvent;
    reward?: AppEventReward;
    cosmeticItem?: CustomCompanionItem;
    error?: string;
  };
  if (!res.ok || !data.event || !data.reward) {
    throw new Error(data.error || "تعذّر استلام الجائزة.");
  }
  return {
    event: data.event,
    reward: data.reward,
    ...(data.cosmeticItem ? { cosmeticItem: data.cosmeticItem } : {}),
  };
}

export async function saveAdminEventApi(
  user: AuthUser | null,
  payload: Record<string, unknown>,
  editingId?: string,
): Promise<ClientAppEvent> {
  const headers = await resolveFlexibleAuthHeaders(user);
  const url = editingId
    ? `/api/admin/events/${encodeURIComponent(editingId)}`
    : "/api/admin/events";
  const res = await fetch(url, {
    method: editingId ? "PATCH" : "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as {
    event?: ClientAppEvent;
    error?: string;
  };
  if (!res.ok || !data.event) {
    throw new Error(data.error || "تعذّر حفظ الفعالية.");
  }
  return data.event;
}

export async function deleteAdminEventApi(
  user: AuthUser | null,
  eventId: string,
): Promise<void> {
  const headers = await resolveFlexibleAuthHeaders(user);
  const res = await fetch(`/api/admin/events/${encodeURIComponent(eventId)}`, {
    method: "DELETE",
    headers,
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || "تعذّر حذف الفعالية.");
  }
}

export async function saveAdminCosmeticApi(
  user: AuthUser | null,
  item: CustomCompanionItem,
): Promise<CustomCompanionItem> {
  const headers = await resolveFlexibleAuthHeaders(user);
  const res = await fetch("/api/admin/cosmetics", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(item),
  });
  const data = (await res.json().catch(() => ({}))) as {
    item?: CustomCompanionItem;
    error?: string;
  };
  if (!res.ok || !data.item) {
    throw new Error(data.error || "تعذّر حفظ التصميم المخصّص.");
  }
  return data.item;
}

export async function deleteAdminCosmeticApi(
  user: AuthUser | null,
  id: string,
): Promise<void> {
  const headers = await resolveFlexibleAuthHeaders(user);
  const res = await fetch(`/api/admin/cosmetics/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers,
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || "تعذّر حذف العنصر.");
  }
}
