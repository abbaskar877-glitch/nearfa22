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
import { auth, db, hasFirebaseCloudAccess } from "./firebase";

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

const GIFTS_COL = "developer_gifts";
const ALLOWED_PRO_PLANS = new Set<GiftProPlan>(["none", "monthly", "yearly", "lifetime"]);
const MAX_GIFT_XP = 50_000;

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
  return {
    giftId: id,
    targetUserId: typeof d.targetUserId === "string" && d.targetUserId ? d.targetUserId : undefined,
    targetEmail: typeof d.targetEmail === "string" && d.targetEmail ? d.targetEmail : undefined,
    targetName: typeof d.targetName === "string" && d.targetName ? d.targetName : undefined,
    targetDisplayLabel: typeof d.targetDisplayLabel === "string" ? d.targetDisplayLabel.slice(0, 140) : "",
    bonusXp: Math.max(0, Math.min(MAX_GIFT_XP, Math.floor(Number(d.bonusXp) || 0))),
    proPlan,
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

export async function searchUsersForGiftAdmin(queryText: string): Promise<GiftSearchCandidate[]> {
  if (!getVerifiedDevUser()) throw new Error("يجب تسجيل الدخول بحساب المطوّر الموثّق.");
  const qNorm = queryText.trim().toLowerCase();
  const byId = new Map<string, GiftSearchCandidate>();

  const [presenceRes, threadsRes, subsRes] = await Promise.allSettled([
    getDocs(query(collection(db, "live_presence"), limit(80))),
    getDocs(query(collection(db, "support_threads"), limit(80))),
    getDocs(query(collection(db, "subscriptions"), limit(80))),
  ]);

  if (presenceRes.status === "fulfilled") {
    for (const snap of presenceRes.value.docs) {
      const d = snap.data() as Record<string, unknown>;
      const userId = snap.id;
      byId.set(userId, {
        userId,
        displayName: typeof d.displayName === "string" && d.displayName ? d.displayName : "متعلّم",
        email: typeof d.email === "string" ? d.email : undefined,
        accountType: d.accountType === "quick" ? "quick" : "google",
        activeLang: typeof d.learningLang === "string" ? d.learningLang : "en",
        xp: Math.max(0, Math.floor(Number(d.xp) || 0)),
        isPro: false,
        lastSeenAt: Math.max(toEpochMs(d.lastSeenMs), toEpochMs(d.updatedAt)),
      });
    }
  }

  if (threadsRes.status === "fulfilled") {
    for (const snap of threadsRes.value.docs) {
      const d = snap.data() as Record<string, unknown>;
      const userId = snap.id;
      const existing = byId.get(userId);
      if (existing) {
        if (!existing.displayName || existing.displayName === "متعلّم") {
          existing.displayName = typeof d.userName === "string" && d.userName ? d.userName : existing.displayName;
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
  if (!qNorm) return all.slice(0, 20);
  return all
    .filter((u) => {
      const hay = `${u.displayName} ${u.email || ""} ${u.userId}`.toLowerCase();
      return hay.includes(qNorm);
    })
    .slice(0, 20);
}

export async function listDeveloperGiftsAdmin(): Promise<DeveloperGiftRecord[]> {
  if (!getVerifiedDevUser()) throw new Error("يجب تسجيل الدخول بحساب المطوّر الموثّق.");
  try {
    const snap = await getDocs(
      query(collection(db, GIFTS_COL), orderBy("createdAt", "desc"), limit(60)),
    );
    return snap.docs.map((d) => parseGiftDoc(d.id, d.data() as Record<string, unknown>));
  } catch {
    return [];
  }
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
  const dev = getVerifiedDevUser();
  if (!dev) throw new Error("يجب تسجيل الدخول بحساب المطوّر الموثّق.");

  const bonusXp = Math.max(0, Math.min(MAX_GIFT_XP, Math.floor(Number(input.bonusXp) || 0)));
  const proPlan: GiftProPlan = ALLOWED_PRO_PLANS.has(input.proPlan) ? input.proPlan : "none";
  if (bonusXp === 0 && proPlan === "none") {
    throw new Error("أضف نقاط XP أو اختر باقة Pro أولاً.");
  }

  const targetUserId = (input.targetUserId || "").trim().slice(0, 128);
  const targetEmail = (input.targetEmail || "").trim().toLowerCase().slice(0, 120);
  const targetName = (input.targetName || "").trim().slice(0, 80);
  if (!targetUserId && !targetEmail && !targetName) {
    throw new Error("حدّد مستلماً صحيحاً (الاسم أو البريد أو UID).");
  }

  const targetDisplayLabel = (input.targetDisplayLabel || targetEmail || targetName || targetUserId)
    .trim()
    .slice(0, 140);
  const title = (input.title || "هدية خاصة من مطوّر التطبيق!").trim().slice(0, 120);
  const message = (input.message || "").trim().slice(0, 600);
  const giftId = makeGiftId();

  const payload = {
    giftId,
    ...(targetUserId ? { targetUserId } : {}),
    ...(targetEmail ? { targetEmail } : {}),
    ...(targetName ? { targetName } : {}),
    targetDisplayLabel,
    bonusXp,
    proPlan,
    title,
    message,
    createdByUid: dev.uid,
    createdAt: serverTimestamp(),
    status: "pending",
  };

  try {
    await setDoc(doc(db, GIFTS_COL, giftId), payload);
    return {
      giftId,
      ...(targetUserId ? { targetUserId } : {}),
      ...(targetEmail ? { targetEmail } : {}),
      ...(targetName ? { targetName } : {}),
      targetDisplayLabel,
      bonusXp,
      proPlan,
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

  const found = new Map<string, DeveloperGiftRecord>();
  const emailLower = fb.emailVerified ? (fb.email || "").trim().toLowerCase() : "";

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
      .catch(() => {}),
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
        .catch(() => {}),
    );
  }

  await Promise.all(tasks);
  return Array.from(found.values()).sort((a, b) => b.createdAt - a.createdAt);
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
    const snap = await getDoc(giftRef);
    if (!snap.exists()) {
      throw new Error("الهدية غير موجودة.");
    }
    const gift = parseGiftDoc(snap.id, snap.data() as Record<string, unknown>);
    if (gift.status === "claimed") {
      throw new Error("تم استلام هذه الهدية مسبقاً.");
    }

    const emailLower = fb.emailVerified ? (fb.email || "").trim().toLowerCase() : "";
    const matchesTarget =
      (gift.targetUserId && gift.targetUserId === fb.uid) ||
      (gift.targetEmail && emailLower && gift.targetEmail.toLowerCase() === emailLower);
    if (!matchesTarget) {
      throw new Error("هذه الهدية مخصّصة لحساب آخر.");
    }

    const cleanName = (profileName || fb.displayName || "").trim().slice(0, 60);
    await updateDoc(giftRef, {
      status: "claimed",
      claimedAt: serverTimestamp(),
      claimedByUid: fb.uid,
      claimedByName: cleanName,
    });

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
    if (err instanceof Error && err.message && !err.message.includes("FirebaseError")) {
      throw err;
    }
    throw new Error("تعذّر استلام الهدية حالياً.");
  }
}
