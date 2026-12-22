import { useEffect, useState } from "react";
import {
  doc,
  getDoc,
  getFirestore,
  initializeFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Firestore,
} from "firebase/firestore";
import { ACTIVE_FIREBASE_CONFIG as firebaseConfig } from "./permanentBackend";
import { getLearningSummary } from "./achievements";
import { getActiveSpecialtyId, readMedProgress, type MedProgressMap } from "./activeSpecialty";
import { AUTH_CHANGE_EVENT, getOrCreateQuickUid, type AuthUser, type UserProfile } from "./auth";
import {
  applyCustomizationToDom,
  readCustomizationState,
  type HomeLayoutConfig,
} from "./customization";
import {
  DAILY_ROUTINE_EVENT,
  mergeDailyRoutines,
  readAllDailyRoutines,
  type DailyRoutineRecord,
} from "./dailyRoutine";
import { GOALS_CHANGE_EVENT, mergeGoalsProgress } from "./goals";
import {
  app,
  auth,
  db,
  handleFirestoreError,
  isFirestoreOfflineOrUnavailable,
  OperationType,
} from "./firebase";
import { readLevelZeroProgress, type LevelZeroProgress } from "./levelZero";
import { clampLevel, type LangProgress } from "./path";
import { mergePlacements, PLACEMENT_EVENT, readAllPlacements, type PlacementResult } from "./placement";
import { applyUiLangAttributes, AVAILABLE_LANGS, isLangAvailable, scopedStorageKey } from "./prefs";
import { loadReviewItems, type ReviewItem } from "./reviewStore";
import { readSchoolProgress, type SchoolProgressState } from "./schoolProgress";
import { ACTIVITY_EVENT, readActivityDays } from "./studyActivity";
import { applyTheme, DEFAULT_CUSTOM_COLORS, type CustomThemeConfig, type ThemeId } from "./themes";
import { mergeUserTasks, USER_TASKS_EVENT, USER_TASKS_STORAGE_KEY } from "./userTasks";
import { getVerifiedCallerAuthHeaders } from "./callerAuth";
import { LEVEL_XP_EVENT } from "./levelSystem";
import { NIR_PASS_EVENT, NIR_PASS_STORAGE_KEY, sanitizeNirPassState } from "./nirPass";

const SYNC_VERSION = 1;
const CANONICAL_MASTER_PROJECT_ID = "gen-lang-client-0863272818";
const CANONICAL_MASTER_DB_ID = "ai-studio-5f6c237c-7969-43f3-8874-5763326d7b1c";

const AUTH_STORAGE_KEY = "lugha-local-auth";
const PROFILE_OVERRIDES_KEY = "nearfa-profile-overrides";
const PROFILE_UPDATED_AT_KEY = "nearfa-profile-updated-at";
export const ACCOUNT_PROFILE_RESTORED_EVENT = "nearfa-account-profile-restored";

const QUICK_UID_KEY = "nearfa-quick-uid";
const PREV_QUICK_UID_KEY = "nearfa-prev-quick-uid";
const LEGACY_DB_IDS_KEY = "nearfa-legacy-db-ids";
export const PROGRESS_RESTORED_EVENT = "nearfa-progress-restored";
const PREFS_KEY = "lugha-prefs";
const PREFS_EVENT = "lugha-prefs-change";
const PATH_KEY = "lugha-path";
const PATH_LEVEL_KEY = "lugha-path-level";
const PATH_LEVEL_EVENT = "lugha-path-level-change";
const LZ_KEY = "lugha-level-zero";
const SCHOOL_KEY = "lugha-school-progress";
const SCHOOL_EVENT = "lugha-school-progress-change";
const MED_KEY = "lugha-med-progress";
const ACTIVE_SPEC_KEY = "lugha-active-specialty";
const ACTIVE_SPEC_EVENT = "lugha-active-specialty-change";
const ACTIVITY_KEY = "lugha-activity-days";
const REVIEW_KEY = "lugha-srs-review-v1";
const REVIEW_EVENT = "lugha-review-sync";

// Additional learning modules, UI prefs, & companion state
const NOTEBOOK_KEY = "nearfa-notebook-v1";
const NOTEBOOK_EVENT = "nearfa-notebook-sync";
const STORY_LIBRARY_KEY = "nearfa-story-library-v1";
const STORY_LIBRARY_EVENT = "nearfa-story-library-sync";
const CUSTOM_VOCAB_KEY = "nearfa-custom-vocab-v1";
const CUSTOM_VOCAB_EVENT = "nearfa-custom-vocab-sync";
const GRAMMAR_PROGRESS_KEY = "lugha-grammar-progress-v1";
const GRAMMAR_PROGRESS_EVENT = "lugha-grammar-progress-change";
const PRONUNCIATION_PROGRESS_KEY = "lugha-pronunciation-progress-v1";
const PRONUNCIATION_PROGRESS_EVENT = "lugha-pronunciation-progress-change";
const SPEAKING_PROGRESS_KEY = "lugha-speaking-progress-v1";
const SPEAKING_PROGRESS_EVENT = "lugha-speaking-progress-change";
const ILLUSTRATED_DONE_PREFIX = "lugha-illustrated-done-v1:";
const KIDS_CARTOON_KEY = "nearfa-kids-progress-v1";
const KIDS_STARS_KEY = "nearfa-kids-stars";
const KIDS_MASTERED_KEY = "nearfa-kids-mastered";
const KIDS_LANG_MODE_KEY = "nearfa-kids-lang-mode";
const KIDS_SFX_MUTED_KEY = "nearfa-kids-sfx-muted";
const KIDS_SYNC_EVENT = "nearfa-kids-sync";
const LEARNED_ITEMS_PREFIX = "nearfa-learned-items-";
const LEARNED_META_PREFIX = "nearfa-learned-meta-";
const LEARNED_WORDS_EVENT = "nearfa-learned-words-sync";
const NI_STATE_CARTOON_KEY = "nearfa-ni-state-v1";
const NI_HIDDEN_KEY = "nearfa-ni-hidden-v1";
const NI_MUTED_KEY = "nearfa-ni-muted-v1";
const NI_PERSONA_KEY = "nearfa-ni-persona-v1";
const NI_CHAT_HISTORY_KEY = "nearfa-ni-chat-history-v1";
const NI_SAVED_PLAN_KEY = "nearfa-ni-saved-plan-v1";
const NI_STREAK7_KEY = "nearfa-ni-streak7-date";
const NI_SYNC_EVENT = "nearfa-ni-sync";
const NI_VISIBILITY_EVENT = "nearfa-ni-visibility-change";
const NI_NA_CALL_STYLE_KEY = "nearfa-nina-call-style-v1";
const NI_NA_DIALECT_KEY = "nearfa-nina-dialect-v1";
const ANATOMY_EXPLAIN_LANG_KEY = "nearfa-anatomy-explain-lang";
const EXTRA_PREFS_CARTOON_KEY = "nearfa-extra-prefs-v1";

const THEME_KEY = "lugha-theme";
const THEME_V2_KEY = "lugha-theme-v2";
const CUSTOM_THEME_KEY = "lugha-custom-theme";
const THEME_EVENT = "lugha-theme-change";
const CUSTOMIZATION_KEY = "nearfa-app-customization-v1";
const CUSTOMIZATION_EVENT = "nearfa-app-customization-change";

const SYNC_META_KEY = "nearfa-cloud-sync-meta-v1";
const SYNC_STATUS_EVENT = "nearfa-cloud-sync-status";

const extraDbCache = new Map<string, Firestore>();

function getActiveFirestoreDbId(): string {
  return (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId?.trim() || "(default)";
}

function getFirestoreDbInstance(dbId: string): Firestore {
  const clean = dbId.trim() || "(default)";
  if (clean === getActiveFirestoreDbId()) return db;
  const cached = extraDbCache.get(clean);
  if (cached) return cached;
  try {
    const inst = initializeFirestore(app, { experimentalForceLongPolling: true }, clean);
    extraDbCache.set(clean, inst);
    return inst;
  } catch {
    const inst = getFirestore(app, clean);
    extraDbCache.set(clean, inst);
    return inst;
  }
}

function shouldDualSyncToMasterHub(): boolean {
  const projectId = (firebaseConfig as { projectId?: string }).projectId?.trim() || "";
  return projectId === CANONICAL_MASTER_PROJECT_ID && getActiveFirestoreDbId() !== CANONICAL_MASTER_DB_ID;
}

function rememberLegacyDbId(dbId: string) {
  const clean = dbId.trim();
  if (!clean || !/^[a-z0-9()-]{3,128}$/.test(clean) || clean === getActiveFirestoreDbId()) return;
  try {
    const existing = getLegacyFirestoreDbIds();
    const set = new Set<string>(existing);
    set.add(clean);
    localStorage.setItem(LEGACY_DB_IDS_KEY, JSON.stringify(Array.from(set).slice(0, 8)));
  } catch {
    // ignore
  }
}

function getLegacyFirestoreDbIds(): string[] {
  const ids = new Set<string>();
  const activeDbId = getActiveFirestoreDbId();
  const projectId = (firebaseConfig as { projectId?: string }).projectId?.trim() || "";

  if (projectId === CANONICAL_MASTER_PROJECT_ID && activeDbId !== CANONICAL_MASTER_DB_ID) {
    ids.add(CANONICAL_MASTER_DB_ID);
  }

  const envRaw =
    typeof import.meta !== "undefined" &&
    typeof (import.meta as { env?: Record<string, unknown> }).env?.VITE_LEGACY_FIRESTORE_DB_IDS === "string"
      ? String((import.meta as { env?: Record<string, unknown> }).env?.VITE_LEGACY_FIRESTORE_DB_IDS)
      : "";
  for (const part of envRaw.split(",")) {
    const clean = part.trim();
    if (/^[a-z0-9()-]{3,128}$/.test(clean) && clean !== activeDbId) ids.add(clean);
  }
  try {
    const raw = localStorage.getItem(LEGACY_DB_IDS_KEY);
    if (raw) {
      const arr = JSON.parse(raw) as unknown;
      if (Array.isArray(arr)) {
        for (const item of arr) {
          if (
            typeof item === "string" &&
            /^[a-z0-9()-]{3,128}$/.test(item.trim()) &&
            item.trim() !== activeDbId
          ) {
            ids.add(item.trim());
          }
        }
      }
    }
  } catch {
    // ignore
  }
  return Array.from(ids).slice(0, 8);
}

export type CloudSyncStatus = "idle" | "syncing" | "synced" | "offline" | "error";

export interface CloudSyncState {
  status: CloudSyncStatus;
  lastSyncedAt: number | null;
  syncCode: string | null;
  isGoogleCloud: boolean;
  ownerKey: string;
  accountEmail: string | null;
  errorMessage: string | null;
}

export interface CloudProgressSnapshot {
  version: number;
  activeLang: string;
  learningLangs: string[];
  dailyGoal: number;
  deviceMode: "phone" | "tablet";
  prefs: {
    sound: boolean;
    reminders: boolean;
    haptics: boolean;
    level: string;
  };
  pathByLang: Record<string, LangProgress>;
  pathLevelByLang: Record<string, number>;
  levelZeroByLang: Record<string, LevelZeroProgress>;
  schoolByLang: Record<string, SchoolProgressState>;
  specialtiesByLang: Record<string, MedProgressMap>;
  activeSpecialtyByLang: Record<string, string>;
  activityDaysByLang: Record<string, string[]>;
  reviewItems: ReviewItem[];
  storyPositions: Record<string, number>;
  cartoonProgress: Record<string, Record<string, unknown>>;
  placementByLang: Record<string, PlacementResult>;
  dailyRoutine: Record<string, DailyRoutineRecord>;
  summary: {
    completedStages: number;
    totalStars: number;
    xp: number;
    streakDays: number;
    reviewCount: number;
  };
}

let isApplyingRemote = false;
let syncState: CloudSyncState = {
  status: "idle",
  lastSyncedAt: null,
  syncCode: null,
  isGoogleCloud: false,
  ownerKey: "",
  accountEmail: null,
  errorMessage: null,
};
let syncInitStarted = false;
let syncSessionEpoch = 0;
let inFlightSync: Promise<boolean> | null = null;
let queuedSyncReason: string | null = null;
let debounceTimer: ReturnType<typeof setTimeout> | null = null;

const FIRESTORE_SYNC_MIN_INTERVAL_MS = 10 * 60 * 1000;
const FIRESTORE_PROFILE_MIN_INTERVAL_MS = 10 * 60 * 1000;
const FS_SYNC_CACHE_SESSION_KEY = "nearfa-fs-sync-throttle-v1";

const hydratedCloudOwners = new Set<string>();
const lastServerVaultHashByOwner = new Map<string, string>();
let lastFsProgressCache: { ownerKey: string; hash: string; at: number } | null = null;
let lastFsProfileCache: { fbUid: string; hash: string; at: number } | null = null;

function computePayloadFingerprint(value: unknown): string {
  let str = "";
  try {
    str = JSON.stringify(value) ?? "";
  } catch {
    return String(Date.now());
  }
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${str.length}:${(h1 >>> 0).toString(36)}:${(h2 >>> 0).toString(36)}`;
}

function readThrottleCache(): {
  progress?: { ownerKey: string; hash: string; at: number };
  profile?: { fbUid: string; hash: string; at: number };
} {
  try {
    const raw = sessionStorage.getItem(FS_SYNC_CACHE_SESSION_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as {
      progress?: { ownerKey: string; hash: string; at: number };
      profile?: { fbUid: string; hash: string; at: number };
    };
  } catch {
    return {};
  }
}

function persistThrottleCache(): void {
  try {
    sessionStorage.setItem(
      FS_SYNC_CACHE_SESSION_KEY,
      JSON.stringify({
        progress: lastFsProgressCache ?? undefined,
        profile: lastFsProfileCache ?? undefined,
      }),
    );
  } catch {
    // ignore storage errors
  }
}

function ensureThrottleCacheLoaded(): void {
  if (!lastFsProgressCache && !lastFsProfileCache) {
    const parsed = readThrottleCache();
    if (parsed.progress) lastFsProgressCache = parsed.progress;
    if (parsed.profile) lastFsProfileCache = parsed.profile;
  }
}

function stripProfileVolatileFields(payload: Record<string, unknown>): Record<string, unknown> {
  const copy = { ...payload };
  delete copy.profileUpdatedAt;
  delete copy.updatedAt;
  delete copy.createdAt;
  delete copy.lastKnownDbId;
  return copy;
}

export function cancelPendingCloudSyncAndBumpEpoch(): void {
  syncSessionEpoch += 1;
  queuedSyncReason = null;
  hydratedCloudOwners.clear();
  lastServerVaultHashByOwner.clear();
  lastFsProgressCache = null;
  lastFsProfileCache = null;
  try {
    sessionStorage.removeItem(FS_SYNC_CACHE_SESSION_KEY);
  } catch {
    // ignore
  }
  if (debounceTimer) {
    clearTimeout(debounceTimer);
    debounceTimer = null;
  }
  setSyncState({
    status: "idle",
    isGoogleCloud: false,
    accountEmail: null,
    errorMessage: null,
  });
}

export async function flushCloudProgressBeforeSignOut(timeoutMs = 1500): Promise<void> {
  const fb = auth.currentUser;
  if (!fb || !fb.uid || !fb.emailVerified) return;
  const fbUid = fb.uid;
  const cleanPayload = enforceFirestoreCaps(collectLocalProgressSnapshot());
  ensureThrottleCacheLoaded();
  const payloadHash = computePayloadFingerprint(cleanPayload);
  if (lastFsProgressCache && lastFsProgressCache.ownerKey === fbUid && lastFsProgressCache.hash === payloadHash) {
    return;
  }
  const syncRef = doc(db, "users", fbUid, "sync", "progress");

  const writeOp = (async () => {
    try {
      const existing = await getDoc(syncRef);
      if (auth.currentUser?.uid !== fbUid) return;
      if (!existing.exists()) {
        await setDoc(syncRef, {
          userId: fbUid,
          ...cleanPayload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(syncRef, {
          ...cleanPayload,
          updatedAt: serverTimestamp(),
        });
      }
    } catch {
      // Best-effort pre-signout save; never block sign-out
    }
  })();

  await Promise.race([
    writeOp,
    new Promise<void>((resolve) => setTimeout(resolve, timeoutMs)),
  ]);
}

export function getCloudSyncState(): CloudSyncState {
  return { ...syncState };
}

const VALID_LANG_CODE_RE = /^[a-z]{2,4}(-[a-z]{2,4})?$/;
const VALID_QUICK_ID_RE = /^u_[a-zA-Z0-9_-]{8,78}$/;
const VALID_SYNC_CODE_RE = /^NF-[A-Z2-9]{4}-[A-Z2-9]{4}$/;
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function normalizeSyncCodeClient(input: string): string {
  const clean = input.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (clean.length === 10 && clean.startsWith("NF")) {
    return `NF-${clean.slice(2, 6)}-${clean.slice(6, 10)}`;
  }
  return input.trim().toUpperCase();
}

function generateLocalSyncCode(): string {
  const arr = new Uint8Array(8);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < arr.length; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  let p1 = "";
  let p2 = "";
  for (let i = 0; i < 4; i++) p1 += CODE_ALPHABET[arr[i] % CODE_ALPHABET.length];
  for (let i = 4; i < 8; i++) p2 += CODE_ALPHABET[arr[i] % CODE_ALPHABET.length];
  return `NF-${p1}-${p2}`;
}

function capLangMap<T>(
  input: Record<string, T>,
  priorityLangs: string[],
  maxEntries = 30,
): Record<string, T> {
  const out: Record<string, T> = {};
  const added = new Set<string>();
  for (const lang of priorityLangs) {
    if (Object.keys(out).length >= maxEntries) break;
    if (VALID_LANG_CODE_RE.test(lang) && Object.prototype.hasOwnProperty.call(input, lang)) {
      out[lang] = input[lang];
      added.add(lang);
    }
  }
  for (const [lang, val] of Object.entries(input)) {
    if (Object.keys(out).length >= maxEntries) break;
    if (added.has(lang) || !VALID_LANG_CODE_RE.test(lang)) continue;
    out[lang] = val;
  }
  return out;
}

function enforceFirestoreCaps(snap: CloudProgressSnapshot): CloudProgressSnapshot {
  const activeLang = VALID_LANG_CODE_RE.test(snap.activeLang) ? snap.activeLang : "en";
  const learningSet = new Set<string>([activeLang]);
  for (const l of snap.learningLangs) {
    if (VALID_LANG_CODE_RE.test(l)) learningSet.add(l);
  }
  const learningLangs = Array.from(learningSet).slice(0, 30);

  const priority = Array.from(
    new Set([activeLang, ...learningLangs, ...Object.keys(snap.pathByLang)]),
  );

  const sortedRoutines = Object.entries(snap.dailyRoutine ?? {})
    .sort((a, b) => (b[1]?.updatedAt || 0) - (a[1]?.updatedAt || 0))
    .slice(0, 50);
  const dailyRoutine: Record<string, DailyRoutineRecord> = {};
  for (const [k, v] of sortedRoutines) {
    dailyRoutine[k] = v;
  }

  const storyPositions: Record<string, number> = {};
  for (const [k, v] of Object.entries(snap.storyPositions ?? {}).slice(0, 500)) {
    storyPositions[k] = Math.max(0, Math.floor(Number(v) || 0));
  }

  const cartoonProgress: Record<string, Record<string, unknown>> = {};
  for (const [k, v] of Object.entries(snap.cartoonProgress ?? {}).slice(0, 200)) {
    if (v && typeof v === "object" && !Array.isArray(v)) {
      cartoonProgress[k] = v;
    }
  }

  let cleanReviewItems = (snap.reviewItems ?? [])
    .filter((item) => item && typeof item === "object" && !Array.isArray(item))
    .slice(0, 1500);

  const buildPayload = (): CloudProgressSnapshot =>
    sanitizeForFirestore<CloudProgressSnapshot>({
      version: SYNC_VERSION,
      activeLang,
      learningLangs,
      dailyGoal: Math.max(1, Math.min(180, Math.floor(Number(snap.dailyGoal) || 10))),
      deviceMode: snap.deviceMode === "tablet" ? "tablet" : "phone",
      prefs: {
        sound: snap.prefs?.sound !== false,
        reminders: snap.prefs?.reminders !== false,
        haptics: snap.prefs?.haptics !== false,
        level: String(snap.prefs?.level ?? "مبتدئ").slice(0, 40),
      },
      pathByLang: capLangMap(snap.pathByLang ?? {}, priority, 30),
      pathLevelByLang: capLangMap(snap.pathLevelByLang ?? {}, priority, 30),
      levelZeroByLang: capLangMap(snap.levelZeroByLang ?? {}, priority, 30),
      schoolByLang: capLangMap(snap.schoolByLang ?? {}, priority, 30),
      specialtiesByLang: capLangMap(snap.specialtiesByLang ?? {}, priority, 30),
      activeSpecialtyByLang: capLangMap(snap.activeSpecialtyByLang ?? {}, priority, 30),
      activityDaysByLang: capLangMap(snap.activityDaysByLang ?? {}, priority, 30),
      reviewItems: cleanReviewItems,
      storyPositions,
      cartoonProgress,
      placementByLang: capLangMap(snap.placementByLang ?? {}, priority, 30),
      dailyRoutine,
      summary: {
        completedStages: Math.max(0, Math.floor(Number(snap.summary?.completedStages) || 0)),
        totalStars: Math.max(0, Math.floor(Number(snap.summary?.totalStars) || 0)),
        xp: Math.max(0, Math.floor(Number(snap.summary?.xp) || 0)),
        streakDays: Math.max(0, Math.floor(Number(snap.summary?.streakDays) || 0)),
        reviewCount: cleanReviewItems.length,
      },
    });

  let payload = buildPayload();
  const MAX_DOC_BYTES = 840_000;
  try {
    if (JSON.stringify(payload).length > MAX_DOC_BYTES) {
      if (
        cartoonProgress[NOTEBOOK_KEY] &&
        Array.isArray((cartoonProgress[NOTEBOOK_KEY] as { items?: unknown }).items)
      ) {
        const items = (cartoonProgress[NOTEBOOK_KEY] as { items: unknown[] }).items;
        cartoonProgress[NOTEBOOK_KEY] = { items: items.slice(0, 400) };
      }
      if (
        cartoonProgress["lugha-ai-coach-history-v1"] &&
        Array.isArray((cartoonProgress["lugha-ai-coach-history-v1"] as { items?: unknown }).items)
      ) {
        cartoonProgress["lugha-ai-coach-history-v1"] = {
          items: (cartoonProgress["lugha-ai-coach-history-v1"] as { items: unknown[] }).items.slice(
            0,
            20,
          ),
        };
      }
      if (
        cartoonProgress[NI_STATE_CARTOON_KEY] &&
        Array.isArray((cartoonProgress[NI_STATE_CARTOON_KEY] as { chatHistory?: unknown }).chatHistory)
      ) {
        cartoonProgress[NI_STATE_CARTOON_KEY] = {
          ...cartoonProgress[NI_STATE_CARTOON_KEY],
          chatHistory: (
            cartoonProgress[NI_STATE_CARTOON_KEY] as { chatHistory: unknown[] }
          ).chatHistory.slice(-5),
        };
      }
      payload = buildPayload();
    }
    if (JSON.stringify(payload).length > MAX_DOC_BYTES) {
      if (
        cartoonProgress[NOTEBOOK_KEY] &&
        Array.isArray((cartoonProgress[NOTEBOOK_KEY] as { items?: unknown }).items)
      ) {
        cartoonProgress[NOTEBOOK_KEY] = {
          items: (cartoonProgress[NOTEBOOK_KEY] as { items: unknown[] }).items.slice(0, 200),
        };
      }
      if (
        cartoonProgress[STORY_LIBRARY_KEY] &&
        Array.isArray((cartoonProgress[STORY_LIBRARY_KEY] as { items?: unknown }).items)
      ) {
        cartoonProgress[STORY_LIBRARY_KEY] = {
          items: (cartoonProgress[STORY_LIBRARY_KEY] as { items: unknown[] }).items.slice(0, 200),
        };
      }
      if (cleanReviewItems.length > 900) {
        cleanReviewItems = cleanReviewItems.slice(0, 900);
      }
      payload = buildPayload();
    }
    if (JSON.stringify(payload).length > MAX_DOC_BYTES && cleanReviewItems.length > 500) {
      cleanReviewItems = cleanReviewItems.slice(0, 500);
      payload = buildPayload();
    }
  } catch {
    // ignore serialization error
  }
  return payload;
}

function readSyncMeta(): { lastSyncedAt?: number; syncCode?: string } {
  try {
    const raw = localStorage.getItem(SYNC_META_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as { lastSyncedAt?: number; syncCode?: string };
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeSyncMeta(patch: { lastSyncedAt?: number; syncCode?: string }) {
  try {
    const next = { ...readSyncMeta(), ...patch };
    localStorage.setItem(SYNC_META_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

function setSyncState(patch: Partial<CloudSyncState>) {
  syncState = { ...syncState, ...patch };
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(SYNC_STATUS_EVENT));
  }
}

function isFirestorePermissionError(err: unknown): boolean {
  const code =
    typeof err === "object" && err !== null && "code" in err
      ? String((err as { code?: unknown }).code)
      : "";
  const msg = err instanceof Error ? err.message : String(err ?? "");
  return code === "permission-denied" || msg.includes("Missing or insufficient permissions");
}

/**
 * Recursively strips undefined values and non-finite numbers so Firestore never rejects writes.
 */
export function sanitizeForFirestore<T>(input: T): T {
  if (input === null || input === undefined) {
    return null as T;
  }
  if (typeof input === "number") {
    return (Number.isFinite(input) ? input : 0) as T;
  }
  if (typeof input === "string" || typeof input === "boolean") {
    return input;
  }
  if (Array.isArray(input)) {
    return input
      .filter((v) => v !== undefined)
      .map((v) => sanitizeForFirestore(v)) as unknown as T;
  }
  if (typeof input === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      if (v === undefined) continue;
      out[k] = sanitizeForFirestore(v);
    }
    return out as T;
  }
  return null as T;
}

function getEffectiveSyncIdentity(): {
  user: AuthUser | null;
  fbUid: string | null;
  isGoogleCloud: boolean;
  ownerKey: string;
  accountEmail: string | null;
} {
  let localUser: AuthUser | null = null;
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { user?: AuthUser | null };
      if (
        parsed.user?.id &&
        parsed.user.id !== "guest" &&
        parsed.user.id !== "learner@nearfa.app" &&
        parsed.user.id !== "learner.google@gmail.com"
      ) {
        localUser = parsed.user;
      }
    }
  } catch {
    // ignore
  }

  const fb = auth.currentUser;
  const isGoogleCloud = Boolean(fb && fb.uid && fb.emailVerified);
  const ownerKey = isGoogleCloud && fb ? fb.uid : localUser?.id || getOrCreateQuickUid();
  const accountEmail =
    isGoogleCloud && fb
      ? fb.email || localUser?.email || null
      : localUser?.email && localUser.email.includes("@")
        ? localUser.email
        : null;

  return {
    user: localUser,
    fbUid: isGoogleCloud && fb ? fb.uid : null,
    isGoogleCloud,
    ownerKey,
    accountEmail,
  };
}

function collectKnownLangs(pathByLang: Record<string, unknown>): string[] {
  const set = new Set<string>(AVAILABLE_LANGS);
  for (const k of Object.keys(pathByLang)) {
    if (isLangAvailable(k)) set.add(k);
  }
  return Array.from(set).slice(0, 30);
}

/**
 * Clears all local learning progress and companion state cleanly when switching
 * Google accounts or signing out, ensuring strict isolation between accounts.
 */
export function clearUserLearningLocalState() {
  if (typeof window === "undefined") return;
  isApplyingRemote = true;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (
        k === PATH_KEY ||
        k.startsWith(PATH_LEVEL_KEY) ||
        k.startsWith(LZ_KEY) ||
        k.startsWith(SCHOOL_KEY) ||
        k.startsWith(MED_KEY) ||
        k.startsWith(ACTIVE_SPEC_KEY) ||
        k.startsWith(ACTIVITY_KEY) ||
        k === REVIEW_KEY ||
        k === "lugha-today-studied-v1" ||
        k === "nearfa-daily-routine-v1" ||
        k === "nearfa-placement-v1" ||
        k === "nearfa-goals-config-v1" ||
        k === "nearfa-goals-progress-v1" ||
        k === USER_TASKS_STORAGE_KEY ||
        k === "nearfa-stage-keys-v2" ||
        k === "nearfa-bonus-xp-v1" ||
        k === NIR_PASS_STORAGE_KEY ||
        k === "nearfa-top300-privacy" ||
        k === "lugha-ai-coach-history-v1" ||
        k.startsWith("lugha-real-cartoon-v2-") ||
        k.startsWith("lugha-cartoons-resume-v1") ||
        k.startsWith("lugha-ai-story-coach-v1") ||
        k.startsWith("lugha-oxford-progress-v1") ||
        k.startsWith("lugha-speaking-videos-v1") ||
        k.startsWith("lugha-listening-v1-") ||
        k.startsWith("lugha-podcast-v1-") ||
        k === "lugha-movies-progress-v1" ||
        k === "lugha-sign-progress-v1" ||
        k === "lugha-duel-career-stats-v1" ||
        (k.startsWith("lugha-story-") && k !== "lugha-story-speed" && k !== "lugha-story-view-mode") ||
        k.startsWith("story-pos-") ||
        k === NOTEBOOK_KEY ||
        k === STORY_LIBRARY_KEY ||
        k === CUSTOM_VOCAB_KEY ||
        k === GRAMMAR_PROGRESS_KEY ||
        k === PRONUNCIATION_PROGRESS_KEY ||
        k === SPEAKING_PROGRESS_KEY ||
        k.startsWith(ILLUSTRATED_DONE_PREFIX) ||
        k.startsWith("nearfa-kids-") ||
        k.startsWith(LEARNED_ITEMS_PREFIX) ||
        k.startsWith(LEARNED_META_PREFIX) ||
        k.startsWith("nearfa-ni-") ||
        k === NI_NA_CALL_STYLE_KEY ||
        k === NI_NA_DIALECT_KEY ||
        k === ANATOMY_EXPLAIN_LANG_KEY ||
        k === PROFILE_UPDATED_AT_KEY ||
        k === SYNC_META_KEY
      ) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      try {
        localStorage.removeItem(k);
      } catch {
        // ignore
      }
    }

    try {
      localStorage.setItem(
        PREFS_KEY,
        JSON.stringify({
          active: "en",
          learning: [...AVAILABLE_LANGS],
          dailyGoal: 10,
          sound: true,
          reminders: true,
          haptics: true,
          level: "مبتدئ",
          deviceMode: "phone",
          uiLang: "ar",
          ttsVoice: "m1",
          pathLayout: "rows",
        }),
      );
      applyUiLangAttributes("ar");
    } catch {
      // ignore
    }

    setSyncState({
      lastSyncedAt: null,
      syncCode: null,
      errorMessage: null,
    });

    window.dispatchEvent(new Event(PREFS_EVENT));
    window.dispatchEvent(new Event(PATH_LEVEL_EVENT));
    window.dispatchEvent(new Event("lugha-sync"));
    window.dispatchEvent(new Event(SCHOOL_EVENT));
    window.dispatchEvent(new Event(ACTIVE_SPEC_EVENT));
    window.dispatchEvent(new Event(ACTIVITY_EVENT));
    window.dispatchEvent(new Event(REVIEW_EVENT));
    window.dispatchEvent(new Event(PLACEMENT_EVENT));
    window.dispatchEvent(new Event(DAILY_ROUTINE_EVENT));
    window.dispatchEvent(new Event(GOALS_CHANGE_EVENT));
    window.dispatchEvent(new Event(USER_TASKS_EVENT));
    window.dispatchEvent(new Event("lugha-oxford-change"));
    window.dispatchEvent(new Event("lugha-speaking-videos-change"));
    window.dispatchEvent(new Event("lugha-movies-sync"));
    window.dispatchEvent(new Event("nearfa-stage-keys-change"));
    window.dispatchEvent(new Event(LEVEL_XP_EVENT));
    window.dispatchEvent(new Event(NIR_PASS_EVENT));
    window.dispatchEvent(new Event(NOTEBOOK_EVENT));
    window.dispatchEvent(new Event(STORY_LIBRARY_EVENT));
    window.dispatchEvent(new Event(CUSTOM_VOCAB_EVENT));
    window.dispatchEvent(new Event(GRAMMAR_PROGRESS_EVENT));
    window.dispatchEvent(new Event(PRONUNCIATION_PROGRESS_EVENT));
    window.dispatchEvent(new Event(SPEAKING_PROGRESS_EVENT));
    window.dispatchEvent(new Event(KIDS_SYNC_EVENT));
    window.dispatchEvent(new Event(LEARNED_WORDS_EVENT));
    window.dispatchEvent(new Event(NI_SYNC_EVENT));
    window.dispatchEvent(new Event(NI_VISIBILITY_EVENT));
    window.dispatchEvent(new Event("nearfa-real-study-update"));
  } finally {
    setTimeout(() => {
      isApplyingRemote = false;
    }, 60);
  }
}

export function collectLocalProgressSnapshot(): CloudProgressSnapshot {
  let rawPrefs: Record<string, unknown> = {};
  try {
    rawPrefs = JSON.parse(localStorage.getItem(PREFS_KEY) ?? "{}") as Record<string, unknown>;
  } catch {
    rawPrefs = {};
  }

  const activeLang =
    typeof rawPrefs.active === "string" && isLangAvailable(rawPrefs.active)
      ? rawPrefs.active
      : "en";
  const learningLangs = Array.isArray(rawPrefs.learning)
    ? rawPrefs.learning.filter((c): c is string => typeof c === "string" && isLangAvailable(c))
    : [activeLang];
  const dailyGoalRaw = Number(rawPrefs.dailyGoal);
  const dailyGoal =
    Number.isFinite(dailyGoalRaw) && dailyGoalRaw >= 1
      ? Math.min(180, Math.floor(dailyGoalRaw))
      : 10;
  const deviceMode = rawPrefs.deviceMode === "tablet" ? "tablet" : "phone";

  let rawPathStore: Record<string, LangProgress> = {};
  try {
    const parsed = JSON.parse(localStorage.getItem(PATH_KEY) ?? "{}") as Record<
      string,
      Partial<LangProgress>
    >;
    if (parsed && typeof parsed === "object") {
      for (const [langKey, val] of Object.entries(parsed)) {
        if (!isLangAvailable(langKey) || !val || typeof val !== "object") continue;
        const stars: Record<number, number> = {};
        if (val.stars && typeof val.stars === "object") {
          for (const [sk, sv] of Object.entries(val.stars)) {
            const n = Math.floor(Number(sv) || 0);
            if (n > 0) stars[Number(sk)] = Math.min(3, n);
          }
        }
        const done: Record<number, boolean> = {};
        if (val.done && typeof val.done === "object") {
          for (const [dk, dv] of Object.entries(val.done)) {
            if (dv) done[Number(dk)] = true;
          }
        }
        const storyDone: Record<number, boolean> = {};
        if (val.storyDone && typeof val.storyDone === "object") {
          for (const [sdk, sdv] of Object.entries(val.storyDone)) {
            if (sdv) storyDone[Number(sdk)] = true;
          }
        }
        rawPathStore[langKey] = {
          next: Math.max(0, Math.min(936, Math.floor(Number(val.next) || 0))),
          xp: Math.max(0, Math.floor(Number(val.xp) || 0)),
          stars,
          done,
          ...(Object.keys(storyDone).length > 0 ? { storyDone } : {}),
        };
      }
    }
  } catch {
    rawPathStore = {};
  }

  const langsToCheck = collectKnownLangs(rawPathStore);
  const pathLevelByLang: Record<string, number> = {};
  const levelZeroByLang: Record<string, LevelZeroProgress> = {};
  const schoolByLang: Record<string, SchoolProgressState> = {};
  const specialtiesByLang: Record<string, MedProgressMap> = {};
  const activeSpecialtyByLang: Record<string, string> = {};
  const activityDaysByLang: Record<string, string[]> = {};

  for (const lang of langsToCheck) {
    try {
      const lvlRaw = localStorage.getItem(scopedStorageKey(PATH_LEVEL_KEY, lang));
      if (lvlRaw !== null) {
        pathLevelByLang[lang] = clampLevel(lvlRaw);
      }
    } catch {
      // ignore
    }

    const lz = readLevelZeroProgress(lang);
    if (
      lz.completedIds.length > 0 ||
      lz.masteredWords.length > 0 ||
      lz.graduated ||
      lz.dismissedBanner
    ) {
      levelZeroByLang[lang] = lz;
    }

    const sch = readSchoolProgress(lang);
    if (
      sch.masteredIds.length > 0 ||
      sch.readIds.length > 0 ||
      sch.understoodIds.length > 0 ||
      Object.keys(sch.bestScores).length > 0
    ) {
      schoolByLang[lang] = sch;
    }

    const med = readMedProgress(lang);
    if (Object.keys(med).length > 0) {
      specialtiesByLang[lang] = med;
    }

    const activeSpec = getActiveSpecialtyId(lang);
    if (activeSpec) {
      activeSpecialtyByLang[lang] = activeSpec;
    }

    const days = readActivityDays(lang);
    if (days.length > 0) {
      activityDaysByLang[lang] = days.slice(-365);
    }
  }

  const allReviews = loadReviewItems()
    .slice()
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
    .slice(0, 1500);

  const storyPositions: Record<string, number> = {};
  const cartoonProgress: Record<string, Record<string, unknown>> = {};

  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;

      if (
        (k.startsWith("lugha-story-") && k !== "lugha-story-speed" && k !== "lugha-story-view-mode") ||
        k.startsWith("story-pos-")
      ) {
        if (Object.keys(storyPositions).length < 500) {
          const val = Math.floor(Number(localStorage.getItem(k)));
          if (Number.isFinite(val) && val >= 0) {
            storyPositions[k] = val;
          }
        }
      } else if (
        k.startsWith("lugha-real-cartoon-v2-") ||
        k.startsWith("lugha-cartoons-resume-v1") ||
        k.startsWith("lugha-ai-story-coach-v1") ||
        k.startsWith("lugha-oxford-progress-v1") ||
        k.startsWith("lugha-speaking-videos-v1") ||
        k.startsWith("lugha-listening-v1-") ||
        k.startsWith("lugha-podcast-v1-") ||
        k === "lugha-movies-progress-v1" ||
        k === "lugha-sign-progress-v1" ||
        k === "lugha-duel-career-stats-v1" ||
        k === "nearfa-stage-keys-v2" ||
        k === "nearfa-bonus-xp-v1" ||
        k === NIR_PASS_STORAGE_KEY ||
        k === "nearfa-top300-privacy" ||
        k === "nearfa-goals-config-v1" ||
        k === "nearfa-goals-progress-v1" ||
        k === USER_TASKS_STORAGE_KEY ||
        k === "lugha-ai-coach-history-v1" ||
        k === GRAMMAR_PROGRESS_KEY ||
        k === PRONUNCIATION_PROGRESS_KEY ||
        k === SPEAKING_PROGRESS_KEY
      ) {
        if (Object.keys(cartoonProgress).length < 185) {
          const parsed = JSON.parse(localStorage.getItem(k) ?? "null");
          if (k === "lugha-ai-coach-history-v1" && Array.isArray(parsed)) {
            cartoonProgress[k] = { items: parsed.slice(0, 60) };
          } else if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
            cartoonProgress[k] = parsed as Record<string, unknown>;
          }
        }
      } else if (k === NOTEBOOK_KEY || k === CUSTOM_VOCAB_KEY || k === STORY_LIBRARY_KEY) {
        if (Object.keys(cartoonProgress).length < 185) {
          const parsed = JSON.parse(localStorage.getItem(k) ?? "null");
          if (Array.isArray(parsed) && parsed.length > 0) {
            const cap = k === NOTEBOOK_KEY ? 800 : k === STORY_LIBRARY_KEY ? 400 : 600;
            cartoonProgress[k] = { items: parsed.slice(0, cap) };
          }
        }
      } else if (k.startsWith(ILLUSTRATED_DONE_PREFIX)) {
        if (Object.keys(cartoonProgress).length < 185) {
          const parsed = JSON.parse(localStorage.getItem(k) ?? "null");
          if (Array.isArray(parsed) && parsed.length > 0) {
            cartoonProgress[k] = { ids: parsed.slice(0, 300) };
          }
        }
      } else if (k.startsWith(LEARNED_ITEMS_PREFIX)) {
        if (Object.keys(cartoonProgress).length < 185) {
          const parsed = JSON.parse(localStorage.getItem(k) ?? "null");
          if (Array.isArray(parsed) && parsed.length > 0) {
            cartoonProgress[k] = { keys: parsed.slice(0, 1500) };
          }
        }
      } else if (k.startsWith(LEARNED_META_PREFIX)) {
        if (Object.keys(cartoonProgress).length < 185) {
          const parsed = JSON.parse(localStorage.getItem(k) ?? "null");
          if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
            const entries = Object.entries(parsed as Record<string, unknown>).slice(0, 1000);
            if (entries.length > 0) {
              cartoonProgress[k] = Object.fromEntries(entries);
            }
          }
        }
      }
    }
  } catch {
    // ignore
  }

  // Kids academy consolidated state
  try {
    const kidsStarsRaw = localStorage.getItem(KIDS_STARS_KEY);
    const kidsMasteredRaw = localStorage.getItem(KIDS_MASTERED_KEY);
    const kidsLangMode = localStorage.getItem(KIDS_LANG_MODE_KEY);
    const kidsMuted = localStorage.getItem(KIDS_SFX_MUTED_KEY);
    const stars = kidsStarsRaw !== null ? Math.max(0, Math.floor(Number(kidsStarsRaw) || 0)) : undefined;
    const mastered = kidsMasteredRaw ? JSON.parse(kidsMasteredRaw) : undefined;
    if (
      stars !== undefined ||
      (Array.isArray(mastered) && mastered.length > 0) ||
      kidsLangMode !== null ||
      kidsMuted !== null
    ) {
      cartoonProgress[KIDS_CARTOON_KEY] = {
        stars: stars ?? 15,
        mastered: Array.isArray(mastered) ? mastered.slice(0, 500) : [],
        langMode: kidsLangMode === "ar" || kidsLangMode === "en" ? kidsLangMode : "both",
        sfxMuted: kidsMuted === "1",
      };
    }
  } catch {
    // ignore
  }

  // Ni & Na companion + dialogue state
  try {
    const hidden = localStorage.getItem(NI_HIDDEN_KEY);
    const muted = localStorage.getItem(NI_MUTED_KEY);
    const persona = localStorage.getItem(NI_PERSONA_KEY);
    const chatRaw = localStorage.getItem(NI_CHAT_HISTORY_KEY);
    const planRaw = localStorage.getItem(NI_SAVED_PLAN_KEY);
    const streakDate = localStorage.getItem(NI_STREAK7_KEY);
    const callStyle = localStorage.getItem(NI_NA_CALL_STYLE_KEY);
    const dialect = localStorage.getItem(NI_NA_DIALECT_KEY);
    const chatHistory = chatRaw ? JSON.parse(chatRaw) : undefined;
    const savedPlan = planRaw ? JSON.parse(planRaw) : undefined;
    if (
      hidden !== null ||
      muted !== null ||
      persona !== null ||
      (Array.isArray(chatHistory) && chatHistory.length > 0) ||
      savedPlan ||
      streakDate !== null ||
      callStyle !== null ||
      dialect !== null
    ) {
      cartoonProgress[NI_STATE_CARTOON_KEY] = {
        hidden: hidden === "1",
        muted: muted === "1",
        persona: persona === "na" ? "na" : "ni",
        ...(Array.isArray(chatHistory) ? { chatHistory: chatHistory.slice(-10) } : {}),
        ...(savedPlan && typeof savedPlan === "object" ? { savedPlan } : {}),
        ...(streakDate ? { streakDate } : {}),
        ...(callStyle ? { callStyle } : {}),
        ...(dialect ? { dialect } : {}),
      };
    }
  } catch {
    // ignore
  }

  // Extra lightweight app preferences
  try {
    const anatomyLang = localStorage.getItem(ANATOMY_EXPLAIN_LANG_KEY);
    const moviesGender = localStorage.getItem("lugha-movies-gender-v1");
    const storySpeed = localStorage.getItem("lugha-story-speed");
    const storyViewMode = localStorage.getItem("lugha-story-view-mode");
    const extraPrefs: Record<string, unknown> = {};
    if (anatomyLang) extraPrefs.anatomyExplainLang = anatomyLang;
    if (moviesGender) extraPrefs.moviesGender = moviesGender;
    if (storySpeed) extraPrefs.storySpeed = storySpeed;
    if (storyViewMode) extraPrefs.storyViewMode = storyViewMode;
    if (Object.keys(extraPrefs).length > 0) {
      cartoonProgress[EXTRA_PREFS_CARTOON_KEY] = extraPrefs;
    }

    // Forever-persistent checkpoints & new superpower tools synced across devices & years
    const persistentExtraKeys = [
      "nearfa-placement-drafts-v1",
      "nearfa-level-audits-v1",
      "nearfa-survival-favs-v1",
      "nearfa-verbs-mastery-v1",
    ];
    for (const key of persistentExtraKeys) {
      const rawVal = localStorage.getItem(key);
      if (rawVal) {
        try {
          cartoonProgress[key] = JSON.parse(rawVal);
        } catch {
          // ignore
        }
      }
    }
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith("lugha-sessions-v2")) continue;
      const rawVal = localStorage.getItem(k);
      if (rawVal) {
        try {
          cartoonProgress[k] = JSON.parse(rawVal);
        } catch {
          // ignore
        }
      }
    }
  } catch {
    // ignore
  }

  const placementByLang = readAllPlacements();
  const dailyRoutine = readAllDailyRoutines();
  const activeSummary = getLearningSummary(activeLang);

  return enforceFirestoreCaps({
    version: SYNC_VERSION,
    activeLang,
    learningLangs: learningLangs.length ? learningLangs : [activeLang],
    dailyGoal,
    deviceMode,
    prefs: {
      sound: rawPrefs.sound !== false,
      reminders: rawPrefs.reminders !== false,
      haptics: rawPrefs.haptics !== false,
      level: typeof rawPrefs.level === "string" ? rawPrefs.level : "مبتدئ",
    },
    pathByLang: rawPathStore,
    pathLevelByLang,
    levelZeroByLang,
    schoolByLang,
    specialtiesByLang,
    activeSpecialtyByLang,
    activityDaysByLang,
    reviewItems: allReviews,
    storyPositions,
    cartoonProgress,
    placementByLang,
    dailyRoutine,
    summary: {
      completedStages: activeSummary.completedStages,
      totalStars: activeSummary.totalStars,
      xp: activeSummary.xp,
      streakDays: activeSummary.streakDays,
      reviewCount: allReviews.length,
    },
  });
}

function hasMeaningfulProgress(snap: CloudProgressSnapshot): boolean {
  if (snap.reviewItems.length > 0) return true;
  if (Object.keys(snap.storyPositions).length > 0) return true;
  if (Object.keys(snap.cartoonProgress).length > 0) return true;
  if (Object.keys(snap.placementByLang).length > 0) return true;
  if (Object.keys(snap.levelZeroByLang).length > 0) return true;
  if (Object.keys(snap.schoolByLang).length > 0) return true;
  if (Object.keys(snap.specialtiesByLang).length > 0) return true;
  for (const p of Object.values(snap.pathByLang)) {
    if (
      (p.next || 0) > 0 ||
      (p.xp || 0) > 0 ||
      Object.keys(p.stars ?? {}).length > 0 ||
      Object.keys(p.storyDone ?? {}).length > 0
    ) {
      return true;
    }
  }
  return false;
}

function mergeNumberRecord(
  a?: Record<string, number>,
  b?: Record<string, number>,
): Record<string, number> {
  const out: Record<string, number> = { ...(a ?? {}) };
  for (const [k, v] of Object.entries(b ?? {})) {
    const num = Math.floor(Number(v) || 0);
    out[k] = Math.max(out[k] ?? 0, num);
  }
  return out;
}

function mergeBoolRecord(
  a?: Record<number, boolean>,
  b?: Record<number, boolean>,
): Record<number, boolean> {
  const out: Record<number, boolean> = { ...(a ?? {}) };
  for (const [k, v] of Object.entries(b ?? {})) {
    if (v) out[Number(k)] = true;
  }
  return out;
}

function mergeStringUnion(a?: string[], b?: string[]): string[] {
  return Array.from(new Set([...(a ?? []), ...(b ?? [])].filter((x) => typeof x === "string")));
}

function mergeSkillModuleStore(
  lVal: Record<string, unknown>,
  rVal: Record<string, unknown>,
): Record<string, unknown> {
  const lMastered = (lVal.masteredByLang as Record<string, string[]>) ?? {};
  const rMastered = (rVal.masteredByLang as Record<string, string[]>) ?? {};
  const masteredByLang: Record<string, string[]> = {};
  for (const lang of new Set([...Object.keys(rMastered), ...Object.keys(lMastered)])) {
    masteredByLang[lang] = mergeStringUnion(lMastered[lang], rMastered[lang]);
  }

  const lScores = (lVal.quizScoresByLang as Record<string, Record<string, number>>) ?? {};
  const rScores = (rVal.quizScoresByLang as Record<string, Record<string, number>>) ?? {};
  const quizScoresByLang: Record<string, Record<string, number>> = {};
  for (const lang of new Set([...Object.keys(rScores), ...Object.keys(lScores)])) {
    quizScoresByLang[lang] = mergeNumberRecord(rScores[lang], lScores[lang]);
  }

  return { masteredByLang, quizScoresByLang };
}

function mergeLangProgress(a?: LangProgress, b?: LangProgress): LangProgress {
  const stars: Record<number, number> = {};
  for (const [k, v] of Object.entries(a?.stars ?? {})) {
    stars[Number(k)] = Math.max(stars[Number(k)] ?? 0, Math.floor(Number(v) || 0));
  }
  for (const [k, v] of Object.entries(b?.stars ?? {})) {
    stars[Number(k)] = Math.max(stars[Number(k)] ?? 0, Math.floor(Number(v) || 0));
  }
  const storyDone = mergeBoolRecord(a?.storyDone, b?.storyDone);
  return {
    next: Math.max(a?.next ?? 0, b?.next ?? 0),
    xp: Math.max(a?.xp ?? 0, b?.xp ?? 0),
    stars,
    done: mergeBoolRecord(a?.done, b?.done),
    ...(Object.keys(storyDone).length > 0 ? { storyDone } : {}),
  };
}

function mergeLevelZero(a?: LevelZeroProgress, b?: LevelZeroProgress): LevelZeroProgress {
  return {
    completedIds: mergeStringUnion(a?.completedIds, b?.completedIds),
    stars: mergeNumberRecord(a?.stars, b?.stars),
    graduated: Boolean(a?.graduated || b?.graduated),
    dismissedBanner: Boolean(a?.dismissedBanner || b?.dismissedBanner),
    masteredWords: mergeStringUnion(a?.masteredWords, b?.masteredWords),
    letterSpeakMode:
      a?.letterSpeakMode === "letter_and_word" || b?.letterSpeakMode === "letter_and_word"
        ? "letter_and_word"
        : "letter",
  };
}

function mergeSchoolProgress(a?: SchoolProgressState, b?: SchoolProgressState): SchoolProgressState {
  return {
    masteredIds: mergeStringUnion(a?.masteredIds, b?.masteredIds),
    bestScores: mergeNumberRecord(a?.bestScores, b?.bestScores),
    readIds: mergeStringUnion(a?.readIds, b?.readIds),
    understoodIds: mergeStringUnion(a?.understoodIds, b?.understoodIds),
  };
}

function mergeReviewItems(local: ReviewItem[], remote: ReviewItem[]): ReviewItem[] {
  const byId = new Map<string, ReviewItem>();
  for (const item of [...local, ...remote]) {
    if (!item || typeof item.id !== "string" || typeof item.target !== "string") continue;
    const prev = byId.get(item.id);
    if (!prev) {
      byId.set(item.id, item);
    } else {
      const newer = (item.updatedAt || 0) >= (prev.updatedAt || 0) ? item : prev;
      const older = newer === item ? prev : item;
      byId.set(item.id, {
        ...newer,
        manualFlag: Boolean(prev.manualFlag || item.manualFlag),
        mistakeFlag: Boolean(prev.mistakeFlag || item.mistakeFlag),
        repetitions: Math.max(prev.repetitions || 0, item.repetitions || 0),
        lapses: Math.max(prev.lapses || 0, item.lapses || 0),
        createdAt: Math.min(prev.createdAt || Date.now(), item.createdAt || Date.now()),
        updatedAt: Math.max(older.updatedAt || 0, newer.updatedAt || 0),
      });
    }
  }
  return Array.from(byId.values())
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
    .slice(0, 1500);
}

/**
 * Non-destructive merge between local and remote/backup snapshots.
 * Never wipes higher stages, stars, XP, words, notebook entries, or streak history.
 */
export function mergeSnapshots(
  local: CloudProgressSnapshot,
  remoteInput: Partial<CloudProgressSnapshot> | Record<string, unknown>,
): CloudProgressSnapshot {
  const remote = normalizeIncomingSnapshot(remoteInput);
  const localHasData = hasMeaningfulProgress(local);
  const remoteHasData = hasMeaningfulProgress(remote);

  const activeLang =
    !localHasData && remoteHasData && isLangAvailable(remote.activeLang)
      ? remote.activeLang
      : local.activeLang;

  const pathByLang: Record<string, LangProgress> = {};
  for (const k of new Set([...Object.keys(local.pathByLang), ...Object.keys(remote.pathByLang)])) {
    if (!isLangAvailable(k)) continue;
    pathByLang[k] = mergeLangProgress(local.pathByLang[k], remote.pathByLang[k]);
  }

  const pathLevelByLang: Record<string, number> = { ...remote.pathLevelByLang };
  for (const [k, v] of Object.entries(local.pathLevelByLang)) {
    pathLevelByLang[k] = Math.max(pathLevelByLang[k] ?? 0, clampLevel(v));
  }

  const levelZeroByLang: Record<string, LevelZeroProgress> = {};
  for (const k of new Set([
    ...Object.keys(local.levelZeroByLang),
    ...Object.keys(remote.levelZeroByLang),
  ])) {
    levelZeroByLang[k] = mergeLevelZero(local.levelZeroByLang[k], remote.levelZeroByLang[k]);
  }

  const schoolByLang: Record<string, SchoolProgressState> = {};
  for (const k of new Set([...Object.keys(local.schoolByLang), ...Object.keys(remote.schoolByLang)])) {
    schoolByLang[k] = mergeSchoolProgress(local.schoolByLang[k], remote.schoolByLang[k]);
  }

  const specialtiesByLang: Record<string, MedProgressMap> = {};
  for (const k of new Set([
    ...Object.keys(local.specialtiesByLang),
    ...Object.keys(remote.specialtiesByLang),
  ])) {
    specialtiesByLang[k] = mergeNumberRecord(
      local.specialtiesByLang[k],
      remote.specialtiesByLang[k],
    );
  }

  const activeSpecialtyByLang: Record<string, string> = {
    ...remote.activeSpecialtyByLang,
    ...local.activeSpecialtyByLang,
  };

  const activityDaysByLang: Record<string, string[]> = {};
  for (const k of new Set([
    ...Object.keys(local.activityDaysByLang),
    ...Object.keys(remote.activityDaysByLang),
  ])) {
    activityDaysByLang[k] = mergeStringUnion(
      local.activityDaysByLang[k],
      remote.activityDaysByLang[k],
    )
      .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
      .sort()
      .slice(-365);
  }

  const storyPositionsRaw = mergeNumberRecord(remote.storyPositions, local.storyPositions);
  const storyPositions: Record<string, number> = {};
  for (const [sk, sv] of Object.entries(storyPositionsRaw).slice(0, 500)) {
    storyPositions[sk] = sv;
  }

  const cartoonProgressRaw: Record<string, Record<string, unknown>> = {
    ...remote.cartoonProgress,
    ...local.cartoonProgress,
  };
  for (const [k, rVal] of Object.entries(remote.cartoonProgress)) {
    const lVal = local.cartoonProgress[k];
    if (!lVal || !rVal) continue;
    if (Array.isArray(lVal.completed) && Array.isArray(rVal.completed)) {
      const mergedCompleted = Array.from(
        new Set([...(lVal.completed as number[]), ...(rVal.completed as number[])]),
      );
      cartoonProgressRaw[k] = { ...rVal, ...lVal, completed: mergedCompleted };
    } else if (k === NOTEBOOK_KEY) {
      const lItems = Array.isArray(lVal.items) ? (lVal.items as Array<Record<string, unknown>>) : [];
      const rItems = Array.isArray(rVal.items) ? (rVal.items as Array<Record<string, unknown>>) : [];
      const byId = new Map<string, Record<string, unknown>>();
      for (const item of [...rItems, ...lItems]) {
        if (!item || typeof item.id !== "string") continue;
        const prev = byId.get(item.id);
        if (!prev) {
          byId.set(item.id, item);
        } else {
          const newer = (Number(item.updatedAt) || 0) >= (Number(prev.updatedAt) || 0) ? item : prev;
          byId.set(item.id, {
            ...newer,
            mastered: Boolean(prev.mastered || item.mastered),
            updatedAt: Math.max(Number(prev.updatedAt) || 0, Number(item.updatedAt) || 0),
          });
        }
      }
      cartoonProgressRaw[k] = {
        items: Array.from(byId.values())
          .sort((a, b) => (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0))
          .slice(0, 800),
      };
    } else if (k === STORY_LIBRARY_KEY) {
      const lItems = Array.isArray(lVal.items) ? (lVal.items as Array<Record<string, unknown>>) : [];
      const rItems = Array.isArray(rVal.items) ? (rVal.items as Array<Record<string, unknown>>) : [];
      const byKey = new Map<string, Record<string, unknown>>();
      for (const item of [...rItems, ...lItems]) {
        if (!item || typeof item.key !== "string") continue;
        const prev = byKey.get(item.key);
        if (!prev) {
          byKey.set(item.key, item);
        } else {
          const newer = (Number(item.updatedAt) || 0) >= (Number(prev.updatedAt) || 0) ? item : prev;
          byKey.set(item.key, {
            ...prev,
            ...newer,
            updatedAt: Math.max(Number(prev.updatedAt) || 0, Number(item.updatedAt) || 0),
          });
        }
      }
      cartoonProgressRaw[k] = {
        items: Array.from(byKey.values())
          .sort((a, b) => (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0))
          .slice(0, 400),
      };
    } else if (k === CUSTOM_VOCAB_KEY) {
      const lItems = Array.isArray(lVal.items) ? (lVal.items as Array<Record<string, unknown>>) : [];
      const rItems = Array.isArray(rVal.items) ? (rVal.items as Array<Record<string, unknown>>) : [];
      const byId = new Map<string, Record<string, unknown>>();
      for (const item of [...rItems, ...lItems]) {
        if (!item || typeof item.id !== "string") continue;
        byId.set(item.id, item);
      }
      cartoonProgressRaw[k] = {
        items: Array.from(byId.values())
          .sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0))
          .slice(0, 600),
      };
    } else if (
      k === GRAMMAR_PROGRESS_KEY ||
      k === PRONUNCIATION_PROGRESS_KEY ||
      k === SPEAKING_PROGRESS_KEY
    ) {
      cartoonProgressRaw[k] = mergeSkillModuleStore(lVal, rVal);
    } else if (k.startsWith(ILLUSTRATED_DONE_PREFIX)) {
      const lIds = Array.isArray(lVal.ids) ? (lVal.ids as string[]) : [];
      const rIds = Array.isArray(rVal.ids) ? (rVal.ids as string[]) : [];
      cartoonProgressRaw[k] = { ids: mergeStringUnion(lIds, rIds).slice(0, 300) };
    } else if (k.startsWith(LEARNED_ITEMS_PREFIX)) {
      const lKeys = Array.isArray(lVal.keys) ? (lVal.keys as string[]) : [];
      const rKeys = Array.isArray(rVal.keys) ? (rVal.keys as string[]) : [];
      cartoonProgressRaw[k] = { keys: mergeStringUnion(lKeys, rKeys).slice(0, 1500) };
    } else if (k.startsWith(LEARNED_META_PREFIX)) {
      cartoonProgressRaw[k] = { ...rVal, ...lVal };
    } else if (k === KIDS_CARTOON_KEY) {
      const lMastered = Array.isArray(lVal.mastered) ? (lVal.mastered as string[]) : [];
      const rMastered = Array.isArray(rVal.mastered) ? (rVal.mastered as string[]) : [];
      cartoonProgressRaw[k] = {
        ...rVal,
        ...lVal,
        stars: Math.max(Number(rVal.stars) || 0, Number(lVal.stars) || 0),
        mastered: mergeStringUnion(lMastered, rMastered).slice(0, 500),
      };
    } else if (k === NI_STATE_CARTOON_KEY) {
      const lChat = Array.isArray(lVal.chatHistory) ? (lVal.chatHistory as unknown[]) : [];
      const rChat = Array.isArray(rVal.chatHistory) ? (rVal.chatHistory as unknown[]) : [];
      cartoonProgressRaw[k] = {
        ...rVal,
        ...lVal,
        chatHistory: (lChat.length > 0 ? lChat : rChat).slice(-10),
        savedPlan: lVal.savedPlan ?? rVal.savedPlan,
      };
    } else if (k.startsWith("lugha-listening-v1-") || k.startsWith("lugha-podcast-v1-")) {
      cartoonProgressRaw[k] = {
        ...rVal,
        ...lVal,
        completed: Boolean(rVal.completed || lVal.completed),
        lastLineIdx: Math.max(Number(rVal.lastLineIdx) || 0, Number(lVal.lastLineIdx) || 0),
      };
    } else if (k === "nearfa-stage-keys-v2") {
      const lUnlocked = (lVal.unlockedByLang as Record<string, number[]>) ?? {};
      const rUnlocked = (rVal.unlockedByLang as Record<string, number[]>) ?? {};
      const unlockedByLang: Record<string, number[]> = {};
      for (const lang of new Set([...Object.keys(lUnlocked), ...Object.keys(rUnlocked)])) {
        unlockedByLang[lang] = Array.from(
          new Set([...(rUnlocked[lang] ?? []), ...(lUnlocked[lang] ?? [])]),
        );
      }
      cartoonProgressRaw[k] = {
        ...rVal,
        ...lVal,
        keys: Math.max(Number(rVal.keys) || 0, Number(lVal.keys) || 0),
        goldenKeys: Math.max(Number(rVal.goldenKeys) || 0, Number(lVal.goldenKeys) || 0),
        gems: Math.max(Number(rVal.gems) || 0, Number(lVal.gems) || 0),
        unlockedByLang,
        dailyTop300Claims: {
          ...((rVal.dailyTop300Claims as Record<string, unknown>) ?? {}),
          ...((lVal.dailyTop300Claims as Record<string, unknown>) ?? {}),
        },
      };
    } else if (k === "nearfa-bonus-xp-v1") {
      const lBonuses = Array.isArray(lVal.dailyGoalBonuses)
        ? (lVal.dailyGoalBonuses as string[])
        : [];
      const rBonuses = Array.isArray(rVal.dailyGoalBonuses)
        ? (rVal.dailyGoalBonuses as string[])
        : [];
      cartoonProgressRaw[k] = {
        totalBonusXp: Math.max(Number(rVal.totalBonusXp) || 0, Number(lVal.totalBonusXp) || 0),
        dailyGoalBonuses: mergeStringUnion(rBonuses, lBonuses).slice(-90),
        updatedAt: Math.max(Number(rVal.updatedAt) || 0, Number(lVal.updatedAt) || 0),
      };
    } else if (k === NIR_PASS_STORAGE_KEY) {
      const lPass = sanitizeNirPassState(lVal);
      const rPass = sanitizeNirPassState(rVal);
      const mergedClaimed = Array.from(
        new Set([...rPass.claimedTiers, ...lPass.claimedTiers]),
      ).sort((a, b) => a - b);
      const mergedAt: Record<number, number> = {
        ...rPass.claimedAtByTier,
        ...lPass.claimedAtByTier,
      };
      const mergedMissionKeys = mergeStringUnion(
        rPass.claimedMissionKeys,
        lPass.claimedMissionKeys,
      ).slice(-350);
      const earlierStart =
        lPass.seasonStartDateKey <= rPass.seasonStartDateKey
          ? lPass.seasonStartDateKey
          : rPass.seasonStartDateKey;
      const mergedOverrides = {
        ...rPass.dailyOverrides,
        ...lPass.dailyOverrides,
      };
      cartoonProgressRaw[k] = sanitizeNirPassState({
        seasonId: lPass.seasonId,
        seasonStartDateKey: earlierStart,
        passPoints: Math.max(rPass.passPoints, lPass.passPoints),
        claimedTiers: mergedClaimed,
        claimedAtByTier: mergedAt,
        claimedMissionKeys: mergedMissionKeys,
        boostCharges:
          lPass.updatedAt >= rPass.updatedAt ? lPass.boostCharges : rPass.boostCharges,
        goldBoostCharges:
          lPass.updatedAt >= rPass.updatedAt ? lPass.goldBoostCharges : rPass.goldBoostCharges,
        rerollCharges:
          lPass.updatedAt >= rPass.updatedAt ? lPass.rerollCharges : rPass.rerollCharges,
        dailyOverrides: mergedOverrides,
        bonusVaultClaimedCount: Math.max(
          rPass.bonusVaultClaimedCount,
          lPass.bonusVaultClaimedCount,
        ),
        updatedAt: Math.max(rPass.updatedAt, lPass.updatedAt),
      }) as unknown as Record<string, unknown>;
    } else if (k.startsWith("lugha-oxford-progress-v1")) {
      const lUnits = (lVal.completedUnits as Record<string, { stars?: number; accuracy?: number }>) ?? {};
      const rUnits = (rVal.completedUnits as Record<string, { stars?: number; accuracy?: number }>) ?? {};
      const completedUnits: Record<string, unknown> = { ...rUnits };
      for (const [uid, u] of Object.entries(lUnits)) {
        const prev = rUnits[uid];
        completedUnits[uid] = prev
          ? {
              ...prev,
              ...u,
              stars: Math.max(Number(prev.stars) || 0, Number(u.stars) || 0),
              accuracy: Math.max(Number(prev.accuracy) || 0, Number(u.accuracy) || 0),
            }
          : u;
      }
      cartoonProgressRaw[k] = {
        ...rVal,
        ...lVal,
        completedUnits,
        completedReviews: {
          ...((rVal.completedReviews as Record<string, unknown>) ?? {}),
          ...((lVal.completedReviews as Record<string, unknown>) ?? {}),
        },
        completedStories: {
          ...((rVal.completedStories as Record<string, unknown>) ?? {}),
          ...((lVal.completedStories as Record<string, unknown>) ?? {}),
        },
        xp: Math.max(Number(rVal.xp) || 0, Number(lVal.xp) || 0),
      };
    } else if (k.startsWith("lugha-speaking-videos-v1")) {
      cartoonProgressRaw[k] = {
        ...rVal,
        ...lVal,
        completed: {
          ...((rVal.completed as Record<string, unknown>) ?? {}),
          ...((lVal.completed as Record<string, unknown>) ?? {}),
        },
        xp: Math.max(Number(rVal.xp) || 0, Number(lVal.xp) || 0),
      };
    } else if (k === "lugha-movies-progress-v1" || k === "lugha-sign-progress-v1") {
      const lIds = Array.isArray(lVal.completedIds) ? (lVal.completedIds as string[]) : [];
      const rIds = Array.isArray(rVal.completedIds) ? (rVal.completedIds as string[]) : [];
      cartoonProgressRaw[k] = {
        ...rVal,
        ...lVal,
        ...(lIds.length || rIds.length
          ? { completedIds: Array.from(new Set([...rIds, ...lIds])) }
          : {}),
      };
    } else if (k === "nearfa-goals-config-v1") {
      const lUpd = Number(lVal.updatedAt) || 0;
      const rUpd = Number(rVal.updatedAt) || 0;
      cartoonProgressRaw[k] = rUpd > lUpd ? rVal : lVal;
    } else if (k === "nearfa-goals-progress-v1") {
      cartoonProgressRaw[k] = mergeGoalsProgress(rVal, false) as unknown as Record<string, unknown>;
    } else if (k === USER_TASKS_STORAGE_KEY) {
      cartoonProgressRaw[k] = mergeUserTasks(rVal, false) as unknown as Record<string, unknown>;
    } else if (k === EXTRA_PREFS_CARTOON_KEY) {
      cartoonProgressRaw[k] = { ...rVal, ...lVal };
    }
  }

  const cartoonProgress: Record<string, Record<string, unknown>> = {};
  for (const [ck, cv] of Object.entries(cartoonProgressRaw).slice(0, 200)) {
    cartoonProgress[ck] = cv;
  }

  const reviewItems = mergeReviewItems(local.reviewItems, remote.reviewItems);

  const placementByLang: Record<string, PlacementResult> = { ...remote.placementByLang };
  for (const [k, locP] of Object.entries(local.placementByLang)) {
    const remP = placementByLang[k];
    if (!remP) {
      placementByLang[k] = locP;
    } else {
      const newer = locP.takenAt >= remP.takenAt ? locP : remP;
      placementByLang[k] = { ...newer, applied: Boolean(locP.applied || remP.applied) };
    }
  }

  const dailyRoutine: Record<string, DailyRoutineRecord> = { ...remote.dailyRoutine };
  for (const [k, locR] of Object.entries(local.dailyRoutine)) {
    const remR = dailyRoutine[k];
    if (!remR) {
      dailyRoutine[k] = locR;
    } else {
      dailyRoutine[k] = {
        ...locR,
        lessonDone: locR.lessonDone || remR.lessonDone,
        reviewsCount: Math.max(locR.reviewsCount, remR.reviewsCount),
        immersionDone: locR.immersionDone || remR.immersionDone,
        updatedAt: Math.max(locR.updatedAt, remR.updatedAt),
      };
    }
  }

  const learningLangs = mergeStringUnion(local.learningLangs, remote.learningLangs)
    .filter(isLangAvailable)
    .slice(0, 30);

  return enforceFirestoreCaps({
    version: SYNC_VERSION,
    activeLang,
    learningLangs: learningLangs.length ? learningLangs : [activeLang],
    dailyGoal: localHasData ? local.dailyGoal : remote.dailyGoal || local.dailyGoal,
    deviceMode: localHasData ? local.deviceMode : remote.deviceMode || local.deviceMode,
    prefs: localHasData ? local.prefs : remote.prefs,
    pathByLang,
    pathLevelByLang,
    levelZeroByLang,
    schoolByLang,
    specialtiesByLang,
    activeSpecialtyByLang,
    activityDaysByLang,
    reviewItems,
    storyPositions,
    cartoonProgress,
    placementByLang,
    dailyRoutine,
    summary: {
      completedStages: Object.values(pathByLang).reduce(
        (sum, p) => sum + Object.keys(p.done ?? {}).length,
        0,
      ),
      totalStars: Object.values(pathByLang).reduce(
        (sum, p) => sum + Object.values(p.stars ?? {}).reduce((a, b) => a + b, 0),
        0,
      ),
      xp: Object.values(pathByLang).reduce((sum, p) => sum + (p.xp || 0), 0),
      streakDays: (activityDaysByLang[activeLang] ?? []).length,
      reviewCount: reviewItems.length,
    },
  });
}

function normalizeIncomingSnapshot(raw: unknown): CloudProgressSnapshot {
  const base = collectLocalProgressSnapshot();
  if (!raw || typeof raw !== "object") {
    return {
      ...base,
      pathByLang: {},
      pathLevelByLang: {},
      levelZeroByLang: {},
      schoolByLang: {},
      specialtiesByLang: {},
      activeSpecialtyByLang: {},
      activityDaysByLang: {},
      reviewItems: [],
      storyPositions: {},
      cartoonProgress: {},
      placementByLang: {},
      dailyRoutine: {},
    };
  }
  const obj = raw as Record<string, unknown>;

  const parseMaybeJson = <T,>(val: unknown): T | undefined => {
    if (val && typeof val === "object") return val as T;
    if (typeof val === "string") {
      try {
        const parsed = JSON.parse(val);
        if (parsed && typeof parsed === "object") return parsed as T;
      } catch {
        // ignore
      }
    }
    return undefined;
  };

  const legacyPath = parseMaybeJson<Record<string, LangProgress>>(obj["lugha-path"]);
  const legacyReviews = parseMaybeJson<ReviewItem[]>(obj["lugha-srs-review-v1"]);
  const legacyPrefs = parseMaybeJson<Record<string, unknown>>(obj["lugha-prefs"]);

  const activeLang =
    typeof obj.activeLang === "string" && isLangAvailable(obj.activeLang)
      ? obj.activeLang
      : typeof legacyPrefs?.active === "string" && isLangAvailable(legacyPrefs.active)
        ? legacyPrefs.active
        : "en";
  const rawLearning = Array.isArray(obj.learningLangs)
    ? obj.learningLangs
    : Array.isArray(legacyPrefs?.learning)
      ? legacyPrefs.learning
      : [];
  const learningLangs = rawLearning.filter(
    (c): c is string => typeof c === "string" && isLangAvailable(c),
  );
  const dailyGoal = Math.max(
    1,
    Math.min(180, Math.floor(Number(obj.dailyGoal ?? legacyPrefs?.dailyGoal) || 10)),
  );

  return {
    version: SYNC_VERSION,
    activeLang,
    learningLangs: learningLangs.length ? learningLangs : [activeLang],
    dailyGoal,
    deviceMode: obj.deviceMode === "tablet" ? "tablet" : "phone",
    prefs: {
      sound: (obj.prefs as { sound?: boolean })?.sound !== false,
      reminders: (obj.prefs as { reminders?: boolean })?.reminders !== false,
      haptics: (obj.prefs as { haptics?: boolean })?.haptics !== false,
      level: String((obj.prefs as { level?: string })?.level ?? "مبتدئ"),
    },
    pathByLang:
      (obj.pathByLang && typeof obj.pathByLang === "object"
        ? (obj.pathByLang as Record<string, LangProgress>)
        : legacyPath) ?? {},
    pathLevelByLang:
      (obj.pathLevelByLang && typeof obj.pathLevelByLang === "object"
        ? (obj.pathLevelByLang as Record<string, number>)
        : {}) ?? {},
    levelZeroByLang:
      (obj.levelZeroByLang && typeof obj.levelZeroByLang === "object"
        ? (obj.levelZeroByLang as Record<string, LevelZeroProgress>)
        : {}) ?? {},
    schoolByLang:
      (obj.schoolByLang && typeof obj.schoolByLang === "object"
        ? (obj.schoolByLang as Record<string, SchoolProgressState>)
        : {}) ?? {},
    specialtiesByLang:
      (obj.specialtiesByLang && typeof obj.specialtiesByLang === "object"
        ? (obj.specialtiesByLang as Record<string, MedProgressMap>)
        : {}) ?? {},
    activeSpecialtyByLang:
      (obj.activeSpecialtyByLang && typeof obj.activeSpecialtyByLang === "object"
        ? (obj.activeSpecialtyByLang as Record<string, string>)
        : {}) ?? {},
    activityDaysByLang:
      (obj.activityDaysByLang && typeof obj.activityDaysByLang === "object"
        ? (obj.activityDaysByLang as Record<string, string[]>)
        : {}) ?? {},
    reviewItems:
      (Array.isArray(obj.reviewItems) ? (obj.reviewItems as ReviewItem[]) : legacyReviews) ?? [],
    storyPositions:
      (obj.storyPositions && typeof obj.storyPositions === "object"
        ? (obj.storyPositions as Record<string, number>)
        : {}) ?? {},
    cartoonProgress:
      (obj.cartoonProgress && typeof obj.cartoonProgress === "object"
        ? (obj.cartoonProgress as Record<string, Record<string, unknown>>)
        : {}) ?? {},
    placementByLang:
      (obj.placementByLang && typeof obj.placementByLang === "object"
        ? (obj.placementByLang as Record<string, PlacementResult>)
        : {}) ?? {},
    dailyRoutine:
      (obj.dailyRoutine && typeof obj.dailyRoutine === "object"
        ? (obj.dailyRoutine as Record<string, DailyRoutineRecord>)
        : {}) ?? {},
    summary: {
      completedStages: Number((obj.summary as { completedStages?: number })?.completedStages) || 0,
      totalStars: Number((obj.summary as { totalStars?: number })?.totalStars) || 0,
      xp: Number((obj.summary as { xp?: number })?.xp) || 0,
      streakDays: Number((obj.summary as { streakDays?: number })?.streakDays) || 0,
      reviewCount: Number((obj.summary as { reviewCount?: number })?.reviewCount) || 0,
    },
  };
}

export function applySnapshotToLocalStorage(snapshot: CloudProgressSnapshot) {
  if (typeof window === "undefined") return;
  isApplyingRemote = true;
  try {
    try {
      const existingPrefs = JSON.parse(localStorage.getItem(PREFS_KEY) ?? "{}") as Record<
        string,
        unknown
      >;
      localStorage.setItem(
        PREFS_KEY,
        JSON.stringify({
          ...existingPrefs,
          active: snapshot.activeLang,
          learning: snapshot.learningLangs,
          dailyGoal: snapshot.dailyGoal,
          deviceMode: snapshot.deviceMode,
          sound: snapshot.prefs.sound,
          reminders: snapshot.prefs.reminders,
          haptics: snapshot.prefs.haptics,
          level: snapshot.prefs.level,
        }),
      );
    } catch {
      // ignore
    }

    try {
      localStorage.setItem(PATH_KEY, JSON.stringify(snapshot.pathByLang));
    } catch {
      // ignore
    }

    for (const [lang, lvl] of Object.entries(snapshot.pathLevelByLang)) {
      try {
        localStorage.setItem(scopedStorageKey(PATH_LEVEL_KEY, lang), String(clampLevel(lvl)));
      } catch {
        // ignore
      }
    }

    for (const [lang, lz] of Object.entries(snapshot.levelZeroByLang)) {
      try {
        localStorage.setItem(scopedStorageKey(LZ_KEY, lang), JSON.stringify(lz));
      } catch {
        // ignore
      }
    }

    for (const [lang, sch] of Object.entries(snapshot.schoolByLang)) {
      try {
        localStorage.setItem(scopedStorageKey(SCHOOL_KEY, lang), JSON.stringify(sch));
      } catch {
        // ignore
      }
    }

    for (const [lang, med] of Object.entries(snapshot.specialtiesByLang)) {
      try {
        localStorage.setItem(scopedStorageKey(MED_KEY, lang), JSON.stringify(med));
      } catch {
        // ignore
      }
    }

    for (const [lang, specId] of Object.entries(snapshot.activeSpecialtyByLang)) {
      try {
        localStorage.setItem(scopedStorageKey(ACTIVE_SPEC_KEY, lang), specId);
      } catch {
        // ignore
      }
    }

    for (const [lang, days] of Object.entries(snapshot.activityDaysByLang)) {
      try {
        localStorage.setItem(scopedStorageKey(ACTIVITY_KEY, lang), JSON.stringify(days));
      } catch {
        // ignore
      }
    }

    try {
      localStorage.setItem(REVIEW_KEY, JSON.stringify(snapshot.reviewItems));
    } catch {
      // ignore
    }

    for (const [k, pos] of Object.entries(snapshot.storyPositions)) {
      try {
        localStorage.setItem(k, String(pos));
      } catch {
        // ignore
      }
    }

    for (const [k, val] of Object.entries(snapshot.cartoonProgress)) {
      try {
        if (
          (k === "lugha-ai-coach-history-v1" ||
            k === NOTEBOOK_KEY ||
            k === STORY_LIBRARY_KEY ||
            k === CUSTOM_VOCAB_KEY) &&
          val &&
          Array.isArray((val as { items?: unknown }).items)
        ) {
          localStorage.setItem(k, JSON.stringify((val as { items: unknown[] }).items));
        } else if (
          k.startsWith(ILLUSTRATED_DONE_PREFIX) &&
          val &&
          Array.isArray((val as { ids?: unknown }).ids)
        ) {
          localStorage.setItem(k, JSON.stringify((val as { ids: unknown[] }).ids));
        } else if (
          k.startsWith(LEARNED_ITEMS_PREFIX) &&
          val &&
          Array.isArray((val as { keys?: unknown }).keys)
        ) {
          localStorage.setItem(k, JSON.stringify((val as { keys: unknown[] }).keys));
        } else if (k === KIDS_CARTOON_KEY && val && typeof val === "object") {
          const kv = val as {
            stars?: number;
            mastered?: unknown[];
            langMode?: string;
            sfxMuted?: boolean;
          };
          if (typeof kv.stars === "number") {
            localStorage.setItem(KIDS_STARS_KEY, String(Math.max(0, Math.floor(kv.stars))));
          }
          if (Array.isArray(kv.mastered)) {
            localStorage.setItem(KIDS_MASTERED_KEY, JSON.stringify(kv.mastered));
          }
          if (kv.langMode === "ar" || kv.langMode === "en" || kv.langMode === "both") {
            localStorage.setItem(KIDS_LANG_MODE_KEY, kv.langMode);
          }
          if (typeof kv.sfxMuted === "boolean") {
            localStorage.setItem(KIDS_SFX_MUTED_KEY, kv.sfxMuted ? "1" : "0");
          }
        } else if (k === NI_STATE_CARTOON_KEY && val && typeof val === "object") {
          const nv = val as {
            hidden?: boolean;
            muted?: boolean;
            persona?: string;
            chatHistory?: unknown[];
            savedPlan?: unknown;
            streakDate?: string;
            callStyle?: string;
            dialect?: string;
          };
          if (typeof nv.hidden === "boolean") {
            localStorage.setItem(NI_HIDDEN_KEY, nv.hidden ? "1" : "0");
          }
          if (typeof nv.muted === "boolean") {
            localStorage.setItem(NI_MUTED_KEY, nv.muted ? "1" : "0");
          }
          if (nv.persona === "ni" || nv.persona === "na") {
            localStorage.setItem(NI_PERSONA_KEY, nv.persona);
          }
          if (Array.isArray(nv.chatHistory)) {
            localStorage.setItem(NI_CHAT_HISTORY_KEY, JSON.stringify(nv.chatHistory.slice(-10)));
          }
          if (nv.savedPlan && typeof nv.savedPlan === "object") {
            localStorage.setItem(NI_SAVED_PLAN_KEY, JSON.stringify(nv.savedPlan));
          }
          if (typeof nv.streakDate === "string" && nv.streakDate) {
            localStorage.setItem(NI_STREAK7_KEY, nv.streakDate);
          }
          if (typeof nv.callStyle === "string" && nv.callStyle) {
            localStorage.setItem(NI_NA_CALL_STYLE_KEY, nv.callStyle);
          }
          if (typeof nv.dialect === "string" && nv.dialect) {
            localStorage.setItem(NI_NA_DIALECT_KEY, nv.dialect);
          }
        } else if (k === EXTRA_PREFS_CARTOON_KEY && val && typeof val === "object") {
          const ev = val as {
            anatomyExplainLang?: string;
            moviesGender?: string;
            storySpeed?: string;
            storyViewMode?: string;
          };
          if (ev.anatomyExplainLang) {
            localStorage.setItem(ANATOMY_EXPLAIN_LANG_KEY, ev.anatomyExplainLang);
          }
          if (ev.moviesGender) {
            localStorage.setItem("lugha-movies-gender-v1", ev.moviesGender);
          }
          if (ev.storySpeed) {
            localStorage.setItem("lugha-story-speed", ev.storySpeed);
          }
          if (ev.storyViewMode) {
            localStorage.setItem("lugha-story-view-mode", ev.storyViewMode);
          }
        } else {
          localStorage.setItem(k, JSON.stringify(val));
        }
      } catch {
        // ignore
      }
    }

    mergePlacements(snapshot.placementByLang, false);
    mergeDailyRoutines(snapshot.dailyRoutine, false);

    window.dispatchEvent(new Event(PREFS_EVENT));
    window.dispatchEvent(new Event(PATH_LEVEL_EVENT));
    window.dispatchEvent(new Event("lugha-sync"));
    window.dispatchEvent(new Event(SCHOOL_EVENT));
    window.dispatchEvent(new Event(ACTIVE_SPEC_EVENT));
    window.dispatchEvent(new Event(ACTIVITY_EVENT));
    window.dispatchEvent(new Event(REVIEW_EVENT));
    window.dispatchEvent(new Event(PLACEMENT_EVENT));
    window.dispatchEvent(new Event(DAILY_ROUTINE_EVENT));
    window.dispatchEvent(new Event(GOALS_CHANGE_EVENT));
    window.dispatchEvent(new Event(USER_TASKS_EVENT));
    window.dispatchEvent(new Event("lugha-oxford-change"));
    window.dispatchEvent(new Event("lugha-speaking-videos-change"));
    window.dispatchEvent(new Event("lugha-movies-sync"));
    window.dispatchEvent(new Event("nearfa-stage-keys-change"));
    window.dispatchEvent(new Event(LEVEL_XP_EVENT));
    window.dispatchEvent(new Event(NIR_PASS_EVENT));
    window.dispatchEvent(new Event(NOTEBOOK_EVENT));
    window.dispatchEvent(new Event(STORY_LIBRARY_EVENT));
    window.dispatchEvent(new Event(CUSTOM_VOCAB_EVENT));
    window.dispatchEvent(new Event(GRAMMAR_PROGRESS_EVENT));
    window.dispatchEvent(new Event(PRONUNCIATION_PROGRESS_EVENT));
    window.dispatchEvent(new Event(SPEAKING_PROGRESS_EVENT));
    window.dispatchEvent(new Event(KIDS_SYNC_EVENT));
    window.dispatchEvent(new Event(LEARNED_WORDS_EVENT));
    window.dispatchEvent(new Event(NI_SYNC_EVENT));
    window.dispatchEvent(new Event(NI_VISIBILITY_EVENT));
    window.dispatchEvent(new Event("nearfa-real-study-update"));
  } finally {
    setTimeout(() => {
      isApplyingRemote = false;
    }, 50);
  }
}

// ---------- Account Profile & Visual Appearance Cloud Sync ----------

interface CollectedAccountProfile {
  displayName: string;
  email?: string;
  avatarSrc?: string;
  coverSrc?: string;
  nameCustom?: boolean;
  avatarCustom?: boolean;
  emailCustom?: boolean;
  theme?: string;
  customTheme?: CustomThemeConfig;
  uiLang?: string;
  ttsVoice?: string;
  pathLayout?: "rows" | "winding";
  fontScale?: number;
  homeLayout?: HomeLayoutConfig;
  wallpaperDim?: number;
  wallpaperBlur?: boolean;
  syncCode?: string;
  lastKnownDbId?: string;
  profileUpdatedAt: number;
}

function readLocalProfileUpdatedAt(): number {
  try {
    const n = Number(localStorage.getItem(PROFILE_UPDATED_AT_KEY) || "0");
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

function collectLocalAccountProfile(fbUid: string, syncCode?: string | null): CollectedAccountProfile {
  let storedUser: AuthUser | null = null;
  let storedProfile: UserProfile | null = null;
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { user?: AuthUser | null; profile?: UserProfile | null };
      if (parsed.user?.id === fbUid) {
        storedUser = parsed.user ?? null;
        storedProfile = parsed.profile ?? null;
      }
    }
  } catch {
    // ignore
  }

  let override: Record<string, unknown> = {};
  try {
    const rawOv = localStorage.getItem(PROFILE_OVERRIDES_KEY);
    if (rawOv) {
      const parsedOv = JSON.parse(rawOv) as Record<string, Record<string, unknown>>;
      if (parsedOv && typeof parsedOv === "object" && parsedOv[fbUid]) {
        override = parsedOv[fbUid];
      }
    }
  } catch {
    // ignore
  }

  const fb = auth.currentUser;
  const rawName =
    (typeof override.name === "string" && override.name.trim()) ||
    storedProfile?.name?.trim() ||
    fb?.displayName?.trim() ||
    "متعلّم nearfa";
  const displayName = rawName.slice(0, 40) || "متعلّم nearfa";

  const rawEmail =
    (typeof override.email === "string" && override.email.trim()) ||
    storedUser?.email?.trim() ||
    fb?.email?.trim() ||
    undefined;
  const email = rawEmail && rawEmail.length <= 160 ? rawEmail : undefined;

  const rawAvatar =
    (typeof override.avatarSrc === "string" && override.avatarSrc) ||
    storedProfile?.avatarSrc ||
    fb?.photoURL ||
    undefined;
  const avatarSrc =
    rawAvatar && rawAvatar.length > 0 && rawAvatar.length <= 155_000 ? rawAvatar : undefined;

  const rawCover =
    override.coverSrc === null
      ? undefined
      : (typeof override.coverSrc === "string" && override.coverSrc) || storedProfile?.coverSrc;
  const coverSrc =
    rawCover && rawCover.length > 0 && rawCover.length <= 340_000 ? rawCover : undefined;

  let theme: string | undefined;
  let customTheme: CustomThemeConfig | undefined;
  try {
    const savedTheme = localStorage.getItem(THEME_KEY);
    if (savedTheme && savedTheme.length <= 32) {
      theme = savedTheme;
    }
    const rawCustomTheme = localStorage.getItem(CUSTOM_THEME_KEY);
    if (rawCustomTheme) {
      const parsed = JSON.parse(rawCustomTheme) as Partial<CustomThemeConfig>;
      if (
        parsed &&
        typeof parsed.bg === "string" &&
        /^#[0-9a-fA-F]{6}$/.test(parsed.bg) &&
        typeof parsed.accent === "string" &&
        /^#[0-9a-fA-F]{6}$/.test(parsed.accent)
      ) {
        customTheme = { bg: parsed.bg, accent: parsed.accent };
      }
    }
  } catch {
    // ignore
  }

  let uiLang: string | undefined;
  let ttsVoice: string | undefined;
  let pathLayout: "rows" | "winding" | undefined;
  try {
    const rawPrefs = JSON.parse(localStorage.getItem(PREFS_KEY) ?? "{}") as Record<string, unknown>;
    if (typeof rawPrefs.uiLang === "string" && rawPrefs.uiLang.length <= 12) {
      uiLang = rawPrefs.uiLang;
    }
    if (typeof rawPrefs.ttsVoice === "string" && rawPrefs.ttsVoice.length <= 16) {
      ttsVoice = rawPrefs.ttsVoice;
    }
    if (rawPrefs.pathLayout === "winding" || rawPrefs.pathLayout === "rows") {
      pathLayout = rawPrefs.pathLayout;
    }
  } catch {
    // ignore
  }

  const cust = readCustomizationState();
  const fontScale = Math.round(Math.min(1.25, Math.max(0.85, cust.fontScale)) * 100) / 100;
  const wallpaperDim = Math.round(Math.min(0.85, Math.max(0.15, cust.wallpaper.dim)) * 100) / 100;
  const wallpaperBlur = Boolean(cust.wallpaper.blur);
  const homeLayout = cust.homeLayout;

  const normCode = syncCode ? normalizeSyncCodeClient(syncCode) : undefined;
  const validCode = normCode && VALID_SYNC_CODE_RE.test(normCode) ? normCode : undefined;
  const activeDbId = getActiveFirestoreDbId();
  const profileUpdatedAt = readLocalProfileUpdatedAt() || Date.now();

  return {
    displayName,
    ...(email ? { email } : {}),
    ...(avatarSrc ? { avatarSrc } : {}),
    ...(coverSrc ? { coverSrc } : {}),
    nameCustom: Boolean(storedProfile?.nameCustom || override.nameCustom),
    avatarCustom: Boolean(storedProfile?.avatarCustom || override.avatarCustom),
    emailCustom: Boolean(storedUser?.emailCustom || override.emailCustom),
    ...(theme ? { theme } : {}),
    ...(customTheme ? { customTheme } : {}),
    ...(uiLang ? { uiLang } : {}),
    ...(ttsVoice ? { ttsVoice } : {}),
    ...(pathLayout ? { pathLayout } : {}),
    fontScale,
    homeLayout,
    wallpaperDim,
    wallpaperBlur,
    ...(validCode ? { syncCode: validCode } : {}),
    lastKnownDbId: activeDbId,
    profileUpdatedAt,
  };
}

function buildAccountProfilePayload(
  fbUid: string,
  profile: CollectedAccountProfile,
): Record<string, unknown> {
  const out: Record<string, unknown> = {
    userId: fbUid,
    displayName: profile.displayName.slice(0, 40) || "متعلّم nearfa",
    nameCustom: Boolean(profile.nameCustom),
    avatarCustom: Boolean(profile.avatarCustom),
    emailCustom: Boolean(profile.emailCustom),
    fontScale: Math.round(Math.min(1.3, Math.max(0.8, Number(profile.fontScale) || 1)) * 100) / 100,
    wallpaperDim: Math.round(Math.min(0.9, Math.max(0.1, Number(profile.wallpaperDim) || 0.45)) * 100) / 100,
    wallpaperBlur: Boolean(profile.wallpaperBlur),
    profileUpdatedAt: Math.max(0, Math.floor(Number(profile.profileUpdatedAt) || Date.now())),
  };

  if (profile.email && profile.email.length <= 160) {
    out.email = profile.email;
  }
  if (profile.avatarSrc && profile.avatarSrc.length <= 160_000) {
    out.avatarSrc = profile.avatarSrc;
  }
  if (profile.coverSrc && profile.coverSrc.length <= 350_000) {
    out.coverSrc = profile.coverSrc;
  }
  if (profile.theme && profile.theme.length <= 32) {
    out.theme = profile.theme;
  }
  if (profile.customTheme && typeof profile.customTheme === "object") {
    out.customTheme = sanitizeForFirestore({
      bg: String(profile.customTheme.bg || DEFAULT_CUSTOM_COLORS.bg),
      accent: String(profile.customTheme.accent || DEFAULT_CUSTOM_COLORS.accent),
    });
  }
  if (profile.uiLang && profile.uiLang.length <= 12) {
    out.uiLang = profile.uiLang;
  }
  if (profile.ttsVoice && profile.ttsVoice.length <= 16) {
    out.ttsVoice = profile.ttsVoice;
  }
  if (profile.pathLayout === "rows" || profile.pathLayout === "winding") {
    out.pathLayout = profile.pathLayout;
  }
  if (profile.homeLayout && typeof profile.homeLayout === "object") {
    out.homeLayout = sanitizeForFirestore(profile.homeLayout);
  }
  if (profile.syncCode && VALID_SYNC_CODE_RE.test(profile.syncCode)) {
    out.syncCode = profile.syncCode;
  }
  if (profile.lastKnownDbId && profile.lastKnownDbId.length >= 3 && profile.lastKnownDbId.length <= 128) {
    out.lastKnownDbId = profile.lastKnownDbId;
  }
  return out;
}

function applyRemoteAccountProfile(fbUid: string, remote: Record<string, unknown>) {
  if (typeof window === "undefined") return;
  if (!auth.currentUser || auth.currentUser.uid !== fbUid) return;
  isApplyingRemote = true;
  try {
    const displayName =
      typeof remote.displayName === "string" && remote.displayName.trim()
        ? remote.displayName.trim().slice(0, 40)
        : undefined;
    const email =
      typeof remote.email === "string" && remote.email.trim()
        ? remote.email.trim().slice(0, 160)
        : undefined;
    const avatarSrc =
      typeof remote.avatarSrc === "string" && remote.avatarSrc ? remote.avatarSrc : undefined;
    const coverSrc =
      typeof remote.coverSrc === "string" && remote.coverSrc ? remote.coverSrc : undefined;
    const nameCustom = Boolean(remote.nameCustom);
    const avatarCustom = Boolean(remote.avatarCustom);
    const emailCustom = Boolean(remote.emailCustom);

    try {
      const rawOv = localStorage.getItem(PROFILE_OVERRIDES_KEY);
      const parsedOv =
        rawOv && typeof JSON.parse(rawOv) === "object"
          ? (JSON.parse(rawOv) as Record<string, Record<string, unknown>>)
          : {};
      parsedOv[fbUid] = {
        ...(parsedOv[fbUid] ?? {}),
        ...(displayName ? { name: displayName } : {}),
        ...(email ? { email } : {}),
        ...(avatarSrc ? { avatarSrc } : {}),
        coverSrc: coverSrc ?? null,
        nameCustom,
        avatarCustom,
        emailCustom,
      };
      localStorage.setItem(PROFILE_OVERRIDES_KEY, JSON.stringify(parsedOv));
    } catch {
      // ignore
    }

    try {
      const rawAuth = localStorage.getItem(AUTH_STORAGE_KEY);
      const parsedAuth = rawAuth
        ? (JSON.parse(rawAuth) as { user?: AuthUser | null; profile?: UserProfile | null })
        : {};
      const nextUser: AuthUser = {
        id: fbUid,
        email: email || parsedAuth.user?.email || auth.currentUser?.email || `${fbUid}@google.auth`,
        provider: "google",
        ...(emailCustom ? { emailCustom: true } : {}),
      };
      const nextProfile: UserProfile = {
        name:
          displayName ||
          parsedAuth.profile?.name ||
          auth.currentUser?.displayName ||
          "متعلّم nearfa",
        avatarSrc: avatarSrc || parsedAuth.profile?.avatarSrc || auth.currentUser?.photoURL || undefined,
        coverSrc,
        ...(avatarCustom ? { avatarCustom: true } : {}),
        ...(nameCustom ? { nameCustom: true } : {}),
      };
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ user: nextUser, profile: nextProfile }));
      window.dispatchEvent(
        new CustomEvent(ACCOUNT_PROFILE_RESTORED_EVENT, {
          detail: { user: nextUser, profile: nextProfile },
        }),
      );
      window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
    } catch {
      // ignore
    }

    // Visual theme & custom theme colors
    if (typeof remote.theme === "string" && remote.theme.trim()) {
      try {
        const themeId = remote.theme.trim() as ThemeId;
        localStorage.setItem(THEME_KEY, themeId);
        localStorage.setItem(THEME_V2_KEY, "1");
        let parsedCustom: CustomThemeConfig | undefined;
        if (remote.customTheme && typeof remote.customTheme === "object") {
          const ct = remote.customTheme as Partial<CustomThemeConfig>;
          if (typeof ct.bg === "string" && typeof ct.accent === "string") {
            parsedCustom = { bg: ct.bg, accent: ct.accent };
            localStorage.setItem(CUSTOM_THEME_KEY, JSON.stringify(parsedCustom));
          }
        }
        applyTheme(themeId, parsedCustom);
        window.dispatchEvent(new Event(THEME_EVENT));
      } catch {
        // ignore
      }
    }

    // UI language, voice, and path layout preferences
    if (
      typeof remote.uiLang === "string" ||
      typeof remote.ttsVoice === "string" ||
      typeof remote.pathLayout === "string"
    ) {
      try {
        const existingPrefs = JSON.parse(localStorage.getItem(PREFS_KEY) ?? "{}") as Record<
          string,
          unknown
        >;
        const nextPrefs = {
          ...existingPrefs,
          ...(typeof remote.uiLang === "string" ? { uiLang: remote.uiLang } : {}),
          ...(typeof remote.ttsVoice === "string" ? { ttsVoice: remote.ttsVoice } : {}),
          ...(remote.pathLayout === "rows" || remote.pathLayout === "winding"
            ? { pathLayout: remote.pathLayout }
            : {}),
        };
        localStorage.setItem(PREFS_KEY, JSON.stringify(nextPrefs));
        if (typeof remote.uiLang === "string") {
          applyUiLangAttributes(remote.uiLang);
        }
        window.dispatchEvent(new Event(PREFS_EVENT));
      } catch {
        // ignore
      }
    }

    // Font scale, home layout, wallpaper dim/blur
    if (
      typeof remote.fontScale === "number" ||
      (remote.homeLayout && typeof remote.homeLayout === "object") ||
      typeof remote.wallpaperDim === "number" ||
      typeof remote.wallpaperBlur === "boolean"
    ) {
      try {
        const curr = readCustomizationState();
        const nextCust = {
          fontScale:
            typeof remote.fontScale === "number" ? remote.fontScale : curr.fontScale,
          wallpaperDim:
            typeof remote.wallpaperDim === "number" ? remote.wallpaperDim : curr.wallpaper.dim,
          wallpaperBlur:
            typeof remote.wallpaperBlur === "boolean"
              ? remote.wallpaperBlur
              : curr.wallpaper.blur,
          homeLayout:
            remote.homeLayout && typeof remote.homeLayout === "object"
              ? remote.homeLayout
              : curr.homeLayout,
        };
        localStorage.setItem(CUSTOMIZATION_KEY, JSON.stringify(nextCust));
        applyCustomizationToDom({
          fontScale: nextCust.fontScale,
          wallpaper: {
            dataUrl: curr.wallpaper.dataUrl,
            dim: nextCust.wallpaperDim,
            blur: nextCust.wallpaperBlur,
          },
          homeLayout: nextCust.homeLayout as HomeLayoutConfig,
        });
        window.dispatchEvent(new Event(CUSTOMIZATION_EVENT));
      } catch {
        // ignore
      }
    }

    if (typeof remote.syncCode === "string" && VALID_SYNC_CODE_RE.test(remote.syncCode)) {
      writeSyncMeta({ syncCode: remote.syncCode });
    }
    if (typeof remote.lastKnownDbId === "string") {
      rememberLegacyDbId(remote.lastKnownDbId);
    }
    if (typeof remote.profileUpdatedAt === "number" && remote.profileUpdatedAt > 0) {
      try {
        localStorage.setItem(PROFILE_UPDATED_AT_KEY, String(Math.floor(remote.profileUpdatedAt)));
      } catch {
        // ignore
      }
    }
  } finally {
    setTimeout(() => {
      isApplyingRemote = false;
    }, 60);
  }
}

async function writeProfileToTargetDb(
  targetDb: Firestore,
  fbUid: string,
  payload: Record<string, unknown>,
  docExists: boolean,
  isPrimaryDb: boolean,
) {
  const ref = doc(targetDb, "users", fbUid, "account", "profile");
  try {
    if (!docExists) {
      const check = await getDoc(ref);
      if (!check.exists()) {
        await setDoc(ref, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return;
      }
    }
    await updateDoc(ref, {
      ...payload,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    if (isPrimaryDb && isFirestorePermissionError(err)) {
      try {
        handleFirestoreError(err, OperationType.WRITE, `users/${fbUid}/account/profile`);
      } catch {
        // logged structured error
      }
    }
  }
}

async function syncAccountProfileWithFirestore(
  fbUid: string,
  reason: string,
  syncCode?: string | null,
) {
  ensureThrottleCacheLoaded();
  const isProfileExplicit = reason === "profile-save" || reason === "manual";
  const isInitialPull =
    reason === "startup" || reason === "auth-or-online" || reason === "google-upgrade";

  const localPre = collectLocalAccountProfile(fbUid, syncCode);
  const localPrePayload = buildAccountProfilePayload(fbUid, localPre);
  const localPreHash = computePayloadFingerprint(stripProfileVolatileFields(localPrePayload));

  // Skip reading AND writing heavy profile docs (avatar/cover) on background progress ticks when unchanged
  if (!isProfileExplicit && !isInitialPull) {
    if (lastFsProfileCache && lastFsProfileCache.fbUid === fbUid) {
      if (lastFsProfileCache.hash === localPreHash) {
        return;
      }
      if (Date.now() - lastFsProfileCache.at < FIRESTORE_PROFILE_MIN_INTERVAL_MS) {
        return;
      }
    } else if (reason !== "periodic-10m") {
      return;
    }
  }

  const profilePath = `users/${fbUid}/account/profile`;
  let primaryExists = false;
  let bestRemote: Record<string, unknown> | null = null;
  let bestRemoteTs = -1;

  try {
    const snap = await getDoc(doc(db, "users", fbUid, "account", "profile"));
    if (snap.exists()) {
      primaryExists = true;
      const d = snap.data() as Record<string, unknown>;
      const ts = Number(d.profileUpdatedAt) || 0;
      if (ts >= bestRemoteTs) {
        bestRemote = d;
        bestRemoteTs = ts;
      }
    }
  } catch (err) {
    if (isFirestorePermissionError(err)) {
      try {
        handleFirestoreError(err, OperationType.GET, profilePath);
      } catch {
        // logged
      }
    }
  }

  if (
    reason === "startup" ||
    reason === "auth-or-online" ||
    reason === "google-upgrade" ||
    reason === "manual"
  ) {
    for (const oldDbId of getLegacyFirestoreDbIds()) {
      try {
        const oldDb = getFirestoreDbInstance(oldDbId);
        const oldSnap = await getDoc(doc(oldDb, "users", fbUid, "account", "profile"));
        if (oldSnap.exists()) {
          const d = oldSnap.data() as Record<string, unknown>;
          const ts = Number(d.profileUpdatedAt) || 0;
          if (!bestRemote || ts > bestRemoteTs) {
            bestRemote = d;
            bestRemoteTs = ts;
          }
          if (typeof d.lastKnownDbId === "string") {
            rememberLegacyDbId(d.lastKnownDbId);
          }
        }
      } catch {
        // skip unavailable legacy DB
      }
    }
  }

  const localTs = readLocalProfileUpdatedAt();
  const isFreshSignInPull =
    reason === "startup" || reason === "auth-or-online" || reason === "google-upgrade";

  if (!auth.currentUser || auth.currentUser.uid !== fbUid) {
    return;
  }

  if (
    bestRemote &&
    reason !== "profile-save" &&
    reason !== "pre-signout" &&
    (localTs === 0 || bestRemoteTs > localTs || (isFreshSignInPull && bestRemoteTs >= localTs))
  ) {
    applyRemoteAccountProfile(fbUid, bestRemote);
  }

  if (!auth.currentUser || auth.currentUser.uid !== fbUid) {
    return;
  }

  const collected = collectLocalAccountProfile(fbUid, syncCode);
  const candidatePayload = buildAccountProfilePayload(fbUid, {
    ...collected,
    lastKnownDbId: getActiveFirestoreDbId(),
    profileUpdatedAt: Math.max(collected.profileUpdatedAt, bestRemoteTs),
  });
  const finalHash = computePayloadFingerprint(stripProfileVolatileFields(candidatePayload));
  const remoteHash = bestRemote
    ? computePayloadFingerprint(stripProfileVolatileFields(bestRemote))
    : "";

  // Never re-write unchanged profile documents (avatar/cover base64 costs 50-250 write units each!)
  if (primaryExists && !isProfileExplicit && (finalHash === remoteHash || (lastFsProfileCache?.fbUid === fbUid && lastFsProfileCache.hash === finalHash))) {
    lastFsProfileCache = { fbUid, hash: finalHash, at: Date.now() };
    persistThrottleCache();
    return;
  }

  const mergedForWrite: CollectedAccountProfile = {
    ...collected,
    lastKnownDbId: getActiveFirestoreDbId(),
    profileUpdatedAt: Math.max(collected.profileUpdatedAt, bestRemoteTs, Date.now()),
  };
  const payload = buildAccountProfilePayload(fbUid, mergedForWrite);

  await writeProfileToTargetDb(db, fbUid, payload, primaryExists, true);
  lastFsProfileCache = { fbUid, hash: finalHash, at: Date.now() };
  persistThrottleCache();

  if (shouldDualSyncToMasterHub()) {
    try {
      const masterDb = getFirestoreDbInstance(CANONICAL_MASTER_DB_ID);
      await writeProfileToTargetDb(masterDb, fbUid, payload, false, false);
    } catch {
      // silent mirror failure
    }
  }
}

async function saveToVaultServer(
  ownerKey: string,
  snapshot: CloudProgressSnapshot,
  generateCode = false,
): Promise<{ ok: boolean; syncCode?: string; updatedAt?: number }> {
  try {
    const authHeaders = await getVerifiedCallerAuthHeaders(undefined, ownerKey);
    if (!authHeaders.Authorization) return { ok: false };
    const res = await fetch("/api/progress/save", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders },
      body: JSON.stringify({ ownerKey, snapshot, generateCode }),
    });
    if (!res.ok) return { ok: false };
    return (await res.json()) as { ok: boolean; syncCode?: string; updatedAt?: number };
  } catch {
    return { ok: false };
  }
}

async function loadFromVaultServer(keyOrCode: string): Promise<{
  ok: boolean;
  syncCode?: string;
  updatedAt?: number;
  snapshot?: Record<string, unknown>;
} | null> {
  try {
    const preferredUid = VALID_SYNC_CODE_RE.test(normalizeSyncCodeClient(keyOrCode))
      ? undefined
      : keyOrCode;
    const authHeaders = await getVerifiedCallerAuthHeaders(undefined, preferredUid);
    if (!authHeaders.Authorization) return null;
    const res = await fetch(`/api/progress/load?key=${encodeURIComponent(keyOrCode)}`, {
      headers: authHeaders,
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as {
      ok: boolean;
      syncCode?: string;
      updatedAt?: number;
      snapshot?: Record<string, unknown>;
    };
  } catch {
    return null;
  }
}

async function saveQuickSnapshotToFirestore(
  quickId: string,
  payload: CloudProgressSnapshot,
): Promise<{ ok: boolean; permissionError?: boolean; offline?: boolean }> {
  if (!VALID_QUICK_ID_RE.test(quickId)) return { ok: false };
  const ref = doc(db, "quick_sync", quickId);
  const cleanPayload = enforceFirestoreCaps(payload);
  try {
    let docExists = false;
    try {
      const existing = await getDoc(ref);
      docExists = existing.exists();
    } catch (getErr) {
      if (isFirestorePermissionError(getErr)) {
        try {
          handleFirestoreError(getErr, OperationType.GET, `quick_sync/${quickId}`);
        } catch {
          // logged
        }
        return { ok: false, permissionError: true };
      }
      throw getErr;
    }

    if (!docExists) {
      await setDoc(ref, {
        ownerKey: quickId,
        ...cleanPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        ...cleanPayload,
        updatedAt: serverTimestamp(),
      });
    }
    return { ok: true };
  } catch (err) {
    if (isFirestorePermissionError(err)) {
      try {
        handleFirestoreError(err, OperationType.WRITE, `quick_sync/${quickId}`);
      } catch {
        // logged
      }
      return { ok: false, permissionError: true };
    }
    if (isFirestoreOfflineOrUnavailable(err)) {
      return { ok: false, offline: true };
    }
    return { ok: false };
  }
}

async function saveSyncCodeToFirestore(
  syncCode: string,
  payload: CloudProgressSnapshot,
): Promise<boolean> {
  const code = normalizeSyncCodeClient(syncCode);
  if (!VALID_SYNC_CODE_RE.test(code)) return false;
  const ref = doc(db, "sync_codes", code);
  const cleanPayload = enforceFirestoreCaps(payload);
  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        syncCode: code,
        ...cleanPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        ...cleanPayload,
        updatedAt: serverTimestamp(),
      });
    }
    return true;
  } catch (err) {
    if (isFirestorePermissionError(err)) {
      try {
        handleFirestoreError(err, OperationType.WRITE, `sync_codes/${code}`);
      } catch {
        // logged
      }
    }
    return false;
  }
}

async function mirrorProgressToMasterHub(fbUid: string, cleanPayload: CloudProgressSnapshot) {
  if (!shouldDualSyncToMasterHub()) return;
  try {
    const masterDb = getFirestoreDbInstance(CANONICAL_MASTER_DB_ID);
    const masterRef = doc(masterDb, "users", fbUid, "sync", "progress");
    const existing = await getDoc(masterRef);
    let mergedMaster = cleanPayload;
    if (existing.exists()) {
      mergedMaster = enforceFirestoreCaps(mergeSnapshots(cleanPayload, existing.data()));
    }
    if (!existing.exists()) {
      await setDoc(masterRef, {
        userId: fbUid,
        ...mergedMaster,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(masterRef, {
        ...mergedMaster,
        updatedAt: serverTimestamp(),
      });
    }
  } catch {
    // non-fatal background master hub mirror
  }
}

async function executeSyncCloudProgress(reason: string): Promise<boolean> {
  ensureThrottleCacheLoaded();
  const myEpoch = syncSessionEpoch;
  const { fbUid, isGoogleCloud, ownerKey, accountEmail } = getEffectiveSyncIdentity();
  const meta = readSyncMeta();
  const isExplicitSync =
    reason === "manual" ||
    reason === "generate-code" ||
    reason === "restore-code" ||
    reason === "restore-previous-db" ||
    reason === "import-json" ||
    reason === "google-upgrade" ||
    reason === "before-signout" ||
    reason === "profile-save";
  const isPeriodicTenMin = reason === "periodic-10m";
  const shouldPullFirestore =
    isExplicitSync ||
    reason === "startup" ||
    reason === "auth-or-online" ||
    !hydratedCloudOwners.has(ownerKey);

  setSyncState({
    status: typeof navigator !== "undefined" && navigator.onLine === false ? "offline" : "syncing",
    isGoogleCloud,
    ownerKey,
    accountEmail,
    syncCode: meta.syncCode ?? syncState.syncCode,
    lastSyncedAt: meta.lastSyncedAt ?? syncState.lastSyncedAt,
    errorMessage: null,
  });

  // 0) For Google verified users, sync profile & appearance (skip unchanged/throttled automatically)
  if (isGoogleCloud && fbUid) {
    await syncAccountProfileWithFirestore(fbUid, reason, meta.syncCode ?? syncState.syncCode);
    if (myEpoch !== syncSessionEpoch) return false;
  }

  const localBefore = collectLocalProgressSnapshot();
  const beforeStages = localBefore.summary.completedStages;
  const beforeXp = localBefore.summary.xp;
  const beforeReviews = localBefore.reviewItems.length;
  let merged = localBefore;

  // 1) Pull from Firestore ONLY on initial session hydration / explicit actions (not every progress click)
  let firestoreSnapExists = false;
  let firestoreReadPermError = false;
  let remoteProgressHash = "";
  if (isGoogleCloud && fbUid && shouldPullFirestore) {
    const syncRef = doc(db, "users", fbUid, "sync", "progress");
    try {
      const snap = await getDoc(syncRef);
      if (snap.exists()) {
        firestoreSnapExists = true;
        const remoteData = snap.data();
        remoteProgressHash = computePayloadFingerprint(
          enforceFirestoreCaps(mergeSnapshots(localBefore, remoteData)),
        );
        merged = mergeSnapshots(merged, remoteData);
      }
    } catch (err) {
      if (isFirestorePermissionError(err)) {
        firestoreReadPermError = true;
        try {
          handleFirestoreError(err, OperationType.GET, `users/${fbUid}/sync/progress`);
        } catch {
          // logged
        }
      }
    }

    // Also auto-pull silently from the Master Hub and any remembered Remix databases in the same Firebase project
    if (
      reason === "startup" ||
      reason === "auth-or-online" ||
      reason === "google-upgrade" ||
      reason === "manual"
    ) {
      for (const oldDbId of getLegacyFirestoreDbIds()) {
        try {
          const oldDb = getFirestoreDbInstance(oldDbId);
          const oldSnap = await getDoc(doc(oldDb, "users", fbUid, "sync", "progress"));
          if (oldSnap.exists()) {
            merged = mergeSnapshots(merged, oldSnap.data());
          }
        } catch {
          // skip unavailable legacy DB
        }
      }
    }
  }

  const quickCandidates = new Set<string>();
  if (VALID_QUICK_ID_RE.test(ownerKey)) quickCandidates.add(ownerKey);
  try {
    const quickUid = localStorage.getItem(QUICK_UID_KEY);
    if (quickUid && VALID_QUICK_ID_RE.test(quickUid)) quickCandidates.add(quickUid);
    const prevQuickUid = localStorage.getItem(PREV_QUICK_UID_KEY);
    if (prevQuickUid && VALID_QUICK_ID_RE.test(prevQuickUid)) quickCandidates.add(prevQuickUid);
  } catch {
    // ignore
  }
  const hasVerifiedFbSession = Boolean(isGoogleCloud && fbUid && auth.currentUser?.emailVerified);
  if (shouldPullFirestore && hasVerifiedFbSession) {
    for (const qid of quickCandidates) {
      try {
        const qSnap = await getDoc(doc(db, "quick_sync", qid));
        if (qSnap.exists()) {
          merged = mergeSnapshots(merged, qSnap.data());
        }
      } catch {
        // ignore transient or missing quick_sync read
      }
    }
  }

  let foundSyncCode = meta.syncCode ?? null;
  if (
    shouldPullFirestore &&
    hasVerifiedFbSession &&
    foundSyncCode &&
    VALID_SYNC_CODE_RE.test(normalizeSyncCodeClient(foundSyncCode))
  ) {
    const normCode = normalizeSyncCodeClient(foundSyncCode);
    try {
      const codeSnap = await getDoc(doc(db, "sync_codes", normCode));
      if (codeSnap.exists()) {
        merged = mergeSnapshots(merged, codeSnap.data());
      }
    } catch {
      // ignore
    }
  }

  // 4) Check server vault on initial hydration / explicit sync (0 Firestore units)
  if (shouldPullFirestore) {
    const keysToPull = new Set<string>([ownerKey, ...quickCandidates]);
    for (const k of keysToPull) {
      const vaultRes = await loadFromVaultServer(k);
      if (vaultRes?.ok && vaultRes.snapshot) {
        merged = mergeSnapshots(merged, vaultRes.snapshot);
        if (vaultRes.syncCode) foundSyncCode = vaultRes.syncCode;
      }
    }
    hydratedCloudOwners.add(ownerKey);
  }

  if (myEpoch !== syncSessionEpoch) return false;

  // 5) Apply merged state locally
  merged = enforceFirestoreCaps(merged);
  applySnapshotToLocalStorage(merged);

  if (
    reason !== "progress-event" &&
    reason !== "pre-signout" &&
    reason !== "periodic-10m" &&
    (merged.summary.completedStages > beforeStages ||
      merged.summary.xp > beforeXp ||
      merged.reviewItems.length > beforeReviews)
  ) {
    window.dispatchEvent(new CustomEvent(PROGRESS_RESTORED_EVENT, { detail: merged.summary }));
  }

  const mergedHash = computePayloadFingerprint(merged);

  // 6) Persist to Express server vault (0 Firestore units) when changed or explicit
  let vaultSave: { ok: boolean; syncCode?: string; updatedAt?: number } = { ok: true };
  if (isExplicitSync || lastServerVaultHashByOwner.get(ownerKey) !== mergedHash) {
    vaultSave = await saveToVaultServer(ownerKey, merged, false);
    if (vaultSave.ok) {
      lastServerVaultHashByOwner.set(ownerKey, mergedHash);
    }
    if (vaultSave.syncCode) {
      foundSyncCode = vaultSave.syncCode;
    }
  }

  // 7) Persist to Firestore on a 10-minute cadence (and skip 100% of no-op writes!)
  const nowMs = Date.now();
  const sameOwnerCache =
    lastFsProgressCache && lastFsProgressCache.ownerKey === ownerKey
      ? lastFsProgressCache
      : null;
  const unchangedSinceLastFsWrite = Boolean(sameOwnerCache && sameOwnerCache.hash === mergedHash);
  const unchangedFromRemotePull = Boolean(
    firestoreSnapExists && remoteProgressHash && remoteProgressHash === mergedHash,
  );
  const withinTenMinCooldown = Boolean(
    sameOwnerCache && nowMs - sameOwnerCache.at < FIRESTORE_SYNC_MIN_INTERVAL_MS,
  );

  // Skip Firestore write if nothing changed, or if inside the 10-minute window for background events
  if (
    !isExplicitSync &&
    (unchangedSinceLastFsWrite ||
      unchangedFromRemotePull ||
      (!isPeriodicTenMin && withinTenMinCooldown))
  ) {
    if (unchangedFromRemotePull && !sameOwnerCache) {
      lastFsProgressCache = { ownerKey, hash: mergedHash, at: nowMs };
      persistThrottleCache();
    }
    setSyncState({
      status: "synced",
      lastSyncedAt: meta.lastSyncedAt ?? nowMs,
      syncCode: foundSyncCode,
      isGoogleCloud,
      ownerKey,
      accountEmail,
      errorMessage: null,
    });
    return true;
  }

  let cloudSaved = false;
  if (isGoogleCloud && fbUid) {
    const syncRef = doc(db, "users", fbUid, "sync", "progress");
    const cleanPayload = enforceFirestoreCaps(merged);
    try {
      if (!firestoreSnapExists) {
        const doubleCheck = await getDoc(syncRef);
        if (!doubleCheck.exists()) {
          await setDoc(syncRef, {
            userId: fbUid,
            ...cleanPayload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(syncRef, {
            ...cleanPayload,
            updatedAt: serverTimestamp(),
          });
        }
      } else {
        await updateDoc(syncRef, {
          ...cleanPayload,
          updatedAt: serverTimestamp(),
        });
      }
      cloudSaved = true;
      lastFsProgressCache = { ownerKey, hash: mergedHash, at: Date.now() };
      persistThrottleCache();
      await mirrorProgressToMasterHub(fbUid, cleanPayload);
    } catch (err) {
      if (isFirestorePermissionError(err) || firestoreReadPermError) {
        try {
          handleFirestoreError(err, OperationType.WRITE, `users/${fbUid}/sync/progress`);
        } catch {
          // logged
        }
        setSyncState({
          status: "error",
          isGoogleCloud,
          ownerKey,
          accountEmail,
          errorMessage: "تعذّر حفظ النسخة في سحابة Google بسبب الصلاحيات.",
        });
        return false;
      }
      if (isFirestoreOfflineOrUnavailable(err)) {
        setSyncState({
          status: "offline",
          isGoogleCloud,
          ownerKey,
          accountEmail,
          errorMessage: "أنت غير متصل حالياً، تم الحفظ محلياً.",
        });
        return false;
      }
      // If server vault succeeded (e.g. Firestore daily quota hit), stay smoothly synced
      if (vaultSave.ok) {
        cloudSaved = true;
      } else {
        setSyncState({
          status: "error",
          isGoogleCloud,
          ownerKey,
          accountEmail,
          errorMessage: "تعذّر إكمال الحفظ في سحابة Google، حاول مجدداً.",
        });
        return false;
      }
    }
  } else {
    // Quick accounts persist progress through the authenticated Express vault without unauthenticated Firestore writes
    cloudSaved = vaultSave.ok;
    if (cloudSaved) {
      lastFsProgressCache = { ownerKey, hash: mergedHash, at: Date.now() };
      persistThrottleCache();
    }
  }

  // Keep linked syncCode updated in Firestore only for verified Google sessions
  if (
    cloudSaved &&
    isGoogleCloud &&
    auth.currentUser?.emailVerified &&
    foundSyncCode &&
    VALID_SYNC_CODE_RE.test(normalizeSyncCodeClient(foundSyncCode))
  ) {
    await saveSyncCodeToFirestore(foundSyncCode, merged);
  }

  const now = Date.now();
  if (cloudSaved) {
    writeSyncMeta({
      lastSyncedAt: now,
      ...(foundSyncCode ? { syncCode: foundSyncCode } : {}),
    });
    setSyncState({
      status: "synced",
      lastSyncedAt: now,
      syncCode: foundSyncCode,
      isGoogleCloud,
      ownerKey,
      accountEmail,
      errorMessage: null,
    });
    return true;
  }

  setSyncState({
    status: navigator.onLine === false ? "offline" : "error",
    syncCode: foundSyncCode,
    isGoogleCloud,
    ownerKey,
    accountEmail,
    errorMessage:
      navigator.onLine === false
        ? "أنت غير متصل حالياً، تم الحفظ محلياً."
        : "تعذّر الاتصال بالسحابة حالياً، تم الحفظ محلياً.",
  });
  return false;
}

export async function syncCloudProgressNow(reason = "manual"): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (inFlightSync) {
    queuedSyncReason = reason;
    return inFlightSync;
  }

  inFlightSync = (async () => {
    let lastResult = await executeSyncCloudProgress(reason);
    while (queuedSyncReason !== null) {
      const nextReason = queuedSyncReason;
      queuedSyncReason = null;
      lastResult = await executeSyncCloudProgress(nextReason);
    }
    return lastResult;
  })().finally(() => {
    inFlightSync = null;
  });

  return inFlightSync;
}

export async function generateProgressSyncCode(): Promise<{
  ok: boolean;
  syncCode?: string;
  error?: string;
}> {
  const { ownerKey } = getEffectiveSyncIdentity();
  const snapshot = collectLocalProgressSnapshot();
  const saved = await saveToVaultServer(ownerKey, snapshot, true);
  const existingMetaCode = readSyncMeta().syncCode;
  const candidateCode =
    saved.syncCode ||
    (existingMetaCode && VALID_SYNC_CODE_RE.test(normalizeSyncCodeClient(existingMetaCode))
      ? normalizeSyncCodeClient(existingMetaCode)
      : generateLocalSyncCode());

  const fsCodeSaved = auth.currentUser?.emailVerified
    ? await saveSyncCodeToFirestore(candidateCode, snapshot)
    : false;
  if (!saved.ok && !fsCodeSaved) {
    return { ok: false, error: "تعذّر إنشاء رمز الاستعادة حالياً. تأكد من الاتصال بالإنترنت." };
  }

  const now = Date.now();
  writeSyncMeta({ lastSyncedAt: now, syncCode: candidateCode });
  setSyncState({
    syncCode: candidateCode,
    lastSyncedAt: now,
    status: "synced",
    errorMessage: null,
  });
  void syncCloudProgressNow("generate-code");
  return { ok: true, syncCode: candidateCode };
}

export async function restoreFromPreviousFirebaseDb(oldDatabaseId: string): Promise<{
  ok: boolean;
  message: string;
}> {
  const dbId = oldDatabaseId.trim();
  if (!/^[a-z0-9()-]{3,128}$/.test(dbId)) {
    return {
      ok: false,
      message: "معرّف قاعدة البيانات غير صالح.",
    };
  }
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.uid || !fbUser.emailVerified) {
    return {
      ok: false,
      message: "سجّل الدخول بحساب Google أولاً ثم أعد محاولة السحب من قاعدة البيانات السابقة.",
    };
  }

  try {
    const oldDb = getFirestoreDbInstance(dbId);
    const oldSnap = await getDoc(doc(oldDb, "users", fbUser.uid, "sync", "progress"));
    let restoredAny = false;
    if (oldSnap.exists()) {
      const local = collectLocalProgressSnapshot();
      const merged = mergeSnapshots(local, oldSnap.data());
      applySnapshotToLocalStorage(merged);
      restoredAny = true;
    }
    try {
      const oldProfileSnap = await getDoc(doc(oldDb, "users", fbUser.uid, "account", "profile"));
      if (oldProfileSnap.exists()) {
        applyRemoteAccountProfile(fbUser.uid, oldProfileSnap.data() as Record<string, unknown>);
        restoredAny = true;
      }
    } catch {
      // ignore missing legacy profile
    }
    if (!restoredAny) {
      return {
        ok: false,
        message: "لم يُعثر على نسخة محفوظة لهذا الحساب في قاعدة البيانات المحددة.",
      };
    }
    rememberLegacyDbId(dbId);
    await syncCloudProgressNow("restore-previous-db");
    return {
      ok: true,
      message: "تم سحب ودمج تقدّمك وحسابك من النسخة السابقة بنجاح!",
    };
  } catch {
    return {
      ok: false,
      message: "تعذّر الوصول إلى قاعدة البيانات المحددة.",
    };
  }
}

export async function restoreProgressByCode(codeOrKey: string): Promise<{
  ok: boolean;
  message: string;
}> {
  const trimmed = codeOrKey.trim();
  if (!trimmed) {
    return { ok: false, message: "أدخل رمز الاستعادة أو معرّف الحساب القديم أو نص ملف JSON" };
  }

  if (trimmed.startsWith("{")) {
    return importProgressJsonText(trimmed);
  }

  if (trimmed === "(default)" || trimmed.startsWith("ai-studio-")) {
    return restoreFromPreviousFirebaseDb(trimmed);
  }

  const normalizedCode = normalizeSyncCodeClient(trimmed);
  let foundSnapshot: Record<string, unknown> | null = null;
  let foundCode: string | undefined;

  if (auth.currentUser?.emailVerified && VALID_SYNC_CODE_RE.test(normalizedCode)) {
    try {
      const codeSnap = await getDoc(doc(db, "sync_codes", normalizedCode));
      if (codeSnap.exists()) {
        foundSnapshot = codeSnap.data();
        foundCode = normalizedCode;
      }
    } catch {
      // fall through to server vault
    }
  } else if (auth.currentUser?.emailVerified && VALID_QUICK_ID_RE.test(trimmed)) {
    try {
      const qSnap = await getDoc(doc(db, "quick_sync", trimmed));
      if (qSnap.exists()) {
        foundSnapshot = qSnap.data();
      }
    } catch {
      // fall through to server vault
    }
  }

  if (!foundSnapshot) {
    const loaded = await loadFromVaultServer(trimmed);
    if (loaded?.ok && loaded.snapshot) {
      foundSnapshot = loaded.snapshot;
      if (loaded.syncCode) foundCode = loaded.syncCode;
    }
  }

  if (!foundSnapshot) {
    return {
      ok: false,
      message:
        "لم يتم العثور على نسخة محفوظة لهذا الرمز. تأكد من كتابته بشكل صحيح أو استخدم استيراد ملف (.json) من النسخة السابقة.",
    };
  }

  const local = collectLocalProgressSnapshot();
  const merged = mergeSnapshots(local, foundSnapshot);
  applySnapshotToLocalStorage(merged);

  if (foundCode) {
    writeSyncMeta({ syncCode: foundCode, lastSyncedAt: Date.now() });
  }
  await syncCloudProgressNow("restore-code");

  return {
    ok: true,
    message: "تم دمج واستعادة تقدمك بنجاح دون فقدان أي مراحل أو كلمات!",
  };
}

export function exportProgressJsonText(): string {
  const snapshot = collectLocalProgressSnapshot();
  return JSON.stringify(
    {
      app: "nearfa",
      exportedAt: new Date().toISOString(),
      snapshot,
    },
    null,
    2,
  );
}

export async function importProgressJsonText(rawJson: string): Promise<{
  ok: boolean;
  message: string;
}> {
  try {
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    const payload =
      parsed && typeof parsed.snapshot === "object" && parsed.snapshot !== null
        ? (parsed.snapshot as Record<string, unknown>)
        : parsed;
    if (!payload || typeof payload !== "object") {
      return { ok: false, message: "ملف النسخة الاحتياطية غير صالح" };
    }
    const local = collectLocalProgressSnapshot();
    const merged = mergeSnapshots(local, payload);
    applySnapshotToLocalStorage(merged);
    await syncCloudProgressNow("import-json");
    return {
      ok: true,
      message: "تم استيراد ودمج تقدمك بنجاح مع الحفاظ على أعلى مراحل ونجوم!",
    };
  } catch {
    return { ok: false, message: "تعذّر قراءة ملف JSON. تأكد من أن الملف نسخة احتياطية صالحة." };
  }
}

function scheduleDebouncedSync(reason: string) {
  if (isApplyingRemote) return;
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    debounceTimer = null;
    void syncCloudProgressNow(reason);
  }, 8000);
}

export function startAutoCloudSync(): () => void {
  if (typeof window === "undefined") return () => {};
  if (syncInitStarted) return () => {};
  syncInitStarted = true;

  const meta = readSyncMeta();
  const id = getEffectiveSyncIdentity();
  setSyncState({
    lastSyncedAt: meta.lastSyncedAt ?? null,
    syncCode: meta.syncCode ?? null,
    isGoogleCloud: id.isGoogleCloud,
    ownerKey: id.ownerKey,
    accountEmail: id.accountEmail,
  });

  const onProgressEvent = () => scheduleDebouncedSync("progress-event");
  const onAuthOrOnline = (ev: Event) => {
    const detail = (ev as CustomEvent<{ signedOut?: boolean }>).detail;
    if (detail?.signedOut) {
      const nextId = getEffectiveSyncIdentity();
      setSyncState({
        status: "idle",
        lastSyncedAt: null,
        syncCode: null,
        isGoogleCloud: nextId.isGoogleCloud,
        ownerKey: nextId.ownerKey,
        accountEmail: nextId.accountEmail,
        errorMessage: null,
      });
      return;
    }
    void syncCloudProgressNow("auth-or-online");
  };
  const onVisibility = () => {
    if (document.visibilityState === "hidden") {
      void syncCloudProgressNow("visibility-hidden");
    }
  };

  window.addEventListener("lugha-sync", onProgressEvent);
  window.addEventListener(REVIEW_EVENT, onProgressEvent);
  window.addEventListener(SCHOOL_EVENT, onProgressEvent);
  window.addEventListener(PREFS_EVENT, onProgressEvent);
  window.addEventListener(PATH_LEVEL_EVENT, onProgressEvent);
  window.addEventListener(PLACEMENT_EVENT, onProgressEvent);
  window.addEventListener(DAILY_ROUTINE_EVENT, onProgressEvent);
  window.addEventListener(GOALS_CHANGE_EVENT, onProgressEvent);
  window.addEventListener(USER_TASKS_EVENT, onProgressEvent);
  window.addEventListener("lugha-oxford-change", onProgressEvent);
  window.addEventListener("lugha-speaking-videos-change", onProgressEvent);
  window.addEventListener("lugha-movies-sync", onProgressEvent);
  window.addEventListener("nearfa-stage-keys-change", onProgressEvent);
  window.addEventListener(NOTEBOOK_EVENT, onProgressEvent);
  window.addEventListener(STORY_LIBRARY_EVENT, onProgressEvent);
  window.addEventListener(CUSTOM_VOCAB_EVENT, onProgressEvent);
  window.addEventListener(GRAMMAR_PROGRESS_EVENT, onProgressEvent);
  window.addEventListener(PRONUNCIATION_PROGRESS_EVENT, onProgressEvent);
  window.addEventListener(SPEAKING_PROGRESS_EVENT, onProgressEvent);
  window.addEventListener(KIDS_SYNC_EVENT, onProgressEvent);
  window.addEventListener(LEARNED_WORDS_EVENT, onProgressEvent);
  window.addEventListener(NI_SYNC_EVENT, onProgressEvent);
  window.addEventListener(NI_VISIBILITY_EVENT, onProgressEvent);
  window.addEventListener(THEME_EVENT, onProgressEvent);
  window.addEventListener(CUSTOMIZATION_EVENT, onProgressEvent);
  window.addEventListener(AUTH_CHANGE_EVENT, onAuthOrOnline);
  window.addEventListener("online", onAuthOrOnline);
  document.addEventListener("visibilitychange", onVisibility);

  let disposed = false;
  const bootTimer = setTimeout(() => {
    void auth
      .authStateReady()
      .catch(() => {})
      .finally(() => {
        if (!disposed) {
          void syncCloudProgressNow("startup");
        }
      });
  }, 400);

  // Guaranteed 10-minute periodic cloud checkpoint if anything changed locally
  const periodicTenMinTimer = setInterval(() => {
    if (!disposed && document.visibilityState === "visible") {
      void syncCloudProgressNow("periodic-10m");
    }
  }, FIRESTORE_SYNC_MIN_INTERVAL_MS);

  return () => {
    disposed = true;
    syncInitStarted = false;
    clearTimeout(bootTimer);
    clearInterval(periodicTenMinTimer);
    if (debounceTimer) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }
    window.removeEventListener("lugha-sync", onProgressEvent);
    window.removeEventListener(REVIEW_EVENT, onProgressEvent);
    window.removeEventListener(SCHOOL_EVENT, onProgressEvent);
    window.removeEventListener(PREFS_EVENT, onProgressEvent);
    window.removeEventListener(PATH_LEVEL_EVENT, onProgressEvent);
    window.removeEventListener(PLACEMENT_EVENT, onProgressEvent);
    window.removeEventListener(DAILY_ROUTINE_EVENT, onProgressEvent);
    window.removeEventListener(GOALS_CHANGE_EVENT, onProgressEvent);
    window.removeEventListener(USER_TASKS_EVENT, onProgressEvent);
    window.removeEventListener("lugha-oxford-change", onProgressEvent);
    window.removeEventListener("lugha-speaking-videos-change", onProgressEvent);
    window.removeEventListener("lugha-movies-sync", onProgressEvent);
    window.removeEventListener("nearfa-stage-keys-change", onProgressEvent);
    window.removeEventListener(NOTEBOOK_EVENT, onProgressEvent);
    window.removeEventListener(STORY_LIBRARY_EVENT, onProgressEvent);
    window.removeEventListener(CUSTOM_VOCAB_EVENT, onProgressEvent);
    window.removeEventListener(GRAMMAR_PROGRESS_EVENT, onProgressEvent);
    window.removeEventListener(PRONUNCIATION_PROGRESS_EVENT, onProgressEvent);
    window.removeEventListener(SPEAKING_PROGRESS_EVENT, onProgressEvent);
    window.removeEventListener(KIDS_SYNC_EVENT, onProgressEvent);
    window.removeEventListener(LEARNED_WORDS_EVENT, onProgressEvent);
    window.removeEventListener(NI_SYNC_EVENT, onProgressEvent);
    window.removeEventListener(NI_VISIBILITY_EVENT, onProgressEvent);
    window.removeEventListener(THEME_EVENT, onProgressEvent);
    window.removeEventListener(CUSTOMIZATION_EVENT, onProgressEvent);
    window.removeEventListener(AUTH_CHANGE_EVENT, onAuthOrOnline);
    window.removeEventListener("online", onAuthOrOnline);
    document.removeEventListener("visibilitychange", onVisibility);
  };
}

export function useCloudSyncState(): CloudSyncState {
  const [state, setState] = useState<CloudSyncState>(() => ({
    ...syncState,
    ...(() => {
      const meta = readSyncMeta();
      const id = getEffectiveSyncIdentity();
      return {
        lastSyncedAt: syncState.lastSyncedAt ?? meta.lastSyncedAt ?? null,
        syncCode: syncState.syncCode ?? meta.syncCode ?? null,
        isGoogleCloud: id.isGoogleCloud,
        ownerKey: id.ownerKey,
        accountEmail: id.accountEmail,
      };
    })(),
  }));

  useEffect(() => {
    const sync = () => {
      const meta = readSyncMeta();
      const id = getEffectiveSyncIdentity();
      setState({
        ...syncState,
        lastSyncedAt: syncState.lastSyncedAt ?? meta.lastSyncedAt ?? null,
        syncCode: syncState.syncCode ?? meta.syncCode ?? null,
        isGoogleCloud: id.isGoogleCloud,
        ownerKey: id.ownerKey,
        accountEmail: id.accountEmail,
      });
    };
    window.addEventListener(SYNC_STATUS_EVENT, sync);
    window.addEventListener(AUTH_CHANGE_EVENT, sync);
    return () => {
      window.removeEventListener(SYNC_STATUS_EVENT, sync);
      window.removeEventListener(AUTH_CHANGE_EVENT, sync);
    };
  }, []);

  return state;
}
