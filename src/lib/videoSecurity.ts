import type { AuthUser } from "./auth";
import { getVerifiedCallerAuthHeaders } from "./callerAuth";
import { sanitizeId, sanitizeText, validateSafeMediaUrl } from "./coursesSecurity";

const DEVICE_ID_STORAGE_KEY = "nearfa-video-device-id-v1";
const SAFE_DEVICE_ID_RE = /^[a-zA-Z0-9_-]{12,64}$/;

export const MAX_ACTIVE_DEVICES_PER_USER = 2;
export const PLAYBACK_TOKEN_TTL_MS = 15 * 60_000;
export const PLAYBACK_REFRESH_BUFFER_MS = 90_000;

export interface CoursePlaybackLease {
  playbackUrl: string;
  token: string | null;
  expiresAtMs: number;
  ttlSec: number;
  deviceCount: number;
  maxDevices: number;
  mode: "signed-server" | "signed-catalog" | "preview";
}

export type RequestPlaybackResult =
  | { ok: true; lease: CoursePlaybackLease }
  | {
      ok: false;
      code:
        | "DEVICE_LIMIT"
        | "SUBSCRIPTION_REQUIRED"
        | "UNAUTHORIZED"
        | "INVALID_SOURCE"
        | "FORBIDDEN_ORIGIN"
        | "NETWORK";
      error: string;
    };

function generateRandomDeviceId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `dev_${crypto.randomUUID().replace(/-/g, "")}`;
  }
  const bytes = new Uint8Array(16);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `dev_${hex}`;
}

let inMemoryDeviceId: string | null = null;

/**
 * Generates or retrieves a non-sensitive persistent local device identifier
 * sent alongside video playback requests to support active device caps.
 */
export function getOrCreateVideoDeviceId(): string {
  if (inMemoryDeviceId && SAFE_DEVICE_ID_RE.test(inMemoryDeviceId)) {
    return inMemoryDeviceId;
  }

  try {
    if (typeof window !== "undefined" && window.localStorage) {
      const existing = window.localStorage.getItem(DEVICE_ID_STORAGE_KEY)?.trim() ?? "";
      if (SAFE_DEVICE_ID_RE.test(existing)) {
        inMemoryDeviceId = existing;
        return existing;
      }
      const created = generateRandomDeviceId();
      window.localStorage.setItem(DEVICE_ID_STORAGE_KEY, created);
      inMemoryDeviceId = created;
      return created;
    }
  } catch {
    // Fallback to in-memory ID if localStorage is unavailable or blocked
  }

  inMemoryDeviceId = generateRandomDeviceId();
  return inMemoryDeviceId;
}

export function getShortDeviceTag(deviceId: string): string {
  const clean = deviceId.trim().replace(/[^a-zA-Z0-9]/g, "");
  if (!clean) return "DEV00";
  return clean.slice(-5).toUpperCase();
}

function maskEmailPrefix(email?: string | null): string {
  const clean = (email || "").trim();
  const atIdx = clean.indexOf("@");
  if (atIdx <= 0) return "";
  const local = clean.slice(0, atIdx).replace(/[^a-zA-Z0-9._-]/g, "");
  if (!local) return "";
  if (local.length <= 2) return `${local[0]}*`;
  return `${local.slice(0, 2)}***${local.slice(-1)}`;
}

/**
 * Builds a concise, privacy-respecting anti-leak watermark label displaying
 * display name or masked email prefix + short account suffix + short device tag.
 */
export function buildWatermarkIdentity(params: {
  user?: AuthUser | null;
  profile?: { name?: string | null } | null;
  deviceId?: string | null;
}): string {
  const rawName = sanitizeText(params.profile?.name ?? "", 18);
  const maskedEmail = maskEmailPrefix(params.user?.email);
  const label = rawName || maskedEmail || "student";

  const uidClean = (params.user?.id || "").replace(/[^a-zA-Z0-9]/g, "");
  const shortUid = uidClean ? uidClean.slice(-6).toUpperCase() : "GUEST";
  const devTag = params.deviceId ? getShortDeviceTag(params.deviceId) : "";

  return devTag ? `${label} · #${shortUid} · ${devTag}` : `${label} · #${shortUid}`;
}

function getExtraAllowedEmbedHosts(): string[] {
  const raw =
    typeof import.meta !== "undefined" && import.meta.env
      ? String(import.meta.env.VITE_COURSES_ALLOWED_EMBED_HOSTS || "")
      : "";
  if (!raw.trim()) return [];
  return raw
    .split(",")
    .map((h) => h.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, ""))
    .filter((h) => /^[a-z0-9.-]+$/.test(h));
}

function isApprovedEmbedHostname(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/\.$/, "");
  if (!host) return false;

  if (typeof window !== "undefined") {
    const current = window.location.hostname.toLowerCase();
    if (current && host === current) return true;
  }

  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "aistudio.google.com" ||
    host.endsWith(".run.app") ||
    host.endsWith(".google.com") ||
    host.endsWith(".googleusercontent.com") ||
    host.endsWith(".github.io")
  ) {
    return true;
  }

  for (const extra of getExtraAllowedEmbedHosts()) {
    if (host === extra || (extra.startsWith(".") && host.endsWith(extra))) {
      return true;
    }
  }

  return false;
}

/**
 * Hotlink / embedding guard: ensures the video player only executes
 * top-level or inside approved parent origins (preserving AI Studio preview).
 */
export function isAllowedEmbedOrigin(): boolean {
  if (typeof window === "undefined") return true;
  try {
    if (window.self === window.top) return true;
  } catch {
    // Cross-origin frame — inspect referrer & ancestorOrigins below
  }

  const locWithAncestors = window.location as Location & {
    ancestorOrigins?: DOMStringList;
  };
  if (locWithAncestors.ancestorOrigins && locWithAncestors.ancestorOrigins.length > 0) {
    try {
      for (let i = 0; i < locWithAncestors.ancestorOrigins.length; i += 1) {
        const originUrl = new URL(locWithAncestors.ancestorOrigins[i]);
        if (!isApprovedEmbedHostname(originUrl.hostname)) {
          return false;
        }
      }
      return true;
    } catch {
      return false;
    }
  }

  if (document.referrer) {
    try {
      const refUrl = new URL(document.referrer);
      return isApprovedEmbedHostname(refUrl.hostname);
    } catch {
      return false;
    }
  }

  return true;
}

export function isPlaybackTokenExpiringSoon(
  expiresAtMs: number | null | undefined,
  thresholdMs = PLAYBACK_REFRESH_BUFFER_MS,
): boolean {
  if (!expiresAtMs || !Number.isFinite(expiresAtMs)) return false;
  return Date.now() + thresholdMs >= expiresAtMs;
}

/**
 * Resolves a short-lived signed playback URL for a given lessonId, bound to userId and deviceId.
 * Never persists raw playback URLs or tokens in localStorage/sessionStorage.
 */
export async function requestSignedPlaybackUrl(params: {
  courseId: string;
  lessonId: string;
  user?: AuthUser | null;
  deviceId: string;
  fallbackUrl?: string;
  signal?: AbortSignal;
}): Promise<RequestPlaybackResult> {
  if (!isAllowedEmbedOrigin()) {
    return {
      ok: false,
      code: "FORBIDDEN_ORIGIN",
      error: "لا يُسمح بتشغيل هذا المحتوى داخل موقع خارجي غير معتمد.",
    };
  }

  const courseId = sanitizeId(params.courseId);
  const lessonId = sanitizeId(params.lessonId);
  const deviceId = SAFE_DEVICE_ID_RE.test(params.deviceId.trim())
    ? params.deviceId.trim()
    : getOrCreateVideoDeviceId();

  if (!courseId || !lessonId) {
    return {
      ok: false,
      code: "INVALID_SOURCE",
      error: "معرّف الكورس أو الدرس غير صالح.",
    };
  }

  const rawFallback = (params.fallbackUrl || "").trim();
  const validatedFallback = rawFallback ? validateSafeMediaUrl(rawFallback) : null;

  try {
    const authHeaders = await getVerifiedCallerAuthHeaders(params.user, params.user?.id).catch(
      () => ({} as Record<string, string>),
    );

    if (authHeaders.Authorization) {
      const res = await fetch("/api/courses/playback-token", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders,
        },
        body: JSON.stringify({
          courseId,
          lessonId,
          deviceId,
        }),
        cache: "no-store",
        signal: params.signal,
      });

      const contentType = res.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        const data = (await res.json()) as {
          playbackUrl?: string;
          token?: string;
          expiresAtMs?: number;
          ttlSec?: number;
          deviceCount?: number;
          maxDevices?: number;
          sourceMode?: "signed-server" | "signed-catalog";
          code?: string;
          error?: string;
        };

        if (!res.ok) {
          if (res.status === 403 && data.code === "DEVICE_LIMIT") {
            return {
              ok: false,
              code: "DEVICE_LIMIT",
              error:
                data.error ||
                `تم الوصول إلى الحد الأقصى للأجهزة النشطة (${MAX_ACTIVE_DEVICES_PER_USER}).`,
            };
          }
          if (res.status === 403 && data.code === "SUBSCRIPTION_REQUIRED") {
            return {
              ok: false,
              code: "SUBSCRIPTION_REQUIRED",
              error:
                data.error ||
                "هذا الدرس متاح للمشتركين فقط. يرجى تفعيل اشتراك فعّال لمتابعة المشاهدة.",
            };
          }
          if (res.status === 403 && data.code === "FORBIDDEN_ORIGIN") {
            return {
              ok: false,
              code: "FORBIDDEN_ORIGIN",
              error: data.error || "لا يُسمح بطلب تشغيل الفيديو من هذا النطاق.",
            };
          }
          if (res.status === 401) {
            return {
              ok: false,
              code: "UNAUTHORIZED",
              error: data.error || "يرجى تسجيل الدخول لتشغيل الدرس.",
            };
          }
          // For 400/404 invalid source or missing server registry entry, return clear error
          return {
            ok: false,
            code: "INVALID_SOURCE",
            error: data.error || "تعذّر تجهيز رابط تشغيل مؤقت لهذا الدرس.",
          };
        }

        const serverUrlCheck = validateSafeMediaUrl(data.playbackUrl);
        if (serverUrlCheck.ok && typeof data.expiresAtMs === "number") {
          return {
            ok: true,
            lease: {
              playbackUrl: serverUrlCheck.url,
              token: typeof data.token === "string" ? data.token : null,
              expiresAtMs: data.expiresAtMs,
              ttlSec:
                typeof data.ttlSec === "number" && data.ttlSec > 0
                  ? data.ttlSec
                  : Math.floor(PLAYBACK_TOKEN_TTL_MS / 1000),
              deviceCount: Number(data.deviceCount) || 1,
              maxDevices: Number(data.maxDevices) || MAX_ACTIVE_DEVICES_PER_USER,
              mode: data.sourceMode === "signed-server" ? "signed-server" : "signed-catalog",
            },
          };
        }
      }
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw err;
    }
    // Static hosts (e.g. GitHub Pages) or transient offline preview degrade below only if URL passes strict validation
  }

  // Fallback for static/offline preview hosts where /api/courses/playback-token is not mounted
  if (!validatedFallback) {
    return {
      ok: false,
      code: "INVALID_SOURCE",
      error: "لم يُضَف رابط فيديو لهذا الدرس بعد.",
    };
  }
  if (!validatedFallback.ok) {
    return {
      ok: false,
      code: "INVALID_SOURCE",
      error: validatedFallback.error,
    };
  }

  return {
    ok: true,
    lease: {
      playbackUrl: validatedFallback.url,
      token: null,
      expiresAtMs: Date.now() + PLAYBACK_TOKEN_TTL_MS,
      ttlSec: Math.floor(PLAYBACK_TOKEN_TTL_MS / 1000),
      deviceCount: 1,
      maxDevices: MAX_ACTIVE_DEVICES_PER_USER,
      mode: "preview",
    },
  };
}
