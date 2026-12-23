import { useEffect, useState } from "react";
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
    titleAr: "التخصصات الـ 250 ومسار أوكسفورد والتشريح 3D",
    summaryAr: "مسار أوكسفورد 5000، جميع التخصصات الطبية والمهنية والأكاديمية، والتشريح ثلاثي الأبعاد.",
    prefixes: ["/oxford-path", "/oxford/", "/specialties", "/medical", "/anatomy"],
  },
];

const ALWAYS_UNLOCKED_PREFIXES = [
  "/",
  "/learn",
  "/lesson/",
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
  const rule = getFeatureRuleForPath(pathname);
  const requiredLevel = rule?.requiredLevel ?? 1;
  const isUnlocked = levelProgress.level >= requiredLevel;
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
  };
}
