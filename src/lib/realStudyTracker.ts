import { useEffect, useState } from "react";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  where,
  deleteField,
} from "firebase/firestore";
import { getTodayDateKey } from "./analytics";
import { AUTH_CHANGE_EVENT, getOrCreateQuickUid, type AuthUser, type UserProfile } from "./auth";
import {
  auth,
  db,
  handleFirestoreError,
  isFirestoreOfflineOrUnavailable,
  OperationType,
} from "./firebase";
import { getSpeechPlaybackState } from "./prefs";
import { getVerifiedCallerAuthHeaders } from "./callerAuth";

const AUTH_STORAGE_KEY = "lugha-local-auth";
const QUICK_UID_KEY = "nearfa-quick-uid";
const PREFS_KEY = "lugha-prefs";
const PREFS_CHANGE_EVENT = "lugha-prefs-change";
const PRIVACY_KEY = "nearfa-top300-privacy";
const STUDY_LOCAL_KEY = "nearfa-real-study-daily";
const TRACKER_EVENT = "nearfa-real-study-update";
const SYNC_EVENT = "nearfa-real-study-synced";

const MAX_DISPLAY_NAME_LEN = 40;
const MAX_AVATAR_URL_LEN = 15500;
const MAX_DELTA_PER_SYNC = 600;
const SERVER_HEARTBEAT_THRESHOLD_SEC = 60;
const FIRESTORE_STUDY_SYNC_INTERVAL_MS = 10 * 60 * 1000;
const FIRESTORE_STUDY_MIN_DELTA_SEC = 60;
const FIRESTORE_TOP300_CACHE_TTL_MS = 10 * 60 * 1000;

const ACTIVE_LEARNING_IDLE_MS = 30_000;
const HUB_LEARNING_IDLE_MS = 22_000;
const APP_USAGE_IDLE_MS = 18_000;
const PASSIVE_MEDIA_IDLE_CAP_MS = 120_000;

export type StudyCategoryKey = "lessons" | "stories" | "vocab" | "specialties" | "appUsage";

export interface StudyBreakdown {
  lessons: number;
  stories: number;
  vocab: number;
  specialties: number;
  appUsage: number;
}

export type StudyPauseReason = "idle" | "hidden" | "not_signed_in" | null;

export interface Top300PrivacyPrefs {
  showInTop300: boolean;
  hideAvatarInTop300: boolean;
  shortNameMode: boolean;
  customNickname: string;
}

export interface RealStudyTrackerState {
  isTrackingNow: boolean;
  pauseReason: StudyPauseReason;
  activeCategory: StudyCategoryKey;
  todayActiveSeconds: number;
  breakdown: StudyBreakdown;
  activeLang: string;
  isRegisteredUser: boolean;
  isCloudVerified: boolean;
  isCloudSynced: boolean;
  lastSyncedAt: number | null;
  dateKey: string;
}

export interface LeaderboardEntry {
  userId: string;
  dateKey: string;
  displayName: string;
  avatarUrl?: string;
  learningLang: string;
  activeSeconds: number;
  breakdown?: StudyBreakdown;
  rank: number;
  tierLabel: string;
  tierKey: "top3" | "top10" | "top50" | "top150" | "top300";
}

const DEFAULT_PRIVACY: Top300PrivacyPrefs = {
  showInTop300: true,
  hideAvatarInTop300: false,
  shortNameMode: false,
  customNickname: "",
};

const VALID_LANG_PATTERN = /^[a-z]{2,4}(-[a-z]{2,4})?$/;
const VALID_UID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;
const VALID_QUICK_ID_PATTERN = /^u_[a-zA-Z0-9_-]{8,78}$/;

function emptyBreakdown(): StudyBreakdown {
  return { lessons: 0, stories: 0, vocab: 0, specialties: 0, appUsage: 0 };
}

function normalizeBreakdown(raw?: Partial<StudyBreakdown> | null): StudyBreakdown {
  const clamp = (n: unknown) => {
    const val = Number(n);
    return Number.isFinite(val) && val > 0 ? Math.min(86400, Math.floor(val)) : 0;
  };
  return {
    lessons: clamp(raw?.lessons),
    stories: clamp(raw?.stories),
    vocab: clamp(raw?.vocab),
    specialties: clamp(raw?.specialties),
    appUsage: clamp(raw?.appUsage),
  };
}

function mergeMaxBreakdown(a?: Partial<StudyBreakdown> | null, b?: Partial<StudyBreakdown> | null): StudyBreakdown {
  const na = normalizeBreakdown(a);
  const nb = normalizeBreakdown(b);
  return {
    lessons: Math.max(na.lessons, nb.lessons),
    stories: Math.max(na.stories, nb.stories),
    vocab: Math.max(na.vocab, nb.vocab),
    specialties: Math.max(na.specialties, nb.specialties),
    appUsage: Math.max(na.appUsage, nb.appUsage),
  };
}

function addBreakdown(a: StudyBreakdown, b: Partial<StudyBreakdown>): StudyBreakdown {
  const nb = normalizeBreakdown(b);
  return {
    lessons: Math.min(86400, a.lessons + nb.lessons),
    stories: Math.min(86400, a.stories + nb.stories),
    vocab: Math.min(86400, a.vocab + nb.vocab),
    specialties: Math.min(86400, a.specialties + nb.specialties),
    appUsage: Math.min(86400, a.appUsage + nb.appUsage),
  };
}

export function getDominantStudyCategory(breakdown?: StudyBreakdown): StudyCategoryKey | null {
  if (!breakdown) return null;
  const entries: Array<[StudyCategoryKey, number]> = [
    ["lessons", breakdown.lessons],
    ["stories", breakdown.stories],
    ["vocab", breakdown.vocab],
    ["specialties", breakdown.specialties],
    ["appUsage", breakdown.appUsage],
  ];
  entries.sort((a, b) => b[1] - a[1]);
  return entries[0][1] > 0 ? entries[0][0] : null;
}

export const STUDY_CATEGORY_LABELS: Record<StudyCategoryKey, string> = {
  lessons: "الدروس والمستويات",
  stories: "القصص والقراءة",
  vocab: "الكلمات والجمل والمراجعة",
  specialties: "التخصصات والكرتون",
  appUsage: "التفاعل العام و NI",
};

export const STUDY_CATEGORY_SHORT_LABELS: Record<StudyCategoryKey, string> = {
  lessons: "دروس",
  stories: "قصص",
  vocab: "مفردات",
  specialties: "تخصصات",
  appUsage: "استخدام نشط",
};

function emitTrackerUpdate() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(TRACKER_EVENT));
  }
}

function emitSyncCompleted() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(SYNC_EVENT));
  }
}

export function readTop300PrivacyPrefs(): Top300PrivacyPrefs {
  try {
    const raw = localStorage.getItem(PRIVACY_KEY);
    if (!raw) return { ...DEFAULT_PRIVACY };
    const parsed = JSON.parse(raw) as Partial<Top300PrivacyPrefs>;
    return {
      showInTop300: parsed.showInTop300 !== false,
      hideAvatarInTop300: Boolean(parsed.hideAvatarInTop300),
      shortNameMode: Boolean(parsed.shortNameMode),
      customNickname:
        typeof parsed.customNickname === "string"
          ? parsed.customNickname.trim().slice(0, MAX_DISPLAY_NAME_LEN)
          : "",
    };
  } catch {
    return { ...DEFAULT_PRIVACY };
  }
}

export function writeTop300PrivacyPrefs(patch: Partial<Top300PrivacyPrefs>): Top300PrivacyPrefs {
  const next: Top300PrivacyPrefs = {
    ...readTop300PrivacyPrefs(),
    ...patch,
  };
  next.customNickname = next.customNickname.trim().slice(0, MAX_DISPLAY_NAME_LEN);
  try {
    localStorage.setItem(PRIVACY_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  emitTrackerUpdate();
  void syncPrivacyAndProfileNow(next);
  return next;
}

export function useTop300PrivacyPrefs(): [
  Top300PrivacyPrefs,
  (patch: Partial<Top300PrivacyPrefs>) => void,
] {
  const [privacy, setPrivacy] = useState<Top300PrivacyPrefs>(() => readTop300PrivacyPrefs());

  useEffect(() => {
    const sync = () => setPrivacy(readTop300PrivacyPrefs());
    window.addEventListener(TRACKER_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(TRACKER_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const update = (patch: Partial<Top300PrivacyPrefs>) => {
    setPrivacy(writeTop300PrivacyPrefs(patch));
  };

  return [privacy, update];
}

function readLocalAuthSnapshot(): { user: AuthUser | null; profile: UserProfile | null } {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { user?: AuthUser | null; profile?: UserProfile | null };
      const u = parsed.user ?? null;
      if (
        u &&
        u.id &&
        u.id !== "guest" &&
        u.id !== "learner@nearfa.app" &&
        u.id !== "learner.google@gmail.com"
      ) {
        return { user: u, profile: parsed.profile ?? null };
      }
    }
  } catch {
    // ignore storage parse error and fall back to Firebase currentUser if signed in
  }

  const fb = auth.currentUser;
  if (fb && fb.uid && fb.emailVerified) {
    return {
      user: {
        id: fb.uid,
        email: fb.email || "",
        provider: "google",
      },
      profile: {
        name: fb.displayName || "متعلّم nearfa",
        avatarSrc: fb.photoURL || undefined,
      },
    };
  }
  return { user: null, profile: null };
}

function readActiveLearningLang(): string {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return "en";
    const parsed = JSON.parse(raw) as { active?: string };
    const lang = typeof parsed.active === "string" ? parsed.active.trim().toLowerCase() : "en";
    return VALID_LANG_PATTERN.test(lang) ? lang : "en";
  } catch {
    return "en";
  }
}

export function getEffectiveCloudUserId(user: AuthUser | null): string {
  if (user && VALID_UID_PATTERN.test(user.id)) {
    return user.id;
  }
  return getOrCreateQuickUid();
}

export function getVisitorBadgeName(uid: string): string {
  const suffix = uid.replace(/^u_/, "").slice(-4).toUpperCase() || "USER";
  return `متعلّم #${suffix}`;
}

export function resolvePublicDisplayName(
  profileName?: string,
  privacy: Top300PrivacyPrefs = readTop300PrivacyPrefs(),
  fallbackUid?: string,
): string {
  const nick = privacy.customNickname.replace(/[\r\n\t]+/g, " ").trim().slice(0, MAX_DISPLAY_NAME_LEN);
  if (nick && !nick.includes("@")) {
    return nick;
  }

  let base = (profileName ?? "").replace(/[\r\n\t]+/g, " ").trim();
  if (!base || base.includes("@")) {
    return getVisitorBadgeName(fallbackUid ?? getOrCreateQuickUid());
  }

  if (privacy.shortNameMode) {
    const parts = base.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      const first = parts[0];
      const secondInitial = Array.from(parts[1])[0] ?? "";
      return `${first} ${secondInitial}.`.slice(0, MAX_DISPLAY_NAME_LEN);
    }
  }

  return base.slice(0, MAX_DISPLAY_NAME_LEN);
}

const avatarDownscaleCache = new Map<string, string>();

async function prepareLeaderboardAvatar(
  rawSrc: string | undefined,
  hideAvatar: boolean,
): Promise<string | undefined> {
  if (hideAvatar || !rawSrc) return undefined;
  const trimmed = rawSrc.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith("https://")) {
    return trimmed.slice(0, 2000);
  }
  if (!trimmed.startsWith("data:image/")) {
    return undefined;
  }
  if (trimmed.length <= 12000) {
    return trimmed;
  }

  const cached = avatarDownscaleCache.get(trimmed);
  if (cached) return cached;

  if (typeof document === "undefined") return undefined;

  return await new Promise<string | undefined>((resolve) => {
    let settled = false;
    const finish = (val: string | undefined) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(val);
    };
    const timer = setTimeout(() => finish(undefined), 2500);
    const img = new Image();
    img.onload = () => {
      try {
        const size = 80;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          finish(undefined);
          return;
        }
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, size, size);
        const minSide = Math.min(img.naturalWidth || size, img.naturalHeight || size);
        const sx = Math.max(0, ((img.naturalWidth || size) - minSide) / 2);
        const sy = Math.max(0, ((img.naturalHeight || size) - minSide) / 2);
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.62);
        if (dataUrl.length <= MAX_AVATAR_URL_LEN) {
          avatarDownscaleCache.set(trimmed, dataUrl);
          finish(dataUrl);
        } else {
          finish(undefined);
        }
      } catch {
        finish(undefined);
      }
    };
    img.onerror = () => finish(undefined);
    img.src = trimmed;
  });
}

interface ActorLedgerRecord {
  totalSeconds: number;
  pendingSyncSeconds: number;
  breakdown?: StudyBreakdown;
  pendingBreakdown?: StudyBreakdown;
  migratedFromActors?: string[];
}

interface LocalStudyLedger {
  dateKey: string;
  byActor: Record<string, ActorLedgerRecord>;
}

function readLocalStudyLedger(): LocalStudyLedger {
  const today = getTodayDateKey();
  try {
    const raw = localStorage.getItem(STUDY_LOCAL_KEY);
    if (!raw) return { dateKey: today, byActor: {} };
    const parsed = JSON.parse(raw) as Partial<LocalStudyLedger>;
    if (parsed.dateKey !== today || !parsed.byActor || typeof parsed.byActor !== "object") {
      return { dateKey: today, byActor: {} };
    }
    return { dateKey: today, byActor: parsed.byActor };
  } catch {
    return { dateKey: today, byActor: {} };
  }
}

function writeLocalStudyLedger(ledger: LocalStudyLedger) {
  try {
    localStorage.setItem(STUDY_LOCAL_KEY, JSON.stringify(ledger));
  } catch {
    // ignore storage errors
  }
}

function getActorKey(user: AuthUser | null): string {
  return user?.id && user.id !== "guest" ? user.id : "guest";
}

function getActorTodayStats(user: AuthUser | null): {
  totalSeconds: number;
  pendingSyncSeconds: number;
  breakdown: StudyBreakdown;
  pendingBreakdown: StudyBreakdown;
} {
  const ledger = readLocalStudyLedger();
  const key = getActorKey(user);
  const rec = ledger.byActor[key];
  return {
    totalSeconds: Math.max(0, Math.min(86400, Math.floor(rec?.totalSeconds ?? 0))),
    pendingSyncSeconds: Math.max(0, Math.min(86400, Math.floor(rec?.pendingSyncSeconds ?? 0))),
    breakdown: normalizeBreakdown(rec?.breakdown),
    pendingBreakdown: normalizeBreakdown(rec?.pendingBreakdown),
  };
}

function incrementActorTodayStats(
  user: AuthUser | null,
  deltaSeconds: number,
  category: StudyCategoryKey,
) {
  if (deltaSeconds <= 0) return;
  const ledger = readLocalStudyLedger();
  const key = getActorKey(user);
  const current = ledger.byActor[key] ?? {
    totalSeconds: 0,
    pendingSyncSeconds: 0,
    breakdown: emptyBreakdown(),
    pendingBreakdown: emptyBreakdown(),
  };
  const nextBreakdown = normalizeBreakdown(current.breakdown);
  nextBreakdown[category] = Math.min(86400, nextBreakdown[category] + deltaSeconds);

  const nextPendingBreakdown = normalizeBreakdown(current.pendingBreakdown);
  nextPendingBreakdown[category] = Math.min(86400, nextPendingBreakdown[category] + deltaSeconds);

  ledger.byActor[key] = {
    ...current,
    totalSeconds: Math.min(86400, current.totalSeconds + deltaSeconds),
    pendingSyncSeconds: Math.min(86400, current.pendingSyncSeconds + deltaSeconds),
    breakdown: nextBreakdown,
    pendingBreakdown: nextPendingBreakdown,
  };
  writeLocalStudyLedger(ledger);
}

function takeDeltaBreakdownSlice(pending: StudyBreakdown, budget: number): {
  slice: StudyBreakdown;
  remainder: StudyBreakdown;
} {
  const slice = emptyBreakdown();
  const remainder = normalizeBreakdown(pending);
  let left = budget;
  const keys: StudyCategoryKey[] = ["lessons", "stories", "vocab", "specialties", "appUsage"];
  for (const k of keys) {
    if (left <= 0) break;
    const take = Math.min(left, remainder[k]);
    slice[k] = take;
    remainder[k] -= take;
    left -= take;
  }
  if (left > 0) {
    slice.appUsage += left;
  }
  return { slice, remainder };
}

function consumeActorPendingSync(
  user: AuthUser | null,
  amount: number,
  sliceBreakdown: StudyBreakdown,
) {
  const ledger = readLocalStudyLedger();
  const key = getActorKey(user);
  const current = ledger.byActor[key];
  if (!current) return;
  current.pendingSyncSeconds = Math.max(0, current.pendingSyncSeconds - amount);
  const rem = normalizeBreakdown(current.pendingBreakdown);
  const keys: StudyCategoryKey[] = ["lessons", "stories", "vocab", "specialties", "appUsage"];
  for (const k of keys) {
    rem[k] = Math.max(0, rem[k] - sliceBreakdown[k]);
  }
  current.pendingBreakdown = rem;
  writeLocalStudyLedger(ledger);
}

function restoreActorPendingSync(
  user: AuthUser | null,
  amount: number,
  sliceBreakdown: StudyBreakdown,
) {
  const ledger = readLocalStudyLedger();
  const key = getActorKey(user);
  const current = ledger.byActor[key] ?? {
    totalSeconds: 0,
    pendingSyncSeconds: 0,
    breakdown: emptyBreakdown(),
    pendingBreakdown: emptyBreakdown(),
  };
  current.pendingSyncSeconds = Math.min(86400, current.pendingSyncSeconds + amount);
  current.pendingBreakdown = addBreakdown(normalizeBreakdown(current.pendingBreakdown), sliceBreakdown);
  writeLocalStudyLedger(ledger);
}

function setActorMinimumTotalSeconds(
  user: AuthUser | null,
  remoteSeconds: number,
  remoteBreakdown?: Partial<StudyBreakdown> | null,
) {
  const ledger = readLocalStudyLedger();
  const key = getActorKey(user);
  const current = ledger.byActor[key] ?? {
    totalSeconds: 0,
    pendingSyncSeconds: 0,
    breakdown: emptyBreakdown(),
    pendingBreakdown: emptyBreakdown(),
  };

  let changed = false;
  if (Number.isFinite(remoteSeconds) && remoteSeconds > current.totalSeconds) {
    current.totalSeconds = Math.min(86400, Math.floor(remoteSeconds));
    changed = true;
  }
  if (remoteBreakdown) {
    const mergedBd = mergeMaxBreakdown(current.breakdown, remoteBreakdown);
    if (JSON.stringify(mergedBd) !== JSON.stringify(normalizeBreakdown(current.breakdown))) {
      current.breakdown = mergedBd;
      changed = true;
    }
  }
  if (changed) {
    ledger.byActor[key] = current;
    writeLocalStudyLedger(ledger);
    emitTrackerUpdate();
  }
}

export function migrateLocalStudyToAccount(user: AuthUser | null): number {
  if (!user || !user.id || user.id === "guest") return 0;
  const ledger = readLocalStudyLedger();
  const target = ledger.byActor[user.id] ?? {
    totalSeconds: 0,
    pendingSyncSeconds: 0,
    breakdown: emptyBreakdown(),
    pendingBreakdown: emptyBreakdown(),
    migratedFromActors: [],
  };
  const alreadyMigrated = new Set(target.migratedFromActors ?? []);

  const candidates = ["guest"];
  try {
    const quickUid = localStorage.getItem(QUICK_UID_KEY);
    if (quickUid && quickUid !== user.id) {
      candidates.push(quickUid);
    }
  } catch {
    // ignore
  }

  let movedTotal = 0;
  for (const srcKey of candidates) {
    if (alreadyMigrated.has(srcKey)) continue;
    const src = ledger.byActor[srcKey];
    if (!src || src.totalSeconds <= 0) continue;

    const addSec = Math.max(0, Math.floor(src.totalSeconds));
    const addPending = Math.max(addSec, Math.floor(src.pendingSyncSeconds));
    target.totalSeconds = Math.min(86400, target.totalSeconds + addSec);
    target.pendingSyncSeconds = Math.min(86400, target.pendingSyncSeconds + addPending);
    target.breakdown = addBreakdown(normalizeBreakdown(target.breakdown), src.breakdown ?? {});
    target.pendingBreakdown = addBreakdown(
      normalizeBreakdown(target.pendingBreakdown),
      src.pendingBreakdown ?? src.breakdown ?? {},
    );
    alreadyMigrated.add(srcKey);
    delete ledger.byActor[srcKey];
    movedTotal += addSec;
  }

  if (movedTotal > 0) {
    target.migratedFromActors = Array.from(alreadyMigrated);
    ledger.byActor[user.id] = target;
    writeLocalStudyLedger(ledger);
    emitTrackerUpdate();
  }

  return movedTotal;
}

export function classifyStudyContext(pathname: string): {
  category: StudyCategoryKey;
  idleWindowMs: number;
} {
  // Stories & AI Reading Coach
  if (pathname.startsWith("/story/") || pathname.startsWith("/ai-coach")) {
    return { category: "stories", idleWindowMs: ACTIVE_LEARNING_IDLE_MS };
  }
  if (pathname === "/stories") {
    return { category: "stories", idleWindowMs: HUB_LEARNING_IDLE_MS };
  }

  // Vocabulary, Dictionary, Sentences & Spaced Review
  if (
    pathname.startsWith("/words") ||
    pathname.startsWith("/sentences") ||
    pathname.startsWith("/learn/vocab") ||
    pathname.startsWith("/review")
  ) {
    return { category: "vocab", idleWindowMs: ACTIVE_LEARNING_IDLE_MS };
  }

  // Specialties, Listening, Cartoons & Real Cartoons
  if (
    /^\/(medical|specialties)\/[^/]+\/lesson/.test(pathname) ||
    pathname.startsWith("/real-cartoon/") ||
    pathname.startsWith("/listening/")
  ) {
    return { category: "specialties", idleWindowMs: ACTIVE_LEARNING_IDLE_MS };
  }
  if (
    pathname.startsWith("/specialties") ||
    pathname.startsWith("/medical") ||
    pathname.startsWith("/cartoons") ||
    pathname.startsWith("/listening")
  ) {
    return { category: "specialties", idleWindowMs: HUB_LEARNING_IDLE_MS };
  }

  // Lessons, Stages, Level Zero, Placement & School Curriculum
  if (
    pathname.startsWith("/lesson") ||
    pathname.startsWith("/level-zero") ||
    pathname.startsWith("/school/lesson") ||
    pathname.startsWith("/placement")
  ) {
    return { category: "lessons", idleWindowMs: ACTIVE_LEARNING_IDLE_MS };
  }
  if (pathname === "/learn" || pathname.startsWith("/learn/") || pathname.startsWith("/school")) {
    return { category: "lessons", idleWindowMs: HUB_LEARNING_IDLE_MS };
  }

  // Active general app exploration, Home ("كلمة اللحظة"), NI Companion, Account & Leaderboard
  return { category: "appUsage", idleWindowMs: APP_USAGE_IDLE_MS };
}

function hasActivePlayingMediaElement(): boolean {
  if (typeof document === "undefined") return false;
  if (typeof window !== "undefined" && window.speechSynthesis?.speaking) {
    return true;
  }
  const mediaEls = document.querySelectorAll("video, audio");
  for (const el of mediaEls) {
    const m = el as HTMLMediaElement;
    if (!m.paused && !m.ended && m.readyState >= 2) {
      return true;
    }
  }
  return false;
}

let lastHumanInteractionAt = typeof window !== "undefined" ? Date.now() : 0;
let lastLearningPulseAt = 0;
let lastSyncedAtGlobal: number | null = null;
let lastCloudSyncedSeconds = 0;
let lastCloudSyncedActorKey = "";
let trackerLiveState: RealStudyTrackerState = {
  isTrackingNow: false,
  pauseReason: null,
  activeCategory: "appUsage",
  todayActiveSeconds: 0,
  breakdown: emptyBreakdown(),
  activeLang: "en",
  isRegisteredUser: false,
  isCloudVerified: false,
  isCloudSynced: false,
  lastSyncedAt: null,
  dateKey: getTodayDateKey(),
};

export function pulseLearningActivity(): void {
  const now = Date.now();
  lastHumanInteractionAt = now;
  lastLearningPulseAt = now;
}

export function getRealStudyTrackerState(): RealStudyTrackerState {
  const { user } = readLocalAuthSnapshot();
  const stats = getActorTodayStats(user);
  const fbVerified = Boolean(
    user && auth.currentUser && auth.currentUser.uid === user.id && auth.currentUser.emailVerified,
  );
  const effectiveUid = getEffectiveCloudUserId(user);
  const quickSynced = VALID_QUICK_ID_PATTERN.test(effectiveUid);
  return {
    ...trackerLiveState,
    todayActiveSeconds: stats.totalSeconds,
    breakdown: stats.breakdown,
    activeLang: readActiveLearningLang(),
    isRegisteredUser: Boolean(user),
    isCloudVerified: fbVerified,
    isCloudSynced: fbVerified || quickSynced,
    lastSyncedAt: lastSyncedAtGlobal,
    dateKey: getTodayDateKey(),
  };
}

export function useRealStudyTrackerState(): RealStudyTrackerState {
  const [state, setState] = useState<RealStudyTrackerState>(() => getRealStudyTrackerState());

  useEffect(() => {
    const sync = () => setState(getRealStudyTrackerState());
    window.addEventListener(TRACKER_EVENT, sync);
    window.addEventListener(AUTH_CHANGE_EVENT, sync);
    window.addEventListener(PREFS_CHANGE_EVENT, sync);
    return () => {
      window.removeEventListener(TRACKER_EVENT, sync);
      window.removeEventListener(AUTH_CHANGE_EVENT, sync);
      window.removeEventListener(PREFS_CHANGE_EVENT, sync);
    };
  }, []);

  return state;
}

function isFirestorePermissionError(err: unknown): boolean {
  const code =
    typeof err === "object" && err !== null && "code" in err
      ? String((err as { code?: unknown }).code)
      : "";
  const msg = err instanceof Error ? err.message : String(err ?? "");
  return code === "permission-denied" || msg.includes("Missing or insufficient permissions");
}

let firestoreWriteQueue: Promise<unknown> = Promise.resolve();

function withFirestoreStudyLock<T>(task: () => Promise<T>): Promise<T> {
  const next = firestoreWriteQueue.then(task, task);
  firestoreWriteQueue = next.catch(() => undefined);
  return next;
}

async function syncQuickUserToFirestore(_params: {
  uid: string;
  dateKey: string;
  displayName: string;
  avatarUrl?: string;
  learningLang: string;
  deltaSeconds: number;
  privacy: Top300PrivacyPrefs;
}): Promise<{ ok: boolean; remoteSeconds?: number }> {
  // Quick account leaderboards persist strictly through authenticated /api/leaderboard/* endpoints
  return { ok: true };
}

async function syncUserToFirestore(params: {
  uid: string;
  dateKey: string;
  displayName: string;
  avatarUrl?: string;
  learningLang: string;
  deltaSeconds: number;
  privacy: Top300PrivacyPrefs;
}): Promise<{ ok: boolean; remoteSeconds?: number }> {
  const fbUser = auth.currentUser;
  if (!fbUser || fbUser.uid !== params.uid || !fbUser.emailVerified) {
    if (VALID_QUICK_ID_PATTERN.test(params.uid)) {
      return syncQuickUserToFirestore(params);
    }
    return { ok: false };
  }

  return withFirestoreStudyLock(async () => {
    const privateRef = doc(db, "users", params.uid, "daily_study", params.dateKey);
    const publicRef = doc(db, "leaderboard_days", params.dateKey, "entries", params.uid);

    let currentPrivateSeconds = 0;

    try {
      currentPrivateSeconds = await runTransaction(db, async (tx) => {
        const privateSnap = await tx.get(privateRef);
        const rawDelta = Number.isFinite(params.deltaSeconds) ? params.deltaSeconds : 0;
        const safeDelta = Math.max(0, Math.min(MAX_DELTA_PER_SYNC, Math.floor(rawDelta)));

        if (!privateSnap.exists()) {
          const nextSec = safeDelta;
          tx.set(privateRef, {
            userId: params.uid,
            dateKey: params.dateKey,
            learningLang: params.learningLang,
            activeSeconds: nextSec,
            showInTop300: params.privacy.showInTop300,
            hideAvatarInTop300: params.privacy.hideAvatarInTop300,
            ...(params.privacy.customNickname
              ? { privacyDisplayName: params.privacy.customNickname }
              : {}),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          return nextSec;
        }

        const pd = privateSnap.data();
        const existingSec = Math.max(0, Math.floor(Number(pd?.activeSeconds) || 0));
        const nextSec = Math.min(86400, existingSec + safeDelta);
        const updatePayload: Record<string, unknown> = {
          learningLang: params.learningLang,
          activeSeconds: nextSec,
          showInTop300: params.privacy.showInTop300,
          hideAvatarInTop300: params.privacy.hideAvatarInTop300,
          updatedAt: serverTimestamp(),
        };
        if (params.privacy.customNickname) {
          updatePayload.privacyDisplayName = params.privacy.customNickname;
        } else if ("privacyDisplayName" in (pd ?? {})) {
          updatePayload.privacyDisplayName = deleteField();
        }
        tx.update(privateRef, updatePayload);
        return nextSec;
      });
    } catch (err) {
      if (isFirestorePermissionError(err)) {
        try {
          handleFirestoreError(
            err,
            OperationType.WRITE,
            `users/${params.uid}/daily_study/${params.dateKey}`,
          );
        } catch {
          // structured error logged
        }
        return { ok: false };
      }
      if (isFirestoreOfflineOrUnavailable(err)) {
        return { ok: false };
      }
      return { ok: false };
    }

    // Sync or remove public Top 300 entry strictly respecting user privacy
    try {
      await runTransaction(db, async (tx) => {
        const publicSnap = await tx.get(publicRef);

        if (!params.privacy.showInTop300) {
          if (publicSnap.exists()) {
            tx.delete(publicRef);
          }
          return;
        }

        if (currentPrivateSeconds < 1) {
          return;
        }

        if (!publicSnap.exists()) {
          const initialPublicSec = Math.min(MAX_DELTA_PER_SYNC, currentPrivateSeconds);
          tx.set(publicRef, {
            userId: params.uid,
            dateKey: params.dateKey,
            displayName: params.displayName,
            ...(params.avatarUrl ? { avatarUrl: params.avatarUrl } : {}),
            learningLang: params.learningLang,
            activeSeconds: initialPublicSec,
            isPublic: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          return;
        }

        const pubData = publicSnap.data();
        const existingPublicSec = Math.max(
          0,
          Math.floor(Number(pubData?.activeSeconds) || 0),
        );
        const boundedTarget = Math.min(
          86400,
          Math.max(
            existingPublicSec,
            Math.min(currentPrivateSeconds, existingPublicSec + MAX_DELTA_PER_SYNC),
          ),
        );
        const existingAvatar =
          typeof pubData?.avatarUrl === "string" && pubData.avatarUrl ? pubData.avatarUrl : undefined;
        const metadataChanged =
          pubData?.displayName !== params.displayName ||
          existingAvatar !== params.avatarUrl ||
          pubData?.learningLang !== params.learningLang;

        if (boundedTarget === existingPublicSec && !metadataChanged) {
          return;
        }

        const updatePayload: Record<string, unknown> = {
          displayName: params.displayName,
          learningLang: params.learningLang,
          activeSeconds: boundedTarget,
          updatedAt: serverTimestamp(),
        };
        if (params.avatarUrl) {
          updatePayload.avatarUrl = params.avatarUrl;
        } else if (existingAvatar !== undefined || "avatarUrl" in (pubData ?? {})) {
          updatePayload.avatarUrl = deleteField();
        }
        tx.update(publicRef, updatePayload);
      });
      return { ok: true, remoteSeconds: currentPrivateSeconds };
    } catch (err) {
      if (isFirestorePermissionError(err)) {
        try {
          handleFirestoreError(
            err,
            OperationType.WRITE,
            `leaderboard_days/${params.dateKey}/entries/${params.uid}`,
          );
        } catch {
          // structured error logged
        }
      }
      return { ok: false, remoteSeconds: currentPrivateSeconds };
    }
  });
}

let inFlightHydration: Promise<void> | null = null;
let hydratedKey = "";

export async function hydrateRegisteredUserStudyToday(force = false): Promise<void> {
  const { user } = readLocalAuthSnapshot();
  if (user) {
    migrateLocalStudyToAccount(user);
  }
  const effectiveUid = getEffectiveCloudUserId(user);
  if (!VALID_UID_PATTERN.test(effectiveUid)) return;

  const dateKey = getTodayDateKey();
  const key = `${dateKey}:${effectiveUid}`;
  if (!force && hydratedKey === key && inFlightHydration === null) {
    return;
  }
  if (inFlightHydration) return inFlightHydration;

  inFlightHydration = (async () => {
    const serverJob = (async () => {
      try {
        const authHeaders = await getVerifiedCallerAuthHeaders(user, effectiveUid);
        if (!authHeaders.Authorization) return;
        const res = await fetch(
          `/api/leaderboard/me?userId=${encodeURIComponent(effectiveUid)}&date=${encodeURIComponent(dateKey)}`,
          { headers: authHeaders, cache: "no-store" },
        );
        if (!res.ok) return;
        const json = (await res.json()) as {
          entry?: {
            activeSeconds?: number;
            breakdown?: Partial<StudyBreakdown>;
          } | null;
        };
        if (json.entry && typeof json.entry.activeSeconds === "number") {
          setActorMinimumTotalSeconds(user, json.entry.activeSeconds, json.entry.breakdown);
        }
      } catch {
        // ignore offline server hydration
      }
    })();

    const firestoreJob = (async () => {
      const fbUser = auth.currentUser;
      if (user && fbUser && fbUser.uid === user.id && fbUser.emailVerified) {
        try {
          const privateRef = doc(db, "users", user.id, "daily_study", dateKey);
          const publicRef = doc(db, "leaderboard_days", dateKey, "entries", user.id);
          const [privSnap, pubSnap] = await Promise.all([getDoc(privateRef), getDoc(publicRef)]);
          const privSec = privSnap.exists()
            ? Math.max(0, Math.floor(Number(privSnap.data()?.activeSeconds) || 0))
            : 0;
          const pubSec = pubSnap.exists()
            ? Math.max(0, Math.floor(Number(pubSnap.data()?.activeSeconds) || 0))
            : 0;
          const bestRemote = Math.max(privSec, pubSec);
          if (bestRemote > 0) {
            setActorMinimumTotalSeconds(user, bestRemote);
          }
        } catch {
          // ignore offline/transient hydration error
        }
      }
    })();

    await Promise.all([serverJob, firestoreJob]);
    hydratedKey = key;

    // Flush any accumulated local seconds to Express server (0 Firestore writes).
    // Firestore catches up on the 10-minute schedule to protect daily write quota.
    const afterStats = getActorTodayStats(user);
    if (afterStats.pendingSyncSeconds >= 10) {
      await flushRealStudyTime(10).catch(() => {});
    }
  })().finally(() => {
    inFlightHydration = null;
  });

  return inFlightHydration;
}

let inFlightCatchUp: Promise<void> | null = null;

async function reconcileFirestoreCatchUp(): Promise<void> {
  if (inFlightCatchUp) return inFlightCatchUp;
  const { user, profile } = readLocalAuthSnapshot();
  const effectiveUid = getEffectiveCloudUserId(user);
  if (!VALID_UID_PATTERN.test(effectiveUid)) return;

  const fbUser = auth.currentUser;
  const isGoogleVerified = Boolean(user && fbUser && fbUser.uid === user.id && fbUser.emailVerified);
  const isQuickUser = VALID_QUICK_ID_PATTERN.test(effectiveUid);
  if (!isGoogleVerified && !isQuickUser) {
    return;
  }

  inFlightCatchUp = withFirestoreStudyLock(async () => {
    const dateKey = getTodayDateKey();
    const actorKey = `${dateKey}:${effectiveUid}`;
    if (lastCloudSyncedActorKey !== actorKey) {
      lastCloudSyncedActorKey = actorKey;
      lastCloudSyncedSeconds = 0;
    }

    const localStats = getActorTodayStats(user);
    if (localStats.totalSeconds < 1) return;

    const privacy = readTop300PrivacyPrefs();
    const displayName = resolvePublicDisplayName(profile?.name, privacy, effectiveUid);
    const learningLang = readActiveLearningLang();
    const avatarUrl = await prepareLeaderboardAvatar(
      profile?.avatarSrc,
      privacy.hideAvatarInTop300,
    );

    if (!isGoogleVerified) {
      return;
    }

    if (!user || !isGoogleVerified) return;

    const privateRef = doc(db, "users", user.id, "daily_study", dateKey);
    const publicRef = doc(db, "leaderboard_days", dateKey, "entries", user.id);

    try {
      let remotePriv = 0;
      for (let step = 0; step < 30; step++) {
        const privRes = await runTransaction(db, async (tx) => {
          const privSnap = await tx.get(privateRef);
          const curPriv = privSnap.exists()
            ? Math.max(0, Math.floor(Number(privSnap.data()?.activeSeconds) || 0))
            : 0;
          const targetSec = Math.min(
            86400,
            Math.max(getActorTodayStats(user).totalSeconds, curPriv),
          );
          if (targetSec < 1) {
            return { done: true, remotePriv: curPriv };
          }
          if (!privSnap.exists()) {
            const chunk = Math.min(MAX_DELTA_PER_SYNC, targetSec);
            tx.set(privateRef, {
              userId: user.id,
              dateKey,
              learningLang,
              activeSeconds: chunk,
              showInTop300: privacy.showInTop300,
              hideAvatarInTop300: privacy.hideAvatarInTop300,
              ...(privacy.customNickname ? { privacyDisplayName: privacy.customNickname } : {}),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            return { done: chunk >= targetSec, remotePriv: chunk };
          }
          if (curPriv >= targetSec) {
            return { done: true, remotePriv: curPriv };
          }
          const pd = privSnap.data();
          const nextVal = Math.min(targetSec, curPriv + MAX_DELTA_PER_SYNC);
          const updatePayload: Record<string, unknown> = {
            learningLang,
            activeSeconds: nextVal,
            showInTop300: privacy.showInTop300,
            hideAvatarInTop300: privacy.hideAvatarInTop300,
            updatedAt: serverTimestamp(),
          };
          if (privacy.customNickname) {
            updatePayload.privacyDisplayName = privacy.customNickname;
          } else if ("privacyDisplayName" in (pd ?? {})) {
            updatePayload.privacyDisplayName = deleteField();
          }
          tx.update(privateRef, updatePayload);
          return { done: nextVal >= targetSec, remotePriv: nextVal };
        });

        remotePriv = privRes.remotePriv;
        if (remotePriv > getActorTodayStats(user).totalSeconds) {
          setActorMinimumTotalSeconds(user, remotePriv);
        }
        if (privRes.done) break;
      }

      let remotePub = 0;
      for (let step = 0; step < 30; step++) {
        const pubRes = await runTransaction(db, async (tx) => {
          const pubSnap = await tx.get(publicRef);

          if (!privacy.showInTop300) {
            if (pubSnap.exists()) {
              tx.delete(publicRef);
            }
            return { done: true, remotePub: remotePriv };
          }

          if (remotePriv < 1) {
            return { done: true, remotePub: 0 };
          }

          if (!pubSnap.exists()) {
            const chunk = Math.min(MAX_DELTA_PER_SYNC, remotePriv);
            tx.set(publicRef, {
              userId: user.id,
              dateKey,
              displayName,
              ...(avatarUrl ? { avatarUrl } : {}),
              learningLang,
              activeSeconds: chunk,
              isPublic: true,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            return { done: chunk >= remotePriv, remotePub: chunk };
          }

          const pubData = pubSnap.data();
          const curPub = Math.max(0, Math.floor(Number(pubData?.activeSeconds) || 0));
          const existingAvatar =
            typeof pubData?.avatarUrl === "string" && pubData.avatarUrl
              ? pubData.avatarUrl
              : undefined;
          const metadataChanged =
            pubData?.displayName !== displayName ||
            existingAvatar !== avatarUrl ||
            pubData?.learningLang !== learningLang;

          if (curPub >= remotePriv && !metadataChanged) {
            return { done: true, remotePub: curPub };
          }

          const nextVal =
            curPub < remotePriv ? Math.min(remotePriv, curPub + MAX_DELTA_PER_SYNC) : curPub;
          const updatePayload: Record<string, unknown> = {
            displayName,
            learningLang,
            activeSeconds: nextVal,
            updatedAt: serverTimestamp(),
          };
          if (avatarUrl) {
            updatePayload.avatarUrl = avatarUrl;
          } else if (existingAvatar !== undefined || "avatarUrl" in (pubData ?? {})) {
            updatePayload.avatarUrl = deleteField();
          }
          tx.update(publicRef, updatePayload);
          return { done: nextVal >= remotePriv, remotePub: nextVal };
        });

        remotePub = pubRes.remotePub;
        if (remotePub > getActorTodayStats(user).totalSeconds) {
          setActorMinimumTotalSeconds(user, remotePub);
        }
        if (pubRes.done) break;
      }

      if (remotePub >= 1 || remotePriv >= 1) {
        lastCloudSyncedSeconds = Math.max(lastCloudSyncedSeconds, remotePub, remotePriv);
        lastSyncedAtGlobal = Date.now();
        emitTrackerUpdate();
        emitSyncCompleted();
      }
    } catch {
      // ignore transient network/offline errors during background catch-up
    }
  }).finally(() => {
    inFlightCatchUp = null;
  });

  return inFlightCatchUp;
}

let inFlightStudySync: Promise<void> | null = null;
let lastFirestoreStudyWriteAt = 0;

async function syncOneBatch(minThresholdSec: number): Promise<boolean> {
  const { user, profile } = readLocalAuthSnapshot();
  if (user) {
    migrateLocalStudyToAccount(user);
  }
  const effectiveUid = getEffectiveCloudUserId(user);
  if (!VALID_UID_PATTERN.test(effectiveUid)) return false;

  const stats = getActorTodayStats(user);
  if (stats.pendingSyncSeconds < minThresholdSec) return false;

  const delta = Math.min(MAX_DELTA_PER_SYNC, Math.floor(stats.pendingSyncSeconds));
  if (delta < 1) return false;

  const dateKey = getTodayDateKey();
  const privacy = readTop300PrivacyPrefs();
  const displayName = resolvePublicDisplayName(profile?.name, privacy, effectiveUid);
  const learningLang = readActiveLearningLang();
  const { slice: deltaBreakdown } = takeDeltaBreakdownSlice(stats.pendingBreakdown, delta);

  consumeActorPendingSync(user, delta, deltaBreakdown);

  const avatarUrl = await prepareLeaderboardAvatar(
    profile?.avatarSrc,
    privacy.hideAvatarInTop300,
  );

  let serverOk = false;
  try {
    const authHeaders = await getVerifiedCallerAuthHeaders(user, effectiveUid);
    if (authHeaders.Authorization) {
      const res = await fetch("/api/leaderboard/heartbeat", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders },
        keepalive: true,
        body: JSON.stringify({
          userId: effectiveUid,
          dateKey,
          displayName,
          avatarUrl: avatarUrl ?? "",
          learningLang,
          deltaSeconds: delta,
          deltaBreakdown,
          isPublic: privacy.showInTop300,
        }),
      });
      if (res.ok) {
        serverOk = true;
        const json = (await res.json()) as {
          entry?: { activeSeconds?: number; breakdown?: Partial<StudyBreakdown> };
        };
        if (typeof json.entry?.activeSeconds === "number") {
          setActorMinimumTotalSeconds(user, json.entry.activeSeconds, json.entry.breakdown);
        }
      }
    }
  } catch {
    // ignore transient network failure
  }

  // Only write study time to Firestore on the 10-minute cadence (or as fallback if server failed)
  const now = Date.now();
  const elapsedSinceFs = now - lastFirestoreStudyWriteAt;
  const shouldWriteFirestore =
    (!serverOk && elapsedSinceFs >= 120_000) ||
    (elapsedSinceFs >= FIRESTORE_STUDY_SYNC_INTERVAL_MS && delta >= FIRESTORE_STUDY_MIN_DELTA_SEC);

  let fsResult: { ok: boolean; remoteSeconds?: number } = { ok: false };
  if (shouldWriteFirestore) {
    lastFirestoreStudyWriteAt = now;
    fsResult = await syncUserToFirestore({
      uid: effectiveUid,
      dateKey,
      displayName,
      avatarUrl,
      learningLang,
      deltaSeconds: delta,
      privacy,
    });
    if (typeof fsResult.remoteSeconds === "number") {
      setActorMinimumTotalSeconds(user, fsResult.remoteSeconds);
      if (fsResult.ok) {
        const actorKey = `${dateKey}:${effectiveUid}`;
        lastCloudSyncedActorKey = actorKey;
        lastCloudSyncedSeconds = Math.max(lastCloudSyncedSeconds, fsResult.remoteSeconds);
      }
    }
  }

  if (!serverOk && !fsResult.ok) {
    restoreActorPendingSync(user, delta, deltaBreakdown);
    return false;
  }

  lastSyncedAtGlobal = Date.now();
  emitTrackerUpdate();
  emitSyncCompleted();
  return true;
}

export async function flushRealStudyTime(minThresholdSec = 1): Promise<void> {
  if (inFlightStudySync) return inFlightStudySync;

  inFlightStudySync = (async () => {
    let attempts = 0;
    while (attempts < 6) {
      attempts += 1;
      const didSync = await syncOneBatch(attempts === 1 ? minThresholdSec : 1);
      if (!didSync) break;
      const { user } = readLocalAuthSnapshot();
      const remaining = getActorTodayStats(user).pendingSyncSeconds;
      if (remaining < 1) break;
    }
  })().finally(() => {
    inFlightStudySync = null;
  });

  return inFlightStudySync;
}

export async function syncPrivacyAndProfileNow(
  overridePrivacy?: Top300PrivacyPrefs,
): Promise<void> {
  const { user, profile } = readLocalAuthSnapshot();
  if (user) {
    migrateLocalStudyToAccount(user);
  }
  const effectiveUid = getEffectiveCloudUserId(user);
  if (!VALID_UID_PATTERN.test(effectiveUid)) return;

  const dateKey = getTodayDateKey();
  const privacy = overridePrivacy ?? readTop300PrivacyPrefs();
  const displayName = resolvePublicDisplayName(profile?.name, privacy, effectiveUid);
  const learningLang = readActiveLearningLang();
  const avatarUrl = await prepareLeaderboardAvatar(
    profile?.avatarSrc,
    privacy.hideAvatarInTop300,
  );

  try {
    const authHeaders = await getVerifiedCallerAuthHeaders(user, effectiveUid);
    if (authHeaders.Authorization) {
      const res = await fetch("/api/leaderboard/privacy", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders },
        body: JSON.stringify({
          userId: effectiveUid,
          dateKey,
          displayName,
          avatarUrl: avatarUrl ?? "",
          learningLang,
          isPublic: privacy.showInTop300,
        }),
      });
      if (res.ok) {
        lastSyncedAtGlobal = Date.now();
      }
    }
  } catch {
    // ignore transient errors
  }

  const fsRes = await syncUserToFirestore({
    uid: effectiveUid,
    dateKey,
    displayName,
    avatarUrl,
    learningLang,
    deltaSeconds: 0,
    privacy,
  });
  if (fsRes.ok) {
    lastSyncedAtGlobal = Date.now();
  }
  emitTrackerUpdate();
  emitSyncCompleted();
}

export function startRealStudyTracking(): () => void {
  if (typeof window === "undefined") return () => {};

  let lastTickAt = Date.now();
  let lastScrollY = window.scrollY || 0;
  let lastScrollSignalAt = 0;

  const markHumanActivity = () => {
    lastHumanInteractionAt = Date.now();
  };

  const onScroll = () => {
    const now = Date.now();
    if (now - lastScrollSignalAt < 600) return;
    const currentY = window.scrollY || 0;
    if (Math.abs(currentY - lastScrollY) >= 12 || now - lastScrollSignalAt >= 2000) {
      lastScrollY = currentY;
      lastScrollSignalAt = now;
      lastHumanInteractionAt = now;
    }
  };

  const onLearningPulse = () => {
    pulseLearningActivity();
  };

  let lastCatchUpCheckAt = Date.now();
  let lastPrivacySignature = "";

  const computePrivacySignature = () => {
    const { user, profile } = readLocalAuthSnapshot();
    const privacy = readTop300PrivacyPrefs();
    return JSON.stringify({
      uid: getEffectiveCloudUserId(user),
      show: privacy.showInTop300,
      hideAv: privacy.hideAvatarInTop300,
      shortName: privacy.shortNameMode,
      nick: privacy.customNickname,
      name: profile?.name ?? "",
      lang: readActiveLearningLang(),
    });
  };
  lastPrivacySignature = computePrivacySignature();

  const evaluateAndTick = () => {
    const now = Date.now();
    const elapsedMs = now - lastTickAt;
    lastTickAt = now;

    // Sleep / tab-freeze guard: never credit clock jumps > 3.5 seconds
    const validOneSecTick = elapsedMs >= 400 && elapsedMs <= 3500;

    const { user } = readLocalAuthSnapshot();
    const isRegisteredUser = Boolean(user);
    const pathname = window.location.pathname;
    const context = classifyStudyContext(pathname);
    const visible = document.visibilityState === "visible";

    let pauseReason: StudyPauseReason = null;
    let activeNow = false;

    if (!visible) {
      pauseReason = "hidden";
    } else {
      const speechPlaying = getSpeechPlaybackState().isPlaying;
      const mediaPlaying = hasActivePlayingMediaElement();
      const sinceTouch = now - Math.max(lastHumanInteractionAt, lastLearningPulseAt);
      const engagedByTouch = sinceTouch <= context.idleWindowMs;
      const engagedByMedia =
        (speechPlaying || mediaPlaying) && now - lastHumanInteractionAt <= PASSIVE_MEDIA_IDLE_CAP_MS;

      if (engagedByTouch || engagedByMedia) {
        activeNow = true;
      } else {
        pauseReason = "idle";
      }
    }

    if (activeNow && validOneSecTick) {
      incrementActorTodayStats(user, 1, context.category);
      const stats = getActorTodayStats(user);
      if (stats.pendingSyncSeconds >= SERVER_HEARTBEAT_THRESHOLD_SEC) {
        void flushRealStudyTime(SERVER_HEARTBEAT_THRESHOLD_SEC).catch(() => {});
      }
    }

    const effectiveUid = getEffectiveCloudUserId(user);
    const fbVerified = Boolean(
      user && auth.currentUser && auth.currentUser.uid === user.id && auth.currentUser.emailVerified,
    );
    const quickSynced = VALID_QUICK_ID_PATTERN.test(effectiveUid);
    const actorStats = getActorTodayStats(user);
    const todayKeyNow = getTodayDateKey();
    const actorKeyNow = `${todayKeyNow}:${effectiveUid}`;

    // Reconcile study time to Firestore strictly once every 10 minutes when >= 60s behind
    const behindSeconds =
      lastCloudSyncedActorKey === actorKeyNow
        ? actorStats.totalSeconds - lastCloudSyncedSeconds
        : actorStats.totalSeconds;
    if (
      visible &&
      (fbVerified || quickSynced) &&
      behindSeconds >= FIRESTORE_STUDY_MIN_DELTA_SEC &&
      now - lastCatchUpCheckAt >= FIRESTORE_STUDY_SYNC_INTERVAL_MS
    ) {
      lastCatchUpCheckAt = now;
      lastFirestoreStudyWriteAt = now;
      void reconcileFirestoreCatchUp().catch(() => {});
    }

    const prevTracking = trackerLiveState.isTrackingNow;
    const prevReason = trackerLiveState.pauseReason;
    const prevCategory = trackerLiveState.activeCategory;

    trackerLiveState = {
      isTrackingNow: activeNow,
      pauseReason,
      activeCategory: context.category,
      todayActiveSeconds: actorStats.totalSeconds,
      breakdown: actorStats.breakdown,
      activeLang: readActiveLearningLang(),
      isRegisteredUser,
      isCloudVerified: fbVerified,
      isCloudSynced: fbVerified || quickSynced,
      lastSyncedAt: lastSyncedAtGlobal,
      dateKey: todayKeyNow,
    };

    if (
      activeNow ||
      prevTracking !== activeNow ||
      prevReason !== pauseReason ||
      prevCategory !== context.category
    ) {
      emitTrackerUpdate();
    }
  };

  void hydrateRegisteredUserStudyToday(true).catch(() => {});

  const interval = setInterval(evaluateAndTick, 1000);

  const onVisibility = () => {
    if (document.visibilityState === "visible") {
      lastTickAt = Date.now();
      markHumanActivity();
    } else {
      // Flush to Express server (0 Firestore writes) when leaving tab
      void flushRealStudyTime(10).catch(() => {});
    }
    evaluateAndTick();
  };

  const onPageHide = () => {
    void flushRealStudyTime(10).catch(() => {});
  };

  const onAuthChanged = () => {
    hydratedKey = "";
    lastPrivacySignature = computePrivacySignature();
    void hydrateRegisteredUserStudyToday(true).catch(() => {});
    evaluateAndTick();
  };

  const onOnlineOrPrefs = () => {
    const nextSig = computePrivacySignature();
    if (nextSig !== lastPrivacySignature) {
      lastPrivacySignature = nextSig;
      void syncPrivacyAndProfileNow().catch(() => {});
    }
    void flushRealStudyTime(10).catch(() => {});
  };

  window.addEventListener("pointerdown", markHumanActivity, { passive: true, capture: true });
  window.addEventListener("keydown", markHumanActivity, { passive: true, capture: true });
  window.addEventListener("touchstart", markHumanActivity, { passive: true, capture: true });
  window.addEventListener("click", markHumanActivity, { passive: true, capture: true });
  window.addEventListener("input", markHumanActivity, { passive: true, capture: true });
  window.addEventListener("scroll", onScroll, { passive: true, capture: true });
  window.addEventListener("nearfa-learning-pulse", onLearningPulse);
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("pagehide", onPageHide);
  window.addEventListener("online", onOnlineOrPrefs);
  window.addEventListener(PREFS_CHANGE_EVENT, onOnlineOrPrefs);
  window.addEventListener(AUTH_CHANGE_EVENT, onAuthChanged);

  return () => {
    clearInterval(interval);
    void flushRealStudyTime(10).catch(() => {});
    window.removeEventListener("pointerdown", markHumanActivity, { capture: true });
    window.removeEventListener("keydown", markHumanActivity, { capture: true });
    window.removeEventListener("touchstart", markHumanActivity, { capture: true });
    window.removeEventListener("click", markHumanActivity, { capture: true });
    window.removeEventListener("input", markHumanActivity, { capture: true });
    window.removeEventListener("scroll", onScroll, { capture: true });
    window.removeEventListener("nearfa-learning-pulse", onLearningPulse);
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("pagehide", onPageHide);
    window.removeEventListener("online", onOnlineOrPrefs);
    window.removeEventListener(PREFS_CHANGE_EVENT, onOnlineOrPrefs);
    window.removeEventListener(AUTH_CHANGE_EVENT, onAuthChanged);
  };
}

export function getRankClassification(rank: number): {
  label: string;
  tierKey: LeaderboardEntry["tierKey"];
} {
  if (rank <= 3) return { label: "نخبة القمة", tierKey: "top3" };
  if (rank <= 10) return { label: "متقدّم جداً", tierKey: "top10" };
  if (rank <= 50) return { label: "متميّز", tierKey: "top50" };
  if (rank <= 150) return { label: "مجتهد", tierKey: "top150" };
  return { label: "نشيط", tierKey: "top300" };
}

export function formatLeaderboardHours(totalSeconds: number): string {
  const safeSec = Math.max(0, Math.floor(totalSeconds));
  if (safeSec === 0) return "0 ثانية";
  if (safeSec < 60) {
    return `${safeSec.toLocaleString("en-US")} ثانية`;
  }

  const totalMinutes = Math.floor(safeSec / 60);
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  const remSec = safeSec % 60;

  if (hours === 0) {
    return totalMinutes < 5 && remSec > 0 ? `${mins}د · ${remSec}ث` : `${mins} دقيقة`;
  }
  const hourWord = hours === 1 ? "ساعة" : hours === 2 ? "ساعتان" : hours <= 10 ? "ساعات" : "ساعة";
  if (mins === 0) {
    return `${hours.toLocaleString("en-US")} ${hourWord}`;
  }
  return `${hours.toLocaleString("en-US")} ${hourWord} · ${mins}د`;
}

interface RawMergedEntry {
  userId: string;
  dateKey: string;
  displayName: string;
  avatarUrl?: string;
  learningLang: string;
  activeSeconds: number;
  breakdown?: StudyBreakdown;
  updatedAtMs: number;
}

async function buildRankedLeaderboard(
  dateKey: string,
  serverEntries: RawMergedEntry[],
  firestoreEntries: RawMergedEntry[],
  includeLocalToday = true,
): Promise<{
  dateKey: string;
  entries: LeaderboardEntry[];
  myEntry: LeaderboardEntry | null;
}> {
  const { user, profile } = readLocalAuthSnapshot();
  const privacy = readTop300PrivacyPrefs();

  const mergedMap = new Map<string, RawMergedEntry>();

  const upsert = (item: RawMergedEntry) => {
    if (!item.userId || item.userId === "guest" || !(item.activeSeconds > 0)) return;
    const prev = mergedMap.get(item.userId);
    if (!prev) {
      mergedMap.set(item.userId, item);
      return;
    }
    const useIncomingMeta = item.updatedAtMs >= prev.updatedAtMs;
    mergedMap.set(item.userId, {
      userId: item.userId,
      dateKey,
      displayName: useIncomingMeta ? item.displayName : prev.displayName,
      avatarUrl: useIncomingMeta ? item.avatarUrl : prev.avatarUrl,
      learningLang: useIncomingMeta ? item.learningLang : prev.learningLang,
      activeSeconds: Math.max(prev.activeSeconds, item.activeSeconds),
      breakdown: mergeMaxBreakdown(prev.breakdown, item.breakdown),
      updatedAtMs: Math.max(prev.updatedAtMs, item.updatedAtMs),
    });
  };

  for (const item of serverEntries) upsert(item);
  for (const item of firestoreEntries) upsert(item);

  // Reflect current learner's exact latest local verified seconds & privacy settings immediately (today only)
  const effectiveUid = getEffectiveCloudUserId(user);
  if (includeLocalToday) {
    if (privacy.showInTop300 && VALID_UID_PATTERN.test(effectiveUid)) {
      const localStats = getActorTodayStats(user);
      const existing = mergedMap.get(effectiveUid);
      const bestSeconds = Math.max(localStats.totalSeconds, existing?.activeSeconds ?? 0);
      const mergedBd = mergeMaxBreakdown(localStats.breakdown, existing?.breakdown);
      if (bestSeconds > 0) {
        setActorMinimumTotalSeconds(user, bestSeconds, mergedBd);
        const avatar = await prepareLeaderboardAvatar(profile?.avatarSrc, privacy.hideAvatarInTop300);
        mergedMap.set(effectiveUid, {
          userId: effectiveUid,
          dateKey,
          displayName: resolvePublicDisplayName(profile?.name, privacy, effectiveUid),
          avatarUrl: avatar,
          learningLang: readActiveLearningLang(),
          activeSeconds: bestSeconds,
          breakdown: mergedBd,
          updatedAtMs: Date.now(),
        });
      }
    } else if (!privacy.showInTop300 && VALID_UID_PATTERN.test(effectiveUid)) {
      mergedMap.delete(effectiveUid);
    }
  }

  const ranked: LeaderboardEntry[] = Array.from(mergedMap.values())
    .filter((entry) => entry.activeSeconds > 0 && entry.userId !== "guest")
    .sort((a, b) => b.activeSeconds - a.activeSeconds || a.displayName.localeCompare(b.displayName))
    .slice(0, 300)
    .map((entry, idx) => {
      const rank = idx + 1;
      const tier = getRankClassification(rank);
      return {
        userId: entry.userId,
        dateKey: entry.dateKey,
        displayName: entry.displayName,
        avatarUrl: entry.avatarUrl,
        learningLang: entry.learningLang,
        activeSeconds: entry.activeSeconds,
        breakdown: entry.breakdown,
        rank,
        tierLabel: tier.label,
        tierKey: tier.tierKey,
      };
    });

  const myEntry = VALID_UID_PATTERN.test(effectiveUid)
    ? (ranked.find((e) => e.userId === effectiveUid) ?? null)
    : null;

  return {
    dateKey,
    entries: ranked,
    myEntry,
  };
}

async function fetchServerLeaderboardEntries(dateKey: string): Promise<RawMergedEntry[]> {
  try {
    const res = await fetch(`/api/leaderboard/today?date=${encodeURIComponent(dateKey)}`, {
      cache: "no-store",
    });
    if (!res.ok) return [];
    const payload = (await res.json()) as {
      entries?: Array<{
        userId: string;
        dateKey: string;
        displayName: string;
        avatarUrl?: string;
        learningLang: string;
        activeSeconds: number;
        breakdown?: Partial<StudyBreakdown>;
        updatedAtMs?: number;
      }>;
    };
    return (payload.entries ?? [])
      .filter((item) => item?.userId && item.userId !== "guest" && item.activeSeconds > 0)
      .map((item) => ({
        userId: item.userId,
        dateKey,
        displayName: item.displayName,
        avatarUrl: item.avatarUrl,
        learningLang: item.learningLang || "en",
        activeSeconds: Math.min(86400, Math.floor(item.activeSeconds)),
        breakdown: normalizeBreakdown(item.breakdown),
        updatedAtMs: Number.isFinite(item.updatedAtMs) ? Number(item.updatedAtMs) : 0,
      }));
  } catch {
    return [];
  }
}

export function getPreviousDateKey(dateKey = getTodayDateKey()): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  if (!y || !m || !d) {
    const prev = new Date(Date.now() - 86_400_000);
    return prev.toISOString().slice(0, 10);
  }
  const dt = new Date(Date.UTC(y, m - 1, d) - 86_400_000);
  return dt.toISOString().slice(0, 10);
}

type Top300FetchResult = {
  dateKey: string;
  entries: LeaderboardEntry[];
  myEntry: LeaderboardEntry | null;
};

const top300ResultCache = new Map<string, { at: number; data: Top300FetchResult }>();
const top300FirestoreCache = new Map<string, { at: number; entries: RawMergedEntry[] }>();
const top300InFlight = new Map<string, Promise<Top300FetchResult>>();
let top300QuotaBlockedUntil = 0;

function isTop300QuotaError(error: unknown): boolean {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code?: unknown }).code)
      : "";
  const msg = error instanceof Error ? error.message : String(error ?? "");
  return (
    code === "resource-exhausted" ||
    msg.includes("Quota limit exceeded") ||
    msg.includes("Quota exceeded") ||
    msg.includes("resource-exhausted")
  );
}

async function fetchFirestoreLeaderboardCached(dateKey: string): Promise<RawMergedEntry[]> {
  const cached = top300FirestoreCache.get(dateKey);
  if (cached && Date.now() - cached.at < FIRESTORE_TOP300_CACHE_TTL_MS) {
    return cached.entries;
  }
  if (Date.now() < top300QuotaBlockedUntil) {
    return cached?.entries ?? [];
  }

  const fetchCollectionEntries = async (
    collectionRoot: "leaderboard_days" | "leaderboard_quick",
  ): Promise<RawMergedEntry[]> => {
    const pathForQuery = `${collectionRoot}/${dateKey}/entries`;
    try {
      const q = query(
        collection(db, collectionRoot, dateKey, "entries"),
        where("isPublic", "==", true),
        where("activeSeconds", ">", 0),
        orderBy("activeSeconds", "desc"),
        limit(100),
      );
      const snap = await getDocs(q);
      const out: RawMergedEntry[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        const uid = typeof d.userId === "string" ? d.userId : docSnap.id;
        const sec = Math.min(86400, Math.floor(Number(d.activeSeconds) || 0));
        if (!uid || uid === "guest" || sec <= 0) return;
        const updatedMs =
          typeof d.updatedAt?.toMillis === "function" ? Number(d.updatedAt.toMillis()) : 0;
        out.push({
          userId: uid,
          dateKey,
          displayName: typeof d.displayName === "string" ? d.displayName : "متعلّم nearfa",
          avatarUrl: typeof d.avatarUrl === "string" && d.avatarUrl ? d.avatarUrl : undefined,
          learningLang: typeof d.learningLang === "string" ? d.learningLang : "en",
          activeSeconds: sec,
          updatedAtMs: updatedMs,
        });
      });
      return out;
    } catch (err) {
      if (isTop300QuotaError(err)) {
        top300QuotaBlockedUntil = Date.now() + 30 * 60 * 1000;
        return [];
      }
      if (isFirestorePermissionError(err)) {
        try {
          handleFirestoreError(err, OperationType.LIST, pathForQuery);
        } catch {
          // structured error logged
        }
      }
      return [];
    }
  };

  const [googleFsEntries, quickFsEntries] = await Promise.all([
    fetchCollectionEntries("leaderboard_days"),
    fetchCollectionEntries("leaderboard_quick"),
  ]);
  const combined = [...googleFsEntries, ...quickFsEntries];
  top300FirestoreCache.set(dateKey, { at: Date.now(), entries: combined });
  return combined;
}

export async function fetchTop300ForDate(dateKey: string): Promise<Top300FetchResult> {
  const isToday = dateKey === getTodayDateKey();
  const cacheTtlMs = isToday ? 20_000 : 10 * 60 * 1000;
  const cached = top300ResultCache.get(dateKey);
  if (cached && Date.now() - cached.at < cacheTtlMs) {
    return cached.data;
  }

  const existing = top300InFlight.get(dateKey);
  if (existing) return existing;

  const task = (async (): Promise<Top300FetchResult> => {
    if (isToday) {
      await hydrateRegisteredUserStudyToday(false).catch(() => {});
      await flushRealStudyTime(10).catch(() => {});
    }

    const [serverEntries, fsEntries] = await Promise.all([
      fetchServerLeaderboardEntries(dateKey),
      fetchFirestoreLeaderboardCached(dateKey),
    ]);
    const result = await buildRankedLeaderboard(
      dateKey,
      serverEntries,
      fsEntries,
      isToday,
    );
    top300ResultCache.set(dateKey, { at: Date.now(), data: result });
    return result;
  })().finally(() => {
    top300InFlight.delete(dateKey);
  });

  top300InFlight.set(dateKey, task);
  return task;
}

export async function fetchTodayTop300(): Promise<{
  dateKey: string;
  entries: LeaderboardEntry[];
  myEntry: LeaderboardEntry | null;
}> {
  return fetchTop300ForDate(getTodayDateKey());
}

export type LeaderboardPeriod = "daily" | "weekly" | "monthly";

export async function fetchTop300ForPeriod(
  period: LeaderboardPeriod,
): Promise<Top300FetchResult> {
  if (period === "daily") {
    return fetchTodayTop300();
  }
  const days = period === "monthly" ? 30 : 7;
  const dateKey = getTodayDateKey();
  try {
    const res = await fetch(
      `/api/leaderboard/range?days=${days}&date=${encodeURIComponent(dateKey)}`,
      { cache: "no-store" },
    );
    if (!res.ok) {
      return { dateKey, entries: [], myEntry: null };
    }
    const payload = (await res.json()) as {
      entries?: Array<{
        userId: string;
        dateKey: string;
        displayName: string;
        avatarUrl?: string;
        learningLang: string;
        activeSeconds: number;
        breakdown?: Partial<StudyBreakdown>;
        updatedAtMs?: number;
      }>;
    };
    const raw: RawMergedEntry[] = (payload.entries ?? [])
      .filter((item) => item?.userId && item.userId !== "guest" && item.activeSeconds > 0)
      .map((item) => ({
        userId: item.userId,
        dateKey,
        displayName: item.displayName,
        avatarUrl: item.avatarUrl,
        learningLang: item.learningLang || "en",
        activeSeconds: Math.max(0, Math.floor(item.activeSeconds)),
        breakdown: normalizeBreakdown(item.breakdown),
        updatedAtMs: Number.isFinite(item.updatedAtMs) ? Number(item.updatedAtMs) : 0,
      }));
    const { user, profile } = readLocalAuthSnapshot();
    const privacy = readTop300PrivacyPrefs();
    const effectiveUid = getEffectiveCloudUserId(user);
    const mergedMap = new Map<string, RawMergedEntry>();
    for (const item of raw) mergedMap.set(item.userId, item);
    if (privacy.showInTop300 && VALID_UID_PATTERN.test(effectiveUid)) {
      const localStats = getActorTodayStats(user);
      const existing = mergedMap.get(effectiveUid);
      if (localStats.totalSeconds > 0 && !existing) {
        const avatar = await prepareLeaderboardAvatar(profile?.avatarSrc, privacy.hideAvatarInTop300);
        mergedMap.set(effectiveUid, {
          userId: effectiveUid,
          dateKey,
          displayName: resolvePublicDisplayName(profile?.name, privacy, effectiveUid),
          avatarUrl: avatar,
          learningLang: readActiveLearningLang(),
          activeSeconds: localStats.totalSeconds,
          breakdown: localStats.breakdown,
          updatedAtMs: Date.now(),
        });
      }
    }
    const ranked: LeaderboardEntry[] = Array.from(mergedMap.values())
      .filter((entry) => entry.activeSeconds > 0 && entry.userId !== "guest")
      .sort((a, b) => b.activeSeconds - a.activeSeconds || a.displayName.localeCompare(b.displayName))
      .slice(0, 300)
      .map((entry, idx) => {
        const rank = idx + 1;
        const tier = getRankClassification(rank);
        return {
          userId: entry.userId,
          dateKey: entry.dateKey,
          displayName: entry.displayName,
          avatarUrl: entry.avatarUrl,
          learningLang: entry.learningLang,
          activeSeconds: entry.activeSeconds,
          breakdown: entry.breakdown,
          rank,
          tierLabel: tier.label,
          tierKey: tier.tierKey,
        };
      });
    const myEntry = VALID_UID_PATTERN.test(effectiveUid)
      ? (ranked.find((e) => e.userId === effectiveUid) ?? null)
      : null;
    return { dateKey, entries: ranked, myEntry };
  } catch {
    return { dateKey, entries: [], myEntry: null };
  }
}

export function subscribeTodayTop300(
  onUpdate: (data: {
    dateKey: string;
    entries: LeaderboardEntry[];
    myEntry: LeaderboardEntry | null;
  }) => void,
): () => void {
  if (typeof window === "undefined") return () => {};

  const dateKey = getTodayDateKey();
  let disposed = false;
  let latestServerEntries: RawMergedEntry[] = [];
  let latestFsEntries: RawMergedEntry[] = [];
  let emitCounter = 0;

  const emitMerged = async () => {
    const seq = ++emitCounter;
    const ranked = await buildRankedLeaderboard(
      dateKey,
      latestServerEntries,
      latestFsEntries,
    );
    if (!disposed && seq === emitCounter) {
      onUpdate(ranked);
    }
  };

  const refreshServer = async () => {
    latestServerEntries = await fetchServerLeaderboardEntries(dateKey);
    await emitMerged();
  };

  // Single 10-minute-cached Firestore read (zero continuous onSnapshot listeners)
  void fetchFirestoreLeaderboardCached(dateKey).then((entries) => {
    if (!disposed) {
      latestFsEntries = entries;
      void emitMerged();
    }
  });

  void hydrateRegisteredUserStudyToday(false)
    .then(() => flushRealStudyTime(10))
    .finally(() => {
      if (!disposed) void refreshServer();
    });

  const serverPoll = setInterval(() => {
    if (document.visibilityState === "visible") {
      void refreshServer();
    }
  }, 20_000);

  const onSyncOrLocalTick = () => {
    void emitMerged();
  };

  window.addEventListener(SYNC_EVENT, onSyncOrLocalTick);
  window.addEventListener(AUTH_CHANGE_EVENT, onSyncOrLocalTick);
  window.addEventListener(TRACKER_EVENT, onSyncOrLocalTick);

  return () => {
    disposed = true;
    clearInterval(serverPoll);
    window.removeEventListener(SYNC_EVENT, onSyncOrLocalTick);
    window.removeEventListener(AUTH_CHANGE_EVENT, onSyncOrLocalTick);
    window.removeEventListener(TRACKER_EVENT, onSyncOrLocalTick);
  };
}
