import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getSigningSecret, signHmacDigest, verifyHmacDigest } from "./security.ts";
import { recordSecurityEvent } from "./securityAudit.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "../data");
const STORE_FILE = path.join(DATA_DIR, "subscriptions.json");

const USER_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;
const ENTITLEMENT_PREFIX = "nf_sub_";
const ENTITLEMENT_TTL_MS = 15 * 60 * 1000;

export type SubscriptionPlan = "free" | "monthly" | "yearly" | "lifetime";
export type SubscriptionStatus = "active" | "expired" | "revoked";

export interface ServerSubscriptionRecord {
  userId: string;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  expiresAt: number; // 0 for lifetime or free
  userName?: string;
  note?: string;
  grantedBy: string;
  createdAt: number;
  updatedAt: number;
  integrityTag?: string;
}

function buildIntegrityPayload(rec: Omit<ServerSubscriptionRecord, "integrityTag">): string {
  return [
    rec.userId,
    rec.plan,
    rec.status,
    String(rec.expiresAt),
    rec.grantedBy,
    String(rec.createdAt),
    String(rec.updatedAt),
  ].join("|");
}

function computeRecordIntegrity(rec: Omit<ServerSubscriptionRecord, "integrityTag">): string {
  return signHmacDigest("sub-record", buildIntegrityPayload(rec));
}

function verifyRecordIntegrity(rec: ServerSubscriptionRecord): boolean {
  if (!rec.integrityTag || typeof rec.integrityTag !== "string") return false;
  return verifyHmacDigest("sub-record", buildIntegrityPayload(rec), rec.integrityTag);
}

function loadStore(): Record<string, ServerSubscriptionRecord> {
  const verified: Record<string, ServerSubscriptionRecord> = {};
  try {
    if (fs.existsSync(STORE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_FILE, "utf8")) as unknown;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        for (const [k, raw] of Object.entries(parsed as Record<string, ServerSubscriptionRecord>)) {
          if (!raw || typeof raw !== "object" || raw.userId !== k || !USER_ID_RE.test(k)) continue;
          if (!verifyRecordIntegrity(raw)) {
            recordSecurityEvent({
              type: "SUBSCRIPTION_INTEGRITY_MISMATCH",
              severity: "high",
              uid: k,
              detail: "discarded tampered or unsigned subscription record on load",
            });
            continue;
          }
          verified[k] = raw;
        }
      }
    }
  } catch {
    // ignore corrupt file
  }
  return verified;
}

const subscriptions = loadStore();

function persistNow(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmp = `${STORE_FILE}.tmp.${process.pid}.${Date.now()}`;
    fs.writeFileSync(tmp, JSON.stringify(subscriptions), { encoding: "utf8", mode: 0o600 });
    fs.renameSync(tmp, STORE_FILE);
  } catch {
    // ignore ephemeral FS errors
  }
}

export function isServerSubscriptionPro(sub: ServerSubscriptionRecord | null): boolean {
  if (!sub) return false;
  if (!verifyRecordIntegrity(sub)) return false;
  if (sub.status !== "active" || sub.plan === "free") return false;
  if (sub.plan === "lifetime") return sub.expiresAt === 0;
  return sub.expiresAt > Date.now();
}

export function issueSubscriptionEntitlementToken(
  userId: string,
  sub: ServerSubscriptionRecord | null,
): string {
  const now = Date.now();
  const isPro = isServerSubscriptionPro(sub);
  const payload = {
    uid: userId,
    typ: "sub",
    pro: isPro,
    plan: isPro && sub ? sub.plan : "free",
    status: isPro && sub ? sub.status : sub?.status ?? "expired",
    expiresAt: isPro && sub ? sub.expiresAt : 0,
    iat: now,
    exp: now + ENTITLEMENT_TTL_MS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(`sub-entitlement::${payloadB64}`)
    .digest("base64url");
  return `${ENTITLEMENT_PREFIX}${payloadB64}.${sig}`;
}

export function getServerSubscription(userId: string): ServerSubscriptionRecord | null {
  const cleanId = userId.trim();
  if (!USER_ID_RE.test(cleanId)) return null;
  const rec = subscriptions[cleanId] ?? null;
  if (!rec) return null;
  if (!verifyRecordIntegrity(rec)) {
    recordSecurityEvent({
      type: "SUBSCRIPTION_INTEGRITY_MISMATCH",
      severity: "high",
      uid: cleanId,
      detail: "runtime integrity tag mismatch",
    });
    return null;
  }
  if (
    rec.status === "active" &&
    rec.plan !== "lifetime" &&
    rec.plan !== "free" &&
    rec.expiresAt > 0 &&
    rec.expiresAt <= Date.now()
  ) {
    const expired: ServerSubscriptionRecord = {
      ...rec,
      status: "expired",
    };
    expired.integrityTag = computeRecordIntegrity(expired);
    subscriptions[cleanId] = expired;
    persistNow();
    return expired;
  }
  return rec;
}

export function listAllServerSubscriptions(): ServerSubscriptionRecord[] {
  return Object.values(subscriptions)
    .filter((rec) => verifyRecordIntegrity(rec))
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export function upsertServerSubscription(input: {
  userId: string;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  expiresAt: number;
  userName?: string;
  note?: string;
  grantedBy: string;
}):
  | { ok: true; subscription: ServerSubscriptionRecord }
  | { ok: false; status: number; error: string } {
  const userId = input.userId.trim();
  if (!USER_ID_RE.test(userId) || userId === "guest") {
    return { ok: false, status: 400, error: "معرّف المستخدم غير صالح." };
  }
  if (!["free", "monthly", "yearly", "lifetime"].includes(input.plan)) {
    return { ok: false, status: 400, error: "نوع الباقة غير صالح." };
  }
  if (!["active", "expired", "revoked"].includes(input.status)) {
    return { ok: false, status: 400, error: "حالة الاشتراك غير صالحة." };
  }

  const now = Date.now();
  const prev = subscriptions[userId];
  let safeExpiresAt =
    Number.isFinite(input.expiresAt) && input.expiresAt > 0
      ? Math.floor(input.expiresAt)
      : 0;

  if (input.plan === "lifetime" || input.plan === "free") {
    safeExpiresAt = 0;
  } else if (input.status === "active" && safeExpiresAt <= now) {
    return { ok: false, status: 400, error: "تاريخ انتهاء الاشتراك المحدّد منتهي الصلاحية." };
  }

  const effectiveStatus: SubscriptionStatus =
    input.plan === "free" && input.status === "active" ? "expired" : input.status;

  const userName = input.userName?.replace(/@.*/g, "").trim().slice(0, 40) || prev?.userName;
  const note = input.note?.trim().slice(0, 200);

  const baseRecord: Omit<ServerSubscriptionRecord, "integrityTag"> = {
    userId,
    plan: input.plan,
    status: effectiveStatus,
    expiresAt: safeExpiresAt,
    ...(userName ? { userName } : {}),
    ...(note ? { note } : {}),
    grantedBy: input.grantedBy,
    createdAt: prev?.createdAt ?? now,
    updatedAt: now,
  };
  const record: ServerSubscriptionRecord = {
    ...baseRecord,
    integrityTag: computeRecordIntegrity(baseRecord),
  };

  subscriptions[userId] = record;
  persistNow();
  return { ok: true, subscription: record };
}

export function revokeServerSubscription(
  userId: string,
  adminUid: string,
): ServerSubscriptionRecord | null {
  const cleanId = userId.trim();
  const prev = subscriptions[cleanId];
  if (!prev) return null;
  const baseNext: Omit<ServerSubscriptionRecord, "integrityTag"> = {
    userId: prev.userId,
    plan: prev.plan,
    status: "revoked",
    expiresAt: prev.expiresAt,
    ...(prev.userName ? { userName: prev.userName } : {}),
    ...(prev.note ? { note: prev.note } : {}),
    grantedBy: adminUid,
    createdAt: prev.createdAt,
    updatedAt: Date.now(),
  };
  const next: ServerSubscriptionRecord = {
    ...baseNext,
    integrityTag: computeRecordIntegrity(baseNext),
  };
  subscriptions[cleanId] = next;
  persistNow();
  return next;
}
