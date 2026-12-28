import type { AuthUser } from "./auth";
import { auth, getOptionalAppCheckHeader, hasFirebaseCloudAccess } from "./firebase";

const QUICK_UID_STORAGE = "nearfa-quick-uid";
const QUICK_SECRET_STORAGE = "nearfa-quick-secret-v1";
const QUICK_TOKENS_STORAGE = "nearfa-quick-tokens-v1";
const OWNER_KEY_STORAGE = "nearfa-community-owner-key-v1";
const VALID_QUICK_ID_RE = /^u_[a-zA-Z0-9_-]{8,78}$/;

interface CachedQuickToken {
  token: string;
  expiresAt: number;
}

const quickTokenByUid = new Map<string, CachedQuickToken>();
const pinProofByUid = new Map<string, string>();
const inFlightQuickClaims = new Map<string, Promise<string | null>>();

function loadStoredQuickToken(uid: string): CachedQuickToken | null {
  try {
    const raw = localStorage.getItem(QUICK_TOKENS_STORAGE);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, Partial<CachedQuickToken>>;
    const rec = parsed?.[uid];
    if (
      rec &&
      typeof rec.token === "string" &&
      rec.token.startsWith("nf_q_") &&
      typeof rec.expiresAt === "number" &&
      rec.expiresAt - Date.now() > 60_000
    ) {
      return { token: rec.token, expiresAt: rec.expiresAt };
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function saveStoredQuickToken(uid: string, entry: CachedQuickToken): void {
  try {
    const raw = localStorage.getItem(QUICK_TOKENS_STORAGE);
    const parsed = raw ? (JSON.parse(raw) as Record<string, CachedQuickToken>) : {};
    const next: Record<string, CachedQuickToken> =
      parsed && typeof parsed === "object" ? { ...parsed } : {};
    next[uid] = entry;
    localStorage.setItem(QUICK_TOKENS_STORAGE, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

export function registerPinProofInMemory(uid: string, pinProof: string): void {
  if (!VALID_QUICK_ID_RE.test(uid) || !pinProof) return;
  pinProofByUid.set(uid, pinProof);
}

export function cacheVerifiedQuickToken(uid: string, token: string, expiresAt: number): void {
  if (!VALID_QUICK_ID_RE.test(uid) || !token) return;
  const entry = { token, expiresAt };
  quickTokenByUid.set(uid, entry);
  saveStoredQuickToken(uid, entry);
}

export function clearQuickSessionCache(): void {
  quickTokenByUid.clear();
  pinProofByUid.clear();
  inFlightQuickClaims.clear();
  try {
    localStorage.removeItem(QUICK_TOKENS_STORAGE);
  } catch {
    // ignore
  }
}

export async function derivePinSessionProof(email: string, pin: string): Promise<string> {
  const norm = `nearfa-pin-auth-v1::${email.trim().toLowerCase()}::${pin.trim()}`;
  try {
    if (typeof crypto !== "undefined" && crypto.subtle) {
      const encoded = new TextEncoder().encode(norm);
      const digest = await crypto.subtle.digest("SHA-256", encoded);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    }
  } catch {
    // fallback below
  }
  let h1 = 0x9e3779b1;
  let h2 = 0x85ebca77;
  let h3 = 0xc2b2ae3d;
  let h4 = 0x27d4eb2f;
  for (let i = 0; i < norm.length; i++) {
    const ch = norm.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (ch + i), 0x85ebca6b) >>> 0;
    h3 = Math.imul(h3 ^ (ch * 7), 0xc2b2ae35) >>> 0;
    h4 = Math.imul(h4 ^ (ch + 31), 0x27d4eb2f) >>> 0;
  }
  return [h1, h2, h3, h4].map((x) => x.toString(16).padStart(8, "0")).join("");
}

function getOrCreateDeviceQuickSecret(): string {
  try {
    const existing = localStorage.getItem(QUICK_SECRET_STORAGE);
    if (existing && existing.length >= 32) return existing;
    const bytes = new Uint8Array(24);
    if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
      crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < bytes.length; i++) {
        bytes[i] = Math.floor(Math.random() * 256);
      }
    }
    const secret = Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    localStorage.setItem(QUICK_SECRET_STORAGE, secret);
    return secret;
  } catch {
    return "";
  }
}

export function getDeviceQuickProof(): string {
  return getOrCreateDeviceQuickSecret();
}

function readLegacyOwnerKey(): string | undefined {
  try {
    const key = localStorage.getItem(OWNER_KEY_STORAGE);
    return key && key.length >= 8 ? key : undefined;
  } catch {
    return undefined;
  }
}

function resolveCurrentQuickUid(): string | null {
  try {
    const existing = localStorage.getItem(QUICK_UID_STORAGE);
    if (existing && VALID_QUICK_ID_RE.test(existing)) return existing;
  } catch {
    // ignore
  }
  return null;
}

export async function ensureQuickSessionToken(params: {
  uid: string;
  pinProof?: string;
  legacyOwnerKey?: string;
}): Promise<string | null> {
  const uid = params.uid.trim();
  if (!VALID_QUICK_ID_RE.test(uid)) return null;

  if (params.pinProof) {
    registerPinProofInMemory(uid, params.pinProof);
  }

  const cached = quickTokenByUid.get(uid) ?? loadStoredQuickToken(uid);
  if (cached && cached.expiresAt - Date.now() > 60_000) {
    quickTokenByUid.set(uid, cached);
    return cached.token;
  }

  const pending = inFlightQuickClaims.get(uid);
  if (pending) return pending;

  const job = (async (): Promise<string | null> => {
    const deviceProof = getOrCreateDeviceQuickSecret();
    const activePinProof = params.pinProof ?? pinProofByUid.get(uid);
    const proof = activePinProof || deviceProof;
    const secondaryProof = activePinProof ? deviceProof : undefined;
    const legacyOwnerKey = params.legacyOwnerKey ?? readLegacyOwnerKey();

    try {
      const res = await fetch("/api/auth/quick-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          uid,
          proof,
          ...(secondaryProof ? { secondaryProof } : {}),
          ...(legacyOwnerKey ? { legacyOwnerKey } : {}),
        }),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as { token?: string; expiresAt?: number };
      if (typeof data.token === "string" && data.token) {
        cacheVerifiedQuickToken(
          uid,
          data.token,
          Number(data.expiresAt) || Date.now() + 24 * 60 * 60 * 1000,
        );
        return data.token;
      }
    } catch {
      // ignore transient offline errors
    }
    return null;
  })().finally(() => {
    inFlightQuickClaims.delete(uid);
  });

  inFlightQuickClaims.set(uid, job);
  return job;
}

export async function getVerifiedCallerAuthHeaders(
  user?: AuthUser | null,
  preferredUid?: string,
): Promise<Record<string, string>> {
  const appCheckHeaders = await getOptionalAppCheckHeader();

  try {
    await auth.authStateReady().catch(() => {});
  } catch {
    // ignore
  }

  const fbUser = auth.currentUser;
  if (
    fbUser &&
    hasFirebaseCloudAccess(fbUser) &&
    (!preferredUid || fbUser.uid === preferredUid)
  ) {
    try {
      const idToken = await fbUser.getIdToken();
      if (idToken) {
        return { Authorization: `Bearer ${idToken}`, ...appCheckHeaders };
      }
    } catch {
      // fall through
    }
  }

  const prefersFirebaseUid = Boolean(preferredUid && !VALID_QUICK_ID_RE.test(preferredUid));
  const quickUid =
    (preferredUid && VALID_QUICK_ID_RE.test(preferredUid) ? preferredUid : null) ??
    (!prefersFirebaseUid && user?.id && VALID_QUICK_ID_RE.test(user.id) ? user.id : null) ??
    (!prefersFirebaseUid ? resolveCurrentQuickUid() : null);

  if (quickUid) {
    const token = await ensureQuickSessionToken({ uid: quickUid });
    if (token) {
      return { Authorization: `Bearer ${token}`, ...appCheckHeaders };
    }
  }

  return appCheckHeaders;
}
