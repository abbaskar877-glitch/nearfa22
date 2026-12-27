import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { recordSecurityEvent } from "./securityAudit.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "../data");
const STATE_FILE = path.join(DATA_DIR, "leaderboard-state.json");

const DATE_PATTERN = /^20[0-9]{2}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$/;
const USER_ID_PATTERN = /^[a-zA-Z0-9_-]{3,128}$/;
const LANG_PATTERN = /^[a-z]{2,4}(-[a-z]{2,4})?$/;

export type StudyCategoryKey = "lessons" | "stories" | "vocab" | "specialties" | "appUsage";

export interface ServerStudyBreakdown {
  lessons: number;
  stories: number;
  vocab: number;
  specialties: number;
  appUsage: number;
}

export interface ServerLeaderboardRecord {
  userId: string;
  dateKey: string;
  displayName: string;
  avatarUrl?: string;
  learningLang: string;
  activeSeconds: number;
  breakdown?: ServerStudyBreakdown;
  isPublic: boolean;
  updatedAtMs: number;
}

interface PersistedLeaderboardState {
  days: Record<string, Record<string, ServerLeaderboardRecord>>;
}

export function getTodayDateKeyServer(): string {
  return new Date().toISOString().slice(0, 10);
}

function emptyBreakdown(): ServerStudyBreakdown {
  return { lessons: 0, stories: 0, vocab: 0, specialties: 0, appUsage: 0 };
}

function sanitizeBreakdown(raw: unknown): ServerStudyBreakdown {
  if (!raw || typeof raw !== "object") return emptyBreakdown();
  const obj = raw as Partial<Record<StudyCategoryKey, unknown>>;
  const clamp = (v: unknown) => {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? Math.min(86400, Math.floor(n)) : 0;
  };
  return {
    lessons: clamp(obj.lessons),
    stories: clamp(obj.stories),
    vocab: clamp(obj.vocab),
    specialties: clamp(obj.specialties),
    appUsage: clamp(obj.appUsage),
  };
}

function sanitizeDisplayName(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const clean = raw.replace(/[\r\n\t]+/g, " ").trim().slice(0, 40);
  // Privacy guard: never accidentally echo an email address as a public display name
  if (clean.includes("@")) {
    const localPart = clean.split("@")[0]?.trim();
    return (localPart || "متعلّم nearfa").slice(0, 40);
  }
  return clean;
}

function sanitizeAvatarUrl(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 16000) return undefined;
  if (trimmed.startsWith("https://") || trimmed.startsWith("data:image/")) {
    return trimmed;
  }
  return undefined;
}

function loadState(): PersistedLeaderboardState {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STATE_FILE, "utf8")) as Partial<PersistedLeaderboardState>;
      const days: Record<string, Record<string, ServerLeaderboardRecord>> = {};
      if (parsed.days && typeof parsed.days === "object") {
        for (const [dateKey, entries] of Object.entries(parsed.days)) {
          if (!DATE_PATTERN.test(dateKey) || !entries || typeof entries !== "object") continue;
          const cleanBucket: Record<string, ServerLeaderboardRecord> = {};
          for (const [uid, rec] of Object.entries(entries)) {
            if (!USER_ID_PATTERN.test(uid) || uid === "guest" || !rec || typeof rec !== "object") continue;
            const displayName = sanitizeDisplayName(rec.displayName);
            const learningLang =
              typeof rec.learningLang === "string" && LANG_PATTERN.test(rec.learningLang)
                ? rec.learningLang
                : "en";
            const activeSeconds = Math.max(0, Math.min(86400, Math.floor(Number(rec.activeSeconds) || 0)));
            if (!displayName) continue;
            cleanBucket[uid] = {
              userId: uid,
              dateKey,
              displayName,
              avatarUrl: sanitizeAvatarUrl(rec.avatarUrl),
              learningLang,
              activeSeconds,
              breakdown: sanitizeBreakdown(rec.breakdown),
              isPublic: rec.isPublic !== false,
              updatedAtMs: Number.isFinite(rec.updatedAtMs) ? Number(rec.updatedAtMs) : Date.now(),
            };
          }
          days[dateKey] = cleanBucket;
        }
      }
      return { days };
    }
  } catch {
    // ignore corrupt cache file and recreate
  }
  return { days: {} };
}

const state: PersistedLeaderboardState = loadState();
let flushTimer: ReturnType<typeof setTimeout> | null = null;

function schedulePersist(): void {
  if (flushTimer) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const sortedDates = Object.keys(state.days).sort();
      while (sortedDates.length > 31) {
        const oldest = sortedDates.shift();
        if (oldest) delete state.days[oldest];
      }
      fs.writeFileSync(STATE_FILE, JSON.stringify(state), "utf8");
    } catch {
      // ignore ephemeral FS errors
    }
  }, 1200);
}

function ensureBucket(dateKey: string): Record<string, ServerLeaderboardRecord> {
  const safeKey = DATE_PATTERN.test(dateKey) ? dateKey : getTodayDateKeyServer();
  if (!state.days[safeKey]) {
    state.days[safeKey] = {};
  }
  return state.days[safeKey];
}

export function getPublicLeaderboardToday(dateKey = getTodayDateKeyServer()): ServerLeaderboardRecord[] {
  const safeKey = DATE_PATTERN.test(dateKey) ? dateKey : getTodayDateKeyServer();
  const bucket = state.days[safeKey];
  if (!bucket) return [];

  return Object.values(bucket)
    .filter((rec) => rec.isPublic && rec.activeSeconds > 0 && rec.userId !== "guest")
    .sort((a, b) => b.activeSeconds - a.activeSeconds || b.updatedAtMs - a.updatedAtMs)
    .slice(0, 300)
    .map((rec) => ({
      userId: rec.userId,
      dateKey: rec.dateKey,
      displayName: rec.displayName,
      ...(rec.avatarUrl ? { avatarUrl: rec.avatarUrl } : {}),
      learningLang: rec.learningLang,
      activeSeconds: rec.activeSeconds,
      breakdown: rec.breakdown ?? emptyBreakdown(),
      isPublic: true,
      updatedAtMs: rec.updatedAtMs,
    }));
}

export function getPublicLeaderboardRange(
  daysCount: number,
  endDateKey = getTodayDateKeyServer(),
): ServerLeaderboardRecord[] {
  const safeDays = Math.max(1, Math.min(31, Math.floor(daysCount)));
  const safeEnd = DATE_PATTERN.test(endDateKey) ? endDateKey : getTodayDateKeyServer();
  const [y, m, d] = safeEnd.split("-").map(Number);
  const endMs = Date.UTC(y, m - 1, d);
  const dateKeys: string[] = [];
  for (let i = 0; i < safeDays; i++) {
    const dt = new Date(endMs - i * 86_400_000);
    dateKeys.push(dt.toISOString().slice(0, 10));
  }

  const agg = new Map<string, ServerLeaderboardRecord>();
  for (const dk of dateKeys) {
    const bucket = state.days[dk];
    if (!bucket) continue;
    for (const rec of Object.values(bucket)) {
      if (!rec || !rec.isPublic || rec.userId === "guest" || rec.activeSeconds <= 0) continue;
      const prev = agg.get(rec.userId);
      const bd = rec.breakdown ?? emptyBreakdown();
      if (!prev) {
        agg.set(rec.userId, {
          userId: rec.userId,
          dateKey: safeEnd,
          displayName: rec.displayName,
          ...(rec.avatarUrl ? { avatarUrl: rec.avatarUrl } : {}),
          learningLang: rec.learningLang,
          activeSeconds: rec.activeSeconds,
          breakdown: { ...bd },
          isPublic: true,
          updatedAtMs: rec.updatedAtMs,
        });
      } else {
        const useIncomingMeta = rec.updatedAtMs >= prev.updatedAtMs;
        const prevBd = prev.breakdown ?? emptyBreakdown();
        agg.set(rec.userId, {
          userId: rec.userId,
          dateKey: safeEnd,
          displayName: useIncomingMeta ? rec.displayName : prev.displayName,
          ...(useIncomingMeta
            ? rec.avatarUrl
              ? { avatarUrl: rec.avatarUrl }
              : {}
            : prev.avatarUrl
              ? { avatarUrl: prev.avatarUrl }
              : {}),
          learningLang: useIncomingMeta ? rec.learningLang : prev.learningLang,
          activeSeconds: prev.activeSeconds + rec.activeSeconds,
          breakdown: {
            lessons: prevBd.lessons + bd.lessons,
            stories: prevBd.stories + bd.stories,
            vocab: prevBd.vocab + bd.vocab,
            specialties: prevBd.specialties + bd.specialties,
            appUsage: prevBd.appUsage + bd.appUsage,
          },
          isPublic: true,
          updatedAtMs: Math.max(prev.updatedAtMs, rec.updatedAtMs),
        });
      }
    }
  }

  return Array.from(agg.values())
    .sort((a, b) => b.activeSeconds - a.activeSeconds || b.updatedAtMs - a.updatedAtMs)
    .slice(0, 300);
}

export function getUserStudyRecord(
  userId: string,
  dateKey = getTodayDateKeyServer(),
): ServerLeaderboardRecord | null {
  if (!USER_ID_PATTERN.test(userId) || userId === "guest") return null;
  const safeKey = DATE_PATTERN.test(dateKey) ? dateKey : getTodayDateKeyServer();
  return state.days[safeKey]?.[userId] ?? null;
}

export function recordLeaderboardHeartbeat(params: {
  userId?: unknown;
  dateKey?: unknown;
  displayName?: unknown;
  avatarUrl?: unknown;
  learningLang?: unknown;
  deltaSeconds?: unknown;
  deltaBreakdown?: unknown;
  isPublic?: unknown;
}): ServerLeaderboardRecord | null {
  const rawUid = typeof params.userId === "string" ? params.userId.trim() : "";
  if (!USER_ID_PATTERN.test(rawUid) || rawUid === "guest") {
    return null;
  }

  const safeKey =
    typeof params.dateKey === "string" && DATE_PATTERN.test(params.dateKey)
      ? params.dateKey
      : getTodayDateKeyServer();

  const bucket = ensureBucket(safeKey);
  const existing = bucket[rawUid];

  const nowMs = Date.now();
  const rawDelta = Number(params.deltaSeconds);
  let delta = Number.isFinite(rawDelta)
    ? Math.max(0, Math.min(600, Math.floor(rawDelta)))
    : 0;

  if (existing && typeof existing.updatedAtMs === "number" && existing.updatedAtMs > 0 && delta > 0) {
    const elapsedSec = Math.max(0, Math.floor((nowMs - existing.updatedAtMs) / 1000));
    const maxAllowedDelta = Math.min(600, elapsedSec + 20);
    if (delta > maxAllowedDelta) {
      recordSecurityEvent(
        {
          type: "LEADERBOARD_ANOMALY_CLAMPED",
          severity: "medium",
          uid: rawUid,
          path: "/api/leaderboard/heartbeat",
          detail: `clamped-delta:${delta}->${maxAllowedDelta}:elapsed=${elapsedSec}s`,
        },
        { throttleKey: `lb-clamp:${rawUid}`, throttleMs: 30_000 },
      );
      delta = maxAllowedDelta;
    }
  }

  const displayName =
    sanitizeDisplayName(params.displayName) || existing?.displayName || "متعلّم nearfa";
  const learningLang =
    typeof params.learningLang === "string" && LANG_PATTERN.test(params.learningLang)
      ? params.learningLang
      : (existing?.learningLang ?? "en");

  // Explicit null/empty clears avatar for privacy mode
  let avatarUrl = existing?.avatarUrl;
  if (params.avatarUrl === null || params.avatarUrl === "") {
    avatarUrl = undefined;
  } else if (params.avatarUrl !== undefined) {
    avatarUrl = sanitizeAvatarUrl(params.avatarUrl);
  }

  const prevBreakdown = existing?.breakdown ?? emptyBreakdown();
  const rawDeltaBreakdown = sanitizeBreakdown(params.deltaBreakdown);
  const keys: StudyCategoryKey[] = ["lessons", "stories", "vocab", "specialties", "appUsage"];
  let remainingBudget = delta;
  const nextBreakdown: ServerStudyBreakdown = { ...prevBreakdown };
  for (const k of keys) {
    const add = Math.min(remainingBudget, rawDeltaBreakdown[k]);
    remainingBudget -= add;
    nextBreakdown[k] = Math.min(86400, (nextBreakdown[k] || 0) + add);
  }
  if (remainingBudget > 0) {
    nextBreakdown.appUsage = Math.min(86400, (nextBreakdown.appUsage || 0) + remainingBudget);
  }

  const nextSeconds = Math.min(86400, (existing?.activeSeconds ?? 0) + delta);
  const isPublic = typeof params.isPublic === "boolean" ? params.isPublic : (existing?.isPublic ?? true);

  const updated: ServerLeaderboardRecord = {
    userId: rawUid,
    dateKey: safeKey,
    displayName,
    ...(avatarUrl ? { avatarUrl } : {}),
    learningLang,
    activeSeconds: nextSeconds,
    breakdown: nextBreakdown,
    isPublic,
    updatedAtMs: Date.now(),
  };

  bucket[rawUid] = updated;
  schedulePersist();
  return updated;
}

export function getUserRecentStudyHistory(userId: string): {
  todayDateKey: string;
  todaySeconds: number;
  todayBreakdown: ServerStudyBreakdown;
  recent7DaysSeconds: number;
  dailyHistory: Array<{ dateKey: string; activeSeconds: number }>;
  latestRecord: ServerLeaderboardRecord | null;
} {
  const todayDateKey = getTodayDateKeyServer();
  const cleanId = userId.trim();
  if (!USER_ID_PATTERN.test(cleanId) || cleanId === "guest") {
    return {
      todayDateKey,
      todaySeconds: 0,
      todayBreakdown: emptyBreakdown(),
      recent7DaysSeconds: 0,
      dailyHistory: [],
      latestRecord: null,
    };
  }

  const dailyHistory: Array<{ dateKey: string; activeSeconds: number }> = [];
  let recent7DaysSeconds = 0;
  let todaySeconds = 0;
  let todayBreakdown = emptyBreakdown();
  let latestRecord: ServerLeaderboardRecord | null = null;

  const sortedDates = Object.keys(state.days).sort().reverse();
  for (const dateKey of sortedDates) {
    const rec = state.days[dateKey]?.[cleanId];
    if (!rec) continue;
    if (!latestRecord || rec.updatedAtMs > latestRecord.updatedAtMs) {
      latestRecord = rec;
    }
    const sec = Math.max(0, Math.floor(rec.activeSeconds || 0));
    recent7DaysSeconds += sec;
    dailyHistory.push({ dateKey, activeSeconds: sec });
    if (dateKey === todayDateKey) {
      todaySeconds = sec;
      todayBreakdown = rec.breakdown ?? emptyBreakdown();
    }
  }

  return {
    todayDateKey,
    todaySeconds,
    todayBreakdown,
    recent7DaysSeconds,
    dailyHistory,
    latestRecord,
  };
}

export function listRecentLeaderboardUsers(): ServerLeaderboardRecord[] {
  const byUid = new Map<string, ServerLeaderboardRecord>();
  const sortedDates = Object.keys(state.days).sort().reverse();
  for (const dateKey of sortedDates) {
    const bucket = state.days[dateKey];
    if (!bucket) continue;
    for (const rec of Object.values(bucket)) {
      if (!rec || rec.userId === "guest") continue;
      const prev = byUid.get(rec.userId);
      if (!prev || rec.updatedAtMs > prev.updatedAtMs) {
        byUid.set(rec.userId, rec);
      }
    }
  }
  return Array.from(byUid.values()).sort((a, b) => b.updatedAtMs - a.updatedAtMs);
}

/**
 * Computes consecutive active study days (>= 60 seconds recorded on the server)
 * strictly from server-side leaderboard history so streak event claims cannot be spoofed.
 */
export function getUserServerStudyStreakDays(userId: string): number {
  const cleanId = userId.trim();
  if (!USER_ID_PATTERN.test(cleanId) || cleanId === "guest") return 0;

  const activeDates = new Set<string>();
  for (const [dateKey, bucket] of Object.entries(state.days)) {
    const rec = bucket?.[cleanId];
    if (rec && rec.activeSeconds >= 60) {
      activeDates.add(dateKey);
    }
  }
  if (activeDates.size === 0) return 0;

  const cursor = new Date(`${getTodayDateKeyServer()}T00:00:00.000Z`);
  let streak = 0;
  // Allow starting from today or yesterday so learners before today's session retain their active streak
  const todayStr = cursor.toISOString().slice(0, 10);
  if (!activeDates.has(todayStr)) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  while (streak < 365) {
    const key = cursor.toISOString().slice(0, 10);
    if (!activeDates.has(key)) break;
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

