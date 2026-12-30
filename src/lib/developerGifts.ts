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
  updateDoc,
  where,
} from "firebase/firestore";
import type { AuthUser } from "./auth";
import { isPrimaryAdminEmail } from "./communityStories";
import {
  auth,
  clearFirestorePermissionBlock,
  db,
  hasFirebaseCloudAccess,
  isFirestoreBlocked,
  recordFirestoreError,
} from "./firebase";
import {
  acknowledgeSignalVersion,
  bumpSyncSignal,
  fetchSyncSignals,
  getChannelVersion,
  hasSignalAdvanced,
} from "./syncSignals";
import { matchesHandleQuery } from "./userHandle";

import type { CompanionAppearanceConfig } from "./companionAppearance";

export type GiftProPlan = "none" | "monthly" | "yearly" | "lifetime";

export type GiftCosmeticGroup = "hats" | "hair" | "accessories" | "outfits" | "style";

export interface GiftableCosmeticOption {
  id: string;
  labelAr: string;
  group: GiftCosmeticGroup;
  previewCharacter?: "na" | "ni";
  previewPatch?: Partial<CompanionAppearanceConfig>;
}

export const GIFTABLE_COSMETICS: GiftableCosmeticOption[] = [
  // Hats
  { id: "na-hat-season1", labelAr: "قبعة نا الياقوتية", group: "hats", previewCharacter: "na", previewPatch: { naHatStyle: "season1" } },
  { id: "na-hat-black", labelAr: "قبعة نا السوداء", group: "hats", previewCharacter: "na", previewPatch: { naHatStyle: "obsidian" } },
  { id: "crimson-flame", labelAr: "قبعة ني الياقوتية", group: "hats", previewCharacter: "ni", previewPatch: { niHatStyle: "straw", niHatColorId: "crimson-flame" } },
  { id: "ni-hat-explorer", labelAr: "قبعة المستكشف", group: "hats", previewCharacter: "ni", previewPatch: { niHatStyle: "explorer" } },
  { id: "ni-hat-cap", labelAr: "كاب رياضي", group: "hats", previewCharacter: "ni", previewPatch: { niHatStyle: "cap" } },
  { id: "ni-hat-beanie", labelAr: "قبعة صوفية", group: "hats", previewCharacter: "ni", previewPatch: { niHatStyle: "beanie" } },
  { id: "ni-hat-wizard", labelAr: "قبعة الساحر", group: "hats", previewCharacter: "ni", previewPatch: { niHatStyle: "wizard" } },
  { id: "ni-hat-crown", labelAr: "تاج البطولة", group: "hats", previewCharacter: "ni", previewPatch: { niHatStyle: "crown" } },
  { id: "ni-hat-none", labelAr: "خوذة ني النقية", group: "hats", previewCharacter: "ni", previewPatch: { niHatStyle: "none" } },
  { id: "teal-ocean", labelAr: "قبعة فيروزية", group: "hats", previewCharacter: "ni", previewPatch: { niHatStyle: "straw", niHatColorId: "teal-ocean" } },
  { id: "navy-cobalt", labelAr: "قبعة كحلية", group: "hats", previewCharacter: "ni", previewPatch: { niHatStyle: "straw", niHatColorId: "navy-cobalt" } },
  { id: "obsidian-royal", labelAr: "قبعة ملكية سوداء", group: "hats", previewCharacter: "ni", previewPatch: { niHatStyle: "straw", niHatColorId: "obsidian-royal" } },
  // Hairstyles (Na & Ni)
  { id: "na-style-long-curly", labelAr: "شعر نا كيرلي طويل", group: "hair", previewCharacter: "na", previewPatch: { naHairStyle: "long-curly", naHatStyle: "none" } },
  { id: "na-style-curly-ponytail", labelAr: "ذيل حصان كيرلي مرفوع (نا)", group: "hair", previewCharacter: "na", previewPatch: { naHairStyle: "curly-ponytail", naHatStyle: "none" } },
  { id: "ni-style-movie-curly", labelAr: "شعر ني كيرلي سينمائي", group: "hair", previewCharacter: "ni", previewPatch: { niHairStyle: "movie-curly", niHatStyle: "none", niHairPresetId: "ni-hair-black" } },
  // Na Hair Colors
  { id: "na-hair-rose", labelAr: "شعر نا الوردي", group: "hair", previewCharacter: "na", previewPatch: { naHairPresetId: "na-hair-rose", naHatStyle: "none" } },
  { id: "na-hair-sky", labelAr: "شعر نا السماوي", group: "hair", previewCharacter: "na", previewPatch: { naHairPresetId: "na-hair-sky", naHatStyle: "none" } },
  { id: "na-hair-amber", labelAr: "شعر نا العنبري", group: "hair", previewCharacter: "na", previewPatch: { naHairPresetId: "na-hair-amber", naHatStyle: "none" } },
  { id: "na-hair-violet", labelAr: "شعر نا البنفسجي", group: "hair", previewCharacter: "na", previewPatch: { naHairPresetId: "na-hair-violet", naHatStyle: "none" } },
  { id: "na-hair-silver", labelAr: "شعر نا الفضي", group: "hair", previewCharacter: "na", previewPatch: { naHairPresetId: "na-hair-silver", naHatStyle: "none" } },
  { id: "na-hair-black", labelAr: "شعر نا الأسود الملكي", group: "hair", previewCharacter: "na", previewPatch: { naHairPresetId: "na-hair-black", naHatStyle: "none" } },
  { id: "na-hair-chestnut", labelAr: "شعر نا كستنائي دافئ", group: "hair", previewCharacter: "na", previewPatch: { naHairPresetId: "na-hair-chestnut", naHatStyle: "none" } },
  { id: "na-hair-burgundy", labelAr: "شعر نا عنابي مخملي", group: "hair", previewCharacter: "na", previewPatch: { naHairPresetId: "na-hair-burgundy", naHatStyle: "none" } },
  { id: "na-hair-emerald", labelAr: "شعر نا زمردي تركوازي", group: "hair", previewCharacter: "na", previewPatch: { naHairPresetId: "na-hair-emerald", naHatStyle: "none" } },
  // Ni Hair Colors
  { id: "ni-hair-black", labelAr: "شعر ني أسود سينمائي", group: "hair", previewCharacter: "ni", previewPatch: { niHairStyle: "movie-curly", niHatStyle: "none", niHairPresetId: "ni-hair-black" } },
  { id: "ni-hair-espresso", labelAr: "شعر ني بني إسبريسو", group: "hair", previewCharacter: "ni", previewPatch: { niHairStyle: "movie-curly", niHatStyle: "none", niHairPresetId: "ni-hair-espresso" } },
  { id: "ni-hair-chestnut", labelAr: "شعر ني كستنائي", group: "hair", previewCharacter: "ni", previewPatch: { niHairStyle: "movie-curly", niHatStyle: "none", niHairPresetId: "ni-hair-chestnut" } },
  { id: "ni-hair-honey", labelAr: "شعر ني أشقر عسلي", group: "hair", previewCharacter: "ni", previewPatch: { niHairStyle: "movie-curly", niHatStyle: "none", niHairPresetId: "ni-hair-honey" } },
  { id: "ni-hair-midnight", labelAr: "شعر ني أزرق ليلي", group: "hair", previewCharacter: "ni", previewPatch: { niHairStyle: "movie-curly", niHatStyle: "none", niHairPresetId: "ni-hair-midnight" } },
  { id: "ni-hair-burgundy", labelAr: "شعر ني عنابي فاخر", group: "hair", previewCharacter: "ni", previewPatch: { niHairStyle: "movie-curly", niHatStyle: "none", niHairPresetId: "ni-hair-burgundy" } },
  { id: "ni-hair-silver", labelAr: "شعر ني فضي رمادي", group: "hair", previewCharacter: "ni", previewPatch: { niHairStyle: "movie-curly", niHatStyle: "none", niHairPresetId: "ni-hair-silver" } },
  // Accessories & Necklaces
  { id: "na-accessories-rose", labelAr: "إكسسوارات نا الوردية", group: "accessories", previewCharacter: "na", previewPatch: { naOutfitId: "outfit-crimson" } },
  { id: "ni-accessories-rose", labelAr: "إكسسوارات ني الوردية", group: "accessories", previewCharacter: "ni", previewPatch: { niOutfitId: "outfit-crimson" } },
  { id: "ni-necklace-rose", labelAr: "قلادة ني الزهرية", group: "accessories", previewCharacter: "ni", previewPatch: { niNecklaceStyle: "rose-flowers" } },
  { id: "ni-necklace-flowers", labelAr: "قلادة الزهور الصفراء", group: "accessories", previewCharacter: "ni", previewPatch: { niNecklaceStyle: "yellow-flowers" } },
  { id: "na-clip-heart", labelAr: "مشبك قلب وردي", group: "accessories", previewCharacter: "na", previewPatch: { naClipStyle: "heart", naHatStyle: "none" } },
  { id: "na-clip-moon", labelAr: "مشبك هلال فضي", group: "accessories", previewCharacter: "na", previewPatch: { naClipStyle: "moon", naHatStyle: "none" } },
  { id: "na-clip-bow", labelAr: "مشبك فيونكة لؤلؤية", group: "accessories", previewCharacter: "na", previewPatch: { naClipStyle: "bow", naHatStyle: "none" } },
  { id: "na-clip-crown", labelAr: "مشبك تاج ماسي", group: "accessories", previewCharacter: "na", previewPatch: { naClipStyle: "crown", naHatStyle: "none" } },
  // Outfits
  { id: "outfit-mint", labelAr: "طقم النعناع", group: "outfits", previewCharacter: "ni", previewPatch: { niOutfitId: "outfit-mint", outfitId: "outfit-mint" } },
  { id: "outfit-royal", labelAr: "الطقم الملكي", group: "outfits", previewCharacter: "ni", previewPatch: { niOutfitId: "outfit-royal", outfitId: "outfit-royal" } },
  { id: "outfit-emerald", labelAr: "طقم الزمرد", group: "outfits", previewCharacter: "ni", previewPatch: { niOutfitId: "outfit-emerald", outfitId: "outfit-emerald" } },
  { id: "outfit-crimson", labelAr: "الطقم الياقوتي", group: "outfits", previewCharacter: "na", previewPatch: { naOutfitId: "outfit-crimson", outfitId: "outfit-crimson" } },
  { id: "outfit-legend-gold", labelAr: "الطقم الذهبي الأسطوري", group: "outfits", previewCharacter: "ni", previewPatch: { niOutfitId: "outfit-legend-gold", outfitId: "outfit-legend-gold" } },
  // Style (Visor & Aura)
  { id: "visor-gold", labelAr: "عيون ذهبية", group: "style", previewCharacter: "ni", previewPatch: { visorId: "visor-gold" } },
  { id: "aura-teal", labelAr: "هالة تركوازية", group: "style", previewCharacter: "ni", previewPatch: { auraStyle: "teal" } },
  { id: "aura-aurora", labelAr: "هالة الشفق", group: "style", previewCharacter: "na", previewPatch: { auraStyle: "aurora" } },
  { id: "aura-starlight", labelAr: "هالة النجوم", group: "style", previewCharacter: "na", previewPatch: { auraStyle: "starlight" } },
  { id: "aura-cosmic-crown", labelAr: "الهالة الكونية", group: "style", previewCharacter: "ni", previewPatch: { auraStyle: "cosmic" } },
];

export interface DeveloperGiftRecord {
  giftId: string;
  targetAll?: boolean;
  targetUserId?: string;
  targetEmail?: string;
  targetName?: string;
  targetDisplayLabel: string;
  bonusXp: number;
  bonusKeys: number;
  bonusGoldenKeys: number;
  bonusGems: number;
  proPlan: GiftProPlan;
  cosmeticIds?: string[];
  cosmeticLabels?: string[];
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

const GIFTS_COL = "developer_gifts";
const ALLOWED_PRO_PLANS = new Set<GiftProPlan>(["none", "monthly", "yearly", "lifetime"]);
const MAX_GIFT_XP = 50_000;
const MAX_GIFT_KEYS = 500;
const MAX_GIFT_GOLDEN_KEYS = 200;
const MAX_GIFT_GEMS = 9999;
const CLAIMED_GLOBAL_GIFTS_KEY = "nearfa-claimed-global-gifts-v1";
const DISMISSED_GIFTS_KEY = "nearfa-dismissed-gifts-v1:";
const PENDING_GIFTS_CACHE_PREFIX = "nearfa-pending-gifts-cache-v1:";
const GIFT_SEARCH_CACHE_TTL_MS = 10 * 60_000;
let cachedGiftSearchPool: { at: number; items: GiftSearchCandidate[] } | null = null;

function readLocalClaimedGlobalGifts(uid: string): Set<string> {
  try {
    const raw = localStorage.getItem(`${CLAIMED_GLOBAL_GIFTS_KEY}:${uid}`);
    const arr = raw ? (JSON.parse(raw) as unknown) : [];
    return new Set(Array.isArray(arr) ? arr.map(String) : []);
  } catch {
    return new Set();
  }
}

function saveLocalClaimedGlobalGift(uid: string, giftId: string): void {
  try {
    const next = readLocalClaimedGlobalGifts(uid);
    next.add(giftId);
    localStorage.setItem(
      `${CLAIMED_GLOBAL_GIFTS_KEY}:${uid}`,
      JSON.stringify(Array.from(next).slice(-120)),
    );
  } catch {
    // ignore storage errors
  }
}

export function readDismissedDeveloperGifts(uid: string): Set<string> {
  if (!uid || uid === "guest") return new Set();
  try {
    const raw = localStorage.getItem(`${DISMISSED_GIFTS_KEY}${uid}`);
    const arr = raw ? (JSON.parse(raw) as unknown) : [];
    return new Set(Array.isArray(arr) ? arr.map(String) : []);
  } catch {
    return new Set();
  }
}

export function dismissDeveloperGift(uid: string, giftId: string): void {
  if (!uid || uid === "guest" || !giftId) return;
  try {
    const next = readDismissedDeveloperGifts(uid);
    next.add(giftId);
    localStorage.setItem(
      `${DISMISSED_GIFTS_KEY}${uid}`,
      JSON.stringify(Array.from(next).slice(-150)),
    );
  } catch {
    // ignore storage errors
  }
  const remaining = getCachedPendingGifts(uid).filter((g) => g.giftId !== giftId);
  saveCachedPendingGifts(uid, remaining);
}

export function getCachedPendingGifts(uid: string): DeveloperGiftRecord[] {
  if (!uid || uid === "guest") return [];
  try {
    const dismissed = readDismissedDeveloperGifts(uid);
    const raw = localStorage.getItem(`${PENDING_GIFTS_CACHE_PREFIX}${uid}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? (parsed as DeveloperGiftRecord[]).filter((g) => g && !dismissed.has(g.giftId))
      : [];
  } catch {
    return [];
  }
}

export function saveCachedPendingGifts(uid: string, list: DeveloperGiftRecord[]): void {
  if (!uid || uid === "guest") return;
  try {
    const dismissed = readDismissedDeveloperGifts(uid);
    const filtered = list.filter((g) => g && !dismissed.has(g.giftId)).slice(0, 30);
    localStorage.setItem(
      `${PENDING_GIFTS_CACHE_PREFIX}${uid}`,
      JSON.stringify(filtered),
    );
  } catch {
    // ignore storage errors
  }
}

export async function pushGiftsSyncNow(): Promise<void> {
  await bumpSyncSignal("gifts");
}

function toEpochMs(val: unknown): number {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (val instanceof Timestamp) return val.toMillis();
  if (val && typeof val === "object" && "toMillis" in val && typeof (val as { toMillis?: unknown }).toMillis === "function") {
    return Number((val as { toMillis: () => number }).toMillis()) || 0;
  }
  return 0;
}

function getVerifiedDevUser() {
  const fb = auth.currentUser;
  if (!fb || !fb.emailVerified || !isPrimaryAdminEmail(fb.email)) {
    return null;
  }
  return fb;
}

function makeGiftId(): string {
  const rand =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  return `g_${Date.now()}_${rand}`;
}

function parseGiftDoc(id: string, d: Record<string, unknown>): DeveloperGiftRecord {
  const rawPlan = String(d.proPlan || "none") as GiftProPlan;
  const proPlan: GiftProPlan = ALLOWED_PRO_PLANS.has(rawPlan) ? rawPlan : "none";
  const cosmeticIds = Array.isArray(d.cosmeticIds)
    ? d.cosmeticIds.filter((v): v is string => typeof v === "string" && v.trim().length > 0).slice(0, 12)
    : undefined;
  const cosmeticLabels = Array.isArray(d.cosmeticLabels)
    ? d.cosmeticLabels.filter((v): v is string => typeof v === "string" && v.trim().length > 0).slice(0, 12)
    : undefined;
  return {
    giftId: id,
    targetAll: Boolean(d.targetAll),
    targetUserId: typeof d.targetUserId === "string" && d.targetUserId ? d.targetUserId : undefined,
    targetEmail: typeof d.targetEmail === "string" && d.targetEmail ? d.targetEmail : undefined,
    targetName: typeof d.targetName === "string" && d.targetName ? d.targetName : undefined,
    targetDisplayLabel: typeof d.targetDisplayLabel === "string" ? d.targetDisplayLabel.slice(0, 140) : "",
    bonusXp: Math.max(0, Math.min(MAX_GIFT_XP, Math.floor(Number(d.bonusXp) || 0))),
    bonusKeys: Math.max(0, Math.min(MAX_GIFT_KEYS, Math.floor(Number(d.bonusKeys) || 0))),
    bonusGoldenKeys: Math.max(0, Math.min(MAX_GIFT_GOLDEN_KEYS, Math.floor(Number(d.bonusGoldenKeys) || 0))),
    bonusGems: Math.max(0, Math.min(MAX_GIFT_GEMS, Math.floor(Number(d.bonusGems) || 0))),
    proPlan,
    ...(cosmeticIds && cosmeticIds.length > 0 ? { cosmeticIds } : {}),
    ...(cosmeticLabels && cosmeticLabels.length > 0 ? { cosmeticLabels } : {}),
    title: typeof d.title === "string" ? d.title.slice(0, 120) : "هدية خاصة",
    message: typeof d.message === "string" ? d.message.slice(0, 600) : "",
    createdByUid: typeof d.createdByUid === "string" ? d.createdByUid : "",
    createdAt: toEpochMs(d.createdAt) || Date.now(),
    status: d.status === "claimed" ? "claimed" : "pending",
    claimedAt: toEpochMs(d.claimedAt) || undefined,
    claimedByUid: typeof d.claimedByUid === "string" ? d.claimedByUid : undefined,
    claimedByName: typeof d.claimedByName === "string" ? d.claimedByName : undefined,
  };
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

export async function searchUsersForGiftAdmin(
  queryText: string,
  forceRefresh = false,
): Promise<GiftSearchCandidate[]> {
  if (!getVerifiedDevUser()) throw new Error("يجب تسجيل الدخول بحساب المطوّر الموثّق.");
  const qNorm = queryText.trim().toLowerCase();

  if (forceRefresh) {
    cachedGiftSearchPool = null;
    clearFirestorePermissionBlock("developer_gifts_search");
    clearFirestorePermissionBlock("users_admin");
  }

  const filterCandidates = (all: GiftSearchCandidate[]) => {
    if (!qNorm) return all.slice(0, 30);
    return all
      .filter((u) => {
        const hay = `${u.displayName} ${u.email || ""} ${u.userId}`.toLowerCase();
        if (hay.includes(qNorm)) return true;
        return matchesHandleQuery(qNorm, u.userId, u.displayName, u.email);
      })
      .slice(0, 30);
  };

  if (
    !forceRefresh &&
    cachedGiftSearchPool &&
    Date.now() - cachedGiftSearchPool.at < GIFT_SEARCH_CACHE_TTL_MS
  ) {
    return filterCandidates(cachedGiftSearchPool.items);
  }

  const byId = new Map<string, GiftSearchCandidate>();
  if (!db || isFirestoreBlocked("developer_gifts_search")) {
    return cachedGiftSearchPool ? filterCandidates(cachedGiftSearchPool.items) : [];
  }

  const [usersRes, presenceRes, threadsRes, subsRes] = await Promise.allSettled([
    getDocs(query(collection(db, "users"), limit(300))),
    getDocs(query(collection(db, "live_presence"), limit(200))),
    getDocs(query(collection(db, "support_threads"), limit(200))),
    getDocs(query(collection(db, "subscriptions"), limit(200))),
  ]);
  for (const r of [usersRes, presenceRes, threadsRes, subsRes]) {
    if (r.status === "rejected") recordFirestoreError(r.reason, "developer_gifts_search");
  }

  if (usersRes.status === "fulfilled") {
    for (const snap of usersRes.value.docs) {
      const d = snap.data() as Record<string, unknown>;
      const userId = String(d.userId ?? snap.id);
      if (!userId || userId === "guest") continue;
      const nameRaw =
        typeof d.displayName === "string" && d.displayName
          ? d.displayName
          : typeof d.nameCustom === "string" && d.nameCustom
            ? d.nameCustom
            : "متعلّم";
      byId.set(userId, {
        userId,
        displayName: nameRaw,
        email: typeof d.email === "string" ? d.email : undefined,
        accountType: userId.startsWith("u_") ? "quick" : "google",
        activeLang: typeof d.activeLang === "string" ? d.activeLang : "en",
        xp: Math.max(0, Math.floor(Number(d.xp) || 0)),
        isPro: false,
        lastSeenAt: Math.max(toEpochMs(d.updatedAt), toEpochMs(d.clientUpdatedAt)),
      });
    }
  }

  if (presenceRes.status === "fulfilled") {
    for (const snap of presenceRes.value.docs) {
      const d = snap.data() as Record<string, unknown>;
      const userId = snap.id;
      const existing = byId.get(userId);
      const nameRaw =
        typeof d.displayName === "string" && d.displayName ? d.displayName : "متعلّم";
      const lastSeen = Math.max(toEpochMs(d.lastSeenMs), toEpochMs(d.updatedAt));
      if (existing) {
        if (existing.displayName === "متعلّم" && nameRaw !== "متعلّم") {
          existing.displayName = nameRaw;
        }
        if (!existing.email && typeof d.email === "string") existing.email = d.email;
        existing.xp = Math.max(existing.xp, Math.floor(Number(d.xp) || 0));
        existing.lastSeenAt = Math.max(existing.lastSeenAt, lastSeen);
      } else {
        byId.set(userId, {
          userId,
          displayName: nameRaw,
          email: typeof d.email === "string" ? d.email : undefined,
          accountType: d.accountType === "quick" ? "quick" : "google",
          activeLang: typeof d.learningLang === "string" ? d.learningLang : "en",
          xp: Math.max(0, Math.floor(Number(d.xp) || 0)),
          isPro: false,
          lastSeenAt: lastSeen,
        });
      }
    }
  }

  if (threadsRes.status === "fulfilled") {
    for (const snap of threadsRes.value.docs) {
      const d = snap.data() as Record<string, unknown>;
      const userId = snap.id;
      const existing = byId.get(userId);
      if (existing) {
        if (!existing.displayName || existing.displayName === "متعلّم") {
          existing.displayName =
            typeof d.userName === "string" && d.userName ? d.userName : existing.displayName;
        }
        existing.lastSeenAt = Math.max(existing.lastSeenAt, toEpochMs(d.updatedAt));
      } else {
        byId.set(userId, {
          userId,
          displayName: typeof d.userName === "string" && d.userName ? d.userName : "متعلّم",
          accountType: d.accountType === "quick" ? "quick" : "google",
          activeLang: typeof d.userLang === "string" ? d.userLang : "en",
          xp: 0,
          isPro: false,
          lastSeenAt: toEpochMs(d.updatedAt),
        });
      }
    }
  }

  if (subsRes.status === "fulfilled") {
    for (const snap of subsRes.value.docs) {
      const d = snap.data() as Record<string, unknown>;
      const userId = snap.id;
      const isPro = d.status === "active" && d.plan !== "free";
      const existing = byId.get(userId);
      if (existing) {
        existing.isPro = isPro;
      } else if (typeof d.userName === "string" && d.userName) {
        byId.set(userId, {
          userId,
          displayName: d.userName,
          accountType: "google",
          activeLang: "en",
          xp: 0,
          isPro,
          lastSeenAt: toEpochMs(d.updatedAt),
        });
      }
    }
  }

  const all = Array.from(byId.values()).sort((a, b) => b.lastSeenAt - a.lastSeenAt);
  cachedGiftSearchPool = { at: Date.now(), items: all };
  return filterCandidates(all);
}

export async function listDeveloperGiftsAdmin(): Promise<DeveloperGiftRecord[]> {
  if (!getVerifiedDevUser()) throw new Error("يجب تسجيل الدخول بحساب المطوّر الموثّق.");
  if (!db || isFirestoreBlocked("developer_gifts")) return [];
  try {
    const snap = await getDocs(
      query(collection(db, GIFTS_COL), orderBy("createdAt", "desc"), limit(60)),
    );
    return snap.docs.map((d) => parseGiftDoc(d.id, d.data() as Record<string, unknown>));
  } catch (err) {
    recordFirestoreError(err, "developer_gifts");
    return [];
  }
}

export async function sendDeveloperGiftAdmin(input: {
  targetAll?: boolean;
  targetUserId?: string;
  targetEmail?: string;
  targetName?: string;
  targetDisplayLabel?: string;
  bonusXp: number;
  bonusKeys?: number;
  bonusGoldenKeys?: number;
  bonusGems?: number;
  proPlan: GiftProPlan;
  cosmeticIds?: string[];
  title: string;
  message: string;
  notifyUsers?: boolean;
}): Promise<DeveloperGiftRecord> {
  const dev = getVerifiedDevUser();
  if (!dev) throw new Error("يجب تسجيل الدخول بحساب المطوّر الموثّق.");

  const bonusXp = Math.max(0, Math.min(MAX_GIFT_XP, Math.floor(Number(input.bonusXp) || 0)));
  const bonusKeys = Math.max(0, Math.min(MAX_GIFT_KEYS, Math.floor(Number(input.bonusKeys) || 0)));
  const bonusGoldenKeys = Math.max(
    0,
    Math.min(MAX_GIFT_GOLDEN_KEYS, Math.floor(Number(input.bonusGoldenKeys) || 0)),
  );
  const bonusGems = Math.max(0, Math.min(MAX_GIFT_GEMS, Math.floor(Number(input.bonusGems) || 0)));
  const proPlan: GiftProPlan = ALLOWED_PRO_PLANS.has(input.proPlan) ? input.proPlan : "none";
  const cosmeticIds = Array.from(
    new Set(
      (input.cosmeticIds ?? [])
        .filter((id): id is string => typeof id === "string" && id.trim().length > 0)
        .map((id) => id.trim()),
    ),
  ).slice(0, 12);
  const cosmeticLabels = cosmeticIds.map(
    (id) => GIFTABLE_COSMETICS.find((c) => c.id === id)?.labelAr ?? id,
  );

  if (
    bonusXp === 0 &&
    bonusKeys === 0 &&
    bonusGoldenKeys === 0 &&
    bonusGems === 0 &&
    proPlan === "none" &&
    cosmeticIds.length === 0
  ) {
    throw new Error("أضف XP أو مفاتيح أو جواهر أو باقة Pro أو زينة أولاً.");
  }

  const targetAll = Boolean(input.targetAll);
  const targetUserId = targetAll ? "" : (input.targetUserId || "").trim().slice(0, 128);
  const targetEmail = targetAll ? "" : (input.targetEmail || "").trim().toLowerCase().slice(0, 120);
  const targetName = targetAll ? "" : (input.targetName || "").trim().slice(0, 80);
  if (!targetAll && !targetUserId && !targetEmail && !targetName) {
    throw new Error("حدّد مستلماً صحيحاً أو اختر الإرسال للجميع.");
  }

  const targetDisplayLabel = targetAll
    ? "جميع المستخدمين"
    : (input.targetDisplayLabel || targetEmail || targetName || targetUserId).trim().slice(0, 140);
  const title = (input.title || "هدية خاصة من مطوّر التطبيق!").trim().slice(0, 120);
  const message = (input.message || "").trim().slice(0, 600);
  const giftId = makeGiftId();

  const payload = {
    giftId,
    targetAll,
    ...(targetUserId ? { targetUserId } : {}),
    ...(targetEmail ? { targetEmail } : {}),
    ...(targetName ? { targetName } : {}),
    targetDisplayLabel,
    bonusXp,
    bonusKeys,
    bonusGoldenKeys,
    bonusGems,
    proPlan,
    ...(cosmeticIds.length > 0 ? { cosmeticIds, cosmeticLabels } : {}),
    title,
    message,
    createdByUid: dev.uid,
    createdAt: serverTimestamp(),
    status: "pending",
  };

  try {
    await setDoc(doc(db, GIFTS_COL, giftId), payload);
    if (input.notifyUsers) {
      void bumpSyncSignal("gifts");
    }
    return {
      giftId,
      targetAll,
      ...(targetUserId ? { targetUserId } : {}),
      ...(targetEmail ? { targetEmail } : {}),
      ...(targetName ? { targetName } : {}),
      targetDisplayLabel,
      bonusXp,
      bonusKeys,
      bonusGoldenKeys,
      bonusGems,
      proPlan,
      ...(cosmeticIds.length > 0 ? { cosmeticIds, cosmeticLabels } : {}),
      title,
      message,
      createdByUid: dev.uid,
      createdAt: Date.now(),
      status: "pending",
    };
  } catch (err) {
    const code = (err as { code?: string })?.code || "";
    if (code === "permission-denied") {
      throw new Error("قواعد Firestore الحالية تمنع إرسال الهدايا. حدّث قواعد الأمان في Firebase Console.");
    }
    throw new Error("تعذّر إرسال الهدية حالياً. تحقق من الاتصال.");
  }
}

export async function fetchPendingDeveloperGifts(
  user: AuthUser | null,
  _profileName?: string,
): Promise<DeveloperGiftRecord[]> {
  const fb = auth.currentUser;
  if (!user || !fb || !hasFirebaseCloudAccess(fb) || user.id !== fb.uid) return [];
  if (!db || isFirestoreBlocked("developer_gifts")) {
    return getCachedPendingGifts(fb.uid);
  }

  const found = new Map<string, DeveloperGiftRecord>();
  const emailLower = fb.emailVerified ? (fb.email || "").trim().toLowerCase() : "";
  const claimedLocal = readLocalClaimedGlobalGifts(fb.uid);

  const tasks: Array<Promise<void>> = [
    getDocs(
      query(
        collection(db, GIFTS_COL),
        where("status", "==", "pending"),
        where("targetUserId", "==", fb.uid),
        limit(20),
      ),
    )
      .then((snap) => {
        for (const d of snap.docs) {
          found.set(d.id, parseGiftDoc(d.id, d.data() as Record<string, unknown>));
        }
      })
      .catch((err) => {
        recordFirestoreError(err, "developer_gifts");
      }),
    getDocs(
      query(
        collection(db, GIFTS_COL),
        where("targetAll", "==", true),
        where("status", "==", "pending"),
        limit(15),
      ),
    )
      .then(async (snap) => {
        const candidates = snap.docs
          .filter((d) => !claimedLocal.has(d.id))
          .map((d) => parseGiftDoc(d.id, d.data() as Record<string, unknown>));
        if (isFirestoreBlocked("developer_gifts")) return;
        await Promise.all(
          candidates.map(async (g) => {
            try {
              const claimSnap = await getDoc(doc(db, GIFTS_COL, g.giftId, "claims", fb.uid));
              if (claimSnap.exists()) {
                saveLocalClaimedGlobalGift(fb.uid, g.giftId);
              } else {
                found.set(g.giftId, g);
              }
            } catch (err) {
              recordFirestoreError(err, "developer_gifts");
              // skip if claim status cannot be checked
            }
          }),
        );
      })
      .catch((err) => {
        recordFirestoreError(err, "developer_gifts");
      }),
  ];

  if (emailLower) {
    tasks.push(
      getDocs(
        query(
          collection(db, GIFTS_COL),
          where("status", "==", "pending"),
          where("targetEmail", "==", emailLower),
          limit(20),
        ),
      )
        .then((snap) => {
          for (const d of snap.docs) {
            found.set(d.id, parseGiftDoc(d.id, d.data() as Record<string, unknown>));
          }
        })
        .catch((err) => {
          recordFirestoreError(err, "developer_gifts");
        }),
    );
  }

  await Promise.all(tasks);
  const dismissed = readDismissedDeveloperGifts(fb.uid);
  const result = Array.from(found.values())
    .filter((g) => !dismissed.has(g.giftId))
    .sort((a, b) => b.createdAt - a.createdAt);
  saveCachedPendingGifts(fb.uid, result);
  return result;
}

export async function syncPendingGiftsIfSignaled(
  user: AuthUser | null,
  profileName?: string,
  force = false,
): Promise<DeveloperGiftRecord[]> {
  if (!user || user.id === "guest") return [];
  if (!force) {
    const signals = await fetchSyncSignals(false).catch(() => null);
    if (!signals || !hasSignalAdvanced(signals, "gifts")) {
      return getCachedPendingGifts(user.id);
    }
    const fetched = await fetchPendingDeveloperGifts(user, profileName);
    acknowledgeSignalVersion("gifts", getChannelVersion(signals, "gifts"));
    return fetched;
  }
  const fetched = await fetchPendingDeveloperGifts(user, profileName);
  const signals = await fetchSyncSignals(false).catch(() => null);
  if (signals) {
    acknowledgeSignalVersion("gifts", getChannelVersion(signals, "gifts"));
  }
  return fetched;
}

function withGiftTimeout<T>(promise: Promise<T>, ms = 10_000): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = window.setTimeout(() => {
      reject(new Error("تعذّر استلام الهدية الآن بسبب بطء الشبكة. يمكنك إغلاقها والدخول للتطبيق."));
    }, ms);
    promise.then(
      (val) => {
        window.clearTimeout(t);
        resolve(val);
      },
      (err) => {
        window.clearTimeout(t);
        reject(err);
      },
    );
  });
}

export async function claimDeveloperGift(
  giftId: string,
  user: AuthUser | null,
  profileName?: string,
): Promise<{ gift: DeveloperGiftRecord; subscriptionGranted: boolean }> {
  const fb = auth.currentUser;
  if (!user || !fb || !hasFirebaseCloudAccess(fb) || user.id !== fb.uid) {
    throw new Error("يرجى تسجيل الدخول بحسابك لاستلام الهدية.");
  }
  const cleanId = giftId.trim();
  if (!/^[a-zA-Z0-9_-]{4,100}$/.test(cleanId)) {
    throw new Error("معرّف الهدية غير صالح.");
  }

  try {
    const giftRef = doc(db, GIFTS_COL, cleanId);
    const snap = await withGiftTimeout(getDoc(giftRef));
    if (!snap.exists()) {
      throw new Error("الهدية غير موجودة.");
    }
    const gift = parseGiftDoc(snap.id, snap.data() as Record<string, unknown>);
    const cleanName = (profileName || fb.displayName || "").trim().slice(0, 60);

    if (gift.targetAll) {
      const claimRef = doc(db, GIFTS_COL, cleanId, "claims", fb.uid);
      const claimSnap = await withGiftTimeout(getDoc(claimRef));
      if (claimSnap.exists()) {
        saveLocalClaimedGlobalGift(fb.uid, cleanId);
        throw new Error("تم استلام هذه الهدية مسبقاً.");
      }
      await withGiftTimeout(
        setDoc(claimRef, {
          userId: fb.uid,
          claimedByName: cleanName,
          claimedAt: serverTimestamp(),
        }),
      );
      saveLocalClaimedGlobalGift(fb.uid, cleanId);
      saveCachedPendingGifts(
        fb.uid,
        getCachedPendingGifts(fb.uid).filter((g) => g.giftId !== cleanId),
      );
      return {
        gift: {
          ...gift,
          status: "claimed",
          claimedAt: Date.now(),
          claimedByUid: fb.uid,
          claimedByName: cleanName,
        },
        subscriptionGranted: false,
      };
    }

    if (gift.status === "claimed") {
      saveCachedPendingGifts(
        fb.uid,
        getCachedPendingGifts(fb.uid).filter((g) => g.giftId !== cleanId),
      );
      throw new Error("تم استلام هذه الهدية مسبقاً.");
    }

    const emailLower = fb.emailVerified ? (fb.email || "").trim().toLowerCase() : "";
    const matchesTarget =
      (gift.targetUserId && gift.targetUserId === fb.uid) ||
      (gift.targetEmail && emailLower && gift.targetEmail.toLowerCase() === emailLower);
    if (!matchesTarget) {
      throw new Error("هذه الهدية مخصّصة لحساب آخر.");
    }

    await withGiftTimeout(
      updateDoc(giftRef, {
        status: "claimed",
        claimedAt: serverTimestamp(),
        claimedByUid: fb.uid,
        claimedByName: cleanName,
      }),
    );
    saveCachedPendingGifts(
      fb.uid,
      getCachedPendingGifts(fb.uid).filter((g) => g.giftId !== cleanId),
    );

    return {
      gift: {
        ...gift,
        status: "claimed",
        claimedAt: Date.now(),
        claimedByUid: fb.uid,
        claimedByName: cleanName,
      },
      subscriptionGranted: false,
    };
  } catch (err) {
    const code = (err as { code?: string })?.code || "";
    const msg = err instanceof Error ? err.message : "";
    if (
      code === "permission-denied" ||
      /missing or insufficient permissions|permission[- ]denied/i.test(msg)
    ) {
      throw new Error(
        "تعذّر استلام الهدية الآن بسبب صلاحيات الحساب. يمكنك الضغط على علامة (X) لإغلاقها والدخول للتطبيق فوراً.",
      );
    }
    if (/مسبقاً|غير موجودة|لحساب آخر|بطء الشبكة|تسجيل الدخول/.test(msg)) {
      throw err instanceof Error ? err : new Error(msg);
    }
    throw new Error("تعذّر استلام الهدية حالياً. يمكنك تخطيها والدخول للتطبيق.");
  }
}
