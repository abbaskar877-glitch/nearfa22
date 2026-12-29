import { useEffect, useState } from "react";

const HANDLE_STORAGE_PREFIX = "nearfa-handle-v1:";

/**
 * Accounts that receive full learning access (all levels, stories, stages, Pro)
 * WITHOUT receiving developer/admin privileges.
 */
export const SPECIAL_ALL_UNLOCKED_HANDLES = new Set<string>(["@fatimaqa_8fs1v"]);

/**
 * Pure deterministic @handle derived strictly from userId and displayName
 * (never touches localStorage — safe inside admin directory loops).
 */
export function computeDeterministicHandle(
  userId?: string | null,
  displayName?: string | null,
): string {
  const safeId = (userId || "").trim();
  if (!safeId || safeId === "guest") return "@guest_nearfa";
  let h1 = 2166136261;
  let h2 = 5381;
  for (let i = 0; i < safeId.length; i++) {
    const ch = safeId.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 16777619);
    h2 = (h2 * 33) ^ ch;
  }
  const suffix = `${((h1 >>> 0) % 1296).toString(36).padStart(2, "0")}${((h2 >>> 0) % 46656)
    .toString(36)
    .padStart(3, "0")}`.slice(0, 5);
  const rawBase = (displayName || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 8);
  const prefix = rawBase.length >= 2 ? rawBase : "u";
  return `@${prefix}_${suffix}`;
}

/**
 * Computes and caches the user's unique @handle (same formula as ProfilePage).
 */
export function buildUniqueUsername(
  userId?: string | null,
  displayName?: string | null,
): string {
  const safeId = (userId || "").trim();
  if (!safeId || safeId === "guest") return "@guest_nearfa";
  const storageKey = `${HANDLE_STORAGE_PREFIX}${safeId}`;
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved && /^@[a-z0-9_.-]+$/i.test(saved)) return saved;
  } catch {
    // ignore storage errors
  }
  const handle = computeDeterministicHandle(safeId, displayName);
  try {
    localStorage.setItem(storageKey, handle);
  } catch {
    // ignore storage errors
  }
  return handle;
}

export function normalizeHandleInput(value?: string | null): string {
  const clean = (value || "").trim().toLowerCase();
  if (!clean) return "";
  return clean.startsWith("@") ? clean : `@${clean}`;
}

export function getSavedHandleForUser(userId?: string | null): string | null {
  const safeId = (userId || "").trim();
  if (!safeId || safeId === "guest" || typeof window === "undefined") return null;
  try {
    const saved = localStorage.getItem(`${HANDLE_STORAGE_PREFIX}${safeId}`);
    if (saved && /^@[a-z0-9_.-]+$/i.test(saved)) return saved.toLowerCase();
  } catch {
    // ignore storage errors
  }
  return null;
}

export function getHandleSuffix(userId?: string | null): string {
  const safeId = (userId || "").trim();
  if (!safeId || safeId === "guest") return "";
  const h = computeDeterministicHandle(safeId, "u");
  const idx = h.indexOf("_");
  return idx >= 0 ? h.slice(idx + 1).toLowerCase() : "";
}

/**
 * Checks if a user matches a search query by displayName, userId, handle,
 * email, or deterministic handle suffix (e.g. `@fatimaqa_8fs1v`, `fatimaqa`, `8fs1v`).
 */
export function matchesHandleQuery(
  query: string,
  userId?: string | null,
  displayName?: string | null,
  email?: string | null,
): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const qNoAt = q.startsWith("@") ? q.slice(1) : q;
  const computed = computeDeterministicHandle(userId, displayName).toLowerCase();
  const suffix = getHandleSuffix(userId);
  const hay = [
    (displayName || "").toLowerCase(),
    (userId || "").toLowerCase(),
    (email || "").toLowerCase(),
    computed,
    computed.slice(1),
    suffix,
  ].join(" ");
  return hay.includes(q) || (qNoAt.length >= 2 && hay.includes(qNoAt));
}

function readStoredProfileName(): string {
  if (typeof window === "undefined") return "";
  try {
    const raw = localStorage.getItem("nearfa-profile") || localStorage.getItem("lugha-profile");
    if (!raw) return "";
    const parsed = JSON.parse(raw) as { name?: unknown };
    return typeof parsed?.name === "string" ? parsed.name : "";
  } catch {
    return "";
  }
}

/**
 * Strictly non-admin check: returns true ONLY when the signed-in user matches
 * one of `SPECIAL_ALL_UNLOCKED_HANDLES` (e.g., `@fatimaqa_8fs1v`).
 * Never grants developer or admin privileges.
 */
export function hasSpecialFullLearningAccess(
  user?: { id?: string | null; name?: string | null; email?: string | null } | null,
  profileName?: string | null,
): boolean {
  const uid = (user?.id || "").trim();
  if (!uid || uid === "guest") return false;

  const candidates = new Set<string>();
  const saved = getSavedHandleForUser(uid);
  if (saved) candidates.add(saved);

  const effectiveNames = [profileName, user?.name, readStoredProfileName()].filter(
    (x): x is string => typeof x === "string" && x.trim().length > 0,
  );
  for (const name of effectiveNames) {
    candidates.add(computeDeterministicHandle(uid, name).toLowerCase());
  }

  for (const handle of candidates) {
    if (SPECIAL_ALL_UNLOCKED_HANDLES.has(handle)) {
      return true;
    }
  }
  return false;
}

export function useSpecialFullLearningAccess(
  user?: { id?: string | null; name?: string | null; email?: string | null } | null,
  profileName?: string | null,
): boolean {
  const [allowed, setAllowed] = useState<boolean>(() =>
    hasSpecialFullLearningAccess(user, profileName),
  );

  useEffect(() => {
    const sync = () => setAllowed(hasSpecialFullLearningAccess(user, profileName));
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener("lugha-sync", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("lugha-sync", sync);
    };
  }, [user?.id, user?.name, profileName]);

  return allowed;
}
