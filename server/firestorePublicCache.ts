import fs from "node:fs";
import path from "node:path";

interface FirebaseClientCfg {
  projectId: string;
  apiKey: string;
  firestoreDatabaseId: string;
}

let resolvedCfg: FirebaseClientCfg | null = null;

function readJsonIfExists(filePath: string): Record<string, unknown> | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, "utf8");
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function getFirebaseConfig(): FirebaseClientCfg | null {
  if (resolvedCfg) return resolvedCfg;
  const rootDir = process.cwd();
  const appletCfg = readJsonIfExists(path.join(rootDir, "firebase-applet-config.json"));
  const canonicalCfg = readJsonIfExists(path.join(rootDir, "src", "config", "permanent-firebase.json"));

  const envPid = process.env.VITE_FIREBASE_PROJECT_ID?.trim();
  const envKey = process.env.VITE_FIREBASE_API_KEY?.trim();
  const envDb = process.env.VITE_FIREBASE_DATABASE_ID?.trim();

  const pick = (src: Record<string, unknown> | null, key: string): string =>
    typeof src?.[key] === "string" ? String(src[key]).trim() : "";

  const canonicalPid = pick(canonicalCfg, "projectId");
  const canonicalDb = pick(canonicalCfg, "firestoreDatabaseId") || "(default)";
  const appletPid = pick(appletCfg, "projectId");
  const appletDb = pick(appletCfg, "firestoreDatabaseId") || canonicalDb;

  let projectId = canonicalPid;
  let apiKey = pick(canonicalCfg, "apiKey");
  let firestoreDatabaseId = canonicalDb;

  if (envPid && envKey && envPid !== "remixed-project-id") {
    projectId = envPid;
    apiKey = envKey;
    firestoreDatabaseId = envDb || canonicalDb;
  } else if (
    appletPid &&
    appletPid === canonicalPid &&
    appletDb === canonicalDb &&
    pick(appletCfg, "apiKey")
  ) {
    projectId = appletPid;
    apiKey = pick(appletCfg, "apiKey");
    firestoreDatabaseId = appletDb;
  }

  if (!projectId || !apiKey || projectId === "remixed-project-id") {
    return null;
  }
  resolvedCfg = { projectId, apiKey, firestoreDatabaseId };
  return resolvedCfg;
}

type FirestoreRestValue = {
  nullValue?: null;
  booleanValue?: boolean;
  integerValue?: string;
  doubleValue?: number;
  timestampValue?: string;
  stringValue?: string;
  arrayValue?: { values?: FirestoreRestValue[] };
  mapValue?: { fields?: Record<string, FirestoreRestValue> };
};

function decodeFirestoreValue(val: FirestoreRestValue | undefined): unknown {
  if (!val || typeof val !== "object") return undefined;
  if ("nullValue" in val) return null;
  if ("booleanValue" in val) return Boolean(val.booleanValue);
  if ("integerValue" in val) {
    const n = Number(val.integerValue);
    return Number.isFinite(n) ? n : 0;
  }
  if ("doubleValue" in val) {
    return Number(val.doubleValue) || 0;
  }
  if ("timestampValue" in val) {
    const ms = Date.parse(String(val.timestampValue || ""));
    return Number.isFinite(ms) ? ms : 0;
  }
  if ("stringValue" in val) {
    return String(val.stringValue ?? "");
  }
  if ("arrayValue" in val) {
    const list = Array.isArray(val.arrayValue?.values) ? val.arrayValue.values : [];
    return list.map((item) => decodeFirestoreValue(item));
  }
  if ("mapValue" in val) {
    return decodeFirestoreFields(val.mapValue?.fields);
  }
  return undefined;
}

function decodeFirestoreFields(
  fields: Record<string, FirestoreRestValue> | undefined,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (!fields || typeof fields !== "object") return out;
  for (const [k, v] of Object.entries(fields)) {
    const decoded = decodeFirestoreValue(v);
    if (decoded !== undefined) {
      out[k] = decoded;
    }
  }
  return out;
}

async function fetchPublicFirestoreDoc(
  docPath: string,
): Promise<{ exists: boolean; data: Record<string, unknown> | null } | null> {
  const cfg = getFirebaseConfig();
  if (!cfg) return null;
  const cleanPath = docPath.replace(/^\/+/, "");
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    cfg.projectId,
  )}/databases/${encodeURIComponent(cfg.firestoreDatabaseId)}/documents/${cleanPath}?key=${encodeURIComponent(
    cfg.apiKey,
  )}`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 3800);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (res.status === 404) {
      return { exists: false, data: null };
    }
    if (!res.ok) return null;
    const json = (await res.json()) as {
      fields?: Record<string, FirestoreRestValue>;
    };
    return {
      exists: true,
      data: decodeFirestoreFields(json.fields),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export interface PublicAppConfigBundle {
  syncSignals: Record<string, unknown> | null;
  nirPass: Record<string, unknown> | null;
  dailyMissions: Record<string, unknown> | null;
  fetchedAtMs: number;
}

const PUBLIC_BUNDLE_TTL_MS = 15 * 60 * 1000;
let cachedPublicBundle: { at: number; data: PublicAppConfigBundle } | null = null;
let inFlightPublicBundle: Promise<PublicAppConfigBundle | null> | null = null;

export function invalidatePublicAppConfigCache(): void {
  cachedPublicBundle = null;
}

export async function getCachedPublicAppConfigBundle(): Promise<PublicAppConfigBundle | null> {
  const now = Date.now();
  if (cachedPublicBundle && now - cachedPublicBundle.at < PUBLIC_BUNDLE_TTL_MS) {
    return cachedPublicBundle.data;
  }
  if (inFlightPublicBundle) return inFlightPublicBundle;

  inFlightPublicBundle = (async () => {
    const [sigRes, nirRes, dailyRes] = await Promise.all([
      fetchPublicFirestoreDoc("app_config/sync_signals"),
      fetchPublicFirestoreDoc("app_config/nir_pass"),
      fetchPublicFirestoreDoc("app_config/daily_missions"),
    ]);

    if (!sigRes && !nirRes && !dailyRes) {
      return cachedPublicBundle?.data ?? null;
    }

    const bundle: PublicAppConfigBundle = {
      syncSignals: sigRes?.data ?? cachedPublicBundle?.data.syncSignals ?? null,
      nirPass: nirRes?.data ?? cachedPublicBundle?.data.nirPass ?? null,
      dailyMissions: dailyRes?.data ?? cachedPublicBundle?.data.dailyMissions ?? null,
      fetchedAtMs: Date.now(),
    };
    cachedPublicBundle = { at: bundle.fetchedAtMs, data: bundle };
    return bundle;
  })().finally(() => {
    inFlightPublicBundle = null;
  });

  return inFlightPublicBundle;
}

export interface CachedFsLeaderboardEntry {
  userId: string;
  dateKey: string;
  displayName: string;
  avatarUrl?: string;
  learningLang: string;
  activeSeconds: number;
  updatedAtMs: number;
}

const LB_TODAY_CACHE_TTL_MS = 30 * 60 * 1000;
const LB_PAST_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const lbDayCache = new Map<string, { at: number; entries: CachedFsLeaderboardEntry[] }>();
const lbDayInFlight = new Map<string, Promise<CachedFsLeaderboardEntry[] | null>>();

export function invalidateLeaderboardFsCache(dateKey?: string): void {
  if (dateKey) {
    lbDayCache.delete(dateKey);
  } else {
    lbDayCache.clear();
  }
}

export async function getCachedFirestoreLeaderboardDay(
  dateKey: string,
  todayDateKey: string,
  force = false,
): Promise<CachedFsLeaderboardEntry[] | null> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return null;
  const isToday = dateKey === todayDateKey;
  const ttlMs = isToday ? LB_TODAY_CACHE_TTL_MS : LB_PAST_CACHE_TTL_MS;

  const existing = lbDayCache.get(dateKey);
  if (!force && existing && Date.now() - existing.at < ttlMs) {
    return existing.entries;
  }

  const inflight = !force ? lbDayInFlight.get(dateKey) : undefined;
  if (inflight) return inflight;

  const task = (async (): Promise<CachedFsLeaderboardEntry[] | null> => {
    const cfg = getFirebaseConfig();
    if (!cfg) return existing?.entries ?? null;

    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      cfg.projectId,
    )}/databases/${encodeURIComponent(cfg.firestoreDatabaseId)}/documents/leaderboard_days/${encodeURIComponent(
      dateKey,
    )}:runQuery?key=${encodeURIComponent(cfg.apiKey)}`;

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4500);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: ctrl.signal,
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId: "entries" }],
            where: {
              fieldFilter: {
                field: { fieldPath: "isPublic" },
                op: "EQUAL",
                value: { booleanValue: true },
              },
            },
            limit: 300,
          },
        }),
      });
      if (!res.ok) {
        return existing?.entries ?? null;
      }
      const rows = (await res.json()) as Array<{
        document?: { name?: string; fields?: Record<string, FirestoreRestValue> };
      }>;
      if (!Array.isArray(rows)) {
        return existing?.entries ?? null;
      }

      const entries: CachedFsLeaderboardEntry[] = [];
      for (const row of rows) {
        const docNode = row?.document;
        if (!docNode?.fields) continue;
        const data = decodeFirestoreFields(docNode.fields);
        const docId = String(docNode.name || "").split("/").pop() || "";
        const userId = String(data.userId ?? docId).trim();
        const activeSeconds = Math.min(86400, Math.floor(Number(data.activeSeconds) || 0));
        if (!userId || userId === "guest" || activeSeconds < 1) continue;
        const displayName =
          typeof data.displayName === "string" && data.displayName.trim()
            ? data.displayName.trim().slice(0, 40)
            : "متعلّم nearfa";
        const avatarUrl =
          typeof data.avatarUrl === "string" &&
          data.avatarUrl.length > 0 &&
          data.avatarUrl.length <= 16_000
            ? data.avatarUrl
            : undefined;
        const learningLang =
          typeof data.learningLang === "string" && /^[a-z]{2,4}(-[a-z]{2,4})?$/.test(data.learningLang)
            ? data.learningLang
            : "en";
        const updatedAtMs = Math.max(0, Math.floor(Number(data.updatedAt) || 0));
        entries.push({
          userId,
          dateKey,
          displayName,
          ...(avatarUrl ? { avatarUrl } : {}),
          learningLang,
          activeSeconds,
          updatedAtMs,
        });
      }

      lbDayCache.set(dateKey, { at: Date.now(), entries });
      if (lbDayCache.size > 45) {
        const oldestKey = lbDayCache.keys().next().value;
        if (oldestKey) lbDayCache.delete(oldestKey);
      }
      return entries;
    } catch {
      return existing?.entries ?? null;
    } finally {
      clearTimeout(timer);
    }
  })().finally(() => {
    if (lbDayInFlight.get(dateKey) === task) {
      lbDayInFlight.delete(dateKey);
    }
  });

  if (!force) {
    lbDayInFlight.set(dateKey, task);
  }
  return task;
}

export interface CachedFirestoreDocRow {
  id: string;
  data: Record<string, unknown>;
}

async function runPublicCollectionQuery(
  structuredQuery: Record<string, unknown>,
  timeoutMs = 4500,
): Promise<CachedFirestoreDocRow[] | null> {
  const cfg = getFirebaseConfig();
  if (!cfg) return null;

  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    cfg.projectId,
  )}/databases/${encodeURIComponent(cfg.firestoreDatabaseId)}/documents:runQuery?key=${encodeURIComponent(
    cfg.apiKey,
  )}`;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: ctrl.signal,
      body: JSON.stringify({ structuredQuery }),
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<{
      document?: { name?: string; fields?: Record<string, FirestoreRestValue> };
    }>;
    if (!Array.isArray(rows)) return null;

    const out: CachedFirestoreDocRow[] = [];
    for (const row of rows) {
      const docNode = row?.document;
      if (!docNode?.fields) continue;
      const id = String(docNode.name || "").split("/").pop() || "";
      if (!id) continue;
      out.push({ id, data: decodeFirestoreFields(docNode.fields) });
    }
    return out;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// ---------- Channel Ads Cache (7-day TTL; invalidated immediately on dev save/delete) ----------
const CHANNEL_ADS_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
let cachedChannelAds: { at: number; docs: CachedFirestoreDocRow[] } | null = null;
let inFlightChannelAds: Promise<{ docs: CachedFirestoreDocRow[]; fetchedAtMs: number } | null> | null = null;

export function invalidateChannelAdsServerCache(): void {
  cachedChannelAds = null;
}

export async function getCachedPublicChannelAds(
  force = false,
): Promise<{ docs: CachedFirestoreDocRow[]; fetchedAtMs: number } | null> {
  if (!force && cachedChannelAds && Date.now() - cachedChannelAds.at < CHANNEL_ADS_CACHE_TTL_MS) {
    return { docs: cachedChannelAds.docs, fetchedAtMs: cachedChannelAds.at };
  }
  if (!force && inFlightChannelAds) return inFlightChannelAds;

  const task = (async () => {
    const docs = await runPublicCollectionQuery({
      from: [{ collectionId: "channel_ads" }],
      where: {
        fieldFilter: {
          field: { fieldPath: "status" },
          op: "EQUAL",
          value: { stringValue: "published" },
        },
      },
      limit: 50,
    });
    if (docs === null) {
      return cachedChannelAds
        ? { docs: cachedChannelAds.docs, fetchedAtMs: cachedChannelAds.at }
        : null;
    }
    const at = Date.now();
    cachedChannelAds = { at, docs };
    return { docs, fetchedAtMs: at };
  })().finally(() => {
    if (inFlightChannelAds === task) inFlightChannelAds = null;
  });

  if (!force) inFlightChannelAds = task;
  return task;
}

// ---------- Public Events Cache (60-min TTL; invalidated immediately on dev save/delete) ----------
const PUBLIC_EVENTS_CACHE_TTL_MS = 60 * 60 * 1000;
let cachedPublicEvents: { at: number; docs: CachedFirestoreDocRow[] } | null = null;
let inFlightPublicEvents: Promise<{ docs: CachedFirestoreDocRow[]; fetchedAtMs: number } | null> | null = null;

export function invalidatePublicEventsServerCache(): void {
  cachedPublicEvents = null;
}

export async function getCachedPublicAppEvents(
  force = false,
): Promise<{ docs: CachedFirestoreDocRow[]; fetchedAtMs: number } | null> {
  if (!force && cachedPublicEvents && Date.now() - cachedPublicEvents.at < PUBLIC_EVENTS_CACHE_TTL_MS) {
    return { docs: cachedPublicEvents.docs, fetchedAtMs: cachedPublicEvents.at };
  }
  if (!force && inFlightPublicEvents) return inFlightPublicEvents;

  const task = (async () => {
    const docs = await runPublicCollectionQuery({
      from: [{ collectionId: "app_events" }],
      where: {
        compositeFilter: {
          op: "AND",
          filters: [
            {
              fieldFilter: {
                field: { fieldPath: "status" },
                op: "EQUAL",
                value: { stringValue: "published" },
              },
            },
            {
              fieldFilter: {
                field: { fieldPath: "visibility" },
                op: "EQUAL",
                value: { stringValue: "all" },
              },
            },
          ],
        },
      },
      limit: 30,
    });
    if (docs === null) {
      return cachedPublicEvents
        ? { docs: cachedPublicEvents.docs, fetchedAtMs: cachedPublicEvents.at }
        : null;
    }
    const at = Date.now();
    cachedPublicEvents = { at, docs };
    return { docs, fetchedAtMs: at };
  })().finally(() => {
    if (inFlightPublicEvents === task) inFlightPublicEvents = null;
  });

  if (!force) inFlightPublicEvents = task;
  return task;
}

// ---------- Published Community Stories Cache (60-min TTL; throttled invalidation) ----------
const COMMUNITY_STORIES_SERVER_TTL_MS = 60 * 60 * 1000;
const COMMUNITY_STORIES_INVALIDATE_COOLDOWN_MS = 60 * 1000;
let lastStoriesInvalidateMs = 0;
let cachedCommunityStories: {
  at: number;
  googleDocs: CachedFirestoreDocRow[];
  quickDocs: CachedFirestoreDocRow[];
} | null = null;
let inFlightCommunityStories: Promise<{
  googleDocs: CachedFirestoreDocRow[];
  quickDocs: CachedFirestoreDocRow[];
  fetchedAtMs: number;
} | null> | null = null;

export function invalidateCommunityStoriesServerCache(force = false): void {
  const now = Date.now();
  if (!force && now - lastStoriesInvalidateMs < COMMUNITY_STORIES_INVALIDATE_COOLDOWN_MS) {
    return;
  }
  lastStoriesInvalidateMs = now;
  cachedCommunityStories = null;
}

export async function getCachedPublicCommunityStories(
  force = false,
): Promise<{
  googleDocs: CachedFirestoreDocRow[];
  quickDocs: CachedFirestoreDocRow[];
  fetchedAtMs: number;
} | null> {
  if (
    !force &&
    cachedCommunityStories &&
    Date.now() - cachedCommunityStories.at < COMMUNITY_STORIES_SERVER_TTL_MS
  ) {
    return {
      googleDocs: cachedCommunityStories.googleDocs,
      quickDocs: cachedCommunityStories.quickDocs,
      fetchedAtMs: cachedCommunityStories.at,
    };
  }
  if (!force && inFlightCommunityStories) return inFlightCommunityStories;

  const task = (async () => {
    const [googleDocs, quickDocs] = await Promise.all([
      runPublicCollectionQuery({
        from: [{ collectionId: "community_stories" }],
        where: {
          fieldFilter: {
            field: { fieldPath: "isPublished" },
            op: "EQUAL",
            value: { booleanValue: true },
          },
        },
        limit: 60,
      }),
      runPublicCollectionQuery({
        from: [{ collectionId: "community_stories_quick" }],
        where: {
          fieldFilter: {
            field: { fieldPath: "isPublished" },
            op: "EQUAL",
            value: { booleanValue: true },
          },
        },
        limit: 60,
      }),
    ]);

    if (googleDocs === null && quickDocs === null) {
      return cachedCommunityStories
        ? {
            googleDocs: cachedCommunityStories.googleDocs,
            quickDocs: cachedCommunityStories.quickDocs,
            fetchedAtMs: cachedCommunityStories.at,
          }
        : null;
    }

    const at = Date.now();
    cachedCommunityStories = {
      at,
      googleDocs: googleDocs ?? cachedCommunityStories?.googleDocs ?? [],
      quickDocs: quickDocs ?? cachedCommunityStories?.quickDocs ?? [],
    };
    return {
      googleDocs: cachedCommunityStories.googleDocs,
      quickDocs: cachedCommunityStories.quickDocs,
      fetchedAtMs: at,
    };
  })().finally(() => {
    if (inFlightCommunityStories === task) inFlightCommunityStories = null;
  });

  if (!force) inFlightCommunityStories = task;
  return task;
}
