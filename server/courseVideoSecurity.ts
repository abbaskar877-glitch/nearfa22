import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createAtomicJsonFileAdapter } from "./localJsonStore.ts";
import {
  evaluateApiCorsOrigin,
  getSigningSecret,
  isBlockedHostnameSyntax,
  signHmacDigest,
  verifyHmacDigest,
} from "./security.ts";
import { recordSecurityEvent } from "./securityAudit.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "../data");
const activeDevicesStorage = createAtomicJsonFileAdapter<Record<string, StoredUserDevicesRecord>>({
  name: "course-active-devices",
  baseDir: DATA_DIR,
  fileName: "course-active-devices.json",
});

const TOKEN_PREFIX = "nf_vp_";
const DEFAULT_TTL_MS = 15 * 60_000; // 15 minutes
const MIN_TTL_MS = 10 * 60_000; // 10 minutes
const MAX_TTL_MS = 30 * 60_000; // 30 minutes
const DEVICE_LEASE_GRACE_MS = 20 * 60_000; // Keep device slot active slightly past token TTL
const MAX_TRACKED_USERS = 10_000;

const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,96}$/;
const SAFE_DEVICE_ID_RE = /^[a-zA-Z0-9_-]{12,64}$/;
const DANGEROUS_SCHEME_RE = /^\s*(javascript|data|vbscript|file|blob):/i;

const DEFAULT_TRUSTED_HOST_SUFFIXES = [
  ".r2.dev",
  ".r2.cloudflarestorage.com",
  ".backblazeb2.com",
  ".b-cdn.net",
  ".cloudfront.net",
] as const;

const DEFAULT_TRUSTED_EXACT_HOSTS = [
  "commondatastorage.googleapis.com",
  "storage.googleapis.com",
] as const;

interface ServerCourseVideoEntry {
  url: string;
  isFree?: boolean;
  isFreePreview?: boolean;
  ownerUid?: string;
}

/**
 * Server-side catalog mapping for built-in demo course lessons.
 * Kept strictly on the server so raw stream URLs are never shipped in client bundles.
 */
const DEMO_COURSE_VIDEO_SOURCES: Record<string, ServerCourseVideoEntry> = {
  "course-demo-speaking-mastery::les-demo-1": {
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    isFreePreview: true,
  },
  "course-demo-speaking-mastery::les-demo-2": {
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    isFreePreview: true,
  },
  "course-demo-speaking-mastery::les-demo-3": {
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
    isFreePreview: true,
  },
  "course-demo-speaking-mastery::les-demo-4": {
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
    isFreePreview: true,
  },
  "course-demo-speaking-mastery::les-demo-5": {
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4",
    isFreePreview: false,
  },
  "course-demo-grammar-architecture::les-gram-1": {
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    isFreePreview: true,
  },
  "course-demo-grammar-architecture::les-gram-2": {
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    isFreePreview: true,
  },
  "course-demo-grammar-architecture::les-gram-3": {
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
    isFreePreview: false,
  },
  "course-demo-listening-horizon::les-lis-1": {
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
    isFreePreview: true,
  },
  "course-demo-listening-horizon::les-lis-2": {
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    isFreePreview: true,
  },
  "course-demo-listening-horizon::les-lis-3": {
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    isFreePreview: false,
  },
  "course-demo-business-presence::les-biz-1": {
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
    isFreePreview: true,
  },
  "course-demo-business-presence::les-biz-2": {
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    isFreePreview: false,
  },
};

function getMaxActiveDevices(): number {
  const raw = Number(process.env.COURSE_MAX_ACTIVE_DEVICES || 2);
  if (!Number.isFinite(raw)) return 2;
  return Math.min(10, Math.max(1, Math.floor(raw)));
}

function getPlaybackTtlMs(): number {
  const rawMin = Number(process.env.COURSE_VIDEO_TOKEN_TTL_MIN || 15);
  if (!Number.isFinite(rawMin)) return DEFAULT_TTL_MS;
  return Math.min(MAX_TTL_MS, Math.max(MIN_TTL_MS, Math.floor(rawMin) * 60_000));
}

function getVideoSigningKey(): Buffer {
  const dedicated = process.env.COURSE_VIDEO_SIGNING_SECRET?.trim();
  if (dedicated && dedicated.length >= 16) {
    return crypto.createHash("sha256").update(`course-video-key::${dedicated}`).digest();
  }
  return crypto
    .createHmac("sha256", getSigningSecret())
    .update("course-video-playback-signing-key-v1")
    .digest();
}

function getExtraTrustedHosts(): string[] {
  const raw = String(process.env.COURSE_VIDEO_TRUSTED_HOSTS || "").trim();
  if (!raw) return [];
  return raw
    .split(",")
    .map((h) => h.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, ""))
    .filter((h) => /^[a-z0-9.-]+$/.test(h) && h.includes("."));
}

function isTrustedCourseMediaHost(hostname: string, requestHost?: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/\.$/, "");
  if (!host || isBlockedHostnameSyntax(host)) return false;

  if (requestHost) {
    const cleanReqHost = requestHost.trim().toLowerCase().split(":")[0];
    if (cleanReqHost && host === cleanReqHost) return true;
  }

  if ((DEFAULT_TRUSTED_EXACT_HOSTS as readonly string[]).includes(host)) return true;

  for (const suffix of DEFAULT_TRUSTED_HOST_SUFFIXES) {
    if (host.endsWith(suffix) && host.length > suffix.length) return true;
  }

  for (const extra of getExtraTrustedHosts()) {
    if (host === extra || (extra.startsWith(".") && host.endsWith(extra))) {
      return true;
    }
  }

  return false;
}

export function validateCourseMediaUrl(
  raw: unknown,
  requestHost?: string,
): { ok: true; url: string } | { ok: false; error: string } {
  if (typeof raw !== "string") {
    return { ok: false, error: "رابط الفيديو غير صالح." };
  }
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 1024) {
    return { ok: false, error: "رابط الفيديو مفقود أو طويل جداً." };
  }
  if (DANGEROUS_SCHEME_RE.test(trimmed)) {
    return { ok: false, error: "نوع الرابط غير مسموح لأسباب أمنية." };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: "صيغة رابط الفيديو غير صالحة." };
  }

  if (parsed.protocol !== "https:") {
    return { ok: false, error: "يُسمح فقط بروابط https:// المشفّرة." };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: "لا يُسمح بتضمين بيانات اعتماد داخل رابط الفيديو." };
  }
  if (!isTrustedCourseMediaHost(parsed.hostname, requestHost)) {
    return { ok: false, error: "مصدر الفيديو غير مدرج ضمن النطاقات الموثوقة المعتمدة." };
  }
  return { ok: true, url: parsed.toString() };
}

/**
 * Resolves a lesson playback entry strictly from server configuration:
 * 1. COURSE_VIDEO_SOURCES_JSON env override (string URL or structured object)
 * 2. Built-in DEMO_COURSE_VIDEO_SOURCES server registry
 */
function resolveServerConfiguredSource(
  courseId: string,
  lessonId: string,
): { entry: ServerCourseVideoEntry; sourceMode: "signed-server" | "signed-catalog" } | null {
  const key = `${courseId}::${lessonId}`;
  const rawEnv = process.env.COURSE_VIDEO_SOURCES_JSON?.trim();
  if (rawEnv) {
    try {
      const parsed = JSON.parse(rawEnv) as Record<string, unknown>;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        const candidate = parsed[key];
        if (typeof candidate === "string" && candidate.trim()) {
          return {
            entry: { url: candidate.trim(), isFree: false, isFreePreview: false },
            sourceMode: "signed-server",
          };
        }
        if (candidate && typeof candidate === "object" && !Array.isArray(candidate)) {
          const obj = candidate as Record<string, unknown>;
          if (typeof obj.url === "string" && obj.url.trim()) {
            return {
              entry: {
                url: obj.url.trim(),
                isFree: obj.isFree === true,
                isFreePreview: obj.isFreePreview === true,
                ownerUid: typeof obj.ownerUid === "string" && obj.ownerUid.trim() ? obj.ownerUid.trim() : undefined,
              },
              sourceMode: "signed-server",
            };
          }
        }
      }
    } catch {
      // ignore invalid JSON override and fall through to built-in registry
    }
  }

  const demoEntry = DEMO_COURSE_VIDEO_SOURCES[key];
  if (demoEntry) {
    return { entry: demoEntry, sourceMode: "signed-catalog" };
  }

  return null;
}

interface DeviceSessionRecord {
  lastSeenAt: number;
  expiresAt: number;
}

interface StoredUserDevicesRecord {
  uid: string;
  devices: Record<string, DeviceSessionRecord>;
  updatedAt: number;
  integrityTag?: string;
}

function buildDevicesIntegrityPayload(
  uid: string,
  devices: Record<string, DeviceSessionRecord>,
  updatedAt: number,
): string {
  const sortedEntries = Object.keys(devices)
    .sort()
    .map((did) => `${did}:${devices[did].lastSeenAt}:${devices[did].expiresAt}`)
    .join(",");
  return `${uid}|${updatedAt}|${sortedEntries}`;
}

function computeDevicesIntegrity(
  uid: string,
  devices: Record<string, DeviceSessionRecord>,
  updatedAt: number,
): string {
  return signHmacDigest("course-devices", buildDevicesIntegrityPayload(uid, devices, updatedAt));
}

function verifyDevicesIntegrity(rec: StoredUserDevicesRecord): boolean {
  if (!rec.integrityTag || typeof rec.integrityTag !== "string") return false;
  return verifyHmacDigest(
    "course-devices",
    buildDevicesIntegrityPayload(rec.uid, rec.devices, rec.updatedAt),
    rec.integrityTag,
  );
}

function loadActiveDevicesStore(): Map<string, Map<string, DeviceSessionRecord>> {
  const map = new Map<string, Map<string, DeviceSessionRecord>>();
  const now = Date.now();
  const parsed = activeDevicesStorage.read() as unknown;
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return map;

  for (const [uid, raw] of Object.entries(parsed as Record<string, StoredUserDevicesRecord>)) {
    if (!raw || typeof raw !== "object" || raw.uid !== uid || !SAFE_ID_RE.test(uid)) {
      continue;
    }
    if (!raw.devices || typeof raw.devices !== "object" || Array.isArray(raw.devices)) {
      continue;
    }
    if (!verifyDevicesIntegrity(raw)) {
      recordSecurityEvent({
        type: "COURSE_DEVICE_INTEGRITY_MISMATCH",
        severity: "high",
        uid,
        detail: "discarded tampered or unsigned active-devices record on load",
      });
      continue;
    }

    const deviceMap = new Map<string, DeviceSessionRecord>();
    for (const [did, rec] of Object.entries(raw.devices)) {
      if (
        !SAFE_DEVICE_ID_RE.test(did) ||
        !rec ||
        typeof rec.lastSeenAt !== "number" ||
        typeof rec.expiresAt !== "number" ||
        rec.expiresAt <= now
      ) {
        continue;
      }
      deviceMap.set(did, { lastSeenAt: rec.lastSeenAt, expiresAt: rec.expiresAt });
    }
    if (deviceMap.size > 0) {
      map.set(uid, deviceMap);
    }
  }
  return map;
}

const activeDevicesByUser = loadActiveDevicesStore();

function persistActiveDevicesNow(): void {
  const now = Date.now();
  const out: Record<string, StoredUserDevicesRecord> = {};
  for (const [uid, devices] of activeDevicesByUser.entries()) {
    const obj: Record<string, DeviceSessionRecord> = {};
    for (const [did, rec] of devices.entries()) {
      if (rec.expiresAt > now) {
        obj[did] = { lastSeenAt: rec.lastSeenAt, expiresAt: rec.expiresAt };
      }
    }
    if (Object.keys(obj).length === 0) continue;
    out[uid] = {
      uid,
      devices: obj,
      updatedAt: now,
      integrityTag: computeDevicesIntegrity(uid, obj, now),
    };
  }
  activeDevicesStorage.write(out);
}

const cleanupTimer = setInterval(() => {
  const now = Date.now();
  let changed = false;
  for (const [uid, devices] of activeDevicesByUser.entries()) {
    for (const [did, rec] of devices.entries()) {
      if (rec.expiresAt <= now) {
        devices.delete(did);
        changed = true;
      }
    }
    if (devices.size === 0) {
      activeDevicesByUser.delete(uid);
      changed = true;
    }
  }
  if (changed) {
    persistActiveDevicesNow();
  }
}, 10 * 60_000);
cleanupTimer.unref?.();

function registerOrCheckUserDevice(
  uid: string,
  deviceId: string,
  now: number,
  leaseUntil: number,
): { ok: true; deviceCount: number; maxDevices: number } | { ok: false; maxDevices: number; deviceCount: number } {
  const maxDevices = getMaxActiveDevices();

  if (activeDevicesByUser.size > MAX_TRACKED_USERS && !activeDevicesByUser.has(uid)) {
    const firstKey = activeDevicesByUser.keys().next().value;
    if (firstKey) activeDevicesByUser.delete(firstKey);
  }

  let devices = activeDevicesByUser.get(uid);
  if (!devices) {
    devices = new Map();
    activeDevicesByUser.set(uid, devices);
  }

  let changed = false;
  for (const [did, rec] of devices.entries()) {
    if (rec.expiresAt <= now) {
      devices.delete(did);
      changed = true;
    }
  }

  const existing = devices.get(deviceId);
  if (existing) {
    existing.lastSeenAt = now;
    existing.expiresAt = leaseUntil;
    persistActiveDevicesNow();
    return { ok: true, deviceCount: devices.size, maxDevices };
  }

  if (devices.size >= maxDevices) {
    if (changed) persistActiveDevicesNow();
    return { ok: false, maxDevices, deviceCount: devices.size };
  }

  devices.set(deviceId, { lastSeenAt: now, expiresAt: leaseUntil });
  persistActiveDevicesNow();
  return { ok: true, deviceCount: devices.size, maxDevices };
}

export function isAllowedPlaybackRequestOrigin(rawOrigin: string | undefined, requestHost?: string): boolean {
  const verdict = evaluateApiCorsOrigin(rawOrigin, requestHost, ["COURSE_ALLOWED_EMBED_HOSTS"]);
  return verdict.allowed;
}

export function verifyPlaybackVerifyKey(
  providedKey: string | undefined,
): { ok: true } | { ok: false; status: number; error: string } {
  const configured = process.env.COURSE_PLAYBACK_VERIFY_SECRET?.trim() || "";
  if (configured.length < 16) {
    return {
      ok: false,
      status: 503,
      error: "خدمة التحقق السيرفري غير مفعّلة: لم يُضبط COURSE_PLAYBACK_VERIFY_SECRET.",
    };
  }
  const candidate = (providedKey || "").trim();
  if (!candidate) {
    return { ok: false, status: 403, error: "مفتاح التحقق X-Playback-Verify-Key مفقود." };
  }
  const expectedDigest = crypto.createHash("sha256").update(configured).digest();
  const actualDigest = crypto.createHash("sha256").update(candidate).digest();
  if (!crypto.timingSafeEqual(expectedDigest, actualDigest)) {
    return { ok: false, status: 403, error: "مفتاح التحقق X-Playback-Verify-Key غير صالح." };
  }
  return { ok: true };
}

export interface CoursePlaybackTokenPayload {
  uid: string;
  cid: string;
  lid: string;
  did: string;
  iat: number;
  exp: number;
  srcHash: string;
}

function hashSourceUrl(url: string): string {
  return crypto.createHash("sha256").update(url).digest("base64url").slice(0, 16);
}

function signTokenPayload(payload: CoursePlaybackTokenPayload): string {
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getVideoSigningKey())
    .update(payloadB64)
    .digest("base64url");
  return `${TOKEN_PREFIX}${payloadB64}.${sig}`;
}

export function verifyCoursePlaybackToken(
  token: string,
  expected?: { lessonId?: string; deviceId?: string; userId?: string },
): { ok: true; payload: CoursePlaybackTokenPayload } | { ok: false; error: string } {
  if (!token || !token.startsWith(TOKEN_PREFIX)) {
    return { ok: false, error: "رمز تشغيل الفيديو غير صالح." };
  }
  const raw = token.slice(TOKEN_PREFIX.length);
  const dotIdx = raw.indexOf(".");
  if (dotIdx <= 0 || dotIdx >= raw.length - 1) {
    return { ok: false, error: "بنية رمز التشغيل غير صالحة." };
  }
  const payloadB64 = raw.slice(0, dotIdx);
  const sigB64 = raw.slice(dotIdx + 1);
  if (!/^[A-Za-z0-9_-]+$/.test(payloadB64) || !/^[A-Za-z0-9_-]+$/.test(sigB64)) {
    return { ok: false, error: "أحرف رمز التشغيل غير صالحة." };
  }

  const expectedSig = crypto
    .createHmac("sha256", getVideoSigningKey())
    .update(payloadB64)
    .digest("base64url");

  const actualBuf = Buffer.from(sigB64, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (actualBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(actualBuf, expectedBuf)) {
    return { ok: false, error: "توقيع رابط التشغيل غير موثوق." };
  }

  try {
    const payload = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8"),
    ) as Partial<CoursePlaybackTokenPayload>;

    if (
      typeof payload.uid !== "string" ||
      typeof payload.cid !== "string" ||
      typeof payload.lid !== "string" ||
      typeof payload.did !== "string" ||
      typeof payload.srcHash !== "string" ||
      typeof payload.iat !== "number" ||
      typeof payload.exp !== "number"
    ) {
      return { ok: false, error: "بيانات رمز التشغيل ناقصة." };
    }

    if (payload.exp <= Date.now()) {
      return { ok: false, error: "انتهت صلاحية رابط التشغيل المؤقت." };
    }
    if (expected?.lessonId && payload.lid !== expected.lessonId) {
      return { ok: false, error: "رمز التشغيل غير مطابق لهذا الدرس." };
    }
    if (expected?.deviceId && payload.did !== expected.deviceId) {
      return { ok: false, error: "رمز التشغيل مرتبط بجهاز آخر." };
    }
    if (expected?.userId && payload.uid !== expected.userId) {
      return { ok: false, error: "رمز التشغيل مرتبط بحساب آخر." };
    }

    return { ok: true, payload: payload as CoursePlaybackTokenPayload };
  } catch {
    return { ok: false, error: "تعذّرت قراءة رمز التشغيل." };
  }
}

export function issueCoursePlaybackLease(params: {
  uid: string;
  courseId: unknown;
  lessonId: unknown;
  deviceId: unknown;
  requestHost?: string;
  clientIp?: string;
  isAdmin?: boolean;
  hasActiveSubscription?: boolean;
}):
  | {
      ok: true;
      playbackUrl: string;
      token: string;
      expiresAtMs: number;
      ttlSec: number;
      deviceCount: number;
      maxDevices: number;
      sourceMode: "signed-server" | "signed-catalog";
    }
  | { ok: false; status: number; code: string; error: string } {
  const courseId = typeof params.courseId === "string" ? params.courseId.trim() : "";
  const lessonId = typeof params.lessonId === "string" ? params.lessonId.trim() : "";
  const deviceId = typeof params.deviceId === "string" ? params.deviceId.trim() : "";

  if (!SAFE_ID_RE.test(courseId) || !SAFE_ID_RE.test(lessonId)) {
    return {
      ok: false,
      status: 400,
      code: "INVALID_LESSON",
      error: "معرّف الكورس أو الدرس غير صالح.",
    };
  }
  if (!SAFE_DEVICE_ID_RE.test(deviceId)) {
    return {
      ok: false,
      status: 400,
      code: "INVALID_DEVICE",
      error: "تعذّر التحقق من معرّف الجهاز.",
    };
  }

  const resolved = resolveServerConfiguredSource(courseId, lessonId);
  if (!resolved) {
    return {
      ok: false,
      status: 404,
      code: "INVALID_SOURCE",
      error: "لم يُعثر على مصدر فيديو مسجّل لهذا الدرس على السيرفر.",
    };
  }

  // Server-side entitlement check: free/preview OR admin OR course owner OR active subscription
  const isAllowed =
    resolved.entry.isFree === true ||
    resolved.entry.isFreePreview === true ||
    params.isAdmin === true ||
    (Boolean(resolved.entry.ownerUid) && resolved.entry.ownerUid === params.uid) ||
    params.hasActiveSubscription === true;

  if (!isAllowed) {
    recordSecurityEvent(
      {
        type: "COURSE_PLAYBACK_DENIED",
        severity: "medium",
        ip: params.clientIp,
        uid: params.uid,
        path: "/api/courses/playback-token",
        detail: `subscription-required:${courseId}:${lessonId}`,
      },
      { throttleKey: `cpb-deny:${params.uid}:${courseId}:${lessonId}`, throttleMs: 10_000 },
    );
    return {
      ok: false,
      status: 403,
      code: "SUBSCRIPTION_REQUIRED",
      error: "هذا الدرس متاح للمشتركين فقط. يرجى تفعيل اشتراك فعّال لمتابعة المشاهدة.",
    };
  }

  const validated = validateCourseMediaUrl(resolved.entry.url, params.requestHost);
  if (!validated.ok) {
    return {
      ok: false,
      status: 400,
      code: "INVALID_SOURCE",
      error: validated.error,
    };
  }

  const now = Date.now();
  const ttlMs = getPlaybackTtlMs();
  const expiresAtMs = now + ttlMs;
  const deviceCheck = registerOrCheckUserDevice(
    params.uid,
    deviceId,
    now,
    expiresAtMs + DEVICE_LEASE_GRACE_MS,
  );
  if (!deviceCheck.ok) {
    recordSecurityEvent(
      {
        type: "COURSE_DEVICE_LIMIT_HIT",
        severity: "medium",
        ip: params.clientIp,
        uid: params.uid,
        path: "/api/courses/playback-token",
        detail: `device-cap:${deviceCheck.deviceCount}/${deviceCheck.maxDevices}:${courseId}`,
      },
      { throttleKey: `cpb-dev:${params.uid}`, throttleMs: 15_000 },
    );
    return {
      ok: false,
      status: 403,
      code: "DEVICE_LIMIT",
      error: `تم الوصول إلى الحد الأقصى للأجهزة النشطة لهذا الحساب (${deviceCheck.maxDevices} كحد أقصى). أغلق الجلسة من جهاز آخر وحاول مجدداً.`,
    };
  }

  const token = signTokenPayload({
    uid: params.uid,
    cid: courseId,
    lid: lessonId,
    did: deviceId,
    iat: now,
    exp: expiresAtMs,
    srcHash: hashSourceUrl(validated.url),
  });

  // Append signed token parameters only when explicitly enabled for signing-aware CDN workers/proxies
  let playbackUrl = validated.url;
  if (process.env.COURSE_VIDEO_SIGNED_QUERY_ENABLED === "true") {
    const u = new URL(validated.url);
    u.searchParams.set("nf_tok", token);
    u.searchParams.set("nf_exp", String(Math.floor(expiresAtMs / 1000)));
    playbackUrl = u.toString();
  }

  return {
    ok: true,
    playbackUrl,
    token,
    expiresAtMs,
    ttlSec: Math.floor(ttlMs / 1000),
    deviceCount: deviceCheck.deviceCount,
    maxDevices: deviceCheck.maxDevices,
    sourceMode: resolved.sourceMode,
  };
}
