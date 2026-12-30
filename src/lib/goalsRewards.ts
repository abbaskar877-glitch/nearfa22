import { useCallback, useEffect, useMemo, useState } from "react";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { getTodayDateKey } from "./analytics";
import type { AuthUser } from "./auth";
import { isDeveloperAdmin } from "./communityStories";
import {
  EVENT_REWARD_OPTIONS,
  grantEventRewardNow,
  type EventRewardKind,
} from "./eventsStore";
import {
  auth,
  db,
  isFirestoreBlocked,
  recordFirestoreError,
} from "./firebase";
import { addAccountBonusXp } from "./levelSystem";
import type { ChestLootOutcome } from "./nirPass";
import {
  getPublicAppConfigBundle,
  invalidateServerPublicBundleCache,
} from "./publicBundleClient";

const DAILY_CLAIMS_KEY = "nearfa-daily-mission-claims-v1";
const DAILY_CLAIMS_EVENT = "nearfa-daily-mission-claims-change";
export const DAILY_MISSIONS_CONFIG_CACHE_KEY = "nearfa-daily-missions-config-v1";
export const DAILY_MISSIONS_CONFIG_EVENT = "nearfa-daily-missions-config-change";
const DAILY_MISSIONS_SYNC_AT_KEY = "nearfa-daily-missions-sync-at-v1";
const DAILY_MISSIONS_SYNC_TTL_MS = 12 * 60 * 60_000;

export type DailyGoalRewardKey = "stages" | "stories" | "podcasts" | "words" | "sentences";
export type DailyScheduleMode = "uniform" | "weekly_7_days";

export interface DailyMissionClaimState {
  dateKey: string;
  claimedTaskKeys: string[];
  claimedMilestoneIds: string[];
}

export interface DailyTaskRewardSpec {
  xp: number;
  bonusKind: EventRewardKind;
  bonusAmount: number;
}

export interface DailyMilestoneDef {
  id: string;
  tasksRequired: number;
  labelAr: string;
  xp: number;
  bonusKind: EventRewardKind;
  bonusAmount: number;
}

export interface DailyDayRewardPlan {
  dayNumber: number;
  dayLabelAr: string;
  requiredXpOverride: number | null;
  taskRewards: Record<DailyGoalRewardKey, DailyTaskRewardSpec>;
  milestones: DailyMilestoneDef[];
}

export interface DailyMissionsGlobalConfig {
  scheduleMode: DailyScheduleMode;
  requiredXpOverride: number | null;
  uniformTaskRewards: Record<DailyGoalRewardKey, DailyTaskRewardSpec>;
  uniformMilestones: DailyMilestoneDef[];
  weeklyDays: DailyDayRewardPlan[];
  updatedAtMs: number;
  updatedBy: string;
}

export interface ResolvedTodayDailyMissions {
  dayNumber: number;
  dayLabelAr: string;
  isWeeklySchedule: boolean;
  requiredXpTarget: number;
  hasRequiredXpOverride: boolean;
  taskRewards: Record<DailyGoalRewardKey, DailyTaskRewardSpec>;
  milestones: DailyMilestoneDef[];
}

export const DAILY_DAY_LABELS_AR = [
  "السبت",
  "الأحد",
  "الإثنين",
  "الثلاثاء",
  "الأربعاء",
  "الخميس",
  "الجمعة",
];

export const DAILY_TASK_KEYS_ORDER: DailyGoalRewardKey[] = [
  "stages",
  "stories",
  "podcasts",
  "words",
  "sentences",
];

export const DAILY_TASK_LABELS_AR: Record<DailyGoalRewardKey, string> = {
  stages: "مراحل المسار",
  stories: "القصص",
  podcasts: "البودكاست",
  words: "المفردات",
  sentences: "الجمل",
};

export const DAILY_TASK_XP_BY_KEY: Record<string, number> = {
  stages: 25,
  stories: 20,
  podcasts: 15,
  words: 20,
  sentences: 15,
};

export const DAILY_TASK_MILESTONES: DailyMilestoneDef[] = [
  {
    id: "dm_1",
    tasksRequired: 1,
    labelAr: "+15 XP",
    xp: 15,
    bonusKind: "none",
    bonusAmount: 0,
  },
  {
    id: "dm_2",
    tasksRequired: 2,
    labelAr: "مفتاح عادي",
    xp: 20,
    bonusKind: "normalKey",
    bonusAmount: 1,
  },
  {
    id: "dm_3",
    tasksRequired: 3,
    labelAr: "بطاقة تغيير مهمة",
    xp: 35,
    bonusKind: "cardGreen",
    bonusAmount: 1,
  },
];

const VALID_REWARD_KINDS = new Set<EventRewardKind>(EVENT_REWARD_OPTIONS.map((o) => o.id));

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(n)));
}

function defaultTaskRewards(): Record<DailyGoalRewardKey, DailyTaskRewardSpec> {
  return {
    stages: { xp: 25, bonusKind: "none", bonusAmount: 0 },
    stories: { xp: 20, bonusKind: "none", bonusAmount: 0 },
    podcasts: { xp: 15, bonusKind: "none", bonusAmount: 0 },
    words: { xp: 20, bonusKind: "none", bonusAmount: 0 },
    sentences: { xp: 15, bonusKind: "none", bonusAmount: 0 },
  };
}

function defaultMilestones(): DailyMilestoneDef[] {
  return DAILY_TASK_MILESTONES.map((m) => ({ ...m }));
}

export function getDefaultDailyMissionsConfig(): DailyMissionsGlobalConfig {
  const baseTasks = defaultTaskRewards();
  const baseMilestones = defaultMilestones();
  return {
    scheduleMode: "uniform",
    requiredXpOverride: null,
    uniformTaskRewards: baseTasks,
    uniformMilestones: baseMilestones,
    weeklyDays: DAILY_DAY_LABELS_AR.map((dayLabelAr, idx) => ({
      dayNumber: idx + 1,
      dayLabelAr,
      requiredXpOverride: null,
      taskRewards: {
        stages: { ...baseTasks.stages },
        stories: { ...baseTasks.stories },
        podcasts: { ...baseTasks.podcasts },
        words: { ...baseTasks.words },
        sentences: { ...baseTasks.sentences },
      },
      milestones: baseMilestones.map((m) => ({ ...m })),
    })),
    updatedAtMs: 0,
    updatedBy: "",
  };
}

function sanitizeTaskRewardSpec(
  raw: unknown,
  fallback: DailyTaskRewardSpec,
): DailyTaskRewardSpec {
  if (!raw || typeof raw !== "object") return { ...fallback };
  const obj = raw as Partial<DailyTaskRewardSpec>;
  const bonusKind: EventRewardKind =
    obj.bonusKind && VALID_REWARD_KINDS.has(obj.bonusKind)
      ? obj.bonusKind
      : fallback.bonusKind;
  return {
    xp: clampInt(obj.xp, 0, 2000, fallback.xp),
    bonusKind,
    bonusAmount:
      bonusKind === "none" ? 0 : clampInt(obj.bonusAmount, 1, 500, Math.max(1, fallback.bonusAmount || 1)),
  };
}

function sanitizeTaskRewardsRecord(
  raw: unknown,
  fallback: Record<DailyGoalRewardKey, DailyTaskRewardSpec>,
): Record<DailyGoalRewardKey, DailyTaskRewardSpec> {
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return {
    stages: sanitizeTaskRewardSpec(obj.stages, fallback.stages),
    stories: sanitizeTaskRewardSpec(obj.stories, fallback.stories),
    podcasts: sanitizeTaskRewardSpec(obj.podcasts, fallback.podcasts),
    words: sanitizeTaskRewardSpec(obj.words, fallback.words),
    sentences: sanitizeTaskRewardSpec(obj.sentences, fallback.sentences),
  };
}

function sanitizeMilestones(
  raw: unknown,
  fallback: DailyMilestoneDef[],
): DailyMilestoneDef[] {
  const arr = Array.isArray(raw) ? raw : [];
  return [0, 1, 2].map((idx) => {
    const fb = fallback[idx] ?? DAILY_TASK_MILESTONES[idx];
    const item = arr[idx] && typeof arr[idx] === "object" ? (arr[idx] as Partial<DailyMilestoneDef>) : {};
    const bonusKind: EventRewardKind =
      item.bonusKind && VALID_REWARD_KINDS.has(item.bonusKind)
        ? item.bonusKind
        : fb.bonusKind;
    const label = String(item.labelAr ?? fb.labelAr).trim().slice(0, 48) || fb.labelAr;
    return {
      id: fb.id,
      tasksRequired: clampInt(item.tasksRequired, 1, 5, fb.tasksRequired),
      labelAr: label,
      xp: clampInt(item.xp, 0, 5000, fb.xp),
      bonusKind,
      bonusAmount:
        bonusKind === "none" ? 0 : clampInt(item.bonusAmount, 1, 500, Math.max(1, fb.bonusAmount || 1)),
    };
  });
}

function sanitizeRequiredXpOverride(val: unknown): number | null {
  if (val === null || val === undefined || val === "") return null;
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) return null;
  return clampInt(n, 10, 5000, 100);
}

export function normalizeDailyMissionsConfig(raw: unknown): DailyMissionsGlobalConfig {
  const def = getDefaultDailyMissionsConfig();
  if (!raw || typeof raw !== "object") return def;
  const obj = raw as Record<string, unknown>;

  const scheduleMode: DailyScheduleMode =
    obj.scheduleMode === "weekly_7_days" ? "weekly_7_days" : "uniform";
  const requiredXpOverride = sanitizeRequiredXpOverride(obj.requiredXpOverride);
  const uniformTaskRewards = sanitizeTaskRewardsRecord(obj.uniformTaskRewards, def.uniformTaskRewards);
  const uniformMilestones = sanitizeMilestones(obj.uniformMilestones, def.uniformMilestones);

  const rawDays = Array.isArray(obj.weeklyDays) ? obj.weeklyDays : [];
  const weeklyDays: DailyDayRewardPlan[] = DAILY_DAY_LABELS_AR.map((defaultLabel, idx) => {
    const rawDay =
      rawDays.find((d) => d && typeof d === "object" && Number((d as { dayNumber?: unknown }).dayNumber) === idx + 1) ??
      rawDays[idx];
    const dayObj = rawDay && typeof rawDay === "object" ? (rawDay as Partial<DailyDayRewardPlan>) : {};
    return {
      dayNumber: idx + 1,
      dayLabelAr: String(dayObj.dayLabelAr || defaultLabel).trim().slice(0, 32) || defaultLabel,
      requiredXpOverride: sanitizeRequiredXpOverride(dayObj.requiredXpOverride),
      taskRewards: sanitizeTaskRewardsRecord(dayObj.taskRewards, uniformTaskRewards),
      milestones: sanitizeMilestones(dayObj.milestones, uniformMilestones),
    };
  });

  return {
    scheduleMode,
    requiredXpOverride,
    uniformTaskRewards,
    uniformMilestones,
    weeklyDays,
    updatedAtMs: Math.max(0, Math.floor(Number(obj.updatedAtMs) || 0)),
    updatedBy: typeof obj.updatedBy === "string" ? obj.updatedBy.slice(0, 128) : "",
  };
}

let memoryDailyConfig: DailyMissionsGlobalConfig | null = null;
let lastSyncMs = 0;
let inFlightSync: Promise<DailyMissionsGlobalConfig> | null = null;

export function readCachedDailyMissionsConfig(): DailyMissionsGlobalConfig {
  if (memoryDailyConfig) return memoryDailyConfig;
  if (typeof window === "undefined") return getDefaultDailyMissionsConfig();
  try {
    const raw = localStorage.getItem(DAILY_MISSIONS_CONFIG_CACHE_KEY);
    if (raw) {
      memoryDailyConfig = normalizeDailyMissionsConfig(JSON.parse(raw));
      return memoryDailyConfig;
    }
  } catch {
    // ignore storage errors
  }
  memoryDailyConfig = getDefaultDailyMissionsConfig();
  return memoryDailyConfig;
}

function writeCachedDailyMissionsConfig(cfg: DailyMissionsGlobalConfig): void {
  const norm = normalizeDailyMissionsConfig(cfg);
  memoryDailyConfig = norm;
  try {
    localStorage.setItem(DAILY_MISSIONS_CONFIG_CACHE_KEY, JSON.stringify(norm));
  } catch {
    // ignore quota errors
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(DAILY_MISSIONS_CONFIG_EVENT));
  }
}

function readLastDailySyncAt(): number {
  if (lastSyncMs > 0) return lastSyncMs;
  try {
    const raw = Number(localStorage.getItem(DAILY_MISSIONS_SYNC_AT_KEY) || "0");
    if (raw > 0) lastSyncMs = raw;
  } catch {
    // ignore
  }
  return lastSyncMs;
}

function writeLastDailySyncAt(ts = Date.now()): void {
  lastSyncMs = ts;
  try {
    localStorage.setItem(DAILY_MISSIONS_SYNC_AT_KEY, String(ts));
  } catch {
    // ignore
  }
}

export async function syncDailyMissionsConfigFromCloud(
  force = false,
): Promise<DailyMissionsGlobalConfig> {
  const cached = readCachedDailyMissionsConfig();
  if (typeof window === "undefined" || !db || isFirestoreBlocked("app_config_daily_missions")) {
    return cached;
  }
  const now = Date.now();
  const prevSync = readLastDailySyncAt();
  if (!force && prevSync > 0 && now - prevSync < DAILY_MISSIONS_SYNC_TTL_MS) {
    return cached;
  }
  if (!force && inFlightSync) return inFlightSync;

  const task = (async () => {
    try {
      const bundle = await getPublicAppConfigBundle(force);
      if (bundle?.ok) {
        writeLastDailySyncAt(Date.now());
        if (!bundle.dailyMissions) {
          return cached;
        }
        const norm = normalizeDailyMissionsConfig(bundle.dailyMissions);
        writeCachedDailyMissionsConfig(norm);
        return norm;
      }

      const snap = await getDoc(doc(db, "app_config", "daily_missions"));
      writeLastDailySyncAt(Date.now());
      if (!snap.exists()) {
        return cached;
      }
      const norm = normalizeDailyMissionsConfig(snap.data());
      writeCachedDailyMissionsConfig(norm);
      return norm;
    } catch (err) {
      recordFirestoreError(err, "app_config_daily_missions");
      writeLastDailySyncAt(Date.now());
      return cached;
    } finally {
      inFlightSync = null;
    }
  })();

  inFlightSync = task;
  return task;
}

export async function saveDailyMissionsConfig(
  user: AuthUser | null,
  nextConfig: DailyMissionsGlobalConfig,
): Promise<{ config: DailyMissionsGlobalConfig; source: "cloud" | "local"; errorMessage?: string }> {
  if (!isDeveloperAdmin(user)) {
    throw new Error("هذه الصلاحية مخصصة لمطوّر التطبيق فقط.");
  }
  const uid = auth?.currentUser?.uid || user?.id || "";
  const prepared = normalizeDailyMissionsConfig({
    ...nextConfig,
    updatedAtMs: Date.now(),
    updatedBy: uid,
  });
  writeCachedDailyMissionsConfig(prepared);

  if (!db || !auth?.currentUser || isFirestoreBlocked("app_config_daily_missions")) {
    return { config: prepared, source: "local", errorMessage: "تم الحفظ محلياً (لم يتصل بالسحابة)" };
  }

  try {
    await setDoc(doc(db, "app_config", "daily_missions"), {
      scheduleMode: prepared.scheduleMode,
      requiredXpOverride: prepared.requiredXpOverride,
      uniformTaskRewards: prepared.uniformTaskRewards,
      uniformMilestones: prepared.uniformMilestones,
      weeklyDays: prepared.weeklyDays,
      updatedAtMs: prepared.updatedAtMs,
      updatedBy: auth.currentUser.uid,
      updatedAt: serverTimestamp(),
    });
    writeLastDailySyncAt(Date.now());
    void invalidateServerPublicBundleCache();
    return { config: prepared, source: "cloud" };
  } catch (err) {
    recordFirestoreError(err, "app_config_daily_missions");
    const msg = err instanceof Error ? err.message : "تعذّر النشر على السحابة.";
    return { config: prepared, source: "local", errorMessage: msg };
  }
}

export function getTodayScheduleDayNumber(date = new Date()): number {
  // JS getDay(): 0=Sun..6=Sat -> map Sat=1, Sun=2, ..., Fri=7
  return ((date.getDay() + 1) % 7) + 1;
}

export function resolveTodayDailyMissions(
  config: DailyMissionsGlobalConfig = readCachedDailyMissionsConfig(),
  fallbackDailyXp = 60,
): ResolvedTodayDailyMissions {
  const dayNumber = getTodayScheduleDayNumber();
  const isWeeklySchedule = config.scheduleMode === "weekly_7_days";
  const dayPlan = config.weeklyDays[dayNumber - 1] ?? config.weeklyDays[0];
  const dayLabelAr = dayPlan?.dayLabelAr || DAILY_DAY_LABELS_AR[dayNumber - 1] || "اليوم";

  const dayXp = isWeeklySchedule ? dayPlan?.requiredXpOverride : null;
  const effectiveOverride = dayXp ?? config.requiredXpOverride ?? null;
  const requiredXpTarget = effectiveOverride ?? Math.max(10, fallbackDailyXp);

  return {
    dayNumber,
    dayLabelAr,
    isWeeklySchedule,
    requiredXpTarget,
    hasRequiredXpOverride: effectiveOverride !== null,
    taskRewards:
      isWeeklySchedule && dayPlan
        ? dayPlan.taskRewards
        : config.uniformTaskRewards,
    milestones:
      isWeeklySchedule && dayPlan
        ? dayPlan.milestones
        : config.uniformMilestones,
  };
}

export function useDailyMissionsConfig(): DailyMissionsGlobalConfig {
  const [cfg, setCfg] = useState<DailyMissionsGlobalConfig>(() =>
    readCachedDailyMissionsConfig(),
  );

  useEffect(() => {
    void syncDailyMissionsConfigFromCloud(false);
    const sync = () => setCfg(readCachedDailyMissionsConfig());
    window.addEventListener(DAILY_MISSIONS_CONFIG_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(DAILY_MISSIONS_CONFIG_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return cfg;
}

function readClaims(dateKey = getTodayDateKey()): DailyMissionClaimState {
  try {
    const raw = localStorage.getItem(DAILY_CLAIMS_KEY);
    if (!raw) {
      return { dateKey, claimedTaskKeys: [], claimedMilestoneIds: [] };
    }
    const parsed = JSON.parse(raw) as Partial<DailyMissionClaimState>;
    if (parsed.dateKey !== dateKey) {
      return { dateKey, claimedTaskKeys: [], claimedMilestoneIds: [] };
    }
    return {
      dateKey,
      claimedTaskKeys: Array.isArray(parsed.claimedTaskKeys) ? parsed.claimedTaskKeys : [],
      claimedMilestoneIds: Array.isArray(parsed.claimedMilestoneIds)
        ? parsed.claimedMilestoneIds
        : [],
    };
  } catch {
    return { dateKey, claimedTaskKeys: [], claimedMilestoneIds: [] };
  }
}

function writeClaims(state: DailyMissionClaimState): void {
  try {
    localStorage.setItem(DAILY_CLAIMS_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(DAILY_CLAIMS_EVENT));
  }
}

export function getTaskRewardSpec(taskKey: string): DailyTaskRewardSpec {
  const resolved = resolveTodayDailyMissions();
  if (taskKey in resolved.taskRewards) {
    return resolved.taskRewards[taskKey as DailyGoalRewardKey];
  }
  return { xp: DAILY_TASK_XP_BY_KEY[taskKey] ?? 15, bonusKind: "none", bonusAmount: 0 };
}

export function getTaskXpReward(taskKey: string): number {
  const spec = getTaskRewardSpec(taskKey);
  return spec.xp + (spec.bonusKind === "xp" ? spec.bonusAmount : 0);
}

export interface DailyRewardClaimResult {
  xpGranted: number;
  bonusLabelAr: string;
  chestLoot?: ChestLootOutcome;
}

export function claimDailyTaskReward(taskKey: string): DailyRewardClaimResult {
  const cur = readClaims();
  if (cur.claimedTaskKeys.includes(taskKey)) {
    return { xpGranted: 0, bonusLabelAr: "" };
  }
  const spec = getTaskRewardSpec(taskKey);
  let xpGranted = spec.xp;
  if (spec.xp > 0) {
    addAccountBonusXp(spec.xp);
  }
  let bonusLabelAr = "";
  let chestLoot: ChestLootOutcome | undefined;
  if (spec.bonusKind !== "none" && spec.bonusAmount > 0) {
    const granted = grantEventRewardNow({ kind: spec.bonusKind, amount: spec.bonusAmount });
    xpGranted += granted.xpGranted;
    bonusLabelAr = granted.labelAr;
    chestLoot = granted.chestLoot;
  }
  writeClaims({
    ...cur,
    claimedTaskKeys: [...cur.claimedTaskKeys, taskKey],
  });
  return { xpGranted, bonusLabelAr, chestLoot };
}

export function claimDailyMilestoneReward(
  ms: DailyMilestoneDef,
): { xp: number; bonusLabelAr: string; chestLoot?: ChestLootOutcome } {
  const cur = readClaims();
  if (cur.claimedMilestoneIds.includes(ms.id)) {
    return { xp: 0, bonusLabelAr: "" };
  }
  let totalXp = ms.xp;
  if (ms.xp > 0) addAccountBonusXp(ms.xp);
  let bonusLabelAr = "";
  let chestLoot: ChestLootOutcome | undefined;
  if (ms.bonusKind !== "none" && ms.bonusAmount > 0) {
    const granted = grantEventRewardNow({ kind: ms.bonusKind, amount: ms.bonusAmount });
    if (ms.bonusKind === "xp") {
      totalXp += granted.xpGranted;
    } else {
      bonusLabelAr = granted.labelAr;
      totalXp += granted.xpGranted;
      chestLoot = granted.chestLoot;
    }
  }
  writeClaims({
    ...cur,
    claimedMilestoneIds: [...cur.claimedMilestoneIds, ms.id],
  });
  return { xp: totalXp, bonusLabelAr, chestLoot };
}

export function useDailyMissionClaims(
  taskItems: Array<{ key: string; done: boolean }>,
) {
  const [state, setState] = useState<DailyMissionClaimState>(() => readClaims());
  const globalConfig = useDailyMissionsConfig();

  const todaySpec = useMemo(
    () => resolveTodayDailyMissions(globalConfig),
    [globalConfig],
  );

  const refresh = useCallback(() => setState(readClaims()), []);

  useEffect(() => {
    refresh();
    window.addEventListener(DAILY_CLAIMS_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(DAILY_CLAIMS_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [refresh]);

  const completedCount = useMemo(
    () => taskItems.filter((t) => t.done).length,
    [taskItems],
  );

  const claimableTasks = useMemo(
    () =>
      taskItems.filter(
        (t) => t.done && !state.claimedTaskKeys.includes(t.key),
      ),
    [taskItems, state.claimedTaskKeys],
  );

  const claimableMilestones = useMemo(
    () =>
      todaySpec.milestones.filter(
        (ms) =>
          completedCount >= ms.tasksRequired &&
          !state.claimedMilestoneIds.includes(ms.id),
      ),
    [todaySpec.milestones, completedCount, state.claimedMilestoneIds],
  );

  const claimableTotalXp = useMemo(() => {
    const taskXp = claimableTasks.reduce((sum, t) => {
      const spec = todaySpec.taskRewards[t.key as DailyGoalRewardKey];
      if (!spec) return sum + 15;
      return sum + spec.xp + (spec.bonusKind === "xp" ? spec.bonusAmount : 0);
    }, 0);
    const msXp = claimableMilestones.reduce(
      (sum, m) => sum + m.xp + (m.bonusKind === "xp" ? m.bonusAmount : 0),
      0,
    );
    return taskXp + msXp;
  }, [claimableTasks, claimableMilestones, todaySpec.taskRewards]);

  return {
    claimedTaskKeys: state.claimedTaskKeys,
    claimedMilestoneIds: state.claimedMilestoneIds,
    todaySpec,
    completedCount,
    claimableTasks,
    claimableMilestones,
    claimableTotalXp,
    hasClaimable: claimableTasks.length > 0 || claimableMilestones.length > 0,
    claimTask: (key: string) => {
      const res = claimDailyTaskReward(key);
      refresh();
      return res;
    },
    claimMilestone: (ms: DailyMilestoneDef) => {
      const res = claimDailyMilestoneReward(ms);
      refresh();
      return res;
    },
  };
}
