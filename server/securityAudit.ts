import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "../data");
const AUDIT_FILE = path.join(DATA_DIR, "security-audit.jsonl");

export type SecurityEventType =
  | "AUTH_QUICK_FAIL"
  | "AUTH_QUICK_LOCKOUT"
  | "AUTH_QUICK_REVOKE"
  | "ADMIN_AUTH_DENIED"
  | "PRIMARY_ADMIN_DENIED"
  | "SUBSCRIPTION_GRANT"
  | "SUBSCRIPTION_REVOKE"
  | "SUBSCRIPTION_INTEGRITY_MISMATCH"
  | "JOB_AUTH_DENIED"
  | "PROTOTYPE_POLLUTION_BLOCKED"
  | "SSRF_BLOCKED"
  | "WS_ORIGIN_REJECTED"
  | "RATE_LIMIT_HIT"
  | "DEV_GIFT_CREATED"
  | "CORS_ORIGIN_REJECTED"
  | "COURSE_DEVICE_LIMIT_HIT"
  | "COURSE_PLAYBACK_DENIED"
  | "COURSE_PLAYBACK_VERIFY_DENIED"
  | "COURSE_DEVICE_INTEGRITY_MISMATCH"
  | "DAILY_QUOTA_HIT"
  | "DAILY_QUOTA_INTEGRITY_MISMATCH"
  | "UPLOAD_BLOCKED"
  | "APP_CHECK_DENIED"
  | "EVENT_CLAIM_DENIED"
  | "LEADERBOARD_ANOMALY_CLAMPED"
  | "DATA_BACKUP_CREATED"
  | "DATA_BACKUP_FAILED";

export type SecurityEventSeverity = "info" | "medium" | "high";

export interface SecurityAuditEvent {
  at: number;
  type: SecurityEventType;
  severity: SecurityEventSeverity;
  ip?: string;
  uid?: string;
  path?: string;
  detail?: string;
}

const MAX_MEMORY_EVENTS = 300;
const MAX_AUDIT_FILE_BYTES = 512 * 1024; // ~512 KB cap with automatic tail rotation
const recentEvents: SecurityAuditEvent[] = [];
const lastLogByThrottleKey = new Map<string, number>();

function ensureLoadedOnce(): void {
  if (recentEvents.length > 0) return;
  try {
    if (!fs.existsSync(AUDIT_FILE)) return;
    const raw = fs.readFileSync(AUDIT_FILE, "utf8");
    const lines = raw.split("\n").filter(Boolean).slice(-MAX_MEMORY_EVENTS);
    for (const line of lines) {
      try {
        const parsed = JSON.parse(line) as Partial<SecurityAuditEvent>;
        if (parsed && typeof parsed.at === "number" && typeof parsed.type === "string") {
          recentEvents.push({
            at: parsed.at,
            type: parsed.type as SecurityEventType,
            severity:
              parsed.severity === "high" || parsed.severity === "medium"
                ? parsed.severity
                : "info",
            ...(typeof parsed.ip === "string" ? { ip: parsed.ip } : {}),
            ...(typeof parsed.uid === "string" ? { uid: parsed.uid } : {}),
            ...(typeof parsed.path === "string" ? { path: parsed.path } : {}),
            ...(typeof parsed.detail === "string" ? { detail: parsed.detail } : {}),
          });
        }
      } catch {
        // skip malformed line
      }
    }
  } catch {
    // ignore read failure
  }
}

function sanitizeField(value: string | undefined, maxLen: number): string | undefined {
  if (!value) return undefined;
  const cleaned = value
    .replace(/[\r\n\t\u0000-\u001F\u007F]+/g, " ")
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, "[redacted-email]")
    .replace(/Bearer\s+[A-Za-z0-9._~+/-]+=*/gi, "Bearer [redacted-token]")
    .replace(/\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g, "[redacted-jwt]")
    .replace(/\bnf_(q|vp|sub)_[A-Za-z0-9._-]{8,}\b/g, "[redacted-nf-token]")
    .replace(/\bAIza[0-9A-Za-z_-]{20,}\b/g, "[redacted-api-key]")
    .replace(/\b(password|passwd|secret|api[_-]?key|token)\s*[:=]\s*[^\s,;]+/gi, "$1=[redacted]")
    .trim()
    .slice(0, maxLen);
  return cleaned || undefined;
}

export function recordSecurityEvent(
  event: Omit<SecurityAuditEvent, "at">,
  options?: { throttleKey?: string; throttleMs?: number },
): void {
  const now = Date.now();
  if (options?.throttleKey) {
    const throttleMs = options.throttleMs ?? 15_000;
    const prev = lastLogByThrottleKey.get(options.throttleKey) ?? 0;
    if (now - prev < throttleMs) return;
    lastLogByThrottleKey.set(options.throttleKey, now);
    if (lastLogByThrottleKey.size > 500) {
      for (const [k, ts] of lastLogByThrottleKey.entries()) {
        if (now - ts > 120_000) lastLogByThrottleKey.delete(k);
      }
    }
  }

  ensureLoadedOnce();
  const entry: SecurityAuditEvent = {
    at: now,
    type: event.type,
    severity: event.severity,
    ...(sanitizeField(event.ip, 64) ? { ip: sanitizeField(event.ip, 64) } : {}),
    ...(sanitizeField(event.uid, 96) ? { uid: sanitizeField(event.uid, 96) } : {}),
    ...(sanitizeField(event.path, 160) ? { path: sanitizeField(event.path, 160) } : {}),
    ...(sanitizeField(event.detail, 180) ? { detail: sanitizeField(event.detail, 180) } : {}),
  };

  recentEvents.push(entry);
  if (recentEvents.length > MAX_MEMORY_EVENTS) {
    recentEvents.splice(0, recentEvents.length - MAX_MEMORY_EVENTS);
  }

  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(AUDIT_FILE)) {
      const stat = fs.statSync(AUDIT_FILE);
      if (stat.size > MAX_AUDIT_FILE_BYTES) {
        const tailLines = recentEvents
          .slice(-Math.min(recentEvents.length, 200))
          .map((item) => JSON.stringify(item))
          .join("\n");
        fs.writeFileSync(AUDIT_FILE, `${tailLines}\n`, { encoding: "utf8", mode: 0o600 });
        return;
      }
    }
    fs.appendFileSync(AUDIT_FILE, `${JSON.stringify(entry)}\n`, {
      encoding: "utf8",
      mode: 0o600,
    });
  } catch {
    // ignore ephemeral FS errors
  }
}

export function listSecurityEvents(
  limit = 100,
  filter?: { type?: string; severity?: string },
): SecurityAuditEvent[] {
  ensureLoadedOnce();
  const count = Math.max(1, Math.min(300, Math.floor(limit || 100)));
  let list = recentEvents.slice().reverse();
  if (filter?.type) {
    const targetType = filter.type.trim().toUpperCase();
    list = list.filter((ev) => ev.type === targetType);
  }
  if (
    filter?.severity === "info" ||
    filter?.severity === "medium" ||
    filter?.severity === "high"
  ) {
    list = list.filter((ev) => ev.severity === filter.severity);
  }
  return list.slice(0, count);
}
