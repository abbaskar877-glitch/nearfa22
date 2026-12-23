import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "../data");
const STORE_FILE = path.join(DATA_DIR, "developer-gifts.json");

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

const VALID_UID_RE = /^[a-zA-Z0-9_-]{3,128}$/;
const SIMPLE_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;

function normalizeName(raw: string): string {
  return raw
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function loadStore(): DeveloperGiftRecord[] {
  try {
    if (!fs.existsSync(STORE_FILE)) return [];
    const parsed = JSON.parse(fs.readFileSync(STORE_FILE, "utf8")) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is DeveloperGiftRecord =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof (item as DeveloperGiftRecord).giftId === "string" &&
        typeof (item as DeveloperGiftRecord).title === "string",
    );
  } catch {
    return [];
  }
}

const gifts: DeveloperGiftRecord[] = loadStore();

function persistNow(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmp = `${STORE_FILE}.tmp.${process.pid}.${Date.now()}`;
    fs.writeFileSync(tmp, JSON.stringify(gifts), { encoding: "utf8", mode: 0o600 });
    fs.renameSync(tmp, STORE_FILE);
  } catch {
    // ignore ephemeral FS errors
  }
}

export function computeGiftPlanExpiresAt(plan: GiftProPlan): number {
  const now = Date.now();
  if (plan === "monthly") return now + 30 * 24 * 60 * 60 * 1000;
  if (plan === "yearly") return now + 365 * 24 * 60 * 60 * 1000;
  return 0;
}

export function createDeveloperGift(input: {
  targetUserId?: string;
  targetEmail?: string;
  targetName?: string;
  targetDisplayLabel?: string;
  bonusXp: number;
  proPlan: GiftProPlan;
  title: string;
  message: string;
  createdByUid: string;
}):
  | { ok: true; gift: DeveloperGiftRecord }
  | { ok: false; status: number; error: string } {
  const cleanUid = typeof input.targetUserId === "string" ? input.targetUserId.trim() : "";
  const cleanEmail = typeof input.targetEmail === "string" ? input.targetEmail.trim().toLowerCase() : "";
  const cleanName = typeof input.targetName === "string" ? input.targetName.trim().slice(0, 60) : "";

  if (!cleanUid && !cleanEmail && !cleanName) {
    return {
      ok: false,
      status: 400,
      error: "حدّد المستلم أولاً (بالاسم أو البريد الإلكتروني أو معرّف الحساب).",
    };
  }
  if (cleanUid && (!VALID_UID_RE.test(cleanUid) || cleanUid === "guest")) {
    return { ok: false, status: 400, error: "معرّف الحساب المحدّد غير صالح." };
  }
  if (cleanEmail && (cleanEmail.length > 160 || !SIMPLE_EMAIL_RE.test(cleanEmail))) {
    return { ok: false, status: 400, error: "صيغة البريد الإلكتروني غير صالحة." };
  }

  const proPlan: GiftProPlan =
    input.proPlan === "monthly" ||
    input.proPlan === "yearly" ||
    input.proPlan === "lifetime"
      ? input.proPlan
      : "none";

  const rawXp = Number(input.bonusXp ?? 0);
  const bonusXp = Number.isFinite(rawXp) ? Math.min(500_000, Math.max(0, Math.floor(rawXp))) : 0;

  if (bonusXp === 0 && proPlan === "none") {
    return {
      ok: false,
      status: 400,
      error: "أضف نقاط خبرة (XP) أو باقة Pro في الهدية قبل الإرسال.",
    };
  }

  const title = (typeof input.title === "string" ? input.title.trim() : "").slice(0, 80) || "هدية خاصة من المطوّر!";
  const message =
    (typeof input.message === "string" ? input.message.trim() : "").slice(0, 400) ||
    "نقدّر التزامك في التعلّم — استمتع بهذه الهدية الخاصة!";

  const targetDisplayLabel =
    (typeof input.targetDisplayLabel === "string" ? input.targetDisplayLabel.trim() : "").slice(0, 80) ||
    cleanName ||
    cleanEmail ||
    cleanUid;

  const gift: DeveloperGiftRecord = {
    giftId: `gift_${Date.now().toString(36)}_${crypto.randomBytes(5).toString("hex")}`,
    ...(cleanUid ? { targetUserId: cleanUid } : {}),
    ...(cleanEmail ? { targetEmail: cleanEmail } : {}),
    ...(cleanName ? { targetName: cleanName } : {}),
    targetDisplayLabel,
    bonusXp,
    proPlan,
    title,
    message,
    createdByUid: input.createdByUid,
    createdAt: Date.now(),
    status: "pending",
  };

  gifts.unshift(gift);
  if (gifts.length > 1000) {
    gifts.length = 1000;
  }
  persistNow();
  return { ok: true, gift };
}

export function listAllDeveloperGiftsAdmin(): DeveloperGiftRecord[] {
  return [...gifts].sort((a, b) => b.createdAt - a.createdAt).slice(0, 150);
}

function giftMatchesCaller(
  gift: DeveloperGiftRecord,
  caller: { uid: string; email?: string; displayName?: string },
): boolean {
  if (gift.status !== "pending") return false;
  if (gift.targetUserId) {
    return gift.targetUserId === caller.uid;
  }
  if (gift.targetEmail) {
    return Boolean(caller.email && caller.email.trim().toLowerCase() === gift.targetEmail);
  }
  if (gift.targetName) {
    const callerNorm = normalizeName(caller.displayName || "");
    const targetNorm = normalizeName(gift.targetName);
    return Boolean(callerNorm && targetNorm && callerNorm === targetNorm);
  }
  return false;
}

export function getPendingGiftsForCaller(caller: {
  uid: string;
  email?: string;
  displayName?: string;
}): DeveloperGiftRecord[] {
  if (!caller.uid || caller.uid === "guest") return [];
  return gifts
    .filter((g) => giftMatchesCaller(g, caller))
    .sort((a, b) => a.createdAt - b.createdAt);
}

export function claimDeveloperGiftForCaller(params: {
  giftId: string;
  uid: string;
  email?: string;
  displayName?: string;
}):
  | { ok: true; gift: DeveloperGiftRecord }
  | { ok: false; status: number; error: string } {
  const cleanId = params.giftId.trim();
  const gift = gifts.find((g) => g.giftId === cleanId);
  if (!gift) {
    return { ok: false, status: 404, error: "الهدية غير موجودة أو انتهت." };
  }
  if (gift.status !== "pending") {
    return { ok: false, status: 409, error: "تم استلام هذه الهدية مسبقاً." };
  }
  if (
    !giftMatchesCaller(gift, {
      uid: params.uid,
      email: params.email,
      displayName: params.displayName,
    })
  ) {
    return { ok: false, status: 403, error: "هذه الهدية مخصصة لمستخدم آخر." };
  }

  gift.status = "claimed";
  gift.claimedAt = Date.now();
  gift.claimedByUid = params.uid;
  if (params.displayName) {
    gift.claimedByName = params.displayName.replace(/@.*/g, "").trim().slice(0, 40);
  }
  persistNow();
  return { ok: true, gift };
}
