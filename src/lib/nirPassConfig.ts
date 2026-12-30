import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import type { AuthUser } from "./auth";
import { getTodayDateKey } from "./analytics";
import { isDeveloperAdmin } from "./communityStories";
import {
  auth,
  db,
  isFirestoreBlocked,
  recordFirestoreError,
} from "./firebase";
import {
  getPublicAppConfigBundle,
  invalidateServerPublicBundleCache,
} from "./publicBundleClient";

export const NIR_PASS_CONFIG_CACHE_KEY = "nearfa-nir-pass-config-v1";
export const NIR_PASS_CONFIG_EVENT = "nearfa-nir-pass-config-change";
const NIR_PASS_PUBLIC_CACHE_KEY = "nearfa-nir-pass-public-v1";
const NIR_PASS_SYNC_AT_KEY = "nearfa-nir-pass-sync-at-v1";
const NIR_PASS_SYNC_TTL_MS = 12 * 60 * 60_000;

export type NirPassEditableRewardKind =
  | "xp"
  | "normal_keys"
  | "golden_keys"
  | "gems"
  | "boost"
  | "gold_card"
  | "reroll"
  | "chest_standard"
  | "chest_epic"
  | "chest_golden";

export type NirPassAccessTier = "free" | "pro" | "both";

export type NirPassEditableMetric =
  | "xp"
  | "words"
  | "reviews"
  | "stories"
  | "stages"
  | "tasks"
  | "streak";

export interface NirPassTierOverride {
  titleAr?: string;
  subtitleAr?: string;
  requiredPoints?: number;
  rewardKind?: NirPassEditableRewardKind;
  amount?: number;
  accessTier?: NirPassAccessTier;
}

export interface NirPassCustomMission {
  id: string;
  titleAr: string;
  descriptionAr: string;
  metric: NirPassEditableMetric;
  target: number;
  points: number;
  href: string;
}

export interface NirPassEditableConfig {
  publishedForAll: boolean;
  seasonId: string;
  seasonTitle: string;
  seasonSubtitle: string;
  seasonNotes: string;
  startDateKey: string;
  endDateKey: string;
  tierOverrides: Record<number, NirPassTierOverride>;
  customDailyMissions: NirPassCustomMission[];
  customWeeklyMissions: NirPassCustomMission[];
  customSpecialMissions: NirPassCustomMission[];
  updatedAtMs: number;
}

export const NIR_PASS_DEFAULT_START_DATE = "2026-12-25";
export const NIR_PASS_DEFAULT_END_DATE = "2027-02-01";

function addDaysToDateKey(dateKey: string, days: number): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!m) return getTodayDateKey();
  const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export function diffDateKeysInclusiveDays(startKey: string, endKey: string): number {
  const s = /^(\d{4})-(\d{2})-(\d{2})$/.exec(startKey);
  const e = /^(\d{4})-(\d{2})-(\d{2})$/.exec(endKey);
  if (!s || !e) return 39;
  const sMs = Date.UTC(Number(s[1]), Number(s[2]) - 1, Number(s[3]));
  const eMs = Date.UTC(Number(e[1]), Number(e[2]) - 1, Number(e[3]));
  return Math.max(1, Math.min(365, Math.round((eMs - sMs) / 86_400_000) + 1));
}

export function isValidDateKeyStr(v: unknown): v is string {
  return typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
}

export function getDefaultNirPassConfig(): NirPassEditableConfig {
  return {
    publishedForAll: true,
    seasonId: "s1-free",
    seasonTitle: "الموسم الأول · نير باس المجاني",
    seasonSubtitle: "30 محطة جوائز ومهام يومية وأسبوعية متجدّدة حتى 2/1",
    seasonNotes: "",
    startDateKey: NIR_PASS_DEFAULT_START_DATE,
    endDateKey: NIR_PASS_DEFAULT_END_DATE,
    tierOverrides: {},
    customDailyMissions: [],
    customWeeklyMissions: [],
    customSpecialMissions: [],
    updatedAtMs: 0,
  };
}

const VALID_METRICS: NirPassEditableMetric[] = [
  "xp",
  "words",
  "reviews",
  "stories",
  "stages",
  "tasks",
  "streak",
];

const VALID_REWARD_KINDS: NirPassEditableRewardKind[] = [
  "xp",
  "normal_keys",
  "golden_keys",
  "gems",
  "boost",
  "gold_card",
  "reroll",
  "chest_standard",
  "chest_epic",
  "chest_golden",
];

function sanitizeMissions(raw: unknown): NirPassCustomMission[] {
  if (!Array.isArray(raw)) return [];
  const out: NirPassCustomMission[] = [];
  for (const item of raw.slice(0, 12)) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Partial<NirPassCustomMission>;
    const metric: NirPassEditableMetric =
      obj.metric && VALID_METRICS.includes(obj.metric) ? obj.metric : "words";
    const id = String(obj.id || `m_${out.length + 1}`)
      .replace(/[^a-zA-Z0-9_-]/g, "")
      .slice(0, 48);
    if (!id) continue;
    out.push({
      id,
      titleAr: String(obj.titleAr || "").trim().slice(0, 100) || `مهمة ${out.length + 1}`,
      descriptionAr: String(obj.descriptionAr || "").trim().slice(0, 180),
      metric,
      target: Math.max(1, Math.min(10000, Math.floor(Number(obj.target) || 1))),
      points: Math.max(5, Math.min(2000, Math.floor(Number(obj.points) || 40))),
      href:
        typeof obj.href === "string" && obj.href.startsWith("/")
          ? obj.href.slice(0, 80)
          : "/learn",
    });
  }
  return out;
}

export function normalizeNirPassConfig(raw: unknown): NirPassEditableConfig {
  const def = getDefaultNirPassConfig();
  if (!raw || typeof raw !== "object") return def;
  const obj = raw as Record<string, unknown>;

  const updatedAtMs = Math.max(0, Math.floor(Number(obj.updatedAtMs) || 0));
  const launchCutoffMs = Date.UTC(2026, 11, 26, 0, 0, 0);
  const hasExplicitUpdate = updatedAtMs > 0;
  const startDateKey =
    hasExplicitUpdate && isValidDateKeyStr(obj.startDateKey)
      ? obj.startDateKey
      : def.startDateKey;
  const rawEndDateKey =
    hasExplicitUpdate && isValidDateKeyStr(obj.endDateKey)
      ? obj.endDateKey
      : def.endDateKey;
  const endDateKey =
    updatedAtMs < launchCutoffMs && rawEndDateKey < def.endDateKey
      ? def.endDateKey
      : rawEndDateKey;
  const safeEnd = endDateKey >= startDateKey ? endDateKey : addDaysToDateKey(startDateKey, 38);

  const tierOverrides: Record<number, NirPassTierOverride> = {};
  if (obj.tierOverrides && typeof obj.tierOverrides === "object") {
    for (const [k, v] of Object.entries(obj.tierOverrides as Record<string, unknown>)) {
      const tierNum = Math.floor(Number(k));
      if (!Number.isFinite(tierNum) || tierNum < 1 || tierNum > 30) continue;
      if (!v || typeof v !== "object") continue;
      const ov = v as Partial<NirPassTierOverride>;
      const clean: NirPassTierOverride = {};
      if (typeof ov.titleAr === "string" && ov.titleAr.trim()) {
        clean.titleAr = ov.titleAr.trim().slice(0, 80);
      }
      if (typeof ov.subtitleAr === "string" && ov.subtitleAr.trim()) {
        clean.subtitleAr = ov.subtitleAr.trim().slice(0, 120);
      }
      if (Number.isFinite(Number(ov.requiredPoints)) && Number(ov.requiredPoints) > 0) {
        clean.requiredPoints = Math.max(10, Math.min(100000, Math.floor(Number(ov.requiredPoints))));
      }
      if (ov.rewardKind && VALID_REWARD_KINDS.includes(ov.rewardKind)) {
        clean.rewardKind = ov.rewardKind;
      }
      if (Number.isFinite(Number(ov.amount)) && Number(ov.amount) > 0) {
        clean.amount = Math.max(1, Math.min(50000, Math.floor(Number(ov.amount))));
      }
      if (ov.accessTier === "free" || ov.accessTier === "pro" || ov.accessTier === "both") {
        clean.accessTier = ov.accessTier;
      }
      if (Object.keys(clean).length > 0) {
        tierOverrides[tierNum] = clean;
      }
    }
  }

  const explicitUnpublishPostLaunch =
    obj.publishedForAll === false && updatedAtMs >= launchCutoffMs;

  return {
    publishedForAll: !explicitUnpublishPostLaunch,
    seasonId: String(obj.seasonId || def.seasonId)
      .replace(/[^a-zA-Z0-9_-]/g, "")
      .slice(0, 48) || def.seasonId,
    seasonTitle: String(obj.seasonTitle || "").trim().slice(0, 120) || def.seasonTitle,
    seasonSubtitle: String(obj.seasonSubtitle || "").trim().slice(0, 220) || def.seasonSubtitle,
    seasonNotes: String(obj.seasonNotes || "").trim().slice(0, 500),
    startDateKey,
    endDateKey: safeEnd,
    tierOverrides,
    customDailyMissions: sanitizeMissions(obj.customDailyMissions),
    customWeeklyMissions: sanitizeMissions(obj.customWeeklyMissions),
    customSpecialMissions: sanitizeMissions(obj.customSpecialMissions),
    updatedAtMs,
  };
}

let memoryConfig: NirPassEditableConfig | null = null;
let lastSyncMs = 0;
let inFlightSync: Promise<NirPassEditableConfig> | null = null;

export function readCachedNirPassConfig(): NirPassEditableConfig {
  if (memoryConfig) return memoryConfig;
  if (typeof window === "undefined") return getDefaultNirPassConfig();
  try {
    const raw = localStorage.getItem(NIR_PASS_CONFIG_CACHE_KEY);
    if (raw) {
      memoryConfig = normalizeNirPassConfig(JSON.parse(raw));
      return memoryConfig;
    }
    const pubFlag = localStorage.getItem(NIR_PASS_PUBLIC_CACHE_KEY) === "1";
    const def = getDefaultNirPassConfig();
    def.publishedForAll = pubFlag;
    memoryConfig = def;
    return def;
  } catch {
    return getDefaultNirPassConfig();
  }
}

function writeCachedNirPassConfig(cfg: NirPassEditableConfig): void {
  memoryConfig = cfg;
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(NIR_PASS_CONFIG_CACHE_KEY, JSON.stringify(cfg));
    localStorage.setItem(NIR_PASS_PUBLIC_CACHE_KEY, cfg.publishedForAll ? "1" : "0");
  } catch {
    // ignore quota errors
  }
  window.dispatchEvent(new Event(NIR_PASS_CONFIG_EVENT));
  window.dispatchEvent(new Event("nearfa-nir-visibility-change"));
}

function readLastNirSyncAt(): number {
  if (lastSyncMs > 0) return lastSyncMs;
  try {
    const raw = Number(localStorage.getItem(NIR_PASS_SYNC_AT_KEY) || "0");
    if (raw > 0) lastSyncMs = raw;
  } catch {
    // ignore
  }
  return lastSyncMs;
}

function writeLastNirSyncAt(ts = Date.now()): void {
  lastSyncMs = ts;
  try {
    localStorage.setItem(NIR_PASS_SYNC_AT_KEY, String(ts));
  } catch {
    // ignore
  }
}

export async function syncNirPassConfigFromCloud(force = false): Promise<NirPassEditableConfig> {
  const now = Date.now();
  const prevSync = readLastNirSyncAt();
  if (!force && prevSync > 0 && now - prevSync < NIR_PASS_SYNC_TTL_MS) {
    return readCachedNirPassConfig();
  }
  if (!db || isFirestoreBlocked("app_config_nir_pass")) {
    return readCachedNirPassConfig();
  }
  if (inFlightSync) return inFlightSync;

  inFlightSync = (async () => {
    try {
      const bundle = await getPublicAppConfigBundle(force);
      if (bundle?.ok) {
        writeLastNirSyncAt(Date.now());
        if (bundle.nirPass) {
          const normalized = normalizeNirPassConfig(bundle.nirPass);
          writeCachedNirPassConfig(normalized);
          return normalized;
        }
        return readCachedNirPassConfig();
      }

      const snap = await getDoc(doc(db, "app_config", "nir_pass"));
      writeLastNirSyncAt(Date.now());
      if (snap.exists()) {
        const normalized = normalizeNirPassConfig(snap.data());
        writeCachedNirPassConfig(normalized);
        return normalized;
      }
    } catch (err) {
      recordFirestoreError(err, "app_config_nir_pass");
      writeLastNirSyncAt(Date.now());
    }
    return readCachedNirPassConfig();
  })().finally(() => {
    inFlightSync = null;
  });

  return inFlightSync;
}

export async function saveNirPassConfigAdmin(
  user: AuthUser | null,
  input: NirPassEditableConfig,
): Promise<{ config: NirPassEditableConfig; source: "cloud" | "local" }> {
  const fb = auth.currentUser;
  if (!isDeveloperAdmin(user)) {
    throw new Error("هذه الصلاحية مخصّصة لحساب المطوّر فقط.");
  }
  const normalized = normalizeNirPassConfig({
    ...input,
    updatedAtMs: Date.now(),
  });
  writeCachedNirPassConfig(normalized);

  if (!db || !fb || isFirestoreBlocked("app_config_nir_pass")) {
    return { config: normalized, source: "local" };
  }

  // Convert numeric keys to string keys cleanly for Firestore map compatibility
  const tierOverridesMap: Record<string, NirPassTierOverride> = {};
  for (const [k, v] of Object.entries(normalized.tierOverrides)) {
    tierOverridesMap[String(k)] = v;
  }

  try {
    await setDoc(
      doc(db, "app_config", "nir_pass"),
      {
        publishedForAll: normalized.publishedForAll,
        seasonId: normalized.seasonId,
        seasonTitle: normalized.seasonTitle,
        seasonSubtitle: normalized.seasonSubtitle,
        seasonNotes: normalized.seasonNotes,
        startDateKey: normalized.startDateKey,
        endDateKey: normalized.endDateKey,
        tierOverrides: tierOverridesMap,
        customDailyMissions: normalized.customDailyMissions,
        customWeeklyMissions: normalized.customWeeklyMissions,
        customSpecialMissions: normalized.customSpecialMissions,
        updatedAtMs: normalized.updatedAtMs,
        updatedBy: fb.uid,
        updatedAt: serverTimestamp(),
      },
      { merge: false },
    );
    writeLastNirSyncAt(Date.now());
    void invalidateServerPublicBundleCache();
    return { config: normalized, source: "cloud" };
  } catch (err) {
    const kind = recordFirestoreError(err, "app_config_nir_pass");
    if (kind === "permission") {
      throw new Error("قواعد Firestore تحتاج تحديثاً لحفظ إعدادات نير باس.");
    }
    return { config: normalized, source: "local" };
  }
}
