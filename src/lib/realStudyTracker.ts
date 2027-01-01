import { useEffect, useState } from "react";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
} from "firebase/firestore";
import { isAudioEnginePlaying } from "../utils/audioEngine";
import { getTodayDateKey } from "./analytics";
import { AUTH_CHANGE_EVENT, getOrCreateQuickUid, type AuthUser, type UserProfile } from "./auth";
import {
  auth,
  db,
  hasFirebaseCloudAccess,
  isFirestoreBlocked,
  recordFirestoreError,
} from "./firebase";
import { getSpeechPlaybackState } from "./prefs";
import { getVerifiedCallerAuthHeaders } from "./callerAuth";

const TOP300_DEV_EMAILS = new Set(["ak44801991@gmail.com", "ab4141ai@gmail.com"]);
const LB_FS_WRITE_META_KEY = "nearfa-fs-lb-write-meta-v1";
const LB_FS_WRITE_INTERVAL_MS = 3 * 60 * 60 * 1000;
const LB_FS_READ_TODAY_TTL_MS = 2 * 60 * 60 * 1000;
const LB_FS_READ_PAST_TTL_MS = 24 * 60 * 60 * 1000;
const LB_FS_FALLBACK_STALE_OK_MS = 6 * 60 * 60 * 1000;
const LB_FS_CACHE_PREFIX = "nearfa-top300-fs-raw-v1:";
const LB_PERIOD_CACHE_PREFIX = "nearfa-top300-period-v1:";

function isVerifiedDevNow(): boolean {
  const fb = auth?.currentUser;
  if (!fb || !fb.emailVerified || !fb.email) return false;
  return TOP300_DEV_EMAILS.has(fb.email.trim().toLowerCase());
}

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
  if (fb && fb.uid && hasFirebaseCloudAccess(fb)) {
    const providerIds = new Set((fb.providerData ?? []).map((p) => p?.providerId).filter(Boolean));
    const provider = providerIds.has("phone")
      ? "phone"
      : providerIds.has("password")
        ? "email"
        : "google";
    return {
      user: {
        id: fb.uid,
        email: fb.email || fb.phoneNumber || "",
        provider,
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
  if (isAudioEnginePlaying()) {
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
    user && auth.currentUser && auth.currentUser.uid === user.id && hasFirebaseCloudAccess(auth.currentUser),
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

export interface RealStudyMinuteSummary {
  todayMinutes: number;
  activeLang: string;
  isRegisteredUser: boolean;
  isCloudVerified: boolean;
  isCloudSynced: boolean;
  dateKey: string;
}

export function getRealStudyMinuteSummary(): RealStudyMinuteSummary {
  const full = getRealStudyTrackerState();
  return {
    todayMinutes: Math.floor(Math.max(0, full.todayActiveSeconds) / 60),
    activeLang: full.activeLang,
    isRegisteredUser: full.isRegisteredUser,
    isCloudVerified: full.isCloudVerified,
    isCloudSynced: full.isCloudSynced,
    dateKey: full.dateKey,
  };
}

export function useRealStudyMinuteSummary(): RealStudyMinuteSummary {
  const [summary, setSummary] = useState<RealStudyMinuteSummary>(() => getRealStudyMinuteSummary());

  useEffect(() => {
    const sync = () => {
      const next = getRealStudyMinuteSummary();
      setSummary((prev) =>
        prev.todayMinutes === next.todayMinutes &&
        prev.activeLang === next.activeLang &&
        prev.isRegisteredUser === next.isRegisteredUser &&
        prev.isCloudVerified === next.isCloudVerified &&
        prev.isCloudSynced === next.isCloudSynced &&
        prev.dateKey === next.dateKey
          ? prev
          : next,
      );
    };
    sync();
    window.addEventListener(TRACKER_EVENT, sync);
    window.addEventListener(AUTH_CHANGE_EVENT, sync);
    window.addEventListener(PREFS_CHANGE_EVENT, sync);
    return () => {
      window.removeEventListener(TRACKER_EVENT, sync);
      window.removeEventListener(AUTH_CHANGE_EVENT, sync);
      window.removeEventListener(PREFS_CHANGE_EVENT, sync);
    };
  }, []);

  return summary;
}

let inFlightHydration: Promise<void> | null = null;
let hydratedKey = "";

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 4000,
): Promise<Response> {
  const controller = new AbortController();
  const timer = typeof window !== "undefined" ? window.setTimeout(() => controller.abort(), timeoutMs) : 0;
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
    });
  } finally {
    if (timer) window.clearTimeout(timer);
  }
}

export async function hasServerStudyActivityForDate(
  dateKey: string,
  minSeconds = 60,
): Promise<boolean | null> {
  if (typeof window === "undefined") return null;
  const { user } = readLocalAuthSnapshot();
  const effectiveUid = getEffectiveCloudUserId(user);
  if (!VALID_UID_PATTERN.test(effectiveUid)) return false;

  try {
    const rawMeta = localStorage.getItem(LB_FS_WRITE_META_KEY);
    if (rawMeta) {
      const p = JSON.parse(rawMeta) as { key?: string; seconds?: number };
      if (p?.key?.startsWith(`${dateKey}:`) && Number(p.seconds || 0) >= minSeconds) {
        return true;
      }
    }
  } catch {
    // ignore storage errors
  }

  try {
    const authHeaders = await getVerifiedCallerAuthHeaders(user, effectiveUid);
    if (!authHeaders.Authorization) return null;
    const res = await fetchWithTimeout(
      `/api/leaderboard/me?userId=${encodeURIComponent(effectiveUid)}&date=${encodeURIComponent(dateKey)}`,
      { headers: authHeaders, cache: "no-store" },
      3000,
    );
    const ct = res.headers.get("content-type") || "";
    if (!res.ok || !ct.includes("application/json")) return null;
    const json = (await res.json()) as {
      entry?: { activeSeconds?: number } | null;
    };
    const sec = Math.floor(Number(json.entry?.activeSeconds) || 0);
    return sec >= minSeconds;
  } catch {
    return null;
  }
}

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
    let serverHydratedSec = -1;
    try {
      const authHeaders = await getVerifiedCallerAuthHeaders(user, effectiveUid);
      if (authHeaders.Authorization) {
        const res = await fetchWithTimeout(
          `/api/leaderboard/me?userId=${encodeURIComponent(effectiveUid)}&date=${encodeURIComponent(dateKey)}`,
          { headers: authHeaders, cache: "no-store" },
          3500,
        );
        const ct = res.headers.get("content-type") || "";
        if (res.ok && ct.includes("application/json")) {
          const json = (await res.json()) as {
            entry?: {
              activeSeconds?: number;
              breakdown?: Partial<StudyBreakdown>;
            } | null;
          };
          serverHydratedSec = Math.max(0, Math.floor(Number(json.entry?.activeSeconds) || 0));
          if (json.entry && typeof json.entry.activeSeconds === "number") {
            setActorMinimumTotalSeconds(user, json.entry.activeSeconds, json.entry.breakdown);
          }
        }
      }
    } catch {
      // ignore offline server hydration
    }

    // Only query Firestore if Express didn't already confirm today's seconds and this session hasn't checked yet
    const fsHydrateSessionKey = `nearfa-lb-fs-hydrated:${key}`;
    let alreadyCheckedFsInSession = false;
    try {
      alreadyCheckedFsInSession = sessionStorage.getItem(fsHydrateSessionKey) === "1";
    } catch {
      // ignore storage errors
    }

    const fb = auth?.currentUser;
    if (
      fb &&
      db &&
      hasFirebaseCloudAccess(fb) &&
      fb.uid === effectiveUid &&
      (force || (serverHydratedSec <= 0 && !alreadyCheckedFsInSession))
    ) {
      try {
        const snap = await Promise.race([
          getDoc(doc(db, "leaderboard_days", dateKey, "entries", fb.uid)),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 3500)),
        ]);
        try {
          sessionStorage.setItem(fsHydrateSessionKey, "1");
        } catch {
          // ignore
        }
        if (snap && snap.exists()) {
          const remoteSec = Math.floor(Number(snap.data()?.activeSeconds) || 0);
          if (remoteSec > 0) {
            setActorMinimumTotalSeconds(user, remoteSec);
          }
        }
      } catch {
        // ignore transient Firestore read error
      }
    }

    hydratedKey = key;

    const afterStats = getActorTodayStats(user);
    if (afterStats.pendingSyncSeconds >= 10) {
      await flushRealStudyTime(10).catch(() => {});
    }
  })().finally(() => {
    inFlightHydration = null;
  });

  return inFlightHydration;
}

let inFlightStudySync: Promise<void> | null = null;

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

  if (!serverOk) {
    restoreActorPendingSync(user, delta, deltaBreakdown);
    return false;
  }

  lastSyncedAtGlobal = Date.now();
  emitTrackerUpdate();
  emitSyncCompleted();
  return true;
}

let lastFsLbSyncState: { key: string; seconds: number; at: number; metaHash: string } | null = null;
const knownFsLbCreatedKeys = new Set<string>();
let inFlightFsLbSync: Promise<boolean> | null = null;

function readPersistedLbWriteMeta(
  entryKey: string,
): { key: string; seconds: number; at: number; metaHash: string } | null {
  if (lastFsLbSyncState && lastFsLbSyncState.key === entryKey) return lastFsLbSyncState;
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(LB_FS_WRITE_META_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as Partial<{ key: string; seconds: number; at: number; metaHash: string }>;
    if (p.key === entryKey && typeof p.at === "number" && typeof p.seconds === "number") {
      const entry = {
        key: p.key,
        seconds: p.seconds,
        at: p.at,
        metaHash: typeof p.metaHash === "string" ? p.metaHash : "",
      };
      lastFsLbSyncState = entry;
      knownFsLbCreatedKeys.add(entryKey);
      return entry;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function writePersistedLbWriteMeta(state: {
  key: string;
  seconds: number;
  at: number;
  metaHash: string;
}): void {
  lastFsLbSyncState = state;
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LB_FS_WRITE_META_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

function toValidSafeLang(raw: string): string {
  const clean = (raw || "").trim().toLowerCase();
  return VALID_LANG_PATTERN.test(clean) ? clean : "en";
}

function toRuleSafeDisplayName(rawName: string | undefined, privacy: Top300PrivacyPrefs, uid: string): string {
  const candidate = resolvePublicDisplayName(rawName, privacy, uid);
  const stripped = candidate.replace(/@.*/g, "").trim().slice(0, MAX_DISPLAY_NAME_LEN);
  return stripped.length >= 1 ? stripped : "متعلّم nearfa";
}

export async function syncUserLeaderboardToFirestore(opts?: {
  force?: boolean;
  overridePrivacy?: Top300PrivacyPrefs;
}): Promise<boolean> {
  if (inFlightFsLbSync && !opts?.force) return inFlightFsLbSync;

  const task = (async (): Promise<boolean> => {
    const fb = auth?.currentUser;
    if (
      !fb ||
      !db ||
      !hasFirebaseCloudAccess(fb) ||
      !VALID_UID_PATTERN.test(fb.uid) ||
      isFirestoreBlocked("leaderboard_days")
    ) {
      return false;
    }

    const { user, profile } = readLocalAuthSnapshot();
    const dateKey = getTodayDateKey();
    const entryKey = `${dateKey}:${fb.uid}`;
    const privacy = opts?.overridePrivacy ?? readTop300PrivacyPrefs();
    const entryRef = doc(db, "leaderboard_days", dateKey, "entries", fb.uid);

    if (!privacy.showInTop300) {
      try {
        await deleteDoc(entryRef);
        knownFsLbCreatedKeys.delete(entryKey);
        lastFsLbSyncState = null;
        return true;
      } catch (err) {
        recordFirestoreError(err, "leaderboard_days");
        return false;
      }
    }

    const stats = getActorTodayStats(user);
    const localSec = Math.min(86400, Math.floor(stats.totalSeconds));
    if (localSec < 1) return false;

    const displayName = toRuleSafeDisplayName(profile?.name, privacy, fb.uid);
    const learningLang = toValidSafeLang(readActiveLearningLang());
    const avatarUrl = await prepareLeaderboardAvatar(profile?.avatarSrc, privacy.hideAvatarInTop300);
    // Keep Firestore leaderboard_days docs compact (~250 bytes vs 16 KB) by omitting heavy data: URLs;
    // Express leaderboard endpoints already serve full avatars with 0 Firestore KB cost.
    const safeAvatar =
      typeof avatarUrl === "string" &&
      avatarUrl.length > 0 &&
      avatarUrl.length <= 2000 &&
      (!avatarUrl.startsWith("data:") || avatarUrl.length <= 512)
        ? avatarUrl
        : undefined;
    const metaHash = `${displayName}|${learningLang}|${safeAvatar?.length ?? 0}`;

    const prevMeta = readPersistedLbWriteMeta(entryKey);
    if (
      !opts?.force &&
      prevMeta &&
      prevMeta.metaHash === metaHash &&
      (Date.now() - prevMeta.at < LB_FS_WRITE_INTERVAL_MS || localSec <= prevMeta.seconds)
    ) {
      return true;
    }

    const buildWritePayload = (includeCreatedAt: boolean, finalSec: number) => {
      const payload: Record<string, unknown> = {
        userId: fb.uid,
        dateKey,
        displayName,
        ...(safeAvatar ? { avatarUrl: safeAvatar } : {}),
        learningLang,
        activeSeconds: Math.min(86400, Math.max(1, Math.floor(finalSec))),
        isPublic: true,
        updatedAt: serverTimestamp(),
      };
      if (includeCreatedAt) {
        payload.createdAt = serverTimestamp();
      }
      return payload;
    };

    try {
      let existsOnServer = knownFsLbCreatedKeys.has(entryKey);
      let finalSeconds = localSec;

      if (!existsOnServer) {
        const probe = await Promise.race([
          getDoc(entryRef),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 3500)),
        ]);
        if (probe && probe.exists()) {
          existsOnServer = true;
          knownFsLbCreatedKeys.add(entryKey);
          const remoteSec = Math.floor(Number(probe.data()?.activeSeconds) || 0);
          if (remoteSec > finalSeconds) {
            finalSeconds = Math.min(86400, remoteSec);
            setActorMinimumTotalSeconds(user, finalSeconds);
          }
        }
      }

      try {
        await setDoc(entryRef, buildWritePayload(!existsOnServer, finalSeconds), { merge: true });
      } catch (err) {
        const errKind = recordFirestoreError(err, "leaderboard_days");
        if (errKind === "quota") {
          return false;
        }
        if (errKind === "permission") {
          const reProbe = await getDoc(entryRef).catch(() => null);
          const existsNow = Boolean(reProbe?.exists());
          if (!reProbe || existsNow === existsOnServer) {
            // Genuine permission denial — stop immediately without retrying setDoc
            return false;
          }
          const remoteSec = existsNow ? Math.floor(Number(reProbe.data()?.activeSeconds) || 0) : 0;
          finalSeconds = Math.min(86400, Math.max(localSec, remoteSec));
          if (remoteSec > localSec) {
            setActorMinimumTotalSeconds(user, finalSeconds);
          }
          try {
            await setDoc(entryRef, buildWritePayload(!existsNow, finalSeconds), { merge: true });
            existsOnServer = true;
          } catch (retryErr) {
            recordFirestoreError(retryErr, "leaderboard_days");
            return false;
          }
        } else {
          throw err;
        }
      }

      knownFsLbCreatedKeys.add(entryKey);
      writePersistedLbWriteMeta({ key: entryKey, seconds: finalSeconds, at: Date.now(), metaHash });
      lastSyncedAtGlobal = Date.now();
      return true;
    } catch (err) {
      recordFirestoreError(err, "leaderboard_days");
      return false;
    }
  })().finally(() => {
    if (inFlightFsLbSync === task) {
      inFlightFsLbSync = null;
    }
  });

  if (!opts?.force) {
    inFlightFsLbSync = task;
  }
  return task;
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
    const { user } = readLocalAuthSnapshot();
    const stats = getActorTodayStats(user);
    if (stats.totalSeconds >= Math.max(1, minThresholdSec)) {
      await syncUserLeaderboardToFirestore({ force: false }).catch(() => false);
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

  const serverPromise = (async () => {
    try {
      const authHeaders = await getVerifiedCallerAuthHeaders(user, effectiveUid);
      if (authHeaders.Authorization) {
        const res = await fetchWithTimeout(
          "/api/leaderboard/privacy",
          {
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
          },
          3500,
        );
        if (res.ok) {
          lastSyncedAtGlobal = Date.now();
        }
      }
    } catch {
      // ignore transient errors
    }
  })();

  await Promise.allSettled([
    serverPromise,
    syncUserLeaderboardToFirestore({ force: true, overridePrivacy: privacy }),
  ]);

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("lugha-sync"));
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
      user && auth.currentUser && auth.currentUser.uid === user.id && hasFirebaseCloudAccess(auth.currentUser),
    );
    const quickSynced = VALID_QUICK_ID_PATTERN.test(effectiveUid);
    const actorStats = getActorTodayStats(user);
    const todayKeyNow = getTodayDateKey();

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
    .slice(0, 100)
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
    const res = await fetchWithTimeout(
      `/api/leaderboard/today?date=${encodeURIComponent(dateKey)}`,
      { cache: "no-store" },
      3500,
    );
    const ct = res.headers.get("content-type") || "";
    if (!res.ok || !ct.includes("application/json")) return [];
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

function docUpdatedAtMs(val: unknown): number {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (val instanceof Timestamp) return val.toMillis();
  if (
    val &&
    typeof val === "object" &&
    "toMillis" in val &&
    typeof (val as { toMillis?: unknown }).toMillis === "function"
  ) {
    return (val as { toMillis: () => number }).toMillis();
  }
  return 0;
}

const rawFsDayCache = new Map<string, { at: number; entries: RawMergedEntry[] }>();

function readRawFsDayCache(dateKey: string): { at: number; entries: RawMergedEntry[] } | null {
  const mem = rawFsDayCache.get(dateKey);
  if (mem) return mem;
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(`${LB_FS_CACHE_PREFIX}${dateKey}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { at?: unknown; entries?: RawMergedEntry[] };
    if (typeof parsed?.at === "number" && Array.isArray(parsed.entries)) {
      const item = { at: parsed.at, entries: parsed.entries };
      rawFsDayCache.set(dateKey, item);
      return item;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function writeRawFsDayCache(dateKey: string, entries: RawMergedEntry[]): void {
  const item = { at: Date.now(), entries };
  rawFsDayCache.set(dateKey, item);
  if (typeof window === "undefined") return;
  try {
    // Persist compact copy sorted by activeSeconds (omit heavy data-URL avatars if needed to fit comfortably)
    const compact = entries
      .slice()
      .sort((a, b) => b.activeSeconds - a.activeSeconds)
      .slice(0, 120)
      .map((e) =>
        e.avatarUrl && e.avatarUrl.startsWith("data:")
          ? { ...e, avatarUrl: undefined }
          : e,
      );
    localStorage.setItem(
      `${LB_FS_CACHE_PREFIX}${dateKey}`,
      JSON.stringify({ at: item.at, entries: compact }),
    );
  } catch {
    // ignore quota errors
  }
}

async function fetchFirestoreLeaderboardEntries(
  dateKey: string,
  allowForceCloud = false,
  skipDirectFallback = false,
): Promise<RawMergedEntry[]> {
  const isToday = dateKey === getTodayDateKey();
  const ttlMs = isToday ? LB_FS_READ_TODAY_TTL_MS : LB_FS_READ_PAST_TTL_MS;
  const cached = readRawFsDayCache(dateKey);
  const canForce = allowForceCloud && isVerifiedDevNow();
  if (!canForce && cached && Date.now() - cached.at < ttlMs) {
    return cached.entries;
  }

  // Try shared Express server cache first (disk-backed: 60m today / 14d past days across all users)
  try {
    const serverCacheUrl = `/api/leaderboard/fs-cache?date=${encodeURIComponent(dateKey)}${
      canForce ? "&force=1" : ""
    }`;
    const res = await fetchWithTimeout(
      serverCacheUrl,
      { cache: canForce ? "no-store" : "default" },
      7000,
    );
    const ct = res.headers.get("content-type") || "";
    if (res.ok && ct.includes("application/json")) {
      const json = (await res.json()) as {
        ok?: boolean;
        entries?: Array<{
          userId?: string;
          dateKey?: string;
          displayName?: string;
          avatarUrl?: string;
          learningLang?: string;
          activeSeconds?: number;
          updatedAtMs?: number;
        }>;
      };
      if (json?.ok && Array.isArray(json.entries)) {
        const mapped: RawMergedEntry[] = [];
        for (const item of json.entries) {
          const userId = String(item?.userId ?? "").trim();
          const activeSeconds = Math.min(86400, Math.floor(Number(item?.activeSeconds) || 0));
          if (!userId || userId === "guest" || activeSeconds < 1) continue;
          mapped.push({
            userId,
            dateKey,
            displayName:
              typeof item.displayName === "string" && item.displayName.trim()
                ? item.displayName.trim().slice(0, MAX_DISPLAY_NAME_LEN)
                : "متعلّم nearfa",
            avatarUrl:
              typeof item.avatarUrl === "string" && item.avatarUrl.length > 0 && item.avatarUrl.length <= 16_000
                ? item.avatarUrl
                : undefined,
            learningLang:
              typeof item.learningLang === "string" && VALID_LANG_PATTERN.test(item.learningLang)
                ? item.learningLang
                : "en",
            activeSeconds,
            updatedAtMs: Number.isFinite(item.updatedAtMs) ? Number(item.updatedAtMs) : 0,
          });
        }
        writeRawFsDayCache(dateKey, mapped);
        return mapped;
      }
    }
  } catch {
    // fall back to direct Firestore query if server cache is unreachable
  }

  if (skipDirectFallback || !db || isFirestoreBlocked("leaderboard_read")) {
    return cached?.entries ?? [];
  }
  if (!canForce && cached && Date.now() - cached.at < LB_FS_FALLBACK_STALE_OK_MS) {
    return cached.entries;
  }
  try {
    const daysQ = query(
      collection(db, "leaderboard_days", dateKey, "entries"),
      where("isPublic", "==", true),
      limit(100),
    );
    // leaderboard_quick has allow create, update: if false; in firestore.rules, so only query legacy dates < 2026-12-30
    const includeLegacyQuick = dateKey < "2026-12-30";
    const quickQ = includeLegacyQuick
      ? query(
          collection(db, "leaderboard_quick", dateKey, "entries"),
          where("isPublic", "==", true),
          limit(60),
        )
      : null;

    const [daysRes, quickRes] = await Promise.race([
      Promise.allSettled([
        getDocs(daysQ),
        quickQ ? getDocs(quickQ) : Promise.resolve(null),
      ]),
      new Promise<
        [
          PromiseSettledResult<null>,
          PromiseSettledResult<null>,
        ]
      >((resolve) =>
        setTimeout(
          () =>
            resolve([
              { status: "fulfilled", value: null },
              { status: "fulfilled", value: null },
            ]),
          4200,
        ),
      ),
    ]);

    if (daysRes.status === "rejected") recordFirestoreError(daysRes.reason, "leaderboard_read");
    if (quickRes.status === "rejected") recordFirestoreError(quickRes.reason, "leaderboard_read");

    const out: RawMergedEntry[] = [];
    const appendSnap = (snap: Awaited<ReturnType<typeof getDocs>> | null | undefined) => {
      if (!snap) return;
      snap.forEach((docSnap) => {
        const data = docSnap.data() as Record<string, unknown>;
        const userId = String(data.userId ?? docSnap.id).trim();
        const activeSeconds = Math.min(86400, Math.floor(Number(data.activeSeconds) || 0));
        if (!userId || userId === "guest" || activeSeconds < 1) return;
        const displayName =
          typeof data.displayName === "string" && data.displayName.trim()
            ? data.displayName.trim().slice(0, MAX_DISPLAY_NAME_LEN)
            : "متعلّم nearfa";
        const avatarUrl =
          typeof data.avatarUrl === "string" && data.avatarUrl.length > 0 && data.avatarUrl.length <= 16_000
            ? data.avatarUrl
            : undefined;
        const learningLang =
          typeof data.learningLang === "string" && VALID_LANG_PATTERN.test(data.learningLang)
            ? data.learningLang
            : "en";
        out.push({
          userId,
          dateKey,
          displayName,
          avatarUrl,
          learningLang,
          activeSeconds,
          updatedAtMs: docUpdatedAtMs(data.updatedAt),
        });
      });
    };

    if (daysRes.status === "fulfilled") appendSnap(daysRes.value);
    if (quickRes.status === "fulfilled") appendSnap(quickRes.value);
    if (daysRes.status === "fulfilled" || quickRes.status === "fulfilled") {
      writeRawFsDayCache(dateKey, out);
    }
    return out.length > 0 ? out : (cached?.entries ?? []);
  } catch (err) {
    recordFirestoreError(err, "leaderboard_read");
    return cached?.entries ?? [];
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
const top300InFlight = new Map<string, Promise<Top300FetchResult>>();
const periodResultCache = new Map<string, { at: number; data: Top300FetchResult }>();

export async function fetchTop300ForDate(
  dateKey: string,
  opts?: { forceCloud?: boolean },
): Promise<Top300FetchResult> {
  const isToday = dateKey === getTodayDateKey();
  const cacheTtlMs = isToday ? LB_FS_READ_TODAY_TTL_MS : LB_FS_READ_PAST_TTL_MS;
  const allowForce = Boolean(opts?.forceCloud && isVerifiedDevNow());

  const cached = top300ResultCache.get(dateKey);
  if (!allowForce && cached && Date.now() - cached.at < cacheTtlMs) {
    return cached.data;
  }

  const existing = !allowForce ? top300InFlight.get(dateKey) : undefined;
  if (existing) return existing;

  const task = (async (): Promise<Top300FetchResult> => {
    const [serverRes, fsRes] = await Promise.allSettled([
      fetchServerLeaderboardEntries(dateKey),
      fetchFirestoreLeaderboardEntries(dateKey, allowForce),
    ]);

    const serverEntries = serverRes.status === "fulfilled" ? serverRes.value : [];
    const firestoreEntries = fsRes.status === "fulfilled" ? fsRes.value : [];

    const result = await buildRankedLeaderboard(
      dateKey,
      serverEntries,
      firestoreEntries,
      isToday,
    );
    top300ResultCache.set(dateKey, { at: Date.now(), data: result });
    return result;
  })().finally(() => {
    if (top300InFlight.get(dateKey) === task) {
      top300InFlight.delete(dateKey);
    }
  });

  top300InFlight.set(dateKey, task);
  return task;
}

export async function fetchTodayTop300(opts?: {
  forceCloud?: boolean;
}): Promise<{
  dateKey: string;
  entries: LeaderboardEntry[];
  myEntry: LeaderboardEntry | null;
}> {
  return fetchTop300ForDate(getTodayDateKey(), opts);
}

export type LeaderboardPeriod = "daily" | "weekly" | "monthly";

function buildRecentDateKeys(anchorDateKey: string, days: number): string[] {
  const keys: string[] = [];
  let cursor = anchorDateKey;
  for (let i = 0; i < days; i += 1) {
    keys.push(cursor);
    cursor = getPreviousDateKey(cursor);
  }
  return keys;
}

function readPersistedPeriodCache(cacheKey: string): Top300FetchResult | null {
  const mem = periodResultCache.get(cacheKey);
  if (mem && Date.now() - mem.at < LB_FS_READ_TODAY_TTL_MS) return mem.data;
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(`${LB_PERIOD_CACHE_PREFIX}${cacheKey}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { at?: unknown; data?: Top300FetchResult };
    if (
      typeof parsed?.at === "number" &&
      Date.now() - parsed.at < LB_FS_READ_TODAY_TTL_MS &&
      parsed.data
    ) {
      periodResultCache.set(cacheKey, { at: parsed.at, data: parsed.data });
      return parsed.data;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function writePersistedPeriodCache(cacheKey: string, data: Top300FetchResult): void {
  const at = Date.now();
  periodResultCache.set(cacheKey, { at, data });
  if (typeof window === "undefined") return;
  try {
    const compactEntries = data.entries.map((e) =>
      e.avatarUrl && e.avatarUrl.startsWith("data:") ? { ...e, avatarUrl: undefined } : e,
    );
    localStorage.setItem(
      `${LB_PERIOD_CACHE_PREFIX}${cacheKey}`,
      JSON.stringify({ at, data: { ...data, entries: compactEntries } }),
    );
  } catch {
    // ignore storage errors
  }
}

export async function fetchTop300ForPeriod(
  period: LeaderboardPeriod,
  opts?: { forceCloud?: boolean },
): Promise<Top300FetchResult> {
  if (period === "daily") {
    return fetchTodayTop300(opts);
  }
  const days = period === "monthly" ? 30 : 7;
  const dateKey = getTodayDateKey();
  const cacheKey = `${period}:${dateKey}`;
  const allowForce = Boolean(opts?.forceCloud && isVerifiedDevNow());

  if (!allowForce) {
    const cached = readPersistedPeriodCache(cacheKey);
    if (cached) return cached;
  }

  const recentKeys = buildRecentDateKeys(dateKey, days);

  // Fetch Express range and Firestore multi-day entries in parallel cleanly with timeouts
  const serverPromise = (async (): Promise<RawMergedEntry[]> => {
    try {
      const res = await fetchWithTimeout(
        `/api/leaderboard/range?days=${days}&date=${encodeURIComponent(dateKey)}`,
        { cache: "no-store" },
        4000,
      );
      const ct = res.headers.get("content-type") || "";
      if (!res.ok || !ct.includes("application/json")) return [];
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
          activeSeconds: Math.max(0, Math.floor(item.activeSeconds)),
          breakdown: normalizeBreakdown(item.breakdown),
          updatedAtMs: Number.isFinite(item.updatedAtMs) ? Number(item.updatedAtMs) : 0,
        }));
    } catch {
      return [];
    }
  })();

  const firestoreMultiDayPromise = (async (): Promise<RawMergedEntry[]> => {
    const byUser = new Map<string, RawMergedEntry>();
    const chunkSize = 5;
    for (let i = 0; i < recentKeys.length; i += chunkSize) {
      const slice = recentKeys.slice(i, i + chunkSize);
      const settled = await Promise.allSettled(
        slice.map((dk) =>
          // Never allow direct client Firestore fallback for multi-day past reads; rely on disk-backed server cache
          fetchFirestoreLeaderboardEntries(dk, allowForce && dk === dateKey, dk !== dateKey),
        ),
      );
      for (const s of settled) {
        if (s.status !== "fulfilled") continue;
        for (const entry of s.value) {
          const prev = byUser.get(entry.userId);
          if (!prev) {
            byUser.set(entry.userId, { ...entry, dateKey });
          } else {
            const useIncoming = entry.updatedAtMs >= prev.updatedAtMs;
            byUser.set(entry.userId, {
              userId: entry.userId,
              dateKey,
              displayName: useIncoming ? entry.displayName : prev.displayName,
              avatarUrl: useIncoming ? entry.avatarUrl : prev.avatarUrl,
              learningLang: useIncoming ? entry.learningLang : prev.learningLang,
              activeSeconds: prev.activeSeconds + entry.activeSeconds,
              breakdown: mergeMaxBreakdown(prev.breakdown, entry.breakdown),
              updatedAtMs: Math.max(prev.updatedAtMs, entry.updatedAtMs),
            });
          }
        }
      }
    }
    return Array.from(byUser.values());
  })();

  const [serverRaw, fsAggregatedRaw] = await Promise.all([
    serverPromise,
    firestoreMultiDayPromise,
  ]);

  const mergedMap = new Map<string, RawMergedEntry>();
  const upsertMaxSource = (item: RawMergedEntry) => {
    const prev = mergedMap.get(item.userId);
    if (!prev) {
      mergedMap.set(item.userId, item);
      return;
    }
    const useIncoming = item.updatedAtMs >= prev.updatedAtMs;
    mergedMap.set(item.userId, {
      userId: item.userId,
      dateKey,
      displayName: useIncoming ? item.displayName : prev.displayName,
      avatarUrl: useIncoming ? item.avatarUrl : prev.avatarUrl,
      learningLang: useIncoming ? item.learningLang : prev.learningLang,
      activeSeconds: Math.max(prev.activeSeconds, item.activeSeconds),
      breakdown: mergeMaxBreakdown(prev.breakdown, item.breakdown),
      updatedAtMs: Math.max(prev.updatedAtMs, item.updatedAtMs),
    });
  };

  for (const item of serverRaw) upsertMaxSource(item);
  for (const item of fsAggregatedRaw) upsertMaxSource(item);

  const { user, profile } = readLocalAuthSnapshot();
  const privacy = readTop300PrivacyPrefs();
  const effectiveUid = getEffectiveCloudUserId(user);

  // Include current learner's local multi-day sum when opted-in
  if (privacy.showInTop300 && VALID_UID_PATTERN.test(effectiveUid)) {
    let localMultiDaySeconds = 0;
    try {
      const rawStore = localStorage.getItem(STUDY_LOCAL_KEY);
      if (rawStore) {
        const store = JSON.parse(rawStore) as Record<string, Record<string, { totalSeconds?: number }>>;
        for (const dk of recentKeys) {
          const rec = store?.[dk]?.[effectiveUid];
          if (rec && typeof rec.totalSeconds === "number" && rec.totalSeconds > 0) {
            localMultiDaySeconds += Math.floor(rec.totalSeconds);
          }
        }
      }
    } catch {
      // ignore storage errors
    }
    const localToday = getActorTodayStats(user);
    localMultiDaySeconds = Math.max(localMultiDaySeconds, localToday.totalSeconds);
    const existing = mergedMap.get(effectiveUid);
    const bestSeconds = Math.max(localMultiDaySeconds, existing?.activeSeconds ?? 0);
    if (bestSeconds > 0) {
      const avatar = await prepareLeaderboardAvatar(profile?.avatarSrc, privacy.hideAvatarInTop300);
      mergedMap.set(effectiveUid, {
        userId: effectiveUid,
        dateKey,
        displayName: resolvePublicDisplayName(profile?.name, privacy, effectiveUid),
        avatarUrl: avatar,
        learningLang: readActiveLearningLang(),
        activeSeconds: bestSeconds,
        breakdown: existing?.breakdown ?? localToday.breakdown,
        updatedAtMs: Date.now(),
      });
    }
  } else if (!privacy.showInTop300 && VALID_UID_PATTERN.test(effectiveUid)) {
    mergedMap.delete(effectiveUid);
  }

  const ranked: LeaderboardEntry[] = Array.from(mergedMap.values())
    .filter((entry) => entry.activeSeconds > 0 && entry.userId !== "guest")
    .sort((a, b) => b.activeSeconds - a.activeSeconds || a.displayName.localeCompare(b.displayName))
    .slice(0, 100)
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
  const result = { dateKey, entries: ranked, myEntry };
  writePersistedPeriodCache(cacheKey, result);
  return result;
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
  const initialCached = readRawFsDayCache(dateKey);
  let latestServerEntries: RawMergedEntry[] = [];
  let latestFsEntries: RawMergedEntry[] = initialCached?.entries ?? [];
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

  const loadOnceRespectingHourlyCache = async () => {
    const [serverRes, fsRes] = await Promise.allSettled([
      fetchServerLeaderboardEntries(dateKey),
      fetchFirestoreLeaderboardEntries(dateKey, false),
    ]);
    if (serverRes.status === "fulfilled") latestServerEntries = serverRes.value;
    if (fsRes.status === "fulfilled") latestFsEntries = fsRes.value;
    await emitMerged();
  };

  // Emit cached/local snapshot right away so the UI NEVER hangs or waits on network
  void emitMerged();

  // Only read Firestore if the 60-minute localStorage cache is missing or expired (zero 25s polling, zero forced writes)
  const fsCacheFresh = Boolean(
    initialCached && Date.now() - initialCached.at < LB_FS_READ_TODAY_TTL_MS,
  );
  if (!fsCacheFresh) {
    void loadOnceRespectingHourlyCache();
  }
  void hydrateRegisteredUserStudyToday(false).catch(() => {});

  const onSyncOrLocalTick = () => {
    void emitMerged();
  };

  window.addEventListener(SYNC_EVENT, onSyncOrLocalTick);
  window.addEventListener(AUTH_CHANGE_EVENT, onSyncOrLocalTick);
  window.addEventListener(TRACKER_EVENT, onSyncOrLocalTick);

  return () => {
    disposed = true;
    window.removeEventListener(SYNC_EVENT, onSyncOrLocalTick);
    window.removeEventListener(AUTH_CHANGE_EVENT, onSyncOrLocalTick);
    window.removeEventListener(TRACKER_EVENT, onSyncOrLocalTick);
  };
}
