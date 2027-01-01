import { useEffect, useState } from "react";
import {
  collection,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  writeBatch,
} from "firebase/firestore";
import { getOrCreateQuickUid, type AuthUser, type UserProfile } from "./auth";
import {
  auth,
  db,
  handleFirestoreError,
  hasFirebaseCloudAccess,
  isFirestoreBlocked,
  isFirestoreOfflineOrUnavailable,
  OperationType,
  recordFirestoreError,
} from "./firebase";
import { clearQuickSessionCache, getVerifiedCallerAuthHeaders } from "./callerAuth";
import {
  getPublicAppConfigBundle,
  invalidateServerPublicBundleCache,
} from "./publicBundleClient";

// Synchronized verbatim with firebase-blueprint.json & firestore.rules
export const COMMUNITY_STORY_LIMITS = {
  STORY_ID_RE: /^[a-zA-Z0-9_-]{10,80}$/,
  QUICK_ID_RE: /^u_[a-zA-Z0-9_-]{8,78}$/,
  LANG_RE: /^[a-z]{2,4}(-[a-z]{2,4})?$/,
  PRESET_RE: /^[a-z0-9-]{1,24}$/,
  AUTHOR_NAME_MAX: 40,
  AUTHOR_AVATAR_MAX: 16000,
  TITLE_MIN: 2,
  TITLE_MAX: 120,
  ARABIC_TITLE_MAX: 120,
  SYNOPSIS_MAX: 400,
  GENRE_MAX: 40,
  COVER_IMAGE_MAX: 220000,
  COVER_GLYPH_MAX: 8,
  CHAPTER_TITLE_MAX: 120,
  CHAPTER_CONTENT_MAX: 45000,
  MAX_CHAPTERS: 40,
  MIN_LEVEL: 0,
  MAX_LEVEL: 5,
} as const;

export type CommunityStoryStorage = "firestore" | "firestore_quick" | "server";

export interface CoverPalettePreset {
  id: string;
  label: string;
  bg: string;
  accent: string;
  border: string;
}

export const COMMUNITY_COVER_PALETTES: CoverPalettePreset[] = [
  {
    id: "emerald",
    label: "أخضر زمردي",
    bg: "linear-gradient(180deg, #36564B 0%, #1B2C26 100%)",
    accent: "#6EE7B7",
    border: "rgba(255, 255, 255, 0.14)",
  },
  {
    id: "sage",
    label: "رمادي زيتي",
    bg: "linear-gradient(180deg, #4B5B56 0%, #262F2C 100%)",
    accent: "#CBD5E1",
    border: "rgba(255, 255, 255, 0.14)",
  },
  {
    id: "plum",
    label: "أرجواني داكن",
    bg: "linear-gradient(180deg, #6B4256 0%, #341F29 100%)",
    accent: "#F9A8D4",
    border: "rgba(255, 255, 255, 0.14)",
  },
  {
    id: "ochre",
    label: "ذهبي عتيق",
    bg: "linear-gradient(180deg, #625A3F 0%, #302C1F 100%)",
    accent: "#FDE68A",
    border: "rgba(255, 255, 255, 0.14)",
  },
  {
    id: "navy",
    label: "أزرق ملكي",
    bg: "linear-gradient(180deg, #334960 0%, #1B2633 100%)",
    accent: "#93C5FD",
    border: "rgba(255, 255, 255, 0.14)",
  },
  {
    id: "clay",
    label: "بني جلدي",
    bg: "linear-gradient(180deg, #634B39 0%, #31251C 100%)",
    accent: "#FDBA74",
    border: "rgba(255, 255, 255, 0.14)",
  },
  {
    id: "burgundy",
    label: "عنابي كلاسيكي",
    bg: "linear-gradient(180deg, #742E3B 0%, #37131B 100%)",
    accent: "#FCA5A5",
    border: "rgba(255, 255, 255, 0.14)",
  },
  {
    id: "midnight",
    label: "ليلي ساجي",
    bg: "linear-gradient(180deg, #312E5B 0%, #17162E 100%)",
    accent: "#C4B5FD",
    border: "rgba(255, 255, 255, 0.14)",
  },
  {
    id: "sand",
    label: "برونزي دافئ",
    bg: "linear-gradient(180deg, #7C5234 0%, #3F2717 100%)",
    accent: "#FCD34D",
    border: "rgba(255, 255, 255, 0.14)",
  },
];

export const COMMUNITY_GENRES = [
  "رواية",
  "قصة قصيرة",
  "مغامرة",
  "غموض وتشويق",
  "خيال علمي",
  "رومانسية",
  "تاريخية",
  "تطوير ذات",
  "شعر وخواطر",
] as const;

export function getCoverPalette(id?: string): CoverPalettePreset {
  return COMMUNITY_COVER_PALETTES.find((p) => p.id === id) ?? COMMUNITY_COVER_PALETTES[0];
}

export interface CommunityStoryChapter {
  chapterId: string;
  order: number;
  title: string;
  content: string;
  wordCount: number;
  createdAt?: number;
  updatedAt?: number;
}

export interface CommunityStorySummary {
  storyId: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  title: string;
  arabicTitle?: string;
  synopsis?: string;
  lang: string;
  level: number;
  genre?: string;
  coverType: "preset" | "image";
  coverPreset: string;
  coverImage?: string;
  coverShowTitle: boolean;
  coverGlyph?: string;
  chaptersCount: number;
  wordCount: number;
  likesCount: number;
  isPublished: boolean;
  createdAt: number;
  updatedAt: number;
  storage: CommunityStoryStorage;
}

export interface CommunityStoryDetail extends CommunityStorySummary {
  chapters: CommunityStoryChapter[];
  likedByViewer: boolean;
}

export interface SaveCommunityStoryInput {
  storyId?: string;
  title: string;
  arabicTitle?: string;
  synopsis?: string;
  lang: string;
  level: number;
  genre?: string;
  coverType: "preset" | "image";
  coverPreset: string;
  coverImage?: string;
  coverShowTitle: boolean;
  coverGlyph?: string;
  isPublished: boolean;
  chapters: Array<{ title: string; content: string }>;
}

const OWNER_KEY_STORAGE = "nearfa-community-owner-key-v1";
export const STORY_DRAFT_STORAGE_KEY = "nearfa-community-story-draft-v1";

function getOrCreateOwnerKey(): string {
  try {
    const existing = localStorage.getItem(OWNER_KEY_STORAGE);
    if (existing && existing.length >= 16) return existing;
    const rand =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? `${crypto.randomUUID().replace(/-/g, "")}${Math.random().toString(36).slice(2, 10)}`
        : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2)}_${Math.random().toString(36).slice(2)}`;
    localStorage.setItem(OWNER_KEY_STORAGE, rand);
    return rand;
  } catch {
    return `fallback_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function generateStoryId(): string {
  const rand =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 14)
      : Math.random().toString(36).slice(2, 12);
  return `st_${Date.now().toString(36)}_${rand}`;
}

export function countStoryWords(text: string): number {
  const clean = text.trim();
  if (!clean) return 0;
  return clean.split(/\s+/).filter(Boolean).length;
}

export const PRIMARY_ADMIN_EMAIL = "ak44801991@gmail.com";
export const SECONDARY_ADMIN_EMAIL = "ab4141ai@gmail.com";
export const PRIMARY_ADMIN_EMAILS = new Set<string>([
  PRIMARY_ADMIN_EMAIL,
  SECONDARY_ADMIN_EMAIL,
]);
export const STORY_REPORTS_MODERATOR_EMAIL = "roorozozo966@gmail.com";

export function isPrimaryAdminEmail(email?: string | null): boolean {
  const norm = (email || "").trim().toLowerCase();
  return Boolean(norm && PRIMARY_ADMIN_EMAILS.has(norm));
}

export function isVerifiedFirestoreSession(user: AuthUser | null): boolean {
  const fb = auth.currentUser;
  return Boolean(user && fb && fb.uid === user.id && hasFirebaseCloudAccess(fb));
}

export const DEV_USER_PREVIEW_EVENT = "nearfa-dev-user-preview-change";
const DEV_USER_PREVIEW_KEY = "nearfa-dev-user-preview-v1";

export function isPrimaryRealDeveloper(user: AuthUser | null): boolean {
  const fb = auth.currentUser;
  return Boolean(
    user &&
      fb &&
      fb.uid === user.id &&
      fb.emailVerified === true &&
      isPrimaryAdminEmail(fb.email),
  );
}

export function isDevUserPreviewEnabled(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(DEV_USER_PREVIEW_KEY) === "1";
  } catch {
    return false;
  }
}

export function setDevUserPreviewEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    if (enabled) {
      localStorage.setItem(DEV_USER_PREVIEW_KEY, "1");
    } else {
      localStorage.removeItem(DEV_USER_PREVIEW_KEY);
    }
  } catch {
    // ignore storage errors
  }
  window.dispatchEvent(new Event(DEV_USER_PREVIEW_EVENT));
}

export function toggleDevUserPreview(): boolean {
  const next = !isDevUserPreviewEnabled();
  setDevUserPreviewEnabled(next);
  return next;
}

export function isDeveloperAdmin(user: AuthUser | null): boolean {
  return isPrimaryRealDeveloper(user) && !isDevUserPreviewEnabled();
}

export function useDevUserPreview(user: AuthUser | null): {
  isRealDev: boolean;
  previewingAsUser: boolean;
  isDev: boolean;
  togglePreview: () => boolean;
  setPreview: (enabled: boolean) => void;
} {
  const [previewingAsUser, setPreviewingAsUser] = useState<boolean>(() =>
    isDevUserPreviewEnabled(),
  );

  useEffect(() => {
    const sync = () => {
      setPreviewingAsUser(isDevUserPreviewEnabled());
    };
    window.addEventListener(DEV_USER_PREVIEW_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(DEV_USER_PREVIEW_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const isRealDev = isPrimaryRealDeveloper(user);
  return {
    isRealDev,
    previewingAsUser: isRealDev && previewingAsUser,
    isDev: isRealDev && !previewingAsUser,
    togglePreview: toggleDevUserPreview,
    setPreview: setDevUserPreviewEnabled,
  };
}

/**
 * Strictly isolated role for story/novel reports moderation only (roorozozo966@gmail.com).
 * Never grants access to support messages, user inspector, subscriptions, or developer tools.
 */
export function isReportsOnlyModerator(user: AuthUser | null): boolean {
  const fb = auth.currentUser;
  if (!user || !fb || fb.uid !== user.id || fb.emailVerified !== true) return false;
  const email = fb.email?.trim().toLowerCase() || "";
  return email === STORY_REPORTS_MODERATOR_EMAIL;
}

export function isStoryReportsModerator(user: AuthUser | null): boolean {
  return isDeveloperAdmin(user) || isReportsOnlyModerator(user);
}

export const NIR_PASS_VISIBILITY_EVENT = "nearfa-nir-visibility-change";
const NIR_PASS_PUBLIC_CACHE_KEY = "nearfa-nir-pass-public-s1-v2";
const NIR_PASS_PUBLIC_SYNC_AT_KEY = "nearfa-nir-pass-pub-sync-at-v1";
const NIR_PASS_PUBLIC_TTL_MS = 12 * 60 * 60_000;
const NIR_PASS_S1_LAUNCH_MS = Date.UTC(2026, 11, 26, 0, 0, 0);
const EXTRA_MOD_ADMIN_CACHE_KEY = "nearfa-extra-mod-admin-check-v1";
const EXTRA_MOD_ADMIN_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

let nirPassPublicMemoryCache: boolean | null = null;
let lastNirPassSyncMs = 0;
let inFlightNirPassSync: Promise<boolean> | null = null;
let checkedExtraAdminUid = "";
let checkedExtraAdminResult = false;

function readPersistedNirPassSyncAt(): number {
  if (lastNirPassSyncMs > 0) return lastNirPassSyncMs;
  if (typeof window === "undefined") return 0;
  try {
    const raw = Number(localStorage.getItem(NIR_PASS_PUBLIC_SYNC_AT_KEY) || "0");
    if (raw > 0) lastNirPassSyncMs = raw;
  } catch {
    // ignore storage errors
  }
  return lastNirPassSyncMs;
}

function writePersistedNirPassSyncAt(ts = Date.now()): void {
  lastNirPassSyncMs = ts;
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(NIR_PASS_PUBLIC_SYNC_AT_KEY, String(ts));
  } catch {
    // ignore storage errors
  }
}

export function isNirPassPublishedForAllCached(): boolean {
  if (nirPassPublicMemoryCache !== null) return nirPassPublicMemoryCache;
  if (typeof window === "undefined") return true;
  try {
    const raw = localStorage.getItem(NIR_PASS_PUBLIC_CACHE_KEY);
    const val = raw === null ? true : raw === "1";
    nirPassPublicMemoryCache = val;
    return val;
  } catch {
    return true;
  }
}

function writeNirPassPublicCache(published: boolean): void {
  const prev = nirPassPublicMemoryCache;
  nirPassPublicMemoryCache = published;
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(NIR_PASS_PUBLIC_CACHE_KEY, published ? "1" : "0");
    } catch {
      // ignore storage errors
    }
    if (prev !== published) {
      window.dispatchEvent(new Event(NIR_PASS_VISIBILITY_EVENT));
    }
  }
}

export async function syncNirPassPublicVisibility(force = false): Promise<boolean> {
  const now = Date.now();
  const prevSyncAt = readPersistedNirPassSyncAt();
  if (!force && prevSyncAt > 0 && now - prevSyncAt < NIR_PASS_PUBLIC_TTL_MS) {
    return isNirPassPublishedForAllCached();
  }
  if (!force && inFlightNirPassSync) return inFlightNirPassSync;

  inFlightNirPassSync = (async () => {
    try {
      const bundle = await getPublicAppConfigBundle(force);
      if (bundle?.ok) {
        const data = bundle.nirPass as { publishedForAll?: unknown; updatedAtMs?: unknown } | null;
        if (data) {
          const updatedAtMs = typeof data?.updatedAtMs === "number" ? data.updatedAtMs : 0;
          const explicitUnpublishPostLaunch =
            data?.publishedForAll === false && updatedAtMs >= NIR_PASS_S1_LAUNCH_MS;
          const next = !explicitUnpublishPostLaunch;
          writePersistedNirPassSyncAt(Date.now());
          writeNirPassPublicCache(next);
          return next;
        }
        writePersistedNirPassSyncAt(Date.now());
        writeNirPassPublicCache(true);
        return true;
      }

      const snap = await getDoc(doc(db, "app_config", "nir_pass"));
      if (snap.exists()) {
        const data = snap.data() as { publishedForAll?: unknown; updatedAtMs?: unknown };
        const updatedAtMs = typeof data?.updatedAtMs === "number" ? data.updatedAtMs : 0;
        const explicitUnpublishPostLaunch =
          data?.publishedForAll === false && updatedAtMs >= NIR_PASS_S1_LAUNCH_MS;
        const next = !explicitUnpublishPostLaunch;
        writePersistedNirPassSyncAt(Date.now());
        writeNirPassPublicCache(next);
        return next;
      }
      writePersistedNirPassSyncAt(Date.now());
      writeNirPassPublicCache(true);
      return true;
    } catch {
      // keep cached value when offline or rules not yet updated
    }
    return isNirPassPublishedForAllCached();
  })().finally(() => {
    inFlightNirPassSync = null;
  });

  return inFlightNirPassSync;
}

export async function setNirPassPublishedForAllAdmin(
  user: AuthUser | null,
  published: boolean,
): Promise<boolean> {
  const fb = auth.currentUser;
  if (!isPrimaryRealDeveloper(user) || !fb) {
    throw new Error("هذه الصلاحية مخصّصة لحساب المطوّر فقط.");
  }
  const next = Boolean(published);
  try {
    await setDoc(
      doc(db, "app_config", "nir_pass"),
      {
        publishedForAll: next,
        updatedAtMs: Date.now(),
        updatedAt: serverTimestamp(),
        updatedBy: fb.uid,
      },
      { merge: true },
    );
    writePersistedNirPassSyncAt(Date.now());
    writeNirPassPublicCache(next);
    void invalidateServerPublicBundleCache();
    return next;
  } catch (err) {
    const code = (err as { code?: string })?.code || "";
    if (code === "permission-denied") {
      throw new Error("قواعد Firestore الحالية تمنع التعديل. حدّث قواعد الأمان في Firebase Console.");
    }
    throw new Error("تعذّر تحديث حالة نشر النير باس.");
  }
}

async function resolveExtraModeratorAdmin(user: AuthUser | null): Promise<boolean> {
  const fb = auth.currentUser;
  if (!user || !fb || fb.uid !== user.id || !fb.emailVerified) return false;
  if (checkedExtraAdminUid === fb.uid) return checkedExtraAdminResult;
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(EXTRA_MOD_ADMIN_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { uid?: string; isAdmin?: boolean; at?: number };
        if (
          parsed.uid === fb.uid &&
          typeof parsed.isAdmin === "boolean" &&
          typeof parsed.at === "number" &&
          Date.now() - parsed.at < EXTRA_MOD_ADMIN_CACHE_TTL_MS
        ) {
          checkedExtraAdminUid = fb.uid;
          checkedExtraAdminResult = parsed.isAdmin;
          return parsed.isAdmin;
        }
      }
    } catch {
      // ignore storage errors
    }
  }
  if (!db || isFirestoreBlocked("admins")) return false;
  try {
    const snap = await getDoc(doc(db, "admins", fb.uid));
    checkedExtraAdminUid = fb.uid;
    checkedExtraAdminResult = snap.exists();
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(
          EXTRA_MOD_ADMIN_CACHE_KEY,
          JSON.stringify({ uid: fb.uid, isAdmin: checkedExtraAdminResult, at: Date.now() }),
        );
      } catch {
        // ignore storage errors
      }
    }
    return checkedExtraAdminResult;
  } catch (err) {
    recordFirestoreError(err, "admins");
    checkedExtraAdminUid = fb.uid;
    checkedExtraAdminResult = false;
    return false;
  }
}

/**
 * Nir Pass Season 1 is launched globally for all users until 2/1 unless explicitly paused by the developer.
 */
export function isNirPassVisible(
  user: AuthUser | null,
  extraModeratorOverride = false,
): boolean {
  if (isDeveloperAdmin(user) || isReportsOnlyModerator(user)) return true;
  if (extraModeratorOverride) return true;
  if (user && checkedExtraAdminUid === user.id && checkedExtraAdminResult) return true;
  return isNirPassPublishedForAllCached();
}

export function useNirPassVisibility(user: AuthUser | null): {
  visible: boolean;
  publishedForAll: boolean;
} {
  const { isDev } = useDevUserPreview(user);
  const [publishedForAll, setPublishedForAll] = useState<boolean>(() =>
    isNirPassPublishedForAllCached(),
  );
  const [extraMod, setExtraMod] = useState<boolean>(() =>
    Boolean(user && checkedExtraAdminUid === user.id && checkedExtraAdminResult),
  );

  useEffect(() => {
    void syncNirPassPublicVisibility();
    const onSync = () => {
      setPublishedForAll(isNirPassPublishedForAllCached());
    };
    window.addEventListener(NIR_PASS_VISIBILITY_EVENT, onSync);
    window.addEventListener("storage", onSync);
    return () => {
      window.removeEventListener(NIR_PASS_VISIBILITY_EVENT, onSync);
      window.removeEventListener("storage", onSync);
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (!user || isDev || isReportsOnlyModerator(user)) {
      setExtraMod(false);
      return;
    }
    void resolveExtraModeratorAdmin(user).then((res) => {
      if (active) setExtraMod(res);
    });
    return () => {
      active = false;
    };
  }, [user?.id, isDev]);

  return {
    visible: isDev || isNirPassVisible(user, extraMod) || publishedForAll,
    publishedForAll,
  };
}

export function isDevEnvironment(): boolean {
  if (import.meta.env.DEV) return true;
  if (typeof window !== "undefined") {
    const host = window.location.hostname.toLowerCase();
    if (host === "localhost" || host === "127.0.0.1" || host.startsWith("ais-dev-")) {
      return true;
    }
  }
  return false;
}

export function resolveQuickAuthorId(user: AuthUser | null): string {
  if (user && COMMUNITY_STORY_LIMITS.QUICK_ID_RE.test(user.id)) {
    return user.id;
  }
  return getOrCreateQuickUid();
}

function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise<T>((resolve) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(fallback);
      }
    }, ms);
    promise
      .then((val) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(val);
        }
      })
      .catch(() => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(fallback);
        }
      });
  });
}

export interface LocalStoryDraft {
  title: string;
  arabicTitle: string;
  synopsis: string;
  lang: string;
  level: number;
  genre: string;
  coverType: "preset" | "image";
  coverPreset: string;
  coverImage?: string;
  coverShowTitle: boolean;
  coverGlyph: string;
  isPublished: boolean;
  chapters: Array<{ title: string; content: string }>;
  savedAt: number;
}

export function hasMeaningfulLocalDraft(draft: Partial<LocalStoryDraft> | null): boolean {
  if (!draft) return false;
  if (draft.title && draft.title.trim().length > 0) return true;
  if (draft.arabicTitle && draft.arabicTitle.trim().length > 0) return true;
  if (draft.synopsis && draft.synopsis.trim().length > 0) return true;
  if (draft.coverImage) return true;
  if (Array.isArray(draft.chapters) && draft.chapters.some((c) => c.content?.trim().length > 0)) {
    return true;
  }
  return false;
}

export function loadLocalStoryDraft(): LocalStoryDraft | null {
  try {
    const raw = localStorage.getItem(STORY_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LocalStoryDraft>;
    if (!hasMeaningfulLocalDraft(parsed)) return null;
    return {
      title: parsed.title || "",
      arabicTitle: parsed.arabicTitle || "",
      synopsis: parsed.synopsis || "",
      lang: parsed.lang || "en",
      level: typeof parsed.level === "number" ? parsed.level : 1,
      genre: parsed.genre || COMMUNITY_GENRES[0],
      coverType: parsed.coverType === "image" ? "image" : "preset",
      coverPreset: parsed.coverPreset || "emerald",
      coverImage: parsed.coverImage,
      coverShowTitle: typeof parsed.coverShowTitle === "boolean" ? parsed.coverShowTitle : true,
      coverGlyph: parsed.coverGlyph || "",
      isPublished: typeof parsed.isPublished === "boolean" ? parsed.isPublished : true,
      chapters:
        Array.isArray(parsed.chapters) && parsed.chapters.length > 0
          ? parsed.chapters.slice(0, COMMUNITY_STORY_LIMITS.MAX_CHAPTERS)
          : [{ title: "الفصل ١", content: "" }],
      savedAt: typeof parsed.savedAt === "number" ? parsed.savedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

export function saveLocalStoryDraft(draft: LocalStoryDraft): void {
  try {
    localStorage.setItem(STORY_DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // ignore storage quota errors
  }
}

export function clearLocalStoryDraft(): void {
  try {
    localStorage.removeItem(STORY_DRAFT_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export async function checkAuthorBanStatus(
  user: AuthUser | null,
): Promise<{ banned: boolean; reason?: string }> {
  if (!user || user.id === "guest") return { banned: false };

  const candidateIds = new Set<string>([user.id]);
  if (!isVerifiedFirestoreSession(user)) {
    candidateIds.add(resolveQuickAuthorId(user));
  }

  for (const id of candidateIds) {
    try {
      const headers = await getVerifiedCallerAuthHeaders(user, id);
      const res = await fetch(
        `/api/community-stories/ban-status?authorId=${encodeURIComponent(id)}`,
        { headers, cache: "no-store", signal: AbortSignal.timeout(2500) },
      );
      if (res.ok) {
        const payload = (await res.json()) as { banned?: boolean; reason?: string };
        if (payload.banned) {
          return {
            banned: true,
            reason: payload.reason || "مخالفة معايير المحتوى والأدب العام.",
          };
        }
      }
    } catch {
      // ignore transient network check errors
    }

    if (
      db &&
      isVerifiedFirestoreSession(user) &&
      id === auth.currentUser?.uid &&
      !isFirestoreBlocked("banned_authors")
    ) {
      const banCacheKey = `nearfa-ban-ok:${id}`;
      let recentlyCheckedClear = false;
      try {
        const lastOk = Number(sessionStorage.getItem(banCacheKey) || "0");
        recentlyCheckedClear = lastOk > 0 && Date.now() - lastOk < 10 * 60_000;
      } catch {
        // ignore storage errors
      }
      if (!recentlyCheckedClear) {
        const fsBan = await withTimeout(
          getDoc(doc(db, "banned_authors", id))
            .then((snap) => {
              if (!snap.exists()) {
                try {
                  sessionStorage.setItem(banCacheKey, String(Date.now()));
                } catch {
                  // ignore storage errors
                }
                return null;
              }
              const data = snap.data() as Record<string, unknown>;
              return {
                banned: true,
                reason:
                  typeof data.reason === "string" && data.reason.trim()
                    ? data.reason.trim()
                    : "مخالفة معايير المحتوى والأدب العام.",
              };
            })
            .catch((err) => {
              recordFirestoreError(err, "banned_authors");
              return null;
            }),
          1200,
          null,
        );
        if (fsBan?.banned) return fsBan;
      }
    }
  }

  return { banned: false };
}

export async function moderateCommunityStoryBeforeSave(params: {
  user?: AuthUser;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  title: string;
  arabicTitle?: string;
  synopsis?: string;
  genre?: string;
  coverType: "preset" | "image";
  coverImage?: string;
  coverGlyph?: string;
  isPublished: boolean;
  chapters: Array<{ title: string; content: string }>;
}): Promise<{ proofToken: string; deferredAiCheck: boolean }> {
  const { user, ...bodyPayload } = params;
  const authHeaders = await getVerifiedCallerAuthHeaders(user, params.authorId);

  let res: Response;
  try {
    res = await fetch("/api/community-stories/moderate", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders },
      body: JSON.stringify(bodyPayload),
      signal: AbortSignal.timeout(14_000),
    });
  } catch {
    // Network timeout or backend unavailable: defer to server save / Firestore fallback
    return { proofToken: "", deferredAiCheck: true };
  }

  const contentType = res.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    // Static host (e.g. GitHub Pages) returns HTML for /api/* — never report as policy violation
    return { proofToken: "", deferredAiCheck: true };
  }

  const payload = (await res.json().catch(() => ({}))) as {
    approved?: boolean;
    category?: string;
    reasonAr?: string;
    error?: string;
    proofToken?: string;
    deferredAiCheck?: boolean;
  };

  // Explicit moderation rejection (422 or explicit violation category from backend)
  if (
    res.status === 422 ||
    (payload.approved === false &&
      (payload.category === "explicit_sexual" ||
        payload.category === "sexual_innuendo" ||
        payload.category === "profanity" ||
        payload.category === "nsfw_image"))
  ) {
    throw new Error(
      payload.reasonAr ||
        payload.error ||
        "تم رفض القصة لأنها تحتوي على عبارات أو صورة غير مناسبة لمعايير التطبيق.",
    );
  }

  // Real auth or ban errors (401/403)
  if (res.status === 401 || res.status === 403) {
    throw new Error(
      payload.reasonAr ||
        payload.error ||
        "يرجى تسجيل الدخول مجدداً قبل نشر القصة.",
    );
  }

  // Transient server error (5xx/404/rate-limit): never show a false policy violation
  if (!res.ok || !payload.proofToken) {
    return { proofToken: "", deferredAiCheck: true };
  }

  return {
    proofToken: payload.proofToken,
    deferredAiCheck: Boolean(payload.deferredAiCheck),
  };
}

export function isCommunityStoryAuthor(
  story: Pick<CommunityStorySummary, "authorId" | "storage">,
  user: AuthUser | null,
): boolean {
  if (!user || user.id === "guest") return false;
  if (story.authorId === user.id) return true;
  if (story.storage === "firestore_quick" || story.storage === "server") {
    return story.authorId === resolveQuickAuthorId(user);
  }
  return false;
}

function toEpochMs(val: unknown): number {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (val instanceof Timestamp) return val.toMillis();
  if (
    val &&
    typeof val === "object" &&
    "toMillis" in val &&
    typeof (val as { toMillis: unknown }).toMillis === "function"
  ) {
    return (val as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

function mapFirestoreSummary(
  docId: string,
  data: Record<string, unknown>,
  storage: "firestore" | "firestore_quick",
): CommunityStorySummary {
  return {
    storyId: String(data.storyId ?? docId),
    authorId: String(data.authorId ?? ""),
    authorName: String(data.authorName ?? "كاتب"),
    ...(typeof data.authorAvatar === "string" && data.authorAvatar
      ? { authorAvatar: data.authorAvatar }
      : {}),
    title: String(data.title ?? ""),
    ...(typeof data.arabicTitle === "string" && data.arabicTitle
      ? { arabicTitle: data.arabicTitle }
      : {}),
    ...(typeof data.synopsis === "string" && data.synopsis ? { synopsis: data.synopsis } : {}),
    lang: String(data.lang ?? "en"),
    level: Math.min(5, Math.max(0, Number(data.level ?? 0) || 0)),
    ...(typeof data.genre === "string" && data.genre ? { genre: data.genre } : {}),
    coverType: data.coverType === "image" ? "image" : "preset",
    coverPreset: String(data.coverPreset ?? "emerald"),
    ...(typeof data.coverImage === "string" && data.coverImage
      ? { coverImage: data.coverImage }
      : {}),
    coverShowTitle: data.coverShowTitle !== false,
    ...(typeof data.coverGlyph === "string" && data.coverGlyph
      ? { coverGlyph: data.coverGlyph }
      : {}),
    chaptersCount: Math.max(1, Number(data.chaptersCount ?? 1) || 1),
    wordCount: Math.max(1, Number(data.wordCount ?? 1) || 1),
    likesCount: Math.max(0, Number(data.likesCount ?? 0) || 0),
    isPublished: data.isPublished !== false,
    createdAt: toEpochMs(data.createdAt),
    updatedAt: toEpochMs(data.updatedAt),
    storage,
  };
}

/**
 * Compresses & center-crops any user photo into a crisp 3:4 book cover JPEG data URL
 * strictly under 185 KB so it fits cleanly inside Firestore (<= 220 KB schema limit).
 */
export async function compressCoverImageToDataUrl(file: File): Promise<string> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("تعذّر قراءة ملف الصورة."));
    reader.readAsDataURL(file);
  });

  return new Promise<string>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      try {
        const iw = img.naturalWidth || 600;
        const ih = img.naturalHeight || 800;
        const targetRatio = 3 / 4;
        const currentRatio = iw / ih;

        let sx = 0;
        let sy = 0;
        let sw = iw;
        let sh = ih;
        if (currentRatio > targetRatio) {
          sw = ih * targetRatio;
          sx = (iw - sw) / 2;
        } else if (currentRatio < targetRatio) {
          sh = iw / targetRatio;
          sy = (ih - sh) / 2;
        }

        const attempts: Array<{ w: number; h: number; q: number }> = [
          { w: 540, h: 720, q: 0.82 },
          { w: 480, h: 640, q: 0.72 },
          { w: 420, h: 560, q: 0.62 },
          { w: 360, h: 480, q: 0.55 },
        ];

        for (const attempt of attempts) {
          const canvas = document.createElement("canvas");
          canvas.width = attempt.w;
          canvas.height = attempt.h;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            reject(new Error("تعذر معالجة الصورة."));
            return;
          }
          ctx.fillStyle = "#182026";
          ctx.fillRect(0, 0, attempt.w, attempt.h);
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, attempt.w, attempt.h);
          const dataUrl = canvas.toDataURL("image/jpeg", attempt.q);
          if (dataUrl.length <= 195_000) {
            resolve(dataUrl);
            return;
          }
        }
        reject(new Error("حجم الصورة كبير جداً بعد الضغط، اختر صورة أصغر."));
      } catch {
        reject(new Error("تعذر ضغط صورة الغلاف المختارة."));
      }
    };
    img.onerror = () => reject(new Error("تعذّر قراءة الصورة. اختر JPG أو PNG أو WebP."));
    img.src = rawUrl;
  });
}

const COMMUNITY_STORIES_CACHE_PREFIX = "nearfa-community-stories-list-v1:";
const COMMUNITY_STORIES_CACHE_TTL_MS = 30 * 60_000;
const communityStoriesMemCache = new Map<string, { at: number; items: CommunityStorySummary[] }>();

async function invalidateCommunityStoriesServerCacheClient(viewerId?: string): Promise<void> {
  try {
    const headers =
      viewerId && viewerId !== "guest"
        ? await getVerifiedCallerAuthHeaders(undefined, viewerId)
        : await getVerifiedCallerAuthHeaders(undefined, auth?.currentUser?.uid);
    if (!headers.Authorization) return;
    await fetch("/api/public/community-stories/invalidate", {
      method: "POST",
      headers,
    });
  } catch {
    // non-fatal
  }
}

export function invalidateCommunityStoriesCache(viewerId?: string): void {
  if (viewerId) {
    const key = viewerId || "guest";
    communityStoriesMemCache.delete(key);
    try {
      localStorage.removeItem(`${COMMUNITY_STORIES_CACHE_PREFIX}${key}`);
    } catch {
      // ignore storage errors
    }
    return;
  }
  communityStoriesMemCache.clear();
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && k.startsWith(COMMUNITY_STORIES_CACHE_PREFIX)) {
        localStorage.removeItem(k);
      }
    }
  } catch {
    // ignore storage errors
  }
}

function readCommunityStoriesCache(cacheKey: string): CommunityStorySummary[] | null {
  const mem = communityStoriesMemCache.get(cacheKey);
  if (mem && Date.now() - mem.at < COMMUNITY_STORIES_CACHE_TTL_MS) {
    return mem.items;
  }
  try {
    const raw = localStorage.getItem(`${COMMUNITY_STORIES_CACHE_PREFIX}${cacheKey}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { at?: unknown; items?: unknown };
    if (
      typeof parsed?.at === "number" &&
      Date.now() - parsed.at < COMMUNITY_STORIES_CACHE_TTL_MS &&
      Array.isArray(parsed.items)
    ) {
      const items = parsed.items as CommunityStorySummary[];
      communityStoriesMemCache.set(cacheKey, { at: parsed.at, items });
      return items;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function writeCommunityStoriesCache(cacheKey: string, items: CommunityStorySummary[]): void {
  const at = Date.now();
  communityStoriesMemCache.set(cacheKey, { at, items });
  try {
    // Persist compact entries without oversized base64 cover images to avoid storage quota issues
    const compact = items.slice(0, 80).map((s) =>
      s.coverImage && s.coverImage.startsWith("data:") && s.coverImage.length > 4096
        ? { ...s, coverImage: undefined }
        : s,
    );
    localStorage.setItem(`${COMMUNITY_STORIES_CACHE_PREFIX}${cacheKey}`, JSON.stringify({ at, items: compact }));
  } catch {
    // ignore storage quota errors
  }
}

export async function listCommunityStories(
  viewerId?: string,
  options?: { forceRefresh?: boolean },
): Promise<CommunityStorySummary[]> {
  const cacheKey = viewerId || "guest";
  if (!options?.forceRefresh) {
    const cached = readCommunityStoriesCache(cacheKey);
    if (cached) return cached;
  }

  const byId = new Map<string, CommunityStorySummary>();

  const loadPublishedFromServerCache = async (): Promise<boolean> => {
    try {
      const res = await withTimeout(
        fetch("/api/public/community-stories", {
          cache: options?.forceRefresh ? "no-store" : "default",
        }),
        7500,
        null,
      );
      if (!res || !res.ok) return false;
      const ct = res.headers.get("content-type") || "";
      if (!ct.includes("application/json")) return false;
      const json = (await res.json()) as {
        ok?: boolean;
        googleDocs?: Array<{ id?: string; data?: Record<string, unknown> }>;
        quickDocs?: Array<{ id?: string; data?: Record<string, unknown> }>;
      };
      if (!json?.ok) return false;
      for (const row of Array.isArray(json.googleDocs) ? json.googleDocs : []) {
        if (!row?.id || !row.data) continue;
        const mapped = mapFirestoreSummary(row.id, row.data, "firestore");
        byId.set(mapped.storyId, mapped);
      }
      for (const row of Array.isArray(json.quickDocs) ? json.quickDocs : []) {
        if (!row?.id || !row.data) continue;
        const mapped = mapFirestoreSummary(row.id, row.data, "firestore_quick");
        if (!byId.has(mapped.storyId)) byId.set(mapped.storyId, mapped);
      }
      return true;
    } catch {
      return false;
    }
  };

  const loadMyDraftsFirestore = async () => {
    if (!(viewerId && auth.currentUser?.uid === viewerId && hasFirebaseCloudAccess(auth.currentUser))) {
      return;
    }
    try {
      const colRef = collection(db, "community_stories");
      const mineSnap = await getDocs(query(colRef, where("authorId", "==", viewerId), limit(30)));
      mineSnap.forEach((docSnap) => {
        const mapped = mapFirestoreSummary(
          docSnap.id,
          docSnap.data() as Record<string, unknown>,
          "firestore",
        );
        byId.set(mapped.storyId, mapped);
      });
    } catch (err) {
      if (!isFirestoreOfflineOrUnavailable(err)) {
        console.warn("[CommunityStories] Firestore mine list warning:", err);
      }
    }
  };

  const loadGoogleFirestoreFallback = async () => {
    try {
      const colRef = collection(db, "community_stories");
      const pubSnap = await getDocs(query(colRef, where("isPublished", "==", true), limit(25)));
      pubSnap.forEach((docSnap) => {
        const mapped = mapFirestoreSummary(
          docSnap.id,
          docSnap.data() as Record<string, unknown>,
          "firestore",
        );
        byId.set(mapped.storyId, mapped);
      });
    } catch (err) {
      if (!isFirestoreOfflineOrUnavailable(err)) {
        console.warn("[CommunityStories] Firestore google list warning:", err);
      }
    }
  };

  const loadQuickFirestoreFallback = async () => {
    try {
      const colRef = collection(db, "community_stories_quick");
      const pubSnap = await getDocs(query(colRef, where("isPublished", "==", true), limit(25)));
      pubSnap.forEach((docSnap) => {
        const mapped = mapFirestoreSummary(
          docSnap.id,
          docSnap.data() as Record<string, unknown>,
          "firestore_quick",
        );
        if (!byId.has(mapped.storyId)) {
          byId.set(mapped.storyId, mapped);
        }
      });
    } catch (err) {
      if (!isFirestoreOfflineOrUnavailable(err)) {
        console.warn("[CommunityStories] Firestore quick list warning:", err);
      }
    }
  };

  const loadServerVault = async () => {
    try {
      const qs = viewerId ? `?authorId=${encodeURIComponent(viewerId)}` : "";
      const headers =
        viewerId && viewerId !== "guest"
          ? await getVerifiedCallerAuthHeaders(undefined, viewerId)
          : {};
      const res = await fetch(`/api/community-stories${qs}`, { headers });
      if (res.ok) {
        const data = (await res.json()) as { stories?: CommunityStorySummary[] };
        if (Array.isArray(data.stories)) {
          for (const s of data.stories) {
            if (!byId.has(s.storyId)) {
              byId.set(s.storyId, { ...s, storage: "server" });
            }
          }
        }
      }
    } catch {
      // ignore transient network errors
    }
  };

  const [usedServerCache] = await Promise.all([
    loadPublishedFromServerCache(),
    loadMyDraftsFirestore(),
    loadServerVault(),
  ]);
  if (!usedServerCache) {
    await Promise.all([
      withTimeout(loadGoogleFirestoreFallback(), 2400, undefined),
      withTimeout(loadQuickFirestoreFallback(), 2400, undefined),
    ]);
  }
  const sorted = Array.from(byId.values()).sort((a, b) => b.updatedAt - a.updatedAt);
  writeCommunityStoriesCache(cacheKey, sorted);
  return sorted;
}

async function fetchFirestoreStoryDetailFromCollection(
  collectionName: "community_stories" | "community_stories_quick",
  storage: "firestore" | "firestore_quick",
  storyId: string,
  viewerId?: string,
): Promise<CommunityStoryDetail | null> {
  const storyRef = doc(db, collectionName, storyId);
  const storySnap = await getDoc(storyRef);
  if (!storySnap.exists()) return null;

  const summary = mapFirestoreSummary(
    storySnap.id,
    storySnap.data() as Record<string, unknown>,
    storage,
  );
  const chaptersRef = collection(db, collectionName, storyId, "chapters");
  const chSnap = await getDocs(query(chaptersRef, orderBy("order", "asc")));
  const chapters: CommunityStoryChapter[] = [];
  chSnap.forEach((chDoc) => {
    const d = chDoc.data() as Record<string, unknown>;
    chapters.push({
      chapterId: String(d.chapterId ?? chDoc.id),
      order: Number(d.order ?? chapters.length) || 0,
      title: String(d.title ?? `الفصل ${chapters.length + 1}`),
      content: String(d.content ?? ""),
      wordCount: Math.max(1, Number(d.wordCount ?? 1) || 1),
      createdAt: toEpochMs(d.createdAt),
      updatedAt: toEpochMs(d.updatedAt),
    });
  });

  let likedByViewer = false;
  if (viewerId && viewerId !== "guest" && storage === "firestore") {
    const canReadLike = Boolean(
      auth.currentUser?.uid === viewerId && hasFirebaseCloudAccess(auth.currentUser),
    );
    if (canReadLike) {
      try {
        const likeSnap = await getDoc(doc(db, collectionName, storyId, "likes", viewerId));
        likedByViewer = likeSnap.exists();
      } catch {
        likedByViewer = false;
      }
    }
  }

  return {
    ...summary,
    chapters,
    likedByViewer,
  };
}

export async function getCommunityStoryDetail(
  storyId: string,
  viewerId?: string,
): Promise<CommunityStoryDetail | null> {
  if (!COMMUNITY_STORY_LIMITS.STORY_ID_RE.test(storyId)) return null;

  // Check fast Express server in parallel with timeout-capped Firestore so reader opens instantly
  const loadFromServer = async (): Promise<CommunityStoryDetail | null> => {
    try {
      const qs = viewerId ? `?viewerId=${encodeURIComponent(viewerId)}` : "";
      const authHeaders =
        viewerId && viewerId !== "guest"
          ? await getVerifiedCallerAuthHeaders(undefined, viewerId)
          : {};
      const res = await fetch(`/api/community-stories/${encodeURIComponent(storyId)}${qs}`, {
        headers: { ...authHeaders, "x-owner-key": getOrCreateOwnerKey() },
        cache: "no-store",
        signal: AbortSignal.timeout(4000),
      });
      if (res.ok) {
        const data = (await res.json()) as { story?: CommunityStoryDetail };
        if (data.story) {
          return { ...data.story, storage: "server" };
        }
      }
    } catch {
      // ignore
    }
    return null;
  };

  const serverDetail = await loadFromServer();
  if (serverDetail) return serverDetail;

  // Fallback to Firestore (Google verified, then Quick collection) with 2.2s cap each
  const googleDetail = await withTimeout(
    fetchFirestoreStoryDetailFromCollection("community_stories", "firestore", storyId, viewerId),
    2200,
    null,
  );
  if (googleDetail) return googleDetail;

  const quickDetail = await withTimeout(
    fetchFirestoreStoryDetailFromCollection(
      "community_stories_quick",
      "firestore_quick",
      storyId,
      viewerId,
    ),
    2200,
    null,
  );
  if (quickDetail) return quickDetail;

  return null;
}

function sanitizeSavePayload(
  input: SaveCommunityStoryInput,
  authorName: string,
  authorAvatar?: string,
) {
  const cleanTitle = input.title.trim().slice(0, COMMUNITY_STORY_LIMITS.TITLE_MAX);
  if (cleanTitle.length < COMMUNITY_STORY_LIMITS.TITLE_MIN) {
    throw new Error("عنوان القصة يجب أن يحتوي على حرفين على الأقل.");
  }
  const cleanLang = (input.lang || "en").trim().toLowerCase();
  if (!COMMUNITY_STORY_LIMITS.LANG_RE.test(cleanLang)) {
    throw new Error("اختر لغة صالحة للقصة.");
  }

  const cleanAuthorName =
    authorName.replace(/@.*/g, "").trim().slice(0, COMMUNITY_STORY_LIMITS.AUTHOR_NAME_MAX) ||
    "متعلّم";

  const cleanAvatar =
    typeof authorAvatar === "string" &&
    authorAvatar.trim().length > 0 &&
    authorAvatar.trim().length <= COMMUNITY_STORY_LIMITS.AUTHOR_AVATAR_MAX
      ? authorAvatar.trim()
      : undefined;

  const cleanArabicTitle =
    input.arabicTitle?.trim().slice(0, COMMUNITY_STORY_LIMITS.ARABIC_TITLE_MAX) || undefined;
  const cleanSynopsis =
    input.synopsis?.trim().slice(0, COMMUNITY_STORY_LIMITS.SYNOPSIS_MAX) || undefined;
  const cleanGenre =
    input.genre?.trim().slice(0, COMMUNITY_STORY_LIMITS.GENRE_MAX) || undefined;

  const coverType: "preset" | "image" = input.coverType === "image" ? "image" : "preset";
  const coverPreset = COMMUNITY_STORY_LIMITS.PRESET_RE.test(input.coverPreset)
    ? input.coverPreset
    : "emerald";
  const coverImage =
    coverType === "image" && input.coverImage?.startsWith("data:image/")
      ? input.coverImage
      : undefined;
  if (coverType === "image" && !coverImage) {
    throw new Error("اختر صورة غلاف من جهازك أو استخدم غلاف التطبيق.");
  }
  if (coverImage && coverImage.length > COMMUNITY_STORY_LIMITS.COVER_IMAGE_MAX) {
    throw new Error("صورة الغلاف كبيرة جداً. اختر صورة أصغر.");
  }

  const coverGlyph =
    coverType === "preset" && input.coverGlyph?.trim()
      ? input.coverGlyph.trim().slice(0, COMMUNITY_STORY_LIMITS.COVER_GLYPH_MAX)
      : undefined;

  if (!Array.isArray(input.chapters) || input.chapters.length === 0) {
    throw new Error("أضف فصلاً واحداً على الأقل للقصة.");
  }
  if (input.chapters.length > COMMUNITY_STORY_LIMITS.MAX_CHAPTERS) {
    throw new Error(`الحد الأقصى للفصول هو ${COMMUNITY_STORY_LIMITS.MAX_CHAPTERS} فصلاً.`);
  }

  const cleanChapters = input.chapters.map((ch, idx) => {
    const chTitle =
      ch.title.trim().slice(0, COMMUNITY_STORY_LIMITS.CHAPTER_TITLE_MAX) || `الفصل ${idx + 1}`;
    const chContent = ch.content.trim().slice(0, COMMUNITY_STORY_LIMITS.CHAPTER_CONTENT_MAX);
    if (!chContent) {
      throw new Error(`محتوى الفصل "${chTitle}" فارغ.`);
    }
    return {
      chapterId: `ch_${idx + 1}`,
      order: idx,
      title: chTitle,
      content: chContent,
      wordCount: Math.max(1, countStoryWords(chContent)),
    };
  });

  const totalWords = cleanChapters.reduce((acc, ch) => acc + ch.wordCount, 0);

  return {
    cleanAuthorName,
    cleanAvatar,
    cleanTitle,
    cleanArabicTitle,
    cleanSynopsis,
    cleanLang,
    level: Math.min(
      COMMUNITY_STORY_LIMITS.MAX_LEVEL,
      Math.max(COMMUNITY_STORY_LIMITS.MIN_LEVEL, Math.round(input.level || 0)),
    ),
    cleanGenre,
    coverType,
    coverPreset,
    coverImage,
    coverShowTitle: input.coverShowTitle !== false,
    coverGlyph,
    isPublished: Boolean(input.isPublished),
    cleanChapters,
    totalWords,
  };
}

async function saveToFirestoreCollection(params: {
  collectionName: "community_stories" | "community_stories_quick";
  authorId: string;
  storyId: string;
  isEdit: boolean;
  clean: ReturnType<typeof sanitizeSavePayload>;
}): Promise<CommunityStoryDetail | null> {
  const { collectionName, authorId, storyId, isEdit, clean } = params;
  const storyRef = doc(db, collectionName, storyId);

  if (isEdit) {
    const prevSnap = await getDoc(storyRef);
    if (prevSnap.exists()) {
      const prevData = prevSnap.data() as Record<string, unknown>;
      const prevChaptersSnap = await getDocs(collection(db, collectionName, storyId, "chapters"));
      const existingChapterIds = new Set(prevChaptersSnap.docs.map((d) => d.id));
      const batch = writeBatch(db);

      const updateStoryFields: Record<string, unknown> = {
        authorName: clean.cleanAuthorName,
        title: clean.cleanTitle,
        lang: clean.cleanLang,
        level: clean.level,
        coverType: clean.coverType,
        coverPreset: clean.coverPreset,
        coverShowTitle: clean.coverShowTitle,
        chaptersCount: clean.cleanChapters.length,
        wordCount: clean.totalWords,
        isPublished: clean.isPublished,
        updatedAt: serverTimestamp(),
      };

      const applyOptional = (key: string, val: string | undefined) => {
        if (val) {
          updateStoryFields[key] = val;
        } else if (prevData[key] !== undefined) {
          updateStoryFields[key] = deleteField();
        }
      };

      applyOptional("authorAvatar", clean.cleanAvatar);
      applyOptional("arabicTitle", clean.cleanArabicTitle);
      applyOptional("synopsis", clean.cleanSynopsis);
      applyOptional("genre", clean.cleanGenre);
      applyOptional("coverImage", clean.coverImage);
      applyOptional("coverGlyph", clean.coverGlyph);

      batch.update(storyRef, updateStoryFields);

      const nextIds = new Set<string>();
      for (const ch of clean.cleanChapters) {
        nextIds.add(ch.chapterId);
        const chRef = doc(db, collectionName, storyId, "chapters", ch.chapterId);
        if (existingChapterIds.has(ch.chapterId)) {
          batch.update(chRef, {
            order: ch.order,
            title: ch.title,
            content: ch.content,
            wordCount: ch.wordCount,
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.set(chRef, {
            chapterId: ch.chapterId,
            storyId,
            authorId,
            order: ch.order,
            title: ch.title,
            content: ch.content,
            wordCount: ch.wordCount,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }

      for (const oldId of existingChapterIds) {
        if (!nextIds.has(oldId)) {
          batch.delete(doc(db, collectionName, storyId, "chapters", oldId));
        }
      }

      await batch.commit();
      return getCommunityStoryDetail(storyId, authorId);
    }
  }

  const batch = writeBatch(db);
  const newStoryDoc: Record<string, unknown> = {
    storyId,
    authorId,
    authorName: clean.cleanAuthorName,
    title: clean.cleanTitle,
    lang: clean.cleanLang,
    level: clean.level,
    coverType: clean.coverType,
    coverPreset: clean.coverPreset,
    coverShowTitle: clean.coverShowTitle,
    chaptersCount: clean.cleanChapters.length,
    wordCount: clean.totalWords,
    likesCount: 0,
    isPublished: clean.isPublished,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (clean.cleanAvatar) newStoryDoc.authorAvatar = clean.cleanAvatar;
  if (clean.cleanArabicTitle) newStoryDoc.arabicTitle = clean.cleanArabicTitle;
  if (clean.cleanSynopsis) newStoryDoc.synopsis = clean.cleanSynopsis;
  if (clean.cleanGenre) newStoryDoc.genre = clean.cleanGenre;
  if (clean.coverImage) newStoryDoc.coverImage = clean.coverImage;
  if (clean.coverGlyph) newStoryDoc.coverGlyph = clean.coverGlyph;

  batch.set(storyRef, newStoryDoc);

  for (const ch of clean.cleanChapters) {
    const chRef = doc(db, collectionName, storyId, "chapters", ch.chapterId);
    batch.set(chRef, {
      chapterId: ch.chapterId,
      storyId,
      authorId,
      order: ch.order,
      title: ch.title,
      content: ch.content,
      wordCount: ch.wordCount,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  await batch.commit();
  return getCommunityStoryDetail(storyId, authorId);
}

export async function saveCommunityStory(params: {
  user: AuthUser;
  profile: UserProfile | null;
  input: SaveCommunityStoryInput;
  existingStorage?: CommunityStoryStorage;
}): Promise<CommunityStoryDetail> {
  const { user, profile, input, existingStorage } = params;
  if (!user || user.id === "guest") {
    throw new Error("يجب تسجيل الدخول أولاً قبل نشر القصة.");
  }

  const banStatus = await checkAuthorBanStatus(user);
  if (banStatus.banned) {
    throw new Error(
      `تم حظر حسابك من نشر أو تعديل القصص: ${banStatus.reason || "مخالفة معايير المحتوى."}`,
    );
  }

  const clean = sanitizeSavePayload(input, profile?.name || "كاتب", profile?.avatarSrc);
  const storyId =
    input.storyId && COMMUNITY_STORY_LIMITS.STORY_ID_RE.test(input.storyId)
      ? input.storyId
      : generateStoryId();
  const isEdit = Boolean(input.storyId);
  const useGoogleFirestore =
    existingStorage === "firestore" ||
    (existingStorage !== "firestore_quick" &&
      existingStorage !== "server" &&
      isVerifiedFirestoreSession(user));
  const effectiveAuthorId = useGoogleFirestore ? user.id : resolveQuickAuthorId(user);

  // Fast content & cover image check before saving
  const { proofToken: moderationProof, deferredAiCheck } = await moderateCommunityStoryBeforeSave({
    user,
    authorId: effectiveAuthorId,
    authorName: clean.cleanAuthorName,
    authorAvatar: clean.cleanAvatar,
    title: clean.cleanTitle,
    arabicTitle: clean.cleanArabicTitle,
    synopsis: clean.cleanSynopsis,
    genre: clean.cleanGenre,
    coverType: clean.coverType,
    coverImage: clean.coverImage,
    coverGlyph: clean.coverGlyph,
    isPublished: clean.isPublished,
    chapters: clean.cleanChapters.map((c) => ({ title: c.title, content: c.content })),
  });

  // 1. Save to Express Server FIRST (~20ms!) so publishing is instant and NEVER stalls on Firestore quota/offline retries
  const ownerKey = getOrCreateOwnerKey();
  let authHeaders = await getVerifiedCallerAuthHeaders(user, effectiveAuthorId);
  let serverSaved: CommunityStoryDetail | null = null;
  let serverNetworkOrTimeoutError = false;
  let serverUnavailableStatic = false;
  const bodyJson = JSON.stringify({
    storyId,
    authorId: effectiveAuthorId,
    authorName: clean.cleanAuthorName,
    authorAvatar: clean.cleanAvatar,
    ownerKey,
    ...(moderationProof ? { moderationProof } : {}),
    deferredAiCheck,
    title: clean.cleanTitle,
    arabicTitle: clean.cleanArabicTitle,
    synopsis: clean.cleanSynopsis,
    lang: clean.cleanLang,
    level: clean.level,
    genre: clean.cleanGenre,
    coverType: clean.coverType,
    coverPreset: clean.coverPreset,
    coverImage: clean.coverImage,
    coverShowTitle: clean.coverShowTitle,
    coverGlyph: clean.coverGlyph,
    isPublished: clean.isPublished,
    chapters: clean.cleanChapters.map((c) => ({ title: c.title, content: c.content })),
  });

  const postToServer = async (headersMap: Record<string, string>) => {
    const reqHeaders: Record<string, string> = {
      "Content-Type": "application/json",
      ...headersMap,
      "x-owner-key": ownerKey,
    };
    if (moderationProof) {
      reqHeaders["x-moderation-proof"] = moderationProof;
    }
    return fetch("/api/community-stories", {
      method: "POST",
      headers: reqHeaders,
      body: bodyJson,
      signal: AbortSignal.timeout(20_000),
    });
  };

  try {
    let res = await postToServer(authHeaders);
    // If a cached quick-session token became stale/revoked, clear & re-claim once automatically
    if (res.status === 401 && !isVerifiedFirestoreSession(user)) {
      clearQuickSessionCache();
      authHeaders = await getVerifiedCallerAuthHeaders(user, effectiveAuthorId);
      if (authHeaders.Authorization) {
        res = await postToServer(authHeaders);
      }
    }

    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
      // Static build (e.g. GitHub Pages) returns HTML for /api/*
      serverUnavailableStatic = true;
    } else {
      const payload = (await res.json().catch(() => ({}))) as {
        story?: CommunityStoryDetail;
        error?: string;
      };
      if (!res.ok) {
        if (res.status === 401) {
          throw new Error(
            payload.error || "انتهت جلسة تسجيل الدخول، يرجى إعادة تسجيل الدخول ثم نشر القصة.",
          );
        }
        throw new Error(
          payload.error || "تعذر حفظ ونشر القصة على الخادم حالياً. حاول مجدداً.",
        );
      }
      if (payload.story) {
        serverSaved = { ...payload.story, storage: "server" };
      }
    }
  } catch (err) {
    if (err instanceof Error) {
      const isNetworkOrAbort =
        err.name === "AbortError" ||
        err.name === "TimeoutError" ||
        err.message.includes("Failed to fetch") ||
        err.message.includes("NetworkError");
      if (!isNetworkOrAbort) {
        throw err;
      }
      serverNetworkOrTimeoutError = true;
    }
  }

  // 2. Mirror to Cloud Firestore ONLY for verified Google sessions (non-blocking background when server already succeeded)
  const mirrorToFirestore = async (): Promise<CommunityStoryDetail | null> => {
    if (useGoogleFirestore && isVerifiedFirestoreSession(user)) {
      try {
        const saved = await saveToFirestoreCollection({
          collectionName: "community_stories",
          authorId: user.id,
          storyId,
          isEdit,
          clean,
        });
        if (saved) return saved;
      } catch (err) {
        if (!isFirestoreOfflineOrUnavailable(err)) {
          console.warn("[CommunityStories] Firestore mirror warning:", err);
        }
      }
    }
    return null;
  };

  if (serverSaved) {
    // Fire-and-forget Firestore mirror so user sees their published story immediately!
    invalidateCommunityStoriesCache();
    void invalidateCommunityStoriesServerCacheClient();
    void mirrorToFirestore();
    return serverSaved;
  }

  const fsFallback = await withTimeout(mirrorToFirestore(), 5000, null);
  if (fsFallback) {
    invalidateCommunityStoriesCache();
    void invalidateCommunityStoriesServerCacheClient();
    return fsFallback;
  }

  if (serverUnavailableStatic) {
    throw new Error("نشر القصص على هذا الرابط الثابت يتطلب تسجيل الدخول بحساب Google.");
  }
  if (serverNetworkOrTimeoutError) {
    throw new Error("استغرق الخادم وقتاً أطول من المعتاد لحفظ القصة، يرجى المحاولة مرة أخرى.");
  }
  throw new Error("تعذر حفظ ونشر القصة حالياً. تحقق من اتصالك بالإنترنت وحاول مجدداً.");
}

export async function deleteCommunityStory(params: {
  story: Pick<CommunityStorySummary, "storyId" | "storage">;
  user: AuthUser;
}): Promise<void> {
  const { story, user } = params;
  if (!user || user.id === "guest") {
    throw new Error("يجب تسجيل الدخول أولاً.");
  }

  if (story.storage === "firestore" && isVerifiedFirestoreSession(user)) {
    try {
      const chaptersSnap = await getDocs(
        collection(db, "community_stories", story.storyId, "chapters"),
      );
      const batch = writeBatch(db);
      chaptersSnap.docs.forEach((d) => batch.delete(d.ref));
      batch.delete(doc(db, "community_stories", story.storyId));
      await batch.commit();
      invalidateCommunityStoriesCache();
      void invalidateCommunityStoriesServerCacheClient(user.id);
      return;
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `community_stories/${story.storyId}`);
    }
  }

  if (story.storage === "firestore_quick") {
    throw new Error("لا يمكن حذف هذه القصة من المتصفح إلا عبر حساب المشرف أو الخادم.");
  }

  const authHeaders = await getVerifiedCallerAuthHeaders(user);
  const res = await fetch(`/api/community-stories/${encodeURIComponent(story.storyId)}`, {
    method: "DELETE",
    headers: {
      ...authHeaders,
      "x-owner-key": getOrCreateOwnerKey(),
      "x-author-id": user.id,
    },
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || "تعذر حذف القصة.");
  }
  invalidateCommunityStoriesCache();
  void invalidateCommunityStoriesServerCacheClient(user.id);
}

export async function toggleCommunityStoryLike(params: {
  story: CommunityStoryDetail;
  user: AuthUser;
}): Promise<{ likesCount: number; liked: boolean }> {
  const { story, user } = params;
  if (!user || user.id === "guest") {
    throw new Error("سجّل الدخول للإعجاب بالقصة.");
  }

  if (story.storage === "firestore_quick") {
    throw new Error("الإعجاب لهذه القصة متاح عبر تسجيل الدخول بحساب Google أو القصص المحفوظة.");
  }

  if (story.storage === "firestore") {
    if (!isVerifiedFirestoreSession(user)) {
      throw new Error("الإعجاب بقصص حسابات Google يتطلب تسجيل الدخول عبر Google.");
    }
    try {
      const storyRef = doc(db, "community_stories", story.storyId);
      const likeRef = doc(db, "community_stories", story.storyId, "likes", user.id);
      const batch = writeBatch(db);
      if (story.likedByViewer) {
        batch.delete(likeRef);
        batch.update(storyRef, {
          likesCount: Math.max(0, story.likesCount - 1),
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        return { likesCount: Math.max(0, story.likesCount - 1), liked: false };
      } else {
        batch.set(likeRef, {
          storyId: story.storyId,
          userId: user.id,
          createdAt: serverTimestamp(),
        });
        batch.update(storyRef, {
          likesCount: story.likesCount + 1,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        return { likesCount: story.likesCount + 1, liked: true };
      }
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.WRITE,
        `community_stories/${story.storyId}/likes/${user.id}`,
      );
    }
  }

  const authHeaders = await getVerifiedCallerAuthHeaders(user);
  const res = await fetch(`/api/community-stories/${encodeURIComponent(story.storyId)}/like`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders },
    body: JSON.stringify({ viewerId: user.id }),
  });
  const payload = (await res.json().catch(() => ({}))) as {
    likesCount?: number;
    liked?: boolean;
    error?: string;
  };
  if (!res.ok || typeof payload.likesCount !== "number") {
    throw new Error(payload.error || "تعذر تسجيل الإعجاب.");
  }
  return { likesCount: payload.likesCount, liked: Boolean(payload.liked) };
}

