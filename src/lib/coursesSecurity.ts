import { doc, getDoc } from "firebase/firestore";
import { auth, db, isFirestoreBlocked, recordFirestoreError } from "./firebase";
import {
  isDevUserPreviewEnabled,
  isPrimaryRealDeveloper,
} from "./communityStories";
import type { AuthUser } from "./auth";

/**
 * Trusted HTTPS host allowlist for Courses media (video streams & cover images).
 * Supports Cloudflare R2, Backblaze B2, and the built-in sample media CDN.
 * Additional trusted custom CDN hosts can be appended via VITE_COURSES_TRUSTED_HOSTS (comma-separated).
 */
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

function getExtraTrustedHosts(): string[] {
  const raw =
    typeof import.meta !== "undefined" && import.meta.env
      ? String(import.meta.env.VITE_COURSES_TRUSTED_HOSTS || "")
      : "";
  if (!raw.trim()) return [];
  return raw
    .split(",")
    .map((h) => h.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, ""))
    .filter((h) => /^[a-z0-9.-]+$/.test(h) && h.includes("."));
}

export function isTrustedMediaHostname(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/\.$/, "");
  if (!host) return false;

  if (typeof window !== "undefined") {
    const currentHost = window.location.hostname.toLowerCase();
    if (currentHost && host === currentHost) return true;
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

const CONTROL_AND_BIDI_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g;
const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,96}$/;
const SAFE_HEX_COLOR_RE = /^#[0-9a-fA-F]{3,8}$/;
const DANGEROUS_SCHEME_RE = /^\s*(javascript|data|vbscript|file|blob):/i;

export const COURSE_TEXT_LIMITS = {
  ID: 96,
  TITLE: 140,
  SUBTITLE: 220,
  DESCRIPTION: 2000,
  INSTRUCTOR: 80,
  INSTRUCTOR_ROLE: 80,
  CATEGORY: 60,
  LEVEL_BADGE: 40,
  SECTION_TITLE: 120,
  LESSON_TITLE: 160,
  LESSON_DESC: 1200,
  NOTE: 600,
  MESSAGE: 1000,
  QA_TITLE: 160,
  QA_BODY: 1500,
  REVIEW: 800,
  URL: 1024,
  COUPON_CODE: 32,
  PLAYLIST_NAME: 80,
  TASK_TITLE: 140,
  SUBMISSION_NOTE: 1000,
  SERIAL: 64,
} as const;

export function sanitizeText(value: unknown, maxLen: number, fallback = ""): string {
  if (typeof value !== "string") return fallback;
  const cleaned = value.replace(CONTROL_AND_BIDI_RE, "").trim();
  if (!cleaned) return fallback;
  return cleaned.length > maxLen ? cleaned.slice(0, maxLen) : cleaned;
}

export function sanitizeId(value: unknown, fallback = ""): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  return SAFE_ID_RE.test(trimmed) ? trimmed : fallback;
}

export function sanitizeCourseLessonKey(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const parts = value.split("::");
  if (parts.length !== 2) return null;
  const cid = sanitizeId(parts[0]);
  const lid = sanitizeId(parts[1]);
  if (!cid || !lid) return null;
  return `${cid}::${lid}`;
}

export function sanitizeFiniteNumber(
  value: unknown,
  min: number,
  max: number,
  fallback: number,
): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

export function sanitizeInt(
  value: unknown,
  min: number,
  max: number,
  fallback: number,
): number {
  return Math.floor(sanitizeFiniteNumber(value, min, max, fallback));
}

export function sanitizeHexColor(value: unknown, fallback = "#2C1E17"): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  return SAFE_HEX_COLOR_RE.test(trimmed) ? trimmed : fallback;
}

export function sanitizeFilename(value: unknown, fallback = "resource"): string {
  if (typeof value !== "string") return fallback;
  const cleaned = value
    .replace(CONTROL_AND_BIDI_RE, "")
    .replace(/[^a-zA-Z0-9._-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^\.+|\.+$/g, "")
    .slice(0, 80);
  return cleaned || fallback;
}

export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

/**
 * Validates external HTTPS media URLs strictly against the trusted domain whitelist.
 * Blocks javascript:, data:, vbscript:, file:, blob:, and unencrypted http://.
 */
export function validateSafeMediaUrl(
  raw: unknown,
  options?: { allowBundledRelative?: boolean; allowAnyHttps?: boolean },
): { ok: true; url: string } | { ok: false; error: string } {
  if (typeof raw !== "string") {
    return { ok: false, error: "الرابط غير صالح." };
  }
  const trimmed = raw.replace(CONTROL_AND_BIDI_RE, "").trim();
  if (!trimmed) {
    return { ok: false, error: "يرجى إدخال رابط صالح." };
  }
  if (trimmed.length > COURSE_TEXT_LIMITS.URL) {
    return { ok: false, error: "الرابط طويل جداً." };
  }
  if (DANGEROUS_SCHEME_RE.test(trimmed)) {
    return { ok: false, error: "نوع الرابط غير مسموح لأسباب أمنية." };
  }

  // Allow safe Vite-bundled relative asset paths (e.g. ./assets/..., /assets/...) only when explicitly opted in
  if (options?.allowBundledRelative) {
    const isSafeRelative =
      (trimmed.startsWith("./") || (trimmed.startsWith("/") && !trimmed.startsWith("//"))) &&
      !/\\/.test(trimmed);
    if (isSafeRelative) {
      return { ok: true, url: trimmed };
    }
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: "صيغة الرابط غير صحيحة — يجب أن يبدأ بـ https://." };
  }

  if (parsed.protocol !== "https:") {
    return { ok: false, error: "يُسمح بروابط https:// المشفّرة فقط." };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, error: "لا يُسمح بتضمين بيانات اعتماد داخل الرابط." };
  }

  if (!options?.allowAnyHttps && !isTrustedMediaHostname(parsed.hostname)) {
    return {
      ok: false,
      error: "نطاق الرابط غير مدرج ضمن نطاقات التخزين الموثوقة المعتمدة.",
    };
  }

  return { ok: true, url: parsed.toString() };
}

export function sanitizeSafeMediaUrl(
  raw: unknown,
  fallback = "",
  options?: { allowBundledRelative?: boolean; allowAnyHttps?: boolean },
): string {
  const res = validateSafeMediaUrl(raw, options);
  return res.ok ? res.url : fallback;
}

export function sanitizeCoverAssetUrl(raw: unknown, fallback: string): string {
  if (typeof raw !== "string") return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  // Vite may inline small static cover PNG/WebP/JPEG assets as data:image/(png|jpeg|webp) — reject SVG & arbitrary data URLs
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed) && trimmed.length < 300_000) {
    return trimmed;
  }
  return sanitizeSafeMediaUrl(trimmed, fallback, { allowBundledRelative: true });
}

/* =========================================================================
 * Centralized Auth & Entitlement Verification (Zero Trust Client Layer)
 * ========================================================================= */

let verifiedAdminsCache: { uid: string; allowed: boolean } | null = null;

export async function verifyServerAdminDoc(uid: string): Promise<boolean> {
  const fb = auth.currentUser;
  if (!fb || fb.uid !== uid || !fb.emailVerified) return false;
  if (verifiedAdminsCache && verifiedAdminsCache.uid === uid) {
    return verifiedAdminsCache.allowed;
  }
  if (!db || isFirestoreBlocked("admins")) return false;
  try {
    const snap = await getDoc(doc(db, "admins", uid));
    const allowed = snap.exists();
    verifiedAdminsCache = { uid, allowed };
    return allowed;
  } catch (err) {
    recordFirestoreError(err, "admins");
    return false;
  }
}

export function isVerifiedAuthenticatedSession(user?: AuthUser | null): boolean {
  const fb = auth.currentUser;
  if (!fb || fb.uid === "guest") return false;
  if (user && fb.uid !== user.id) return false;
  return true;
}

/**
 * Checks whether the current live Firebase Auth session holds verified Courses admin/instructor authority.
 * Never trusts local booleans, localStorage role flags, or unverified profiles.
 */
export function isCoursesAdminSession(user?: AuthUser | null): boolean {
  const fb = auth.currentUser;
  if (!fb || fb.uid === "guest" || fb.emailVerified !== true) return false;
  if (user && fb.uid !== user.id) return false;
  if (isDevUserPreviewEnabled()) return false;

  const syntheticUser: AuthUser | null =
    user ??
    {
      id: fb.uid,
      email: fb.email || "",
      provider: "email",
    };

  if (isPrimaryRealDeveloper(syntheticUser)) return true;

  if (verifiedAdminsCache && verifiedAdminsCache.uid === fb.uid && verifiedAdminsCache.allowed) {
    return true;
  }
  return false;
}

/**
 * Guards privileged store mutations against unauthorized calls from UI or DevTools.
 * Returns true if authorized; otherwise rejects silently with a warning-free boolean.
 */
export function assertCoursesAdminAccess(): boolean {
  return isCoursesAdminSession(null);
}

/**
 * Guards learner mutations (notes, progress, messages, assignments) so only an authenticated
 * Firebase session can write data.
 */
export function assertCoursesLearnerAccess(): boolean {
  return isVerifiedAuthenticatedSession(null);
}

/* =========================================================================
 * Strict Schema Sanitizers for localStorage Integrity
 * ========================================================================= */

export function sanitizeStringArray(value: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    if (out.length >= maxItems) break;
    const clean = sanitizeText(item, maxLen);
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
  }
  return out;
}

export function sanitizeIdArray(value: unknown, maxItems = 500): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    if (out.length >= maxItems) break;
    const clean = sanitizeId(item);
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
  }
  return out;
}

export function sanitizeSavedCourseMeta(raw: unknown): {
  watchLater: string[];
  favorites: string[];
} {
  if (!isPlainObject(raw)) return { watchLater: [], favorites: [] };
  const cleanKeys = (val: unknown): string[] => {
    if (!Array.isArray(val)) return [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const item of val) {
      if (out.length >= 300) break;
      const clean = sanitizeCourseLessonKey(item);
      if (!clean || seen.has(clean)) continue;
      seen.add(clean);
      out.push(clean);
    }
    return out;
  };
  return {
    watchLater: cleanKeys(raw.watchLater),
    favorites: cleanKeys(raw.favorites),
  };
}
