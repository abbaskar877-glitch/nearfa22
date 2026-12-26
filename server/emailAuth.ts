import crypto from "crypto";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { claimOrVerifyQuickSession } from "./security.ts";

interface StoredEmailAccount {
  uid: string;
  email: string;
  name: string;
  salt: string;
  passwordHash: string;
  sessionProof: string;
  createdAt: number;
  updatedAt: number;
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "../data");
const ACCOUNTS_FILE = path.join(DATA_DIR, "email-accounts.json");
const LEGACY_ACCOUNTS_FILE = path.resolve(process.cwd(), ".data", "email-accounts.json");

const STRICT_EMAIL_RE =
  /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;

const BLOCKED_FAKE_DOMAINS = new Set([
  "example.com",
  "example.org",
  "example.net",
  "test.local",
  "invalid.com",
  "localhost",
]);

function normalizeServerEmailInput(raw: string): string {
  return String(raw || "")
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g, "")
    .replace(/[\u0660-\u0669]/g, (c) => String(c.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (c) => String(c.charCodeAt(0) - 0x06F0))
    .normalize("NFKC")
    .replace(/\s+/g, "")
    .toLowerCase();
}

let accountsCache: Map<string, StoredEmailAccount> | null = null;
let accountsFileMtimeMs = -1;
const loginFailures = new Map<string, { count: number; lockedUntil: number }>();

function loadAccountsFromFile(filePath: string, target: Map<string, StoredEmailAccount>): boolean {
  let loadedAny = false;
  try {
    if (!fs.existsSync(filePath)) return false;
    const raw = fs.readFileSync(filePath, "utf8");
    const parsed = JSON.parse(raw) as Record<string, StoredEmailAccount>;
    if (parsed && typeof parsed === "object") {
      for (const [k, v] of Object.entries(parsed)) {
        if (
          v &&
          typeof v.email === "string" &&
          typeof v.passwordHash === "string" &&
          typeof v.uid === "string" &&
          typeof v.salt === "string"
        ) {
          const key = k.toLowerCase().trim();
          if (!target.has(key)) {
            target.set(key, v);
            loadedAny = true;
          }
        }
      }
    }
  } catch {
    // ignore unreadable file and continue safely
  }
  return loadedAny;
}

function getFileMtimeMs(filePath: string): number {
  try {
    return fs.existsSync(filePath) ? fs.statSync(filePath).mtimeMs : 0;
  } catch {
    return 0;
  }
}

function ensureAccountsLoaded(): Map<string, StoredEmailAccount> {
  const currentMtime = getFileMtimeMs(ACCOUNTS_FILE);
  if (accountsCache && currentMtime === accountsFileMtimeMs) {
    return accountsCache;
  }

  const map = new Map<string, StoredEmailAccount>();
  loadAccountsFromFile(ACCOUNTS_FILE, map);

  // One-time seamless migration from legacy .data/email-accounts.json if present
  const migratedFromLegacy = loadAccountsFromFile(LEGACY_ACCOUNTS_FILE, map);
  accountsCache = map;
  accountsFileMtimeMs = currentMtime;

  if (migratedFromLegacy) {
    persistAccounts(map);
  }
  return map;
}

function persistAccounts(map: Map<string, StoredEmailAccount>) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const obj: Record<string, StoredEmailAccount> = {};
    for (const [k, v] of map.entries()) {
      obj[k] = v;
    }
    const tmp = `${ACCOUNTS_FILE}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(obj), { mode: 0o600 });
    fs.renameSync(tmp, ACCOUNTS_FILE);
    accountsFileMtimeMs = getFileMtimeMs(ACCOUNTS_FILE);
  } catch (err) {
    console.error("[emailAuth] Failed to persist email-accounts.json:", err);
  }
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 }).toString("hex");
}

function verifyPasswordHash(password: string, salt: string, storedHex: string): boolean {
  const candidate = Buffer.from(hashPassword(password, salt), "hex");
  const stored = Buffer.from(storedHex, "hex");
  if (candidate.length !== stored.length) return false;
  return crypto.timingSafeEqual(candidate, stored);
}

export function validateRealEmailAddress(raw: string): { ok: true; email: string } | { ok: false; error: string } {
  const email = normalizeServerEmailInput(raw);
  if (!email || email.length > 120 || !STRICT_EMAIL_RE.test(email)) {
    return { ok: false, error: "يرجى إدخال بريد إلكتروني صحيح وحقيقي (مثل name@gmail.com)." };
  }
  const [local, domain] = email.split("@");
  if (!local || local.length < 1 || !domain) {
    return { ok: false, error: "البريد الإلكتروني قصير جداً أو غير صالح." };
  }
  const parts = domain.split(".");
  const tld = parts[parts.length - 1] ?? "";
  if (parts.length < 2 || tld.length < 2 || !/^[a-z]{2,24}$/.test(tld)) {
    return { ok: false, error: "نطاق البريد الإلكتروني غير صالح." };
  }
  if (BLOCKED_FAKE_DOMAINS.has(domain)) {
    return { ok: false, error: "يرجى استخدام بريد إلكتروني حقيقي وليس بريداً وهمياً." };
  }
  return { ok: true, email };
}

export function registerEmailAccount(params: {
  name: string;
  email: string;
  password: string;
  deviceProof?: string;
  clientIp?: string;
}):
  | { ok: true; uid: string; email: string; name: string; token: string; expiresAt: number }
  | { ok: false; status: number; code?: string; error: string } {
  const emailCheck = validateRealEmailAddress(params.email);
  if (!emailCheck.ok) {
    return { ok: false, status: 400, code: "INVALID_EMAIL", error: emailCheck.error };
  }

  const rawCleanName = params.name.trim().slice(0, 40);
  const derivedFallback = emailCheck.email.split("@")[0].replace(/[._-]+/g, " ").trim().slice(0, 40);
  const cleanName = rawCleanName.length >= 2 ? rawCleanName : derivedFallback || "متعلّم nearfa";

  const password = params.password;
  if (typeof password !== "string" || password.length < 6 || password.length > 72) {
    return { ok: false, status: 400, code: "WEAK_PASSWORD", error: "كلمة المرور يجب أن تتكون من 6 أحرف أو أرقام على الأقل." };
  }

  const map = ensureAccountsLoaded();
  const existingAcct = map.get(emailCheck.email);
  if (existingAcct) {
    if (verifyPasswordHash(password, existingAcct.salt, existingAcct.passwordHash)) {
      const existingSession = claimOrVerifyQuickSession({
        uid: existingAcct.uid,
        proof: existingAcct.sessionProof,
        secondaryProof: params.deviceProof,
        clientIp: params.clientIp,
      });
      if (existingSession.ok) {
        return {
          ok: true,
          uid: existingAcct.uid,
          email: existingAcct.email,
          name: existingAcct.name,
          token: existingSession.token,
          expiresAt: existingSession.expiresAt,
        };
      }
    }
    return {
      ok: false,
      status: 409,
      code: "EMAIL_EXISTS",
      error: "هذا البريد الإلكتروني مسجّل مسبقاً بكلمة مرور مختلفة. انتقل إلى «تسجيل الدخول» أو استعد كلمة المرور.",
    };
  }

  const now = Date.now();
  const uid = `u_e_${crypto.randomBytes(12).toString("hex")}`;
  const salt = crypto.randomBytes(16).toString("hex");
  const passwordHash = hashPassword(password, salt);
  const sessionProof = crypto.randomBytes(24).toString("hex");

  const session = claimOrVerifyQuickSession({
    uid,
    proof: sessionProof,
    secondaryProof: params.deviceProof,
    clientIp: params.clientIp,
  });
  if (!session.ok) {
    return { ok: false, status: session.status, code: "SESSION_ERROR", error: session.error };
  }

  map.set(emailCheck.email, {
    uid,
    email: emailCheck.email,
    name: cleanName,
    salt,
    passwordHash,
    sessionProof,
    createdAt: now,
    updatedAt: now,
  });
  persistAccounts(map);

  return {
    ok: true,
    uid,
    email: emailCheck.email,
    name: cleanName,
    token: session.token,
    expiresAt: session.expiresAt,
  };
}

export function loginEmailAccount(params: {
  email: string;
  password: string;
  deviceProof?: string;
  clientIp?: string;
}):
  | { ok: true; uid: string; email: string; name: string; token: string; expiresAt: number }
  | { ok: false; status: number; code?: string; error: string } {
  const emailCheck = validateRealEmailAddress(params.email);
  if (!emailCheck.ok) {
    return { ok: false, status: 400, code: "INVALID_EMAIL", error: emailCheck.error };
  }

  const password = params.password;
  if (typeof password !== "string" || password.length < 6 || password.length > 72) {
    return { ok: false, status: 400, code: "WRONG_PASSWORD", error: "كلمة المرور غير صحيحة (6 أحرف على الأقل)." };
  }

  const now = Date.now();
  const lock = loginFailures.get(emailCheck.email);
  if (lock && lock.lockedUntil > now) {
    return {
      ok: false,
      status: 429,
      code: "RATE_LIMITED",
      error: "تم إيقاف المحاولات مؤقتاً بسبب تكرار كلمة المرور الخاطئة. حاول بعد دقائق.",
    };
  }

  const map = ensureAccountsLoaded();
  const acct = map.get(emailCheck.email);
  if (!acct) {
    return {
      ok: false,
      status: 401,
      code: "EMAIL_NOT_FOUND",
      error: "لا يوجد حساب بكلمة مرور لهذا البريد. يمكنك «إنشاء حساب جديد» أو تسجيل الدخول عبر Google إن كنت استخدمته سابقاً.",
    };
  }

  if (!verifyPasswordHash(password, acct.salt, acct.passwordHash)) {
    const nextCount = (lock?.count ?? 0) + 1;
    const lockedUntil = nextCount >= 5 ? now + 10 * 60_000 : 0;
    loginFailures.set(emailCheck.email, { count: nextCount, lockedUntil });
    return {
      ok: false,
      status: 401,
      code: "WRONG_PASSWORD",
      error: "كلمة المرور غير صحيحة لهذا البريد الإلكتروني. تحقق منها وحاول مجدداً.",
    };
  }

  loginFailures.delete(emailCheck.email);

  const session = claimOrVerifyQuickSession({
    uid: acct.uid,
    proof: acct.sessionProof,
    secondaryProof: params.deviceProof,
    clientIp: params.clientIp,
  });
  if (!session.ok) {
    return { ok: false, status: session.status, code: "SESSION_ERROR", error: session.error };
  }

  return {
    ok: true,
    uid: acct.uid,
    email: acct.email,
    name: acct.name,
    token: session.token,
    expiresAt: session.expiresAt,
  };
}

export function listEmailAccountsForAdmin(): Array<{
  uid: string;
  email: string;
  name: string;
  createdAt: number;
  updatedAt: number;
}> {
  const map = ensureAccountsLoaded();
  const out: Array<{
    uid: string;
    email: string;
    name: string;
    createdAt: number;
    updatedAt: number;
  }> = [];
  for (const acct of map.values()) {
    out.push({
      uid: acct.uid,
      email: acct.email,
      name: acct.name,
      createdAt: acct.createdAt,
      updatedAt: acct.updatedAt,
    });
  }
  return out.sort((a, b) => b.updatedAt - a.updatedAt);
}

export function getEmailAccountByUid(
  uid: string,
): { uid: string; email: string; name: string } | null {
  const cleanUid = uid.trim();
  if (!cleanUid) return null;
  const map = ensureAccountsLoaded();
  for (const acct of map.values()) {
    if (acct.uid === cleanUid) {
      return { uid: acct.uid, email: acct.email, name: acct.name };
    }
  }
  return null;
}
