import { getOrCreateQuickUid, type AuthUser } from "./auth";
import { getVerifiedCallerAuthHeaders } from "./callerAuth";
import { auth } from "./firebase";
import { getAdminIdToken } from "./moderationAdmin";

export type GiftProPlan = "none" | "monthly" | "yearly" | "lifetime";

export interface DeveloperGiftRecord {
  giftId: string;
  targetUserId?: string;
  targetEmail?: string;
  targetName?: string;
  targetDisplayLabel: string;
  bonusXp: number;
  proPlan: GiftProPlan;
  title: string;
  message: string;
  createdByUid: string;
  createdAt: number;
  status: "pending" | "claimed";
  claimedAt?: number;
  claimedByUid?: string;
  claimedByName?: string;
}

export interface GiftSearchCandidate {
  userId: string;
  displayName: string;
  email?: string;
  accountType: "google" | "quick";
  activeLang: string;
  xp: number;
  isPro: boolean;
  lastSeenAt: number;
}

function resolveCurrentGiftCallerId(user: AuthUser | null): string {
  const fb = auth.currentUser;
  if (user && user.provider === "google" && fb && fb.uid === user.id) {
    return fb.uid;
  }
  if (user?.id && user.id !== "guest") {
    return user.id;
  }
  return getOrCreateQuickUid();
}

export function formatGiftProLabelAr(plan: GiftProPlan): string {
  switch (plan) {
    case "monthly":
      return "Pro شهري (30 يوم)";
    case "yearly":
      return "Pro سنوي (365 يوم)";
    case "lifetime":
      return "Pro مدى الحياة";
    default:
      return "بدون اشتراك";
  }
}

export async function searchUsersForGiftAdmin(queryText: string): Promise<GiftSearchCandidate[]> {
  const token = await getAdminIdToken();
  if (!token) throw new Error("يجب تسجيل الدخول بحساب المطوّر.");
  const res = await fetch(
    `/api/admin/gifts/search-users?q=${encodeURIComponent(queryText.trim())}`,
    {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    },
  );
  const data = (await res.json().catch(() => ({}))) as {
    users?: GiftSearchCandidate[];
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || "تعذّر البحث عن الحسابات حالياً.");
  }
  return Array.isArray(data.users) ? data.users : [];
}

export async function listDeveloperGiftsAdmin(): Promise<DeveloperGiftRecord[]> {
  const token = await getAdminIdToken();
  if (!token) throw new Error("يجب تسجيل الدخول بحساب المطوّر.");
  const res = await fetch("/api/admin/gifts", {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  const data = (await res.json().catch(() => ({}))) as {
    gifts?: DeveloperGiftRecord[];
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || "تعذّر جلب سجل الهدايا.");
  }
  return Array.isArray(data.gifts) ? data.gifts : [];
}

export async function sendDeveloperGiftAdmin(input: {
  targetUserId?: string;
  targetEmail?: string;
  targetName?: string;
  targetDisplayLabel?: string;
  bonusXp: number;
  proPlan: GiftProPlan;
  title: string;
  message: string;
}): Promise<DeveloperGiftRecord> {
  const token = await getAdminIdToken();
  if (!token) throw new Error("يجب تسجيل الدخول بحساب المطوّر.");
  const res = await fetch("/api/admin/gifts", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(input),
  });
  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    gift?: DeveloperGiftRecord;
    error?: string;
  };
  if (!res.ok || !data.gift) {
    throw new Error(data.error || "تعذّر إرسال الهدية حالياً.");
  }
  return data.gift;
}

export async function fetchPendingDeveloperGifts(
  user: AuthUser | null,
  profileName?: string,
): Promise<DeveloperGiftRecord[]> {
  if (!user || user.id === "guest") return [];
  const callerId = resolveCurrentGiftCallerId(user);
  const headers = await getVerifiedCallerAuthHeaders(user, callerId);
  if (!headers.Authorization) return [];

  const cleanName = (profileName || "").trim().slice(0, 60);
  const qs = cleanName ? `?name=${encodeURIComponent(cleanName)}` : "";
  const res = await fetch(`/api/gifts/pending${qs}`, {
    headers,
    cache: "no-store",
  });
  if (!res.ok) return [];
  const data = (await res.json().catch(() => ({}))) as {
    gifts?: DeveloperGiftRecord[];
  };
  return Array.isArray(data.gifts) ? data.gifts : [];
}

export async function claimDeveloperGift(
  giftId: string,
  user: AuthUser | null,
  profileName?: string,
): Promise<{ gift: DeveloperGiftRecord; subscriptionGranted: boolean }> {
  const callerId = resolveCurrentGiftCallerId(user);
  const headers = await getVerifiedCallerAuthHeaders(user, callerId);
  if (!headers.Authorization) {
    throw new Error("يرجى تسجيل الدخول لاستلام الهدية.");
  }
  const cleanName = (profileName || "").trim().slice(0, 60);
  const res = await fetch(`/api/gifts/${encodeURIComponent(giftId)}/claim`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    body: JSON.stringify({ displayName: cleanName }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    gift?: DeveloperGiftRecord;
    subscriptionGranted?: boolean;
    error?: string;
  };
  if (!res.ok || !data.gift) {
    throw new Error(data.error || "تعذّر استلام الهدية حالياً.");
  }
  return {
    gift: data.gift,
    subscriptionGranted: Boolean(data.subscriptionGranted),
  };
}
