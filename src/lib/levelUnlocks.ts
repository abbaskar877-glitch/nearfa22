import { useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { auth, db, hasFirebaseCloudAccess, isFirestoreBlocked, recordFirestoreError } from "./firebase";
import { totalXpForLevel, useLevelProgress } from "./levelSystem";

export interface FeatureUnlockRule {
  id: string;
  requiredLevel: number;
  titleAr: string;
  summaryAr: string;
  prefixes: string[];
}

export const DEV_UNLOCK_BYPASS_EVENT = "nearfa-dev-unlock-bypass-change";
const DEV_UNLOCK_BYPASS_KEY = "nearfa-dev-unlock-bypass-v1";
export const USER_OVERRIDES_STORAGE_KEY = "nearfa-user-overrides-v1";
export const USER_OVERRIDES_EVENT = "nearfa-user-overrides-change";
const USER_OVERRIDES_SYNC_SESSION_KEY = "nearfa-user-overrides-synced-uid";
const USER_OVERRIDES_SYNC_META_KEY = "nearfa-user-overrides-sync-meta-v1";
const USER_OVERRIDES_SYNC_TTL_MS = 24 * 60 * 60_000;

export interface UserFeatureOverrides {
  userId?: string;
  overrideLevel: number | null;
  unlockAllFeatures: boolean;
  unlockedFeatures: string[];
  updatedAt?: number;
}

const VALID_RULE_IDS = new Set([
  "stories",
  "listening-review",
  "podcasts-grammar",
  "videos-cinema",
  "practical-tools",
  "ai-tracks",
  "mastery-specialties",
]);

export function sanitizeUserOverrides(raw: unknown): UserFeatureOverrides {
  if (!raw || typeof raw !== "object") {
    return { overrideLevel: null, unlockAllFeatures: false, unlockedFeatures: [] };
  }
  const obj = raw as Record<string, unknown>;
  const rawLevel = Number(obj.overrideLevel);
  const overrideLevel =
    obj.overrideLevel !== null &&
    obj.overrideLevel !== undefined &&
    Number.isFinite(rawLevel) &&
    rawLevel >= 1 &&
    rawLevel <= 50
      ? Math.floor(rawLevel)
      : null;
  const unlockAllFeatures = Boolean(obj.unlockAllFeatures);
  const unlockedFeatures = Array.isArray(obj.unlockedFeatures)
    ? Array.from(
        new Set(
          obj.unlockedFeatures.filter(
            (id): id is string => typeof id === "string" && VALID_RULE_IDS.has(id),
          ),
        ),
      )
    : [];
  return {
    ...(typeof obj.userId === "string" ? { userId: obj.userId } : {}),
    overrideLevel,
    unlockAllFeatures,
    unlockedFeatures,
    ...(typeof obj.updatedAt === "number" ? { updatedAt: obj.updatedAt } : {}),
  };
}

export function readCachedUserOverrides(): UserFeatureOverrides {
  if (typeof window === "undefined") {
    return { overrideLevel: null, unlockAllFeatures: false, unlockedFeatures: [] };
  }
  try {
    const raw = localStorage.getItem(USER_OVERRIDES_STORAGE_KEY);
    if (!raw) return { overrideLevel: null, unlockAllFeatures: false, unlockedFeatures: [] };
    return sanitizeUserOverrides(JSON.parse(raw));
  } catch {
    return { overrideLevel: null, unlockAllFeatures: false, unlockedFeatures: [] };
  }
}

export function writeCachedUserOverrides(overrides: UserFeatureOverrides): void {
  if (typeof window === "undefined") return;
  try {
    const clean = sanitizeUserOverrides(overrides);
    localStorage.setItem(USER_OVERRIDES_STORAGE_KEY, JSON.stringify(clean));
    window.dispatchEvent(new Event(USER_OVERRIDES_EVENT));
  } catch {
    // ignore storage errors
  }
}

export async function syncMyUserOverrides(uid: string | null | undefined): Promise<void> {
  if (!uid || typeof window === "undefined") return;
  const fb = auth?.currentUser;
  if (!db || !fb || fb.uid !== uid || !hasFirebaseCloudAccess(fb) || isFirestoreBlocked("user_overrides")) {
    return;
  }
  try {
    if (sessionStorage.getItem(USER_OVERRIDES_SYNC_SESSION_KEY) === uid) {
      return;
    }
    const rawMeta = localStorage.getItem(USER_OVERRIDES_SYNC_META_KEY);
    if (rawMeta) {
      const parsed = JSON.parse(rawMeta) as { uid?: unknown; at?: unknown };
      if (
        parsed.uid === uid &&
        typeof parsed.at === "number" &&
        Date.now() - parsed.at < USER_OVERRIDES_SYNC_TTL_MS
      ) {
        sessionStorage.setItem(USER_OVERRIDES_SYNC_SESSION_KEY, uid);
        return;
      }
    }
    sessionStorage.setItem(USER_OVERRIDES_SYNC_SESSION_KEY, uid);
  } catch {
    // continue
  }
  try {
    const snap = await getDoc(doc(db, "user_overrides", uid));
    try {
      localStorage.setItem(
        USER_OVERRIDES_SYNC_META_KEY,
        JSON.stringify({ uid, at: Date.now() }),
      );
    } catch {
      // ignore storage errors
    }
    if (snap.exists()) {
      const data = snap.data() as Record<string, unknown>;
      writeCachedUserOverrides({
        userId: uid,
        overrideLevel: typeof data.overrideLevel === "number" ? data.overrideLevel : null,
        unlockAllFeatures: Boolean(data.unlockAllFeatures),
        unlockedFeatures: Array.isArray(data.unlockedFeatures)
          ? (data.unlockedFeatures as string[])
          : [],
        updatedAt: Date.now(),
      });
    } else {
      writeCachedUserOverrides({
        userId: uid,
        overrideLevel: null,
        unlockAllFeatures: false,
        unlockedFeatures: [],
        updatedAt: Date.now(),
      });
    }
  } catch (err) {
    recordFirestoreError(err, "user_overrides");
    try {
      localStorage.setItem(
        USER_OVERRIDES_SYNC_META_KEY,
        JSON.stringify({ uid, at: Date.now() }),
      );
    } catch {
      // ignore storage errors
    }
    // offline or rules pending; keep cached value
  }
}

export function useUserFeatureOverrides(): UserFeatureOverrides {
  const [overrides, setOverrides] = useState<UserFeatureOverrides>(() => readCachedUserOverrides());
  useEffect(() => {
    const sync = () => setOverrides(readCachedUserOverrides());
    window.addEventListener(USER_OVERRIDES_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(USER_OVERRIDES_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return overrides;
}

export function isRuleUnlockedWithOverrides(
  ruleId: string | null,
  level: number,
  requiredLevel: number,
  overrides: UserFeatureOverrides,
): boolean {
  if (!ruleId) return true;
  if (overrides.unlockAllFeatures) return true;
  if (overrides.unlockedFeatures.includes(ruleId)) return true;
  const effectiveLevel =
    overrides.overrideLevel !== null ? Math.max(level, overrides.overrideLevel) : level;
  return effectiveLevel >= requiredLevel;
}

/**
 * Progressive feature-unlocking schedule from Level 1 to Level 8.
 * - Level 1: Learning Path (/learn, /lesson, /level-zero), Words (/words), Sentences (/sentences, /survival),
 *            Notebook (/notebook), Placement (/placement), Daily Check-in, Profile/Settings/Goals/Guide.
 * - Level 2: Stories & Novels (/stories, /story, /path-story, /illustrated-stories).
 * - Levels 3–8: Remaining sections unlock smoothly until Level 8 opens everything!
 */
export const FEATURE_UNLOCK_RULES: FeatureUnlockRule[] = [
  {
    id: "stories",
    requiredLevel: 2,
    titleAr: "القصص والروايات",
    summaryAr: "مكتبة القصص المتدرّجة، القصص المصوّرة، وكتابة ونشر القصص.",
    prefixes: [
      "/stories",
      "/story/",
      "/path-story/",
      "/illustrated-stories",
    ],
  },
  {
    id: "listening-review",
    requiredLevel: 3,
    titleAr: "الاستماع والمراجعة والكتابة",
    summaryAr: "مقاطع الاستماع اليومية، المراجعة الذكية، الخط، الإملاء السريع والكتابة.",
    prefixes: ["/listening", "/review", "/tracing", "/spelling", "/dictation"],
  },
  {
    id: "podcasts-grammar",
    requiredLevel: 4,
    titleAr: "البودكاست والقواعد",
    summaryAr: "180 حلقة بودكاست متدرجة، القواعد الشاملة، والمتشابهات اللغوية.",
    prefixes: ["/podcasts", "/grammar", "/confusables"],
  },
  {
    id: "videos-cinema",
    requiredLevel: 5,
    titleAr: "الكرتون والأفلام وفيديوهات التحدث",
    summaryAr: "المقاطع الكرتونية المترجمة، مشاهد الأفلام، وتدريبات التحدث بالفيديو.",
    prefixes: ["/cartoons", "/cartoon/", "/real-cartoon/", "/movies", "/speaking-videos"],
  },
  {
    id: "practical-tools",
    requiredLevel: 6,
    titleAr: "الأدوات العملية والمفردات التفاعلية",
    summaryAr: "مفردات الأماكن، مختبر الأفعال، مصنع الجمل، التعابير، المترجم وعدسة الكاميرا.",
    prefixes: [
      "/places",
      "/verbs-lab",
      "/sentence-builder",
      "/idioms",
      "/translate",
      "/vision-vocab",
    ],
  },
  {
    id: "ai-tracks",
    requiredLevel: 7,
    titleAr: "المعلّم الذكي والمحادثة والمسارات الخاصة",
    summaryAr: "المعلّم الذكي، مكالمة نا وني، مواقف المحادثة، التوب 300، علّم طفلك، المناهج، ولغة الإشارة.",
    prefixes: [
      "/ai-coach",
      "/ni-na-call",
      "/roleplay",
      "/top-300",
      "/kids",
      "/school",
      "/sign-language",
    ],
  },
  {
    id: "mastery-specialties",
    requiredLevel: 8,
    titleAr: "التخصصات الـ 250 والتشريح 3D",
    summaryAr: "جميع التخصصات الطبية والمهنية والأكاديمية، والتشريح ثلاثي الأبعاد.",
    prefixes: ["/specialties", "/medical", "/anatomy"],
  },
];

const ALWAYS_UNLOCKED_PREFIXES = [
  "/",
  "/oxford-path",
  "/oxford/",
  "/learn",
  "/lesson/",
  "/stories-path",
  "/level-zero",
  "/words",
  "/sentences",
  "/survival",
  "/notebook",
  "/placement",
  "/profile",
  "/settings",
  "/goals",
  "/guide",
  "/nir-pass",
  "/events",
  "/dev",
];

function normalizePath(pathname: string): string {
  const clean = (pathname || "/").split("?")[0].split("#")[0].trim();
  return clean || "/";
}

function matchesPrefix(pathname: string, prefix: string): boolean {
  if (prefix === "/") return pathname === "/";
  if (prefix.endsWith("/")) return pathname.startsWith(prefix);
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function getFeatureRuleForPath(pathname: string): FeatureUnlockRule | null {
  const clean = normalizePath(pathname);
  if (clean === "/") return null;
  for (const allow of ALWAYS_UNLOCKED_PREFIXES) {
    if (allow !== "/" && matchesPrefix(clean, allow)) {
      return null;
    }
  }
  for (const rule of FEATURE_UNLOCK_RULES) {
    for (const prefix of rule.prefixes) {
      if (matchesPrefix(clean, prefix)) {
        return rule;
      }
    }
  }
  return null;
}

export function getRequiredLevelForPath(pathname: string): number {
  return getFeatureRuleForPath(pathname)?.requiredLevel ?? 1;
}

export function isPathUnlockedForLevel(pathname: string, accountLevel: number): boolean {
  const req = getRequiredLevelForPath(pathname);
  return accountLevel >= req;
}

export function getXpNeededForLevel(level: number): number {
  return totalXpForLevel(level);
}

export function readDevUnlockBypass(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return sessionStorage.getItem(DEV_UNLOCK_BYPASS_KEY) === "1";
  } catch {
    return false;
  }
}

export function setDevUnlockBypass(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    if (enabled) sessionStorage.setItem(DEV_UNLOCK_BYPASS_KEY, "1");
    else sessionStorage.removeItem(DEV_UNLOCK_BYPASS_KEY);
    window.dispatchEvent(new Event(DEV_UNLOCK_BYPASS_EVENT));
  } catch {
    // ignore storage errors
  }
}

export function useDevUnlockBypass(): [boolean, (next: boolean) => void] {
  const [bypass, setBypassState] = useState<boolean>(() => readDevUnlockBypass());

  useEffect(() => {
    const sync = () => setBypassState(readDevUnlockBypass());
    window.addEventListener(DEV_UNLOCK_BYPASS_EVENT, sync);
    return () => window.removeEventListener(DEV_UNLOCK_BYPASS_EVENT, sync);
  }, []);

  return [bypass, setDevUnlockBypass];
}

export function useRouteUnlockStatus(pathname: string) {
  const levelProgress = useLevelProgress();
  const overrides = useUserFeatureOverrides();
  const rule = getFeatureRuleForPath(pathname);
  const requiredLevel = rule?.requiredLevel ?? 1;
  const isUnlocked = isRuleUnlockedWithOverrides(
    rule?.id ?? null,
    levelProgress.level,
    requiredLevel,
    overrides,
  );
  const requiredXp = getXpNeededForLevel(requiredLevel);
  const xpRemaining = Math.max(0, requiredXp - levelProgress.totalXp);

  return {
    rule,
    requiredLevel,
    currentLevel: levelProgress.level,
    totalXp: levelProgress.totalXp,
    requiredXp,
    xpRemaining,
    isUnlocked,
    overrides,
  };
}
