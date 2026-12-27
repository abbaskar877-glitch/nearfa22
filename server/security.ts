import crypto from "node:crypto";
import dns from "node:dns/promises";
import fs from "node:fs";
import type { IncomingMessage } from "node:http";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { NextFunction, Request, Response } from "express";
import { verifyFirebaseIdToken } from "./storyModeration.ts";
import { recordSecurityEvent } from "./securityAudit.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "../data");
const SECRET_KEY_FILE = path.join(DATA_DIR, ".session-secret.key");
const QUICK_CREDS_FILE = path.join(DATA_DIR, "quick-credentials.json");

export const QUICK_UID_PATTERN = /^u_[a-zA-Z0-9_-]{8,78}$/;
export const SYNC_CODE_PATTERN = /^NF-[A-Z2-9]{4}-[A-Z2-9]{4}$/i;
const QUICK_TOKEN_PREFIX = "nf_q_";
const QUICK_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_DEVICE_HASHES_PER_UID = 8;

/* =========================================================================
 * 1. Signing Secret & Quick Account Cryptographic Session Registry
 * ========================================================================= */

let cachedSigningSecret: Buffer | null = null;

export function getSigningSecret(): Buffer {
  if (cachedSigningSecret) return cachedSigningSecret;
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 32) {
    cachedSigningSecret = crypto.createHash("sha256").update(envSecret).digest();
    return cachedSigningSecret;
  }

  try {
    if (fs.existsSync(SECRET_KEY_FILE)) {
      const hex = fs.readFileSync(SECRET_KEY_FILE, "utf8").trim();
      if (/^[a-f0-9]{64,}$/i.test(hex)) {
        cachedSigningSecret = Buffer.from(hex, "hex").subarray(0, 32);
        return cachedSigningSecret;
      }
    }
    const generated = crypto.randomBytes(32);
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(SECRET_KEY_FILE, generated.toString("hex"), { encoding: "utf8", mode: 0o600 });
    cachedSigningSecret = generated;
    return cachedSigningSecret;
  } catch {
    cachedSigningSecret = crypto.randomBytes(32);
    return cachedSigningSecret;
  }
}

export function signHmacDigest(purpose: string, payload: string): string {
  return crypto
    .createHmac("sha256", getSigningSecret())
    .update(`${purpose}::${payload}`)
    .digest("hex");
}

export function verifyHmacDigest(purpose: string, payload: string, sigHex: string): boolean {
  if (!/^[a-f0-9]{64}$/i.test(sigHex)) return false;
  const expectedHex = signHmacDigest(purpose, payload);
  return constantTimeHexMatch(sigHex.toLowerCase(), expectedHex.toLowerCase());
}

interface QuickCredentialEntry {
  salt: string;
  hashes: string[];
  tokenVersion: number;
  createdAt: number;
  updatedAt: number;
}

interface QuickLockoutState {
  failures: number;
  lockedUntil: number;
}

const quickFailureLockouts = new Map<string, QuickLockoutState>();
let credsMap: Map<string, QuickCredentialEntry> | null = null;
let credsFlushTimer: ReturnType<typeof setTimeout> | null = null;

function ensureCredsLoaded(): Map<string, QuickCredentialEntry> {
  if (credsMap) return credsMap;
  const map = new Map<string, QuickCredentialEntry>();
  try {
    if (fs.existsSync(QUICK_CREDS_FILE)) {
      const raw = JSON.parse(fs.readFileSync(QUICK_CREDS_FILE, "utf8")) as Record<
        string,
        Partial<QuickCredentialEntry>
      >;
      if (raw && typeof raw === "object") {
        for (const [uid, rec] of Object.entries(raw)) {
          if (!QUICK_UID_PATTERN.test(uid) || !rec || typeof rec.salt !== "string") continue;
          const hashes = Array.isArray(rec.hashes)
            ? rec.hashes.filter((h): h is string => typeof h === "string" && /^[a-f0-9]{128}$/i.test(h))
            : [];
          if (hashes.length === 0) continue;
          map.set(uid, {
            salt: rec.salt,
            hashes: hashes.slice(0, MAX_DEVICE_HASHES_PER_UID + 1),
            tokenVersion:
              typeof rec.tokenVersion === "number" && Number.isInteger(rec.tokenVersion) && rec.tokenVersion >= 1
                ? rec.tokenVersion
                : 1,
            createdAt: Number(rec.createdAt) || Date.now(),
            updatedAt: Number(rec.updatedAt) || Date.now(),
          });
        }
      }
    }
  } catch {
    // ignore corrupt credential store
  }
  credsMap = map;
  return map;
}

export function listQuickCredentialUids(): Array<{
  uid: string;
  createdAt: number;
  updatedAt: number;
}> {
  const map = ensureCredsLoaded();
  const list: Array<{ uid: string; createdAt: number; updatedAt: number }> = [];
  for (const [uid, entry] of map.entries()) {
    list.push({
      uid,
      createdAt: entry.createdAt,
      updatedAt: entry.updatedAt,
    });
  }
  return list.sort((a, b) => b.updatedAt - a.updatedAt);
}

function scheduleCredsPersist(): void {
  if (credsFlushTimer) return;
  credsFlushTimer = setTimeout(() => {
    credsFlushTimer = null;
    try {
      const map = ensureCredsLoaded();
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const obj: Record<string, QuickCredentialEntry> = {};
      for (const [k, v] of map.entries()) {
        obj[k] = v;
      }
      fs.writeFileSync(QUICK_CREDS_FILE, JSON.stringify(obj), {
        encoding: "utf8",
        mode: 0o600,
      });
    } catch {
      // ignore ephemeral FS errors
    }
  }, 400);
}

function scryptHashProof(proof: string, salt: string): string {
  return crypto.scryptSync(proof, salt, 64).toString("hex");
}

function constantTimeHexMatch(aHex: string, bHex: string): boolean {
  if (aHex.length !== bHex.length) return false;
  return crypto.timingSafeEqual(Buffer.from(aHex, "hex"), Buffer.from(bHex, "hex"));
}

export interface QuickSessionTokenPayload {
  uid: string;
  typ: "quick";
  ver: number;
  iat: number;
  exp: number;
}

export function issueQuickSessionToken(uid: string): { token: string; expiresAt: number } {
  const now = Date.now();
  const expiresAt = now + QUICK_TOKEN_TTL_MS;
  const entry = ensureCredsLoaded().get(uid);
  const payload: QuickSessionTokenPayload = {
    uid,
    typ: "quick",
    ver: entry?.tokenVersion ?? 1,
    iat: now,
    exp: expiresAt,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payloadB64)
    .digest("base64url");
  return {
    token: `${QUICK_TOKEN_PREFIX}${payloadB64}.${sig}`,
    expiresAt,
  };
}

export function verifyQuickSessionToken(token: string): { uid: string } | null {
  if (!token || !token.startsWith(QUICK_TOKEN_PREFIX)) return null;
  const raw = token.slice(QUICK_TOKEN_PREFIX.length);
  const dotIdx = raw.indexOf(".");
  if (dotIdx <= 0 || dotIdx >= raw.length - 1) return null;

  const payloadB64 = raw.slice(0, dotIdx);
  const sigB64 = raw.slice(dotIdx + 1);
  if (!/^[A-Za-z0-9_-]+$/.test(payloadB64) || !/^[A-Za-z0-9_-]+$/.test(sigB64)) {
    return null;
  }

  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payloadB64)
    .digest("base64url");

  const actualBuf = Buffer.from(sigB64, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (actualBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(actualBuf, expectedBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8"),
    ) as Partial<QuickSessionTokenPayload>;
    if (
      payload.typ !== "quick" ||
      typeof payload.uid !== "string" ||
      !QUICK_UID_PATTERN.test(payload.uid) ||
      typeof payload.exp !== "number" ||
      payload.exp < Date.now()
    ) {
      return null;
    }

    const entry = ensureCredsLoaded().get(payload.uid);
    if (entry) {
      const tokenVer = typeof payload.ver === "number" ? payload.ver : 1;
      if (tokenVer !== entry.tokenVersion) {
        return null;
      }
    }

    return { uid: payload.uid };
  } catch {
    return null;
  }
}

export function revokeAllQuickSessions(uid: string): boolean {
  const cleanUid = uid.trim();
  if (!QUICK_UID_PATTERN.test(cleanUid)) return false;
  const map = ensureCredsLoaded();
  const existing = map.get(cleanUid);
  if (!existing) return false;
  existing.tokenVersion = (existing.tokenVersion ?? 1) + 1;
  existing.updatedAt = Date.now();
  scheduleCredsPersist();
  recordSecurityEvent({
    type: "AUTH_QUICK_REVOKE",
    severity: "info",
    uid: cleanUid,
  });
  return true;
}

export function claimOrVerifyQuickSession(params: {
  uid: string;
  proof: string;
  secondaryProof?: string;
  clientIp?: string;
  legacyProofRequiredCheck?: () => boolean;
}):
  | { ok: true; token: string; expiresAt: number }
  | { ok: false; status: number; error: string } {
  const uid = params.uid.trim();
  const proof = params.proof.trim();
  const secondaryProof = params.secondaryProof?.trim() || "";

  if (!QUICK_UID_PATTERN.test(uid)) {
    return { ok: false, status: 400, error: "معرّف الحساب السريع غير صالح." };
  }
  if (proof.length < 32 || proof.length > 256) {
    return { ok: false, status: 400, error: "رمز إثبات الجلسة غير صالح." };
  }

  const now = Date.now();
  const lockout = quickFailureLockouts.get(uid);
  if (lockout && lockout.lockedUntil > now) {
    return {
      ok: false,
      status: 429,
      error: "تم إيقاف محاولات التحقق مؤقتاً بسبب كثرة المحاولات الخاطئة، حاول لاحقاً.",
    };
  }

  const map = ensureCredsLoaded();
  const existing = map.get(uid);

  if (!existing) {
    // Reject first-time hijack if a legacy story already locks this UID to an ownerKey hash and caller failed check
    if (params.legacyProofRequiredCheck && !params.legacyProofRequiredCheck()) {
      return { ok: false, status: 403, error: "لا يمكن المطالبة بهذا الحساب بدون مفتاح الملكية السابق." };
    }

    const salt = crypto.randomBytes(16).toString("hex");
    const hashes = [scryptHashProof(proof, salt)];
    if (secondaryProof.length >= 32 && secondaryProof.length <= 256 && secondaryProof !== proof) {
      hashes.push(scryptHashProof(secondaryProof, salt));
    }
    map.set(uid, { salt, hashes, tokenVersion: 1, createdAt: now, updatedAt: now });
    scheduleCredsPersist();
    const issued = issueQuickSessionToken(uid);
    return { ok: true, ...issued };
  }

  const candidateHash = scryptHashProof(proof, existing.salt);
  const matched = existing.hashes.some((stored) => constantTimeHexMatch(candidateHash, stored));
  if (!matched) {
    const nextFailures = (lockout?.failures ?? 0) + 1;
    let lockedUntil = 0;
    if (nextFailures >= 10) {
      lockedUntil = now + 60 * 60_000;
    } else if (nextFailures >= 5) {
      lockedUntil = now + 15 * 60_000;
    }
    quickFailureLockouts.set(uid, { failures: nextFailures, lockedUntil });
    if (quickFailureLockouts.size > 2000) {
      for (const [k, v] of quickFailureLockouts.entries()) {
        if (v.lockedUntil > 0 && v.lockedUntil < now - 3_600_000) {
          quickFailureLockouts.delete(k);
        }
      }
    }
    if (lockedUntil > now) {
      recordSecurityEvent({
        type: "AUTH_QUICK_LOCKOUT",
        severity: "high",
        ip: params.clientIp,
        uid,
        detail: `failures=${nextFailures}`,
      });
      return {
        ok: false,
        status: 429,
        error: "تم إيقاف محاولات التحقق مؤقتاً بسبب كثرة المحاولات الخاطئة، حاول لاحقاً.",
      };
    }
    recordSecurityEvent(
      {
        type: "AUTH_QUICK_FAIL",
        severity: "medium",
        ip: params.clientIp,
        uid,
        detail: `failures=${nextFailures}`,
      },
      { throttleKey: `qfail:${uid}`, throttleMs: 5_000 },
    );
    return { ok: false, status: 403, error: "فشل التحقق من ملكية الحساب السريع." };
  }

  quickFailureLockouts.delete(uid);

  // Optionally authorize this browser's device secret when authenticated via primary PIN proof
  if (secondaryProof.length >= 32 && secondaryProof.length <= 256) {
    const secondaryHash = scryptHashProof(secondaryProof, existing.salt);
    const alreadyPresent = existing.hashes.some((stored) =>
      constantTimeHexMatch(secondaryHash, stored),
    );
    if (!alreadyPresent) {
      const primary = existing.hashes[0];
      const others = existing.hashes.slice(1, MAX_DEVICE_HASHES_PER_UID);
      existing.hashes = [primary, secondaryHash, ...others].slice(0, MAX_DEVICE_HASHES_PER_UID + 1);
      existing.updatedAt = Date.now();
      scheduleCredsPersist();
    }
  }

  const issued = issueQuickSessionToken(uid);
  return { ok: true, ...issued };
}

export type VerifiedCallerResult =
  | {
      ok: true;
      uid: string;
      accountType: "google" | "quick";
      email?: string;
    }
  | {
      ok: false;
      status: number;
      error: string;
    };

export async function resolveVerifiedCaller(req: Request): Promise<VerifiedCallerResult> {
  const authHeader = req.header("authorization")?.trim() ?? "";
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return { ok: false, status: 401, error: "يرجى تسجيل الدخول للمتابعة." };
  }
  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) {
    return { ok: false, status: 401, error: "رمز التحقق مفقود." };
  }

  if (token.startsWith(QUICK_TOKEN_PREFIX)) {
    const quick = verifyQuickSessionToken(token);
    if (!quick) {
      return { ok: false, status: 401, error: "انتهت صلاحية الجلسة السريعة، أعد المحاولة." };
    }
    return { ok: true, uid: quick.uid, accountType: "quick" };
  }

  const verified = await verifyFirebaseIdToken(token);
  if (
    !verified ||
    (!verified.emailVerified &&
      verified.signInProvider !== "password" &&
      verified.signInProvider !== "phone")
  ) {
    return { ok: false, status: 401, error: "جلسة الدخول غير صالحة أو غير موثّقة." };
  }
  return {
    ok: true,
    uid: verified.uid,
    accountType: "google",
    email: verified.email,
  };
}

/* =========================================================================
 * 2. SSRF Protection: Private/Reserved IP & DNS Rebinding Guard
 * ========================================================================= */

function isPrivateIpv4Octets(a: number, b: number, c: number, d: number): boolean {
  if (
    a < 0 || a > 255 ||
    b < 0 || b > 255 ||
    c < 0 || c > 255 ||
    d < 0 || d > 255
  ) {
    return true;
  }
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 (CGNAT)
  if (a === 127) return true; // 127.0.0.0/8 (loopback)
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 (link-local & cloud metadata)
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 0 && (c === 0 || c === 2)) return true; // 192.0.0.0/24, 192.0.2.0/24
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15
  if (a === 198 && b === 51 && c === 100) return true; // 198.51.100.0/24
  if (a === 203 && b === 0 && c === 113) return true; // 203.0.113.0/24
  if (a >= 224) return true; // 224.0.0.0/4 multicast & 240.0.0.0/4 reserved
  return false;
}

export function isBlockedIpAddress(rawIp: string): boolean {
  const clean = rawIp.trim().toLowerCase().split("%")[0].replace(/^\[|\]$/g, "");
  const ipVer = net.isIP(clean);
  if (ipVer === 0) return true;

  if (ipVer === 4) {
    const parts = clean.split(".").map(Number);
    return isPrivateIpv4Octets(parts[0], parts[1], parts[2], parts[3]);
  }

  // IPv6 checks
  if (
    clean === "::" ||
    clean === "::1" ||
    clean === "0:0:0:0:0:0:0:0" ||
    clean === "0:0:0:0:0:0:0:1"
  ) {
    return true;
  }

  // IPv4-mapped IPv6 dotted form: ::ffff:127.0.0.1
  if (clean.startsWith("::ffff:")) {
    const tail = clean.slice("::ffff:".length);
    if (net.isIPv4(tail)) {
      const parts = tail.split(".").map(Number);
      return isPrivateIpv4Octets(parts[0], parts[1], parts[2], parts[3]);
    }
    const hexPair = tail.match(/^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
    if (hexPair) {
      const hi = Number.parseInt(hexPair[1], 16);
      const lo = Number.parseInt(hexPair[2], 16);
      return isPrivateIpv4Octets((hi >> 8) & 0xff, hi & 0xff, (lo >> 8) & 0xff, lo & 0xff);
    }
  }

  // Inspect first 16-bit group for ULA (fc00::/7), link-local (fe80::/10), multicast (ff00::/8)
  const firstGroupHex = clean.split(":")[0] || "0";
  const firstGroup = Number.parseInt(firstGroupHex, 16);
  if (!Number.isFinite(firstGroup)) return true;
  if ((firstGroup & 0xfe00) === 0xfc00) return true; // fc00::/7 Unique Local
  if ((firstGroup & 0xffc0) === 0xfe80) return true; // fe80::/10 Link-Local
  if ((firstGroup & 0xffc0) === 0xfec0) return true; // fec0::/10 Site-Local
  if ((firstGroup & 0xff00) === 0xff00) return true; // ff00::/8 Multicast
  if (clean.startsWith("2001:db8:")) return true; // Documentation

  return false;
}

export function isBlockedHostnameSyntax(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/^\[|\]$/g, "").replace(/\.+$/, "");
  if (!host) return true;
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".arpa") ||
    host.endsWith(".home") ||
    host.endsWith(".lan")
  ) {
    return true;
  }
  if (net.isIP(host) !== 0) {
    return isBlockedIpAddress(host);
  }
  return false;
}

export async function assertSafeExternalUrl(
  rawUrl: string,
  options?: { allowedDomains?: string[] },
): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    const err = new Error("الرابط غير صالح.") as Error & { status?: number };
    err.status = 400;
    throw err;
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    recordSecurityEvent({
      type: "SSRF_BLOCKED",
      severity: "high",
      detail: `protocol=${parsed.protocol}`,
    });
    const err = new Error("يُسمح فقط بروابط http و https.") as Error & { status?: number };
    err.status = 400;
    throw err;
  }

  if (parsed.username || parsed.password) {
    recordSecurityEvent({
      type: "SSRF_BLOCKED",
      severity: "high",
      detail: `credentials-in-url:${parsed.hostname}`,
    });
    const err = new Error("هذا الرابط غير مسموح به.") as Error & { status?: number };
    err.status = 400;
    throw err;
  }

  const cleanHost = parsed.hostname.trim().toLowerCase().replace(/^\[|\]$/g, "").replace(/\.+$/, "");
  if (isBlockedHostnameSyntax(cleanHost)) {
    recordSecurityEvent({
      type: "SSRF_BLOCKED",
      severity: "high",
      detail: `blocked-host:${cleanHost}`,
    });
    const err = new Error("هذا الرابط غير مسموح به.") as Error & { status?: number };
    err.status = 400;
    throw err;
  }

  if (options?.allowedDomains && options.allowedDomains.length > 0) {
    const allowed = options.allowedDomains.some(
      (domain) => cleanHost === domain || cleanHost.endsWith(`.${domain}`),
    );
    if (!allowed) {
      const err = new Error("نطاق الرابط غير مسموح به.") as Error & { status?: number };
      err.status = 400;
      throw err;
    }
  }

  if (net.isIP(cleanHost) === 0) {
    let records: Array<{ address: string; family: number }>;
    try {
      records = await dns.lookup(cleanHost, { all: true, verbatim: true });
    } catch {
      const err = new Error("تعذّر التحقق من عنوان الموقع.") as Error & { status?: number };
      err.status = 400;
      throw err;
    }
    if (!records || records.length === 0) {
      const err = new Error("تعذّر العثور على عنوان الموقع.") as Error & { status?: number };
      err.status = 400;
      throw err;
    }
    for (const rec of records) {
      if (isBlockedIpAddress(rec.address)) {
        recordSecurityEvent({
          type: "SSRF_BLOCKED",
          severity: "high",
          detail: `dns-private-ip:${cleanHost}->${rec.address}`,
        });
        const err = new Error("تم حظر الوصول إلى عنوان شبكة داخلي أو خاص.") as Error & {
          status?: number;
        };
        err.status = 400;
        throw err;
      }
    }
  }

  return parsed;
}

export async function safeExternalFetch(
  rawUrl: string,
  init: RequestInit = {},
  options?: { allowedDomains?: string[]; maxRedirects?: number },
): Promise<{ response: globalThis.Response; finalUrl: string }> {
  const maxRedirects = options?.maxRedirects ?? 5;
  let currentUrl = (await assertSafeExternalUrl(rawUrl, options)).href;

  for (let hop = 0; hop <= maxRedirects; hop += 1) {
    const res = await fetch(currentUrl, {
      ...init,
      redirect: "manual",
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      try {
        await res.body?.cancel();
      } catch {
        // ignore drain cancel
      }
      if (!location) {
        return { response: res, finalUrl: currentUrl };
      }
      const nextUrl = new URL(location, currentUrl).href;
      currentUrl = (await assertSafeExternalUrl(nextUrl, options)).href;
      continue;
    }

    return { response: res, finalUrl: currentUrl };
  }

  const err = new Error("عدد عمليات إعادة التوجيه تجاوز الحد المسموح.") as Error & { status?: number };
  err.status = 400;
  throw err;
}

/* =========================================================================
 * 3. Express Hardening Middlewares, Prototype Pollution & Rate Limiting
 * ========================================================================= */

const CSP_FRAME_ANCESTORS =
  "frame-ancestors 'self' https://aistudio.google.com https://*.google.com https://*.googleusercontent.com";

const CSP_FULL_DIRECTIVES = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "script-src 'self' 'unsafe-inline' https://www.google.com https://www.gstatic.com https://apis.google.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: https://*.r2.dev https://*.r2.cloudflarestorage.com https://*.backblazeb2.com https://*.b-cdn.net https://*.cloudfront.net https://commondatastorage.googleapis.com https://storage.googleapis.com",
  "connect-src 'self' wss: https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com https://*.google.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://content-firebaseappcheck.googleapis.com",
  "frame-src 'self' https://*.firebaseapp.com https://accounts.google.com https://www.google.com",
  CSP_FRAME_ANCESTORS,
].join("; ");

export function securityHeadersMiddleware(
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader(
    "Permissions-Policy",
    "microphone=(self), camera=(self), geolocation=(self), payment=(), usb=()",
  );
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
  res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  // Permit running inside Google AI Studio preview iframe (NEVER set X-Frame-Options!)
  const reportOnly = String(process.env.CSP_REPORT_ONLY ?? "true").trim().toLowerCase() !== "false";
  if (reportOnly) {
    // frame-ancestors is ignored inside Report-Only, so keep it enforced while monitoring full CSP.
    res.setHeader("Content-Security-Policy", `${CSP_FRAME_ANCESTORS};`);
    res.setHeader("Content-Security-Policy-Report-Only", `${CSP_FULL_DIRECTIVES};`);
  } else {
    res.setHeader("Content-Security-Policy", `${CSP_FULL_DIRECTIVES};`);
  }
  next();
}

const FORBIDDEN_OBJECT_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function containsForbiddenKey(value: unknown, depth = 0): boolean {
  if (depth > 20 || value === null || typeof value !== "object") return false;
  if (Buffer.isBuffer(value)) return false;
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      if (containsForbiddenKey(value[i], depth + 1)) return true;
    }
    return false;
  }
  const keys = Object.keys(value);
  for (const key of keys) {
    if (FORBIDDEN_OBJECT_KEYS.has(key)) {
      return true;
    }
    if (containsForbiddenKey((value as Record<string, unknown>)[key], depth + 1)) {
      return true;
    }
  }
  return false;
}

export function prototypePollutionGuardMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (containsForbiddenKey(req.query) || containsForbiddenKey(req.body)) {
    recordSecurityEvent(
      {
        type: "PROTOTYPE_POLLUTION_BLOCKED",
        severity: "high",
        ip: getClientIpAddress(req),
        path: req.originalUrl,
      },
      { throttleKey: `pp:${getClientIpAddress(req)}`, throttleMs: 5_000 },
    );
    res.status(400).json({ error: "صيغة البيانات المرسلة غير صالحة." });
    return;
  }
  next();
}

function normalizeRawIpToken(raw: string): string {
  let clean = raw.trim().toLowerCase().split("%")[0].replace(/^\[|\]$/g, "");
  if (clean.startsWith("::ffff:")) {
    const tail = clean.slice("::ffff:".length);
    if (net.isIPv4(tail)) clean = tail;
  }
  return clean;
}

function isTrustedProxyPeerIp(ip: string): boolean {
  if (!ip || net.isIP(ip) === 0) return false;
  if (ip === "127.0.0.1" || ip === "::1") return true;
  if (net.isIPv4(ip)) {
    const parts = ip.split(".").map(Number);
    return isPrivateIpv4Octets(parts[0], parts[1], parts[2], parts[3]);
  }
  return isBlockedIpAddress(ip);
}

export function getClientIpAddress(req: Request | IncomingMessage): string {
  const peerIp = normalizeRawIpToken(req.socket?.remoteAddress || "");
  const isDirectLoopbackHost = (() => {
    const h = String(req.headers.host || "").toLowerCase();
    return h.startsWith("127.0.0.1") || h.startsWith("localhost") || h.startsWith("[::1]");
  })();

  const hasCloudProxySignal = Boolean(req.headers["x-cloud-trace-context"]);
  const trustForwarded =
    isTrustedProxyPeerIp(peerIp) &&
    (hasCloudProxySignal || (Boolean(process.env.K_SERVICE) && !isDirectLoopbackHost));

  if (trustForwarded) {
    const xff = req.headers["x-forwarded-for"];
    const xffStr = Array.isArray(xff) ? xff.join(",") : typeof xff === "string" ? xff : "";
    if (xffStr.trim()) {
      const parts = xffStr.split(",");
      // Scan from right to left so client-supplied left X-Forwarded-For values cannot spoof rate limits
      for (let i = parts.length - 1; i >= 0; i -= 1) {
        const candidate = normalizeRawIpToken(parts[i] || "");
        if (net.isIP(candidate) !== 0 && !isTrustedProxyPeerIp(candidate)) {
          return candidate;
        }
      }
      for (let i = parts.length - 1; i >= 0; i -= 1) {
        const candidate = normalizeRawIpToken(parts[i] || "");
        if (net.isIP(candidate) !== 0) {
          return candidate;
        }
      }
    }
  }

  if (net.isIP(peerIp) !== 0) {
    return peerIp;
  }
  return "unknown";
}

export function createRateLimiter(options: {
  name: string;
  windowMs: number;
  max: number;
  messageAr?: string;
  keyFn?: (req: Request) => string;
}) {
  const buckets = new Map<string, number[]>();
  const cleanup = setInterval(() => {
    const cutoff = Date.now() - options.windowMs;
    for (const [k, stamps] of buckets.entries()) {
      const recent = stamps.filter((ts) => ts > cutoff);
      if (recent.length === 0) buckets.delete(k);
      else buckets.set(k, recent);
    }
  }, Math.max(30_000, options.windowMs));
  cleanup.unref?.();

  return (req: Request, res: Response, next: NextFunction): void => {
    const ip = getClientIpAddress(req);
    const key = options.keyFn ? `${ip}:${options.keyFn(req)}` : ip;
    const now = Date.now();
    const cutoff = now - options.windowMs;
    const prev = buckets.get(key) ?? [];
    const recent = prev.filter((ts) => ts > cutoff);
    if (recent.length >= options.max) {
      const oldest = recent[0] ?? now;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + options.windowMs - now) / 1000));
      res.setHeader("Retry-After", String(retryAfterSec));
      recordSecurityEvent(
        {
          type: "RATE_LIMIT_HIT",
          severity: "medium",
          ip,
          path: req.originalUrl,
          detail: `limiter=${options.name}`,
        },
        { throttleKey: `rl:${options.name}:${key}`, throttleMs: 20_000 },
      );
      res.status(429).json({
        error: options.messageAr || "تم تجاوز الحد المسموح من الطلبات مؤقتاً، انتظر قليلاً ثم حاول مجدداً.",
      });
      return;
    }
    recent.push(now);
    buckets.set(key, recent);
    next();
  };
}

export function isAllowedWsOrigin(req: IncomingMessage): boolean {
  const rawOrigin = req.headers.origin;
  if (!rawOrigin) return true;
  let originUrl: URL;
  try {
    originUrl = new URL(rawOrigin);
  } catch {
    recordSecurityEvent({
      type: "WS_ORIGIN_REJECTED",
      severity: "medium",
      ip: getClientIpAddress(req),
      path: (req.url || "").split("?")[0],
      detail: `invalid-origin:${rawOrigin.slice(0, 80)}`,
    });
    return false;
  }

  const originHost = originUrl.host.toLowerCase();
  const originHostname = originUrl.hostname.toLowerCase();
  const reqHost = String(req.headers.host || "").toLowerCase();
  if (reqHost && originHost === reqHost) {
    return true;
  }

  const appUrlRaw = process.env.APP_URL?.trim();
  if (appUrlRaw) {
    try {
      const appOrigin = new URL(appUrlRaw).host.toLowerCase();
      if (originHost === appOrigin) return true;
    } catch {
      // ignore invalid APP_URL
    }
  }

  if (
    originHostname === "localhost" ||
    originHostname === "127.0.0.1" ||
    originHostname === "aistudio.google.com" ||
    originHostname.endsWith(".googleusercontent.com") ||
    originHostname.endsWith(".run.app")
  ) {
    return true;
  }

  recordSecurityEvent({
    type: "WS_ORIGIN_REJECTED",
    severity: "medium",
    ip: getClientIpAddress(req),
    path: (req.url || "").split("?")[0],
    detail: originHost,
  });
  return false;
}

const SENSITIVE_API_PREFIXES = [
  "/api/admin",
  "/api/courses",
  "/api/subscriptions",
  "/api/presence",
  "/api/progress",
  "/api/leaderboard",
  "/api/auth",
  "/api/support",
  "/api/dev-gifts",
  "/api/events",
  "/api/translate-media/jobs",
  "/api/community-stories",
] as const;

export function isSensitiveApiPath(pathname: string, method: string): boolean {
  const upperMethod = method.toUpperCase();
  if (upperMethod !== "GET" && upperMethod !== "HEAD" && upperMethod !== "OPTIONS") {
    return true;
  }
  const cleanPath = (pathname || "").split("?")[0].toLowerCase();
  return SENSITIVE_API_PREFIXES.some(
    (prefix) => cleanPath === prefix || cleanPath.startsWith(`${prefix}/`),
  );
}

function parseAllowedOriginEntry(rawEntry: string): {
  exactOrigin?: string;
  exactHost?: string;
  hostSuffix?: string;
} | null {
  const clean = rawEntry.trim().toLowerCase();
  if (!clean || clean === "*") return null;

  if (clean.startsWith("http://") || clean.startsWith("https://")) {
    try {
      const u = new URL(clean);
      if (u.protocol !== "http:" && u.protocol !== "https:") return null;
      return { exactOrigin: u.origin.toLowerCase() };
    } catch {
      return null;
    }
  }

  const normalized = clean.replace(/\/.*$/, "");
  if (normalized.startsWith(".")) {
    if (/^\.[a-z0-9.-]+$/.test(normalized) && normalized.length > 2) {
      return { hostSuffix: normalized };
    }
    return null;
  }
  if (/^[a-z0-9.-]+(?::\d{1,5})?$/.test(normalized)) {
    return { exactHost: normalized };
  }
  return null;
}

/**
 * Strict CORS origin evaluator driven by ALLOWED_ORIGINS env var, same-origin host,
 * APP_URL, and localhost/127.0.0.1 in non-production development only.
 * Never returns a wildcard match.
 */
export function evaluateApiCorsOrigin(
  rawOrigin: string | undefined,
  requestHost?: string,
  extraEnvVarNames: readonly string[] = [],
): { allowed: true; matchedOrigin?: string } | { allowed: false; reason: string } {
  if (!rawOrigin) {
    return { allowed: true };
  }
  const trimmed = rawOrigin.trim();
  if (!trimmed || trimmed === "null") {
    return { allowed: false, reason: "null-or-empty-origin" };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { allowed: false, reason: "malformed-origin" };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { allowed: false, reason: "unsupported-scheme" };
  }

  const originLower = parsed.origin.toLowerCase();
  const originHost = parsed.host.toLowerCase();
  const originHostname = parsed.hostname.toLowerCase();

  // 1. Same-origin match against request Host header
  if (requestHost) {
    const cleanReqHost = requestHost.trim().toLowerCase();
    const cleanReqHostname = cleanReqHost.split(":")[0];
    if (cleanReqHost && (originHost === cleanReqHost || originHostname === cleanReqHostname)) {
      return { allowed: true, matchedOrigin: parsed.origin };
    }
  }

  // 2. APP_URL match (Cloud Run / configured public service URL)
  const appUrlRaw = process.env.APP_URL?.trim();
  if (appUrlRaw) {
    try {
      const appUrl = new URL(appUrlRaw);
      if (appUrl.origin.toLowerCase() === originLower || appUrl.host.toLowerCase() === originHost) {
        return { allowed: true, matchedOrigin: parsed.origin };
      }
    } catch {
      // ignore invalid APP_URL
    }
  }

  // 3. Explicit allowlist from ALLOWED_ORIGINS (and optional route-specific env vars)
  const envRawParts = [String(process.env.ALLOWED_ORIGINS || "")];
  for (const name of extraEnvVarNames) {
    envRawParts.push(String(process.env[name] || ""));
  }
  for (const chunk of envRawParts) {
    if (!chunk.trim()) continue;
    for (const rawEntry of chunk.split(",")) {
      const rule = parseAllowedOriginEntry(rawEntry);
      if (!rule) continue;
      if (rule.exactOrigin && originLower === rule.exactOrigin) {
        return { allowed: true, matchedOrigin: parsed.origin };
      }
      if (rule.exactHost && (originHost === rule.exactHost || originHostname === rule.exactHost)) {
        return { allowed: true, matchedOrigin: parsed.origin };
      }
      if (rule.hostSuffix && originHostname.endsWith(rule.hostSuffix) && originHostname.length > rule.hostSuffix.length) {
        return { allowed: true, matchedOrigin: parsed.origin };
      }
    }
  }

  // 4. Local development origins only when NODE_ENV !== "production"
  if (process.env.NODE_ENV !== "production") {
    if (
      originHostname === "localhost" ||
      originHostname === "127.0.0.1" ||
      originHostname === "aistudio.google.com"
    ) {
      return { allowed: true, matchedOrigin: parsed.origin };
    }
  }

  return { allowed: false, reason: originHost };
}

interface AppCheckJwkEntry {
  kid?: string;
  kty?: string;
  alg?: string;
  n?: string;
  e?: string;
}

let cachedAppCheckJwks: { keys: AppCheckJwkEntry[]; fetchedAt: number } | null = null;
const APP_CHECK_JWKS_URL = "https://firebaseappcheck.googleapis.com/v1/jwks";
const APP_CHECK_JWKS_TTL_MS = 6 * 60 * 60_000;

async function getAppCheckJwks(forceRefresh = false): Promise<AppCheckJwkEntry[]> {
  const now = Date.now();
  if (!forceRefresh && cachedAppCheckJwks && now - cachedAppCheckJwks.fetchedAt < APP_CHECK_JWKS_TTL_MS) {
    return cachedAppCheckJwks.keys;
  }
  const res = await fetch(APP_CHECK_JWKS_URL, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) {
    throw new Error(`app-check-jwks-http-${res.status}`);
  }
  const data = (await res.json()) as { keys?: AppCheckJwkEntry[] };
  const keys = Array.isArray(data.keys) ? data.keys : [];
  cachedAppCheckJwks = { keys, fetchedAt: now };
  return keys;
}

export async function verifyFirebaseAppCheckToken(token: string): Promise<boolean> {
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [headerB64, payloadB64, sigB64] = parts;
  if (!headerB64 || !payloadB64 || !sigB64) return false;

  try {
    const header = JSON.parse(Buffer.from(headerB64, "base64url").toString("utf8")) as {
      alg?: string;
      kid?: string;
    };
    if (header.alg !== "RS256" || typeof header.kid !== "string" || !header.kid) {
      return false;
    }

    let jwks = await getAppCheckJwks(false);
    let jwk = jwks.find((k) => k.kid === header.kid && k.kty === "RSA");
    if (!jwk) {
      jwks = await getAppCheckJwks(true);
      jwk = jwks.find((k) => k.kid === header.kid && k.kty === "RSA");
    }
    if (!jwk || !jwk.n || !jwk.e) return false;

    const publicKey = crypto.createPublicKey({
      key: { kty: "RSA", n: jwk.n, e: jwk.e },
      format: "jwk",
    });
    const signingInput = Buffer.from(`${headerB64}.${payloadB64}`, "utf8");
    const signature = Buffer.from(sigB64, "base64url");
    if (!crypto.verify("RSA-SHA256", signingInput, publicKey, signature)) {
      return false;
    }

    const payload = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8")) as {
      iss?: string;
      aud?: string | string[];
      exp?: number;
      nbf?: number;
    };
    const nowSec = Math.floor(Date.now() / 1000);
    if (typeof payload.exp !== "number" || payload.exp <= nowSec) return false;
    if (typeof payload.nbf === "number" && payload.nbf > nowSec + 30) return false;
    if (
      typeof payload.iss !== "string" ||
      !payload.iss.startsWith("https://firebaseappcheck.googleapis.com/")
    ) {
      return false;
    }

    const expectedProjNum = process.env.FIREBASE_PROJECT_NUMBER?.trim();
    const expectedProjId =
      process.env.FIREBASE_PROJECT_ID?.trim() || process.env.VITE_FIREBASE_PROJECT_ID?.trim();
    if (expectedProjNum || expectedProjId) {
      const audList = Array.isArray(payload.aud)
        ? payload.aud
        : typeof payload.aud === "string"
          ? [payload.aud]
          : [];
      const matchesProject = audList.some(
        (aud) =>
          (expectedProjNum && aud === `projects/${expectedProjNum}`) ||
          (expectedProjId && aud === `projects/${expectedProjId}`),
      );
      if (!matchesProject) return false;
    }

    return true;
  } catch {
    return false;
  }
}

/**
 * Optional Firebase App Check enforcement middleware.
 * Disabled by default (APP_CHECK_ENFORCE=false) so existing preview/dev flows keep working
 * until a reCAPTCHA Enterprise site key is configured.
 */
export function createAppCheckMiddleware() {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const enforce = String(process.env.APP_CHECK_ENFORCE ?? "false").trim().toLowerCase() === "true";
    if (!enforce) {
      next();
      return;
    }

    const token = req.header("x-firebase-appcheck")?.trim() || "";
    if (!token) {
      recordSecurityEvent(
        {
          type: "APP_CHECK_DENIED",
          severity: "medium",
          ip: getClientIpAddress(req),
          path: req.path,
          detail: "missing-appcheck-header",
        },
        { throttleKey: `appcheck:${getClientIpAddress(req)}`, throttleMs: 15_000 },
      );
      res.status(401).json({
        code: "APP_CHECK_REQUIRED",
        error: "تعذّر التحقق من سلامة التطبيق (App Check).",
      });
      return;
    }

    const ok = await verifyFirebaseAppCheckToken(token);
    if (!ok) {
      recordSecurityEvent(
        {
          type: "APP_CHECK_DENIED",
          severity: "high",
          ip: getClientIpAddress(req),
          path: req.path,
          detail: "invalid-appcheck-token",
        },
        { throttleKey: `appcheck-bad:${getClientIpAddress(req)}`, throttleMs: 15_000 },
      );
      res.status(401).json({
        code: "APP_CHECK_INVALID",
        error: "رمز التحقق من التطبيق غير صالح أو منتهي الصلاحية.",
      });
      return;
    }

    next();
  };
}


