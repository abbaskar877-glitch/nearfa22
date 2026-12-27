import path from "node:path";
import { fileURLToPath } from "node:url";
import type { NextFunction, Request, Response } from "express";
import { createAtomicJsonFileAdapter } from "./localJsonStore.ts";
import {
  getClientIpAddress,
  signHmacDigest,
  verifyHmacDigest,
  verifyQuickSessionToken,
} from "./security.ts";
import { recordSecurityEvent } from "./securityAudit.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "../data");
const dailyQuotaStorage = createAtomicJsonFileAdapter<Record<string, DayQuotaRecord>>({
  name: "daily-quotas",
  baseDir: DATA_DIR,
  fileName: "daily-quotas.json",
});

export type DailyQuotaBucket = "ai" | "tts" | "translate";

interface DayQuotaRecord {
  day: string;
  counters: Record<string, number>;
  updatedAt: number;
  integrityTag?: string;
}

const MAX_RETAINED_DAYS = 3;
const MAX_KEYS_PER_DAY = 25_000;

function getUtcDayKey(now = Date.now()): string {
  return new Date(now).toISOString().slice(0, 10);
}

function getEnvPositiveInt(name: string, fallback: number): number {
  const raw = Number(process.env[name]);
  if (!Number.isFinite(raw) || raw < 1) return fallback;
  return Math.floor(raw);
}

export function getDailyQuotaLimit(bucket: DailyQuotaBucket, isAuthenticatedUser: boolean): number {
  switch (bucket) {
    case "ai":
      return isAuthenticatedUser
        ? getEnvPositiveInt("DAILY_AI_QUOTA_USER", 250)
        : getEnvPositiveInt("DAILY_AI_QUOTA_IP", 400);
    case "tts":
      return isAuthenticatedUser
        ? getEnvPositiveInt("DAILY_TTS_QUOTA_USER", 800)
        : getEnvPositiveInt("DAILY_TTS_QUOTA_IP", 1200);
    case "translate":
      return isAuthenticatedUser
        ? getEnvPositiveInt("DAILY_TRANSLATE_QUOTA_USER", 80)
        : getEnvPositiveInt("DAILY_TRANSLATE_QUOTA_IP", 120);
  }
}

function buildDayIntegrityPayload(day: string, counters: Record<string, number>, updatedAt: number): string {
  const keys = Object.keys(counters).sort();
  const compact = keys.map((k) => `${k}=${counters[k]}`).join(";");
  return `${day}|${updatedAt}|${compact}`;
}

function computeDayIntegrity(day: string, counters: Record<string, number>, updatedAt: number): string {
  return signHmacDigest("daily-quota", buildDayIntegrityPayload(day, counters, updatedAt));
}

function verifyDayIntegrity(rec: DayQuotaRecord): boolean {
  if (!rec.integrityTag || typeof rec.integrityTag !== "string") return false;
  return verifyHmacDigest(
    "daily-quota",
    buildDayIntegrityPayload(rec.day, rec.counters, rec.updatedAt),
    rec.integrityTag,
  );
}

function loadQuotaDays(): Record<string, Record<string, number>> {
  const out: Record<string, Record<string, number>> = {};
  const parsed = dailyQuotaStorage.read() as unknown;
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return out;

  for (const [day, raw] of Object.entries(parsed as Record<string, DayQuotaRecord>)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !raw || typeof raw !== "object" || raw.day !== day) {
      continue;
    }
    if (!raw.counters || typeof raw.counters !== "object" || Array.isArray(raw.counters)) {
      continue;
    }
    if (!verifyDayIntegrity(raw)) {
      recordSecurityEvent({
        type: "DAILY_QUOTA_INTEGRITY_MISMATCH",
        severity: "high",
        detail: `discarded tampered daily quota bucket for ${day}`,
      });
      continue;
    }
    const cleanCounters: Record<string, number> = {};
    for (const [k, v] of Object.entries(raw.counters)) {
      if (typeof v === "number" && Number.isFinite(v) && v >= 0) {
        cleanCounters[k] = Math.floor(v);
      }
    }
    out[day] = cleanCounters;
  }
  return out;
}

const daysState = loadQuotaDays();
let flushTimer: ReturnType<typeof setTimeout> | null = null;

function pruneOldDays(currentDay: string): void {
  const sorted = Object.keys(daysState).sort().reverse();
  for (let i = 0; i < sorted.length; i += 1) {
    if (sorted[i] !== currentDay && i >= MAX_RETAINED_DAYS) {
      delete daysState[sorted[i]];
    }
  }
}

function persistQuotasNow(): void {
  const now = Date.now();
  const currentDay = getUtcDayKey(now);
  pruneOldDays(currentDay);

  const payload: Record<string, DayQuotaRecord> = {};
  for (const [day, counters] of Object.entries(daysState)) {
    payload[day] = {
      day,
      counters,
      updatedAt: now,
      integrityTag: computeDayIntegrity(day, counters, now),
    };
  }

  dailyQuotaStorage.write(payload);
}

function schedulePersist(): void {
  if (flushTimer) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    persistQuotasNow();
  }, 1500);
  flushTimer.unref?.();
}

/**
 * Best-effort non-blocking caller hint for quota partitioning without doing remote token calls on every hit.
 * Uses verified quick-session token UID or decodes only sanitized Firebase JWT `sub` paired with IP limit.
 * IP limit is ALWAYS enforced in parallel so spoofing an Authorization header can never bypass daily quotas.
 */
function resolveQuotaUserKey(req: Request): string | null {
  const authHeader = req.header("authorization")?.trim() ?? "";
  if (!authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;
  if (token.startsWith("nf_q_")) {
    const verified = verifyQuickSessionToken(token);
    return verified?.uid ? `uid:${verified.uid}` : null;
  }
  const parts = token.split(".");
  if (parts.length === 3 && /^[A-Za-z0-9_-]+$/.test(parts[1])) {
    try {
      const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8")) as {
        user_id?: unknown;
        sub?: unknown;
      };
      const raw = typeof payload.user_id === "string" ? payload.user_id : payload.sub;
      if (typeof raw === "string" && /^[a-zA-Z0-9_-]{4,128}$/.test(raw)) {
        return `uid:${raw}`;
      }
    } catch {
      return null;
    }
  }
  return null;
}

export function consumeDailyQuota(params: {
  bucket: DailyQuotaBucket;
  ip: string;
  userKey?: string | null;
  cost?: number;
}): { ok: true; remaining: number; limit: number } | { ok: false; scope: "ip" | "user"; limit: number; day: string } {
  const day = getUtcDayKey();
  const cost = Math.max(1, Math.min(20, Math.floor(params.cost ?? 1)));
  if (!daysState[day]) {
    daysState[day] = {};
    pruneOldDays(day);
  }
  const counters = daysState[day];
  const counterKeys = Object.keys(counters);
  if (counterKeys.length > MAX_KEYS_PER_DAY) {
    // Prevent unbounded growth under rotating IP flood
    return {
      ok: false,
      scope: "ip",
      limit: getDailyQuotaLimit(params.bucket, false),
      day,
    };
  }

  const ipKey = `${params.bucket}:ip:${params.ip}`;
  const ipLimit = getDailyQuotaLimit(params.bucket, false);
  const ipUsed = counters[ipKey] ?? 0;
  if (ipUsed + cost > ipLimit) {
    return { ok: false, scope: "ip", limit: ipLimit, day };
  }

  let userLimit = ipLimit;
  let userUsed = ipUsed;
  if (params.userKey) {
    const uKey = `${params.bucket}:${params.userKey}`;
    userLimit = getDailyQuotaLimit(params.bucket, true);
    userUsed = counters[uKey] ?? 0;
    if (userUsed + cost > userLimit) {
      return { ok: false, scope: "user", limit: userLimit, day };
    }
    counters[uKey] = userUsed + cost;
  }

  counters[ipKey] = ipUsed + cost;
  schedulePersist();

  const remaining = params.userKey
    ? Math.max(0, Math.min(ipLimit - counters[ipKey], userLimit - counters[`${params.bucket}:${params.userKey}`]))
    : Math.max(0, ipLimit - counters[ipKey]);

  return { ok: true, remaining, limit: params.userKey ? userLimit : ipLimit };
}

export function createDailyQuotaMiddleware(bucket: DailyQuotaBucket, cost = 1) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const ip = getClientIpAddress(req);
    const userKey = resolveQuotaUserKey(req);
    const result = consumeDailyQuota({ bucket, ip, userKey, cost });

    if (!result.ok) {
      persistQuotasNow();
      recordSecurityEvent(
        {
          type: "DAILY_QUOTA_HIT",
          severity: "medium",
          ip,
          uid: userKey?.startsWith("uid:") ? userKey.slice(4) : undefined,
          path: req.path,
          detail: `${bucket}:${result.scope}:limit=${result.limit}:${result.day}`,
        },
        { throttleKey: `dq:${bucket}:${result.scope}:${userKey || ip}`, throttleMs: 60_000 },
      );
      res.setHeader("X-Daily-Quota-Remaining", "0");
      res.setHeader("Retry-After", "3600");
      res.status(429).json({
        code: "DAILY_QUOTA_EXCEEDED",
        error: "تم بلوغ الحصة اليومية المسموح بها لهذه الخدمة. حاول مجدداً غداً.",
      });
      return;
    }

    res.setHeader("X-Daily-Quota-Remaining", String(result.remaining));
    next();
  };
}
