import {
  collection,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
} from "firebase/firestore";
import { getTodayDateKey } from "./analytics";
import {
  auth,
  clearFirestorePermissionBlock,
  db,
  isFirestoreBlocked,
  recordFirestoreError,
} from "./firebase";
import { sanitizeUserOverrides } from "./levelUnlocks";
import { fetchWithAdminToken } from "./moderationAdmin";
import type { StudyBreakdown } from "./realStudyTracker";
import type { UserSubscription } from "./subscriptions";
import { computeDeterministicHandle } from "./userHandle";

export interface AdminUserDirectoryItem {
  userId: string;
  displayName: string;
  handle?: string;
  avatarUrl?: string;
  coverSrc?: string;
  accountType: "google" | "quick";
  activeLang: string;
  xp: number;
  level: number;
  completedStages: number;
  streakDays: number;
  dailyCheckInStreak: number;
  dailyCheckInLastDate: string | null;
  dailyCheckInTotal: number;
  nirPassPoints: number;
  nirPassTier: number;
  nirPassClaimedMissions: number;
  goalsTodayXp: number;
  goalsTodayStages: number;
  goalsTodayWordsSentences: number;
  goalsTodayStoriesPodcasts: number;
  goalsTodayReviews: number;
  goalsTotalXp: number;
  goalsActiveDays: number;
  overrideLevel: number | null;
  unlockAllFeatures: boolean;
  unlockedFeatures: string[];
  todayStudySeconds: number;
  isPro: boolean;
  plan: string;
  isBanned: boolean;
  lastSeenAt: number;
}

export interface AdminInspectedLanguage {
  lang: string;
  completedStages: number;
  totalStars: number;
  placementLevel?: string;
  activeDays: number;
}

export interface AdminInspectedUser {
  userId: string;
  displayName: string;
  avatarUrl?: string;
  coverSrc?: string;
  accountType: "google" | "quick";
  /** Privacy guarantee: user email is never fetched or exposed to admin */
  emailHidden: true;
  activeLang: string;
  learningLangs: string[];
  dailyGoal: number;
  xp: number;
  level: number;
  completedStages: number;
  totalStars: number;
  streakDays: number;
  dailyCheckInStreak: number;
  dailyCheckInLastDate: string | null;
  dailyCheckInTotal: number;
  nirPassPoints: number;
  nirPassTier: number;
  nirPassClaimedMissions: number;
  goalsTodayXp: number;
  goalsTodayStages: number;
  goalsTodayWordsSentences: number;
  goalsTodayStoriesPodcasts: number;
  goalsTodayReviews: number;
  goalsTotalXp: number;
  goalsActiveDays: number;
  overrideLevel: number | null;
  unlockAllFeatures: boolean;
  unlockedFeatures: string[];
  reviewCount: number;
  storiesReadCount: number;
  publishedStoriesCount: number;
  activeDaysCount: number;
  languagesDetail: AdminInspectedLanguage[];
  todayStudySeconds: number;
  recent7DaysStudySeconds: number;
  todayBreakdown: StudyBreakdown;
  dailyHistory: Array<{ dateKey: string; activeSeconds: number }>;
  subscription: UserSubscription | null;
  isBanned: boolean;
  banReason: string;
  supportMessageCount: number;
  lastProgressSyncAt: number;
  lastStudyAt: number;
  lastSupportAt: number;
}

const QUICK_ID_RE = /^u_[a-zA-Z0-9_-]{8,78}$/;
const VALID_UID_RE = /^[a-zA-Z0-9_-]{3,128}$/;

function sanitizeName(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.replace(/@.*/g, "").replace(/[\r\n\t]+/g, " ").trim().slice(0, 40);
}

function toMs(val: unknown): number {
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
  return 0;
}

function extractProgressDocSummary(
  data: Record<string, unknown>,
  todayKey = getTodayDateKey(),
) {
  const activeLang = typeof data.activeLang === "string" ? data.activeLang : "en";
  const learningLangs = Array.isArray(data.learningLangs)
    ? data.learningLangs.filter((x): x is string => typeof x === "string")
    : [];
  const dailyGoal = Math.max(0, Math.floor(Number(data.dailyGoal) || 0));
  const summary =
    data.summary && typeof data.summary === "object"
      ? (data.summary as Record<string, unknown>)
      : {};
  const pathByLang =
    data.pathByLang && typeof data.pathByLang === "object"
      ? (data.pathByLang as Record<string, Record<string, unknown>>)
      : {};
  const activityDaysByLang =
    data.activityDaysByLang && typeof data.activityDaysByLang === "object"
      ? (data.activityDaysByLang as Record<string, unknown>)
      : {};
  const placementByLang =
    data.placementByLang && typeof data.placementByLang === "object"
      ? (data.placementByLang as Record<string, Record<string, unknown>>)
      : {};
  const reviewItems = Array.isArray(data.reviewItems) ? data.reviewItems : [];
  const storyPositions =
    data.storyPositions && typeof data.storyPositions === "object"
      ? (data.storyPositions as Record<string, unknown>)
      : {};

  const langSet = new Set<string>([
    activeLang,
    ...learningLangs,
    ...Object.keys(pathByLang),
    ...Object.keys(activityDaysByLang),
  ]);

  const allDays = new Set<string>();
  const languagesDetail: AdminInspectedLanguage[] = [];
  let calcStages = 0;
  let calcStars = 0;

  for (const lang of langSet) {
    if (!lang) continue;
    const stagesMap = pathByLang[lang];
    let langStages = 0;
    let langStars = 0;
    if (stagesMap && typeof stagesMap === "object") {
      for (const st of Object.values(stagesMap)) {
        if (st && typeof st === "object") {
          const rec = st as Record<string, unknown>;
          const stars = Math.max(0, Math.floor(Number(rec.stars) || 0));
          const completed = Boolean(rec.completed) || stars > 0;
          if (completed) langStages += 1;
          langStars += stars;
        }
      }
    }
    const daysArr = Array.isArray(activityDaysByLang[lang])
      ? (activityDaysByLang[lang] as unknown[]).filter((d): d is string => typeof d === "string")
      : [];
    daysArr.forEach((d) => allDays.add(d));
    const plc = placementByLang[lang];
    const placementLevel =
      plc && typeof plc.level === "string"
        ? plc.level
        : plc && typeof plc.cefr === "string"
          ? plc.cefr
          : undefined;

    calcStages += langStages;
    calcStars += langStars;
    if (lang === activeLang || langStages > 0 || daysArr.length > 0 || learningLangs.includes(lang)) {
      languagesDetail.push({
        lang,
        completedStages: langStages,
        totalStars: langStars,
        ...(placementLevel ? { placementLevel } : {}),
        activeDays: daysArr.length,
      });
    }
  }

  languagesDetail.sort((a, b) => b.completedStages - a.completedStages || b.activeDays - a.activeDays);

  const rawCheckIn =
    data.dailyCheckIn && typeof data.dailyCheckIn === "object"
      ? (data.dailyCheckIn as Record<string, unknown>)
      : {};
  const dailyCheckInStreak = Math.max(0, Math.floor(Number(rawCheckIn.streak) || 0));
  const dailyCheckInTotal = Math.max(0, Math.floor(Number(rawCheckIn.totalClaims) || 0));
  const dailyCheckInLastDate =
    typeof rawCheckIn.lastClaimDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(rawCheckIn.lastClaimDate)
      ? rawCheckIn.lastClaimDate
      : null;

  const cartoonProgress =
    data.cartoonProgress && typeof data.cartoonProgress === "object"
      ? (data.cartoonProgress as Record<string, unknown>)
      : {};
  const nirPassObj =
    cartoonProgress["nearfa-nir-pass-v1"] &&
    typeof cartoonProgress["nearfa-nir-pass-v1"] === "object"
      ? (cartoonProgress["nearfa-nir-pass-v1"] as Record<string, unknown>)
      : {};
  const nirPassPoints = Math.max(0, Math.floor(Number(nirPassObj.passPoints) || 0));
  const nirPassTier = Math.min(30, Math.floor(nirPassPoints / 1000));
  const nirPassClaimedMissions = Array.isArray(nirPassObj.claimedMissionKeys)
    ? nirPassObj.claimedMissionKeys.length
    : 0;

  const goalsObj =
    cartoonProgress["nearfa-goals-progress-v1"] &&
    typeof cartoonProgress["nearfa-goals-progress-v1"] === "object"
      ? (cartoonProgress["nearfa-goals-progress-v1"] as Record<string, unknown>)
      : {};
  const routineObj =
    data.dailyRoutine && typeof data.dailyRoutine === "object"
      ? (data.dailyRoutine as Record<string, unknown>)
      : {};

  let goalsTodayXp = 0;
  let goalsTodayStages = 0;
  let goalsTodayWordsSentences = 0;
  let goalsTodayStoriesPodcasts = 0;
  let goalsTodayReviews = 0;
  let goalsTotalXp = 0;
  const goalsActiveDates = new Set<string>();

  for (const [gk, rawRec] of Object.entries(goalsObj)) {
    if (!rawRec || typeof rawRec !== "object") continue;
    const rec = rawRec as Record<string, unknown>;
    const dk =
      typeof rec.dateKey === "string" && /^\d{4}-\d{2}-\d{2}$/.test(rec.dateKey)
        ? rec.dateKey
        : gk.split("::")[0] || "";
    const gXp = Math.max(0, Math.floor(Number(rec.xp) || 0));
    const gStages = Math.max(0, Math.floor(Number(rec.stages) || 0));
    const gStories = Math.max(0, Math.floor(Number(rec.stories) || 0));
    const gPodcasts = Math.max(0, Math.floor(Number(rec.podcasts) || 0));
    const gWords = Math.max(0, Math.floor(Number(rec.words) || 0));
    const gSentences = Math.max(0, Math.floor(Number(rec.sentences) || 0));
    const gReviews = Math.max(0, Math.floor(Number(rec.reviews) || 0));

    goalsTotalXp += gXp;
    if (
      dk &&
      (gXp > 0 ||
        gStages > 0 ||
        gStories > 0 ||
        gPodcasts > 0 ||
        gWords > 0 ||
        gSentences > 0 ||
        gReviews > 0)
    ) {
      goalsActiveDates.add(dk);
    }
    if (dk === todayKey) {
      goalsTodayXp += gXp;
      goalsTodayStages += gStages;
      goalsTodayWordsSentences += gWords + gSentences;
      goalsTodayStoriesPodcasts += gStories + gPodcasts;
      goalsTodayReviews += gReviews;
    }
  }

  let routineReviewsToday = 0;
  for (const [rk, rawRt] of Object.entries(routineObj)) {
    if (!rawRt || typeof rawRt !== "object") continue;
    const rt = rawRt as Record<string, unknown>;
    const dk =
      typeof rt.dateKey === "string" && /^\d{4}-\d{2}-\d{2}$/.test(rt.dateKey)
        ? rt.dateKey
        : rk.split("::")[0] || "";
    const rev = Math.max(0, Math.floor(Number(rt.reviewsCount) || 0));
    if (dk && (Boolean(rt.lessonDone) || Boolean(rt.immersionDone) || rev > 0)) {
      goalsActiveDates.add(dk);
    }
    if (dk === todayKey) {
      routineReviewsToday += rev;
    }
  }
  goalsTodayReviews = Math.max(goalsTodayReviews, routineReviewsToday);

  return {
    activeLang,
    learningLangs: Array.from(new Set(learningLangs.length > 0 ? learningLangs : [activeLang])),
    dailyGoal,
    completedStages: Math.max(calcStages, Math.floor(Number(summary.completedStages) || 0)),
    totalStars: Math.max(calcStars, Math.floor(Number(summary.totalStars) || 0)),
    xp: Math.max(Math.floor(Number(data.xp) || 0), Math.floor(Number(summary.xp) || 0)),
    level: Math.max(1, Math.min(50, Math.floor(Number(data.level) || 1))),
    streakDays: Math.max(Math.floor(Number(data.streakDays) || 0), Math.floor(Number(summary.streakDays) || 0)),
    dailyCheckInStreak,
    dailyCheckInLastDate,
    dailyCheckInTotal,
    nirPassPoints,
    nirPassTier,
    nirPassClaimedMissions,
    goalsTodayXp,
    goalsTodayStages,
    goalsTodayWordsSentences,
    goalsTodayStoriesPodcasts,
    goalsTodayReviews,
    goalsTotalXp,
    goalsActiveDays: goalsActiveDates.size,
    reviewCount: Math.max(reviewItems.length, Math.floor(Number(summary.reviewCount) || 0)),
    storiesReadCount: Object.keys(storyPositions).length,
    activeDaysCount: allDays.size,
    languagesDetail,
    updatedAt: toMs(data.updatedAt),
  };
}

export async function fetchAdminTotalUsersCount(): Promise<number | null> {
  let count: number | null = null;
  if (db && !isFirestoreBlocked("users_admin")) {
    try {
      const snap = await Promise.race([
        getCountFromServer(collection(db, "users")),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 4000)),
      ]);
      if (snap) {
        count = snap.data().count;
      }
    } catch (err) {
      recordFirestoreError(err, "users_admin");
    }
  }
  try {
    const res = await fetchWithAdminToken("/api/admin/users", {
      cache: "no-store",
    });
    const ct = res.headers.get("content-type") || "";
    if (res.ok && ct.includes("application/json")) {
      const payload = (await res.json()) as { users?: AdminUserDirectoryItem[] };
      if (Array.isArray(payload.users)) {
        count = Math.max(count ?? 0, payload.users.length);
      }
    }
  } catch {
    // ignore
  }
  return count;
}

const ADMIN_DIR_CACHE_TTL_MS = 5 * 60 * 1000;
let cachedAdminDir: { at: number; items: AdminUserDirectoryItem[] } | null = null;

export async function fetchAdminUsersDirectory(forceRefresh = false): Promise<AdminUserDirectoryItem[]> {
  if (forceRefresh) {
    cachedAdminDir = null;
    clearFirestorePermissionBlock("admin_directory");
    clearFirestorePermissionBlock("users_admin");
    clearFirestorePermissionBlock("user_overrides");
    clearFirestorePermissionBlock("live_presence");
  }
  if (!forceRefresh && cachedAdminDir && Date.now() - cachedAdminDir.at < ADMIN_DIR_CACHE_TTL_MS) {
    return cachedAdminDir.items;
  }
  const byUid = new Map<string, AdminUserDirectoryItem>();
  let serverOk = false;
  let serverErrMsg: string | null = null;

  const todayKey = getTodayDateKey();
  try {
    const [usersRes, liveRes] = await Promise.allSettled([
      fetchWithAdminToken(`/api/admin/users?dateKey=${encodeURIComponent(todayKey)}`, {
        cache: "no-store",
      }),
      fetchWithAdminToken("/api/admin/live-users", { cache: "no-store" }),
    ]);

    if (usersRes.status === "fulfilled") {
      const res = usersRes.value;
      const ct = res.headers.get("content-type") || "";
      if (res.ok && ct.includes("application/json")) {
        serverOk = true;
        const payload = (await res.json()) as { users?: AdminUserDirectoryItem[] };
        if (Array.isArray(payload.users)) {
          for (const u of payload.users) {
            const p = u as Partial<AdminUserDirectoryItem>;
            byUid.set(u.userId, {
              ...u,
              level: Math.max(1, Math.floor(Number(p.level) || 1)),
              dailyCheckInStreak: Math.max(0, Math.floor(Number(p.dailyCheckInStreak) || 0)),
              dailyCheckInLastDate: p.dailyCheckInLastDate ?? null,
              dailyCheckInTotal: Math.max(0, Math.floor(Number(p.dailyCheckInTotal) || 0)),
              nirPassPoints: Math.max(0, Math.floor(Number(p.nirPassPoints) || 0)),
              nirPassTier: Math.max(0, Math.floor(Number(p.nirPassTier) || 0)),
              nirPassClaimedMissions: Math.max(0, Math.floor(Number(p.nirPassClaimedMissions) || 0)),
              goalsTodayXp: Math.max(0, Math.floor(Number(p.goalsTodayXp) || 0)),
              goalsTodayStages: Math.max(0, Math.floor(Number(p.goalsTodayStages) || 0)),
              goalsTodayWordsSentences: Math.max(0, Math.floor(Number(p.goalsTodayWordsSentences) || 0)),
              goalsTodayStoriesPodcasts: Math.max(0, Math.floor(Number(p.goalsTodayStoriesPodcasts) || 0)),
              goalsTodayReviews: Math.max(0, Math.floor(Number(p.goalsTodayReviews) || 0)),
              goalsTotalXp: Math.max(0, Math.floor(Number(p.goalsTotalXp) || 0)),
              goalsActiveDays: Math.max(0, Math.floor(Number(p.goalsActiveDays) || 0)),
              overrideLevel: p.overrideLevel ?? null,
              unlockAllFeatures: Boolean(p.unlockAllFeatures),
              unlockedFeatures: Array.isArray(p.unlockedFeatures)
                ? (p.unlockedFeatures as string[])
                : [],
            });
          }
        }
      } else if (ct.includes("application/json")) {
        const errBody = (await res.json().catch(() => null)) as { error?: string } | null;
        if (errBody?.error) serverErrMsg = errBody.error;
      }
    }

    if (liveRes.status === "fulfilled") {
      const res = liveRes.value;
      const ct = res.headers.get("content-type") || "";
      if (res.ok && ct.includes("application/json")) {
        serverOk = true;
        const payload = (await res.json()) as {
          users?: Array<{
            userId: string;
            displayName?: string;
            avatarUrl?: string;
            accountType?: "google" | "quick";
            learningLang?: string;
            todayActiveSeconds?: number;
            lastSeenAt?: number;
          }>;
        };
        if (Array.isArray(payload.users)) {
          for (const lu of payload.users) {
            if (!lu?.userId || !VALID_UID_RE.test(lu.userId) || lu.userId === "guest") continue;
            const prev = byUid.get(lu.userId);
            const nm = sanitizeName(lu.displayName) || "متعلّم nearfa";
            if (!prev) {
              byUid.set(lu.userId, {
                userId: lu.userId,
                displayName: nm,
                ...(lu.avatarUrl ? { avatarUrl: lu.avatarUrl } : {}),
                accountType: lu.accountType ?? (QUICK_ID_RE.test(lu.userId) ? "quick" : "google"),
                activeLang: lu.learningLang || "en",
                xp: 0,
                level: 1,
                completedStages: 0,
                streakDays: 0,
                dailyCheckInStreak: 0,
                dailyCheckInLastDate: null,
                dailyCheckInTotal: 0,
                nirPassPoints: 0,
                nirPassTier: 0,
                nirPassClaimedMissions: 0,
                goalsTodayXp: 0,
                goalsTodayStages: 0,
                goalsTodayWordsSentences: 0,
                goalsTodayStoriesPodcasts: 0,
                goalsTodayReviews: 0,
                goalsTotalXp: 0,
                goalsActiveDays: 0,
                overrideLevel: null,
                unlockAllFeatures: false,
                unlockedFeatures: [],
                todayStudySeconds: Math.max(0, Math.floor(Number(lu.todayActiveSeconds) || 0)),
                isPro: false,
                plan: "free",
                isBanned: false,
                lastSeenAt: Number(lu.lastSeenAt) || 0,
              });
            } else {
              if (prev.displayName === "متعلّم nearfa" && nm !== "متعلّم nearfa") {
                prev.displayName = nm;
              }
              if (!prev.avatarUrl && lu.avatarUrl) prev.avatarUrl = lu.avatarUrl;
              prev.todayStudySeconds = Math.max(
                prev.todayStudySeconds,
                Math.floor(Number(lu.todayActiveSeconds) || 0),
              );
              prev.lastSeenAt = Math.max(prev.lastSeenAt, Number(lu.lastSeenAt) || 0);
            }
          }
        }
      }
    }
  } catch (err) {
    if (err instanceof Error && err.message) {
      serverErrMsg = serverErrMsg || err.message;
    }
  }

  // Merge Firestore users, overrides, support threads & subscriptions
  let fsOk = false;
  if (db && !isFirestoreBlocked("admin_directory")) {
    try {
      const [usersRes, overridesRes, threadsRes, subsRes] = await Promise.allSettled([
        getDocs(query(collection(db, "users"), limit(500))),
        getDocs(query(collection(db, "user_overrides"), limit(500))),
        getDocs(query(collection(db, "support_threads"), orderBy("updatedAt", "desc"), limit(200))),
        getDocs(query(collection(db, "subscriptions"), limit(300))),
      ]);

      for (const r of [usersRes, overridesRes, threadsRes, subsRes]) {
        if (r.status === "rejected") {
          recordFirestoreError(r.reason, "admin_directory");
        } else {
          fsOk = true;
        }
      }

      const usersSnap = usersRes.status === "fulfilled" ? usersRes.value : null;
      const overridesSnap = overridesRes.status === "fulfilled" ? overridesRes.value : null;
      const threadsSnap = threadsRes.status === "fulfilled" ? threadsRes.value : null;
      const subsSnap = subsRes.status === "fulfilled" ? subsRes.value : null;

      usersSnap?.forEach((d) => {
        const data = d.data() as Record<string, unknown>;
        const uid = String(data.userId ?? d.id);
        if (!VALID_UID_RE.test(uid)) return;
        const parsed = extractProgressDocSummary(data, todayKey);
        const nm = sanitizeName(data.displayName || data.nameCustom) || "متعلّم nearfa";
        const avatar =
          typeof data.avatarSrc === "string" && data.avatarSrc
            ? data.avatarSrc
            : undefined;
        const cover =
          typeof data.coverSrc === "string" && data.coverSrc
            ? data.coverSrc
            : undefined;
        const prev = byUid.get(uid);
        if (!prev) {
          byUid.set(uid, {
            userId: uid,
            displayName: nm,
            ...(avatar ? { avatarUrl: avatar } : {}),
            ...(cover ? { coverSrc: cover } : {}),
            accountType: QUICK_ID_RE.test(uid) ? "quick" : "google",
            activeLang: parsed.activeLang,
            xp: parsed.xp,
            level: parsed.level,
            completedStages: parsed.completedStages,
            streakDays: parsed.streakDays,
            dailyCheckInStreak: parsed.dailyCheckInStreak,
            dailyCheckInLastDate: parsed.dailyCheckInLastDate,
            dailyCheckInTotal: parsed.dailyCheckInTotal,
            nirPassPoints: parsed.nirPassPoints,
            nirPassTier: parsed.nirPassTier,
            nirPassClaimedMissions: parsed.nirPassClaimedMissions,
            goalsTodayXp: parsed.goalsTodayXp,
            goalsTodayStages: parsed.goalsTodayStages,
            goalsTodayWordsSentences: parsed.goalsTodayWordsSentences,
            goalsTodayStoriesPodcasts: parsed.goalsTodayStoriesPodcasts,
            goalsTodayReviews: parsed.goalsTodayReviews,
            goalsTotalXp: parsed.goalsTotalXp,
            goalsActiveDays: parsed.goalsActiveDays,
            overrideLevel: null,
            unlockAllFeatures: false,
            unlockedFeatures: [],
            todayStudySeconds: 0,
            isPro: false,
            plan: "free",
            isBanned: false,
            lastSeenAt: Math.max(parsed.updatedAt, Number(data.clientUpdatedAt) || 0),
          });
        } else {
          if (prev.displayName === "متعلّم nearfa" && nm) prev.displayName = nm;
          if (!prev.avatarUrl && avatar) prev.avatarUrl = avatar;
          if (!prev.coverSrc && cover) prev.coverSrc = cover;
          prev.xp = Math.max(prev.xp, parsed.xp);
          prev.level = Math.max(prev.level, parsed.level);
          prev.completedStages = Math.max(prev.completedStages, parsed.completedStages);
          prev.streakDays = Math.max(prev.streakDays, parsed.streakDays);
          prev.dailyCheckInStreak = Math.max(prev.dailyCheckInStreak, parsed.dailyCheckInStreak);
          prev.dailyCheckInTotal = Math.max(prev.dailyCheckInTotal, parsed.dailyCheckInTotal);
          prev.nirPassPoints = Math.max(prev.nirPassPoints, parsed.nirPassPoints);
          prev.nirPassTier = Math.max(prev.nirPassTier, parsed.nirPassTier);
          prev.nirPassClaimedMissions = Math.max(prev.nirPassClaimedMissions, parsed.nirPassClaimedMissions);
          prev.goalsTodayXp = Math.max(prev.goalsTodayXp, parsed.goalsTodayXp);
          prev.goalsTodayStages = Math.max(prev.goalsTodayStages, parsed.goalsTodayStages);
          prev.goalsTodayWordsSentences = Math.max(prev.goalsTodayWordsSentences, parsed.goalsTodayWordsSentences);
          prev.goalsTodayStoriesPodcasts = Math.max(prev.goalsTodayStoriesPodcasts, parsed.goalsTodayStoriesPodcasts);
          prev.goalsTodayReviews = Math.max(prev.goalsTodayReviews, parsed.goalsTodayReviews);
          prev.goalsTotalXp = Math.max(prev.goalsTotalXp, parsed.goalsTotalXp);
          prev.goalsActiveDays = Math.max(prev.goalsActiveDays, parsed.goalsActiveDays);
          if (!prev.dailyCheckInLastDate && parsed.dailyCheckInLastDate) {
            prev.dailyCheckInLastDate = parsed.dailyCheckInLastDate;
          }
          prev.lastSeenAt = Math.max(prev.lastSeenAt, parsed.updatedAt, Number(data.clientUpdatedAt) || 0);
        }
      });

      overridesSnap?.forEach((d) => {
        const clean = sanitizeUserOverrides(d.data());
        const prev = byUid.get(d.id);
        if (prev) {
          prev.overrideLevel = clean.overrideLevel;
          prev.unlockAllFeatures = clean.unlockAllFeatures;
          prev.unlockedFeatures = clean.unlockedFeatures;
        }
      });

      threadsSnap?.forEach((d) => {
        const data = d.data() as Record<string, unknown>;
        const uid = String(data.userId ?? d.id);
        if (!VALID_UID_RE.test(uid)) return;
        const prev = byUid.get(uid);
        const nm = sanitizeName(data.userName) || "متعلّم nearfa";
        const updatedAt = toMs(data.updatedAt);
        if (!prev) {
          byUid.set(uid, {
            userId: uid,
            displayName: nm,
            ...(typeof data.userAvatar === "string" && data.userAvatar
              ? { avatarUrl: data.userAvatar }
              : {}),
            accountType: data.accountType === "google" ? "google" : "quick",
            activeLang: typeof data.userLang === "string" ? data.userLang : "en",
            xp: 0,
            level: 1,
            completedStages: 0,
            streakDays: 0,
            dailyCheckInStreak: 0,
            dailyCheckInLastDate: null,
            dailyCheckInTotal: 0,
            nirPassPoints: 0,
            nirPassTier: 0,
            nirPassClaimedMissions: 0,
            goalsTodayXp: 0,
            goalsTodayStages: 0,
            goalsTodayWordsSentences: 0,
            goalsTodayStoriesPodcasts: 0,
            goalsTodayReviews: 0,
            goalsTotalXp: 0,
            goalsActiveDays: 0,
            overrideLevel: null,
            unlockAllFeatures: false,
            unlockedFeatures: [],
            todayStudySeconds: 0,
            isPro: false,
            plan: "free",
            isBanned: false,
            lastSeenAt: updatedAt,
          });
        } else {
          if (prev.displayName === "متعلّم nearfa" && nm) prev.displayName = nm;
          prev.lastSeenAt = Math.max(prev.lastSeenAt, updatedAt);
        }
      });

      subsSnap?.forEach((d) => {
        const data = d.data() as Record<string, unknown>;
        const uid = String(data.userId ?? d.id);
        if (!VALID_UID_RE.test(uid)) return;
        const plan = String(data.plan ?? "free");
        const status = String(data.status ?? "revoked");
        const expiresAt = Number(data.expiresAt ?? 0) || 0;
        const isPro =
          status === "active" &&
          plan !== "free" &&
          (plan === "lifetime" || expiresAt === 0 || expiresAt > Date.now());
        const prev = byUid.get(uid);
        const nm = sanitizeName(data.userName) || "متعلّم nearfa";
        const updatedAt = toMs(data.updatedAt);
        if (!prev) {
          byUid.set(uid, {
            userId: uid,
            displayName: nm,
            accountType: QUICK_ID_RE.test(uid) ? "quick" : "google",
            activeLang: "en",
            xp: 0,
            level: 1,
            completedStages: 0,
            streakDays: 0,
            dailyCheckInStreak: 0,
            dailyCheckInLastDate: null,
            dailyCheckInTotal: 0,
            nirPassPoints: 0,
            nirPassTier: 0,
            nirPassClaimedMissions: 0,
            goalsTodayXp: 0,
            goalsTodayStages: 0,
            goalsTodayWordsSentences: 0,
            goalsTodayStoriesPodcasts: 0,
            goalsTodayReviews: 0,
            goalsTotalXp: 0,
            goalsActiveDays: 0,
            overrideLevel: null,
            unlockAllFeatures: false,
            unlockedFeatures: [],
            todayStudySeconds: 0,
            isPro,
            plan: isPro ? plan : "free",
            isBanned: false,
            lastSeenAt: updatedAt,
          });
        } else {
          if (isPro) {
            prev.isPro = true;
            prev.plan = plan;
          }
          if (prev.displayName === "متعلّم nearfa" && nm) prev.displayName = nm;
          prev.lastSeenAt = Math.max(prev.lastSeenAt, updatedAt);
        }
      });
    } catch (err) {
      recordFirestoreError(err, "admin_directory");
    }
  }

  if (!serverOk && !fsOk && byUid.size === 0) {
    throw new Error(serverErrMsg || "تعذّر تحميل قائمة المستخدمين حالياً، يرجى التحقق من جلسة المطوّر.");
  }

  const items = Array.from(byUid.values())
    .map((item) => ({
      ...item,
      handle: item.handle || computeDeterministicHandle(item.userId, item.displayName),
    }))
    .sort(
      (a, b) => b.lastSeenAt - a.lastSeenAt || b.xp - a.xp || b.todayStudySeconds - a.todayStudySeconds,
    );
  cachedAdminDir = { at: Date.now(), items };
  return items;
}

export async function inspectUserAccountAdmin(
  userId: string,
  hint?: { displayName?: string; avatarUrl?: string; accountType?: "google" | "quick" },
  forceRefresh = false,
): Promise<AdminInspectedUser> {
  if (forceRefresh) {
    clearFirestorePermissionBlock("admin_inspect");
    clearFirestorePermissionBlock("user_overrides");
  }
  const cleanUid = userId.trim();
  if (!VALID_UID_RE.test(cleanUid) || cleanUid === "guest") {
    throw new Error("معرّف الحساب غير صالح.");
  }

  const todayKey = getTodayDateKey();
  const isQuick = QUICK_ID_RE.test(cleanUid);

  const emptyBreakdown: StudyBreakdown = {
    lessons: 0,
    stories: 0,
    vocab: 0,
    specialties: 0,
    appUsage: 0,
  };

  let base: AdminInspectedUser = {
    userId: cleanUid,
    displayName: sanitizeName(hint?.displayName) || "متعلّم nearfa",
    ...(hint?.avatarUrl ? { avatarUrl: hint.avatarUrl } : {}),
    accountType: hint?.accountType ?? (isQuick ? "quick" : "google"),
    emailHidden: true,
    activeLang: "en",
    learningLangs: [],
    dailyGoal: 0,
    xp: 0,
    level: 1,
    completedStages: 0,
    totalStars: 0,
    streakDays: 0,
    dailyCheckInStreak: 0,
    dailyCheckInLastDate: null,
    dailyCheckInTotal: 0,
    nirPassPoints: 0,
    nirPassTier: 0,
    nirPassClaimedMissions: 0,
    goalsTodayXp: 0,
    goalsTodayStages: 0,
    goalsTodayWordsSentences: 0,
    goalsTodayStoriesPodcasts: 0,
    goalsTodayReviews: 0,
    goalsTotalXp: 0,
    goalsActiveDays: 0,
    overrideLevel: null,
    unlockAllFeatures: false,
    unlockedFeatures: [],
    reviewCount: 0,
    storiesReadCount: 0,
    publishedStoriesCount: 0,
    activeDaysCount: 0,
    languagesDetail: [],
    todayStudySeconds: 0,
    recent7DaysStudySeconds: 0,
    todayBreakdown: { ...emptyBreakdown },
    dailyHistory: [],
    subscription: null,
    isBanned: false,
    banReason: "",
    supportMessageCount: 0,
    lastProgressSyncAt: 0,
    lastStudyAt: 0,
    lastSupportAt: 0,
  };

  // 1) Fast Express server inspect (0 Firestore reads)
  let serverOk = false;
  let serverErrMsg: string | null = null;
  try {
    const res = await fetchWithAdminToken(
      `/api/admin/users/${encodeURIComponent(cleanUid)}/inspect?dateKey=${encodeURIComponent(todayKey)}`,
      { cache: "no-store" },
    );
    if (res.ok) {
      serverOk = true;
      const srv = (await res.json()) as Partial<AdminInspectedUser>;
      base = {
        ...base,
        ...srv,
        displayName:
          sanitizeName(srv.displayName) ||
          sanitizeName(hint?.displayName) ||
          "متعلّم nearfa",
        avatarUrl: srv.avatarUrl || hint?.avatarUrl,
        emailHidden: true,
        todayBreakdown: srv.todayBreakdown ?? base.todayBreakdown,
        dailyHistory: Array.isArray(srv.dailyHistory) ? srv.dailyHistory : [],
        languagesDetail: Array.isArray(srv.languagesDetail) ? srv.languagesDetail : [],
        learningLangs: Array.isArray(srv.learningLangs) ? srv.learningLangs : [],
      };
    } else {
      const errBody = (await res.json().catch(() => null)) as { error?: string } | null;
      if (errBody?.error) serverErrMsg = errBody.error;
    }
  } catch (err) {
    if (err instanceof Error && err.message) serverErrMsg = err.message;
  }

  // 2) Cloud Firestore inspection (strictly non-PII paths only — NEVER reads account/profile email!)
  let fsOk = false;
  if (db && !isFirestoreBlocked("admin_inspect")) {
    try {
      const unifiedRef = !isQuick ? doc(db, "users", cleanUid) : null;
      const legacyProgressRef = isQuick
        ? doc(db, "quick_sync", cleanUid)
        : doc(db, "users", cleanUid, "sync", "progress");
      const studyRef = isQuick
        ? doc(db, "leaderboard_quick", todayKey, "entries", cleanUid)
        : doc(db, "users", cleanUid, "daily_study", todayKey);
      const subRef = doc(db, "subscriptions", cleanUid);
      const banRef = doc(db, "banned_authors", cleanUid);
      const overrideRef = doc(db, "user_overrides", cleanUid);

      const [unifiedRes, legacyRes, studyRes, subRes, banRes, overrideRes] =
        await Promise.allSettled([
          unifiedRef ? getDoc(unifiedRef) : Promise.resolve(null),
          getDoc(legacyProgressRef),
          getDoc(studyRef),
          getDoc(subRef),
          getDoc(banRef),
          getDoc(overrideRef),
        ]);

      for (const r of [unifiedRes, legacyRes, studyRes, subRes, banRes, overrideRes]) {
        if (r.status === "rejected") {
          recordFirestoreError(r.reason, "admin_inspect");
        } else if (r.value !== null) {
          fsOk = true;
        }
      }

      const unifiedSnap = unifiedRes.status === "fulfilled" ? unifiedRes.value : null;
      const legacyProgressSnap = legacyRes.status === "fulfilled" ? legacyRes.value : null;
      const studySnap = studyRes.status === "fulfilled" ? studyRes.value : null;
      const subSnap = subRes.status === "fulfilled" ? subRes.value : null;
      const banSnap = banRes.status === "fulfilled" ? banRes.value : null;
      const overrideSnap = overrideRes.status === "fulfilled" ? overrideRes.value : null;
      const progressSnap = unifiedSnap && unifiedSnap.exists() ? unifiedSnap : legacyProgressSnap;

      if (progressSnap && progressSnap.exists()) {
        const rawData = progressSnap.data() as Record<string, unknown>;
        if (typeof rawData.avatarSrc === "string" && rawData.avatarSrc.trim()) {
          base.avatarUrl = rawData.avatarSrc.trim();
        }
        if (typeof rawData.coverSrc === "string" && rawData.coverSrc.trim()) {
          base.coverSrc = rawData.coverSrc.trim();
        }
        if (
          (!base.displayName || base.displayName === "متعلّم nearfa") &&
          (rawData.displayName || rawData.nameCustom)
        ) {
          const cleanNm = sanitizeName(rawData.displayName || rawData.nameCustom);
          if (cleanNm) base.displayName = cleanNm;
        }
        const parsed = extractProgressDocSummary(rawData, todayKey);
        base.activeLang = parsed.activeLang || base.activeLang;
        base.learningLangs = Array.from(new Set([...base.learningLangs, ...parsed.learningLangs]));
        base.dailyGoal = Math.max(base.dailyGoal, parsed.dailyGoal);
        base.xp = Math.max(base.xp, parsed.xp);
        base.level = Math.max(base.level, parsed.level);
        base.completedStages = Math.max(base.completedStages, parsed.completedStages);
        base.totalStars = Math.max(base.totalStars, parsed.totalStars);
        base.streakDays = Math.max(base.streakDays, parsed.streakDays);
        base.dailyCheckInStreak = Math.max(base.dailyCheckInStreak, parsed.dailyCheckInStreak);
        base.dailyCheckInTotal = Math.max(base.dailyCheckInTotal, parsed.dailyCheckInTotal);
        base.nirPassPoints = Math.max(base.nirPassPoints, parsed.nirPassPoints);
        base.nirPassTier = Math.max(base.nirPassTier, parsed.nirPassTier);
        base.nirPassClaimedMissions = Math.max(base.nirPassClaimedMissions, parsed.nirPassClaimedMissions);
        base.goalsTodayXp = Math.max(base.goalsTodayXp, parsed.goalsTodayXp);
        base.goalsTodayStages = Math.max(base.goalsTodayStages, parsed.goalsTodayStages);
        base.goalsTodayWordsSentences = Math.max(base.goalsTodayWordsSentences, parsed.goalsTodayWordsSentences);
        base.goalsTodayStoriesPodcasts = Math.max(base.goalsTodayStoriesPodcasts, parsed.goalsTodayStoriesPodcasts);
        base.goalsTodayReviews = Math.max(base.goalsTodayReviews, parsed.goalsTodayReviews);
        base.goalsTotalXp = Math.max(base.goalsTotalXp, parsed.goalsTotalXp);
        base.goalsActiveDays = Math.max(base.goalsActiveDays, parsed.goalsActiveDays);
        if (parsed.dailyCheckInLastDate) {
          base.dailyCheckInLastDate = parsed.dailyCheckInLastDate;
        }
        base.reviewCount = Math.max(base.reviewCount, parsed.reviewCount);
        base.storiesReadCount = Math.max(base.storiesReadCount, parsed.storiesReadCount);
        base.activeDaysCount = Math.max(base.activeDaysCount, parsed.activeDaysCount);
        base.lastProgressSyncAt = Math.max(base.lastProgressSyncAt, parsed.updatedAt);

        // Merge per-language breakdown taking highest progress per language
        const langMap = new Map<string, AdminInspectedLanguage>();
        for (const item of base.languagesDetail) langMap.set(item.lang, { ...item });
        for (const item of parsed.languagesDetail) {
          const prev = langMap.get(item.lang);
          if (!prev) {
            langMap.set(item.lang, { ...item });
          } else {
            langMap.set(item.lang, {
              lang: item.lang,
              completedStages: Math.max(prev.completedStages, item.completedStages),
              totalStars: Math.max(prev.totalStars, item.totalStars),
              placementLevel: item.placementLevel || prev.placementLevel,
              activeDays: Math.max(prev.activeDays, item.activeDays),
            });
          }
        }
        base.languagesDetail = Array.from(langMap.values()).sort(
          (a, b) => b.completedStages - a.completedStages || b.activeDays - a.activeDays,
        );
      }

      if (studySnap && studySnap.exists()) {
        const sd = studySnap.data() as Record<string, unknown>;
        const sec = Math.max(0, Math.floor(Number(sd.activeSeconds) || 0));
        base.todayStudySeconds = Math.max(base.todayStudySeconds, sec);
        base.recent7DaysStudySeconds = Math.max(base.recent7DaysStudySeconds, base.todayStudySeconds);
        base.lastStudyAt = Math.max(base.lastStudyAt, toMs(sd.updatedAt));
        if (typeof sd.displayName === "string" && base.displayName === "متعلّم nearfa") {
          const clean = sanitizeName(sd.displayName);
          if (clean) base.displayName = clean;
        }
        if (typeof sd.learningLang === "string" && sd.learningLang) {
          base.activeLang = sd.learningLang;
        }
      }

      if (subSnap && subSnap.exists()) {
        const d = subSnap.data() as Record<string, unknown>;
        const fsSub: UserSubscription = {
          userId: String(d.userId ?? subSnap.id),
          plan: (["free", "monthly", "yearly", "lifetime"].includes(String(d.plan))
            ? String(d.plan)
            : "free") as UserSubscription["plan"],
          status: (["active", "expired", "revoked"].includes(String(d.status))
            ? String(d.status)
            : "revoked") as UserSubscription["status"],
          expiresAt: Math.max(0, Math.floor(Number(d.expiresAt) || 0)),
          ...(typeof d.userName === "string" && d.userName ? { userName: sanitizeName(d.userName) } : {}),
          ...(typeof d.note === "string" && d.note ? { note: d.note } : {}),
          grantedBy: String(d.grantedBy ?? ""),
          createdAt: toMs(d.createdAt),
          updatedAt: toMs(d.updatedAt),
        };
        if (!base.subscription || fsSub.updatedAt >= base.subscription.updatedAt) {
          base.subscription = fsSub;
        }
      }

      if (banSnap && banSnap.exists()) {
        const bd = banSnap.data() as Record<string, unknown>;
        base.isBanned = true;
        base.banReason = String(bd.reason ?? base.banReason ?? "");
      }

      if (overrideSnap && overrideSnap.exists()) {
        const clean = sanitizeUserOverrides(overrideSnap.data());
        base.overrideLevel = clean.overrideLevel;
        base.unlockAllFeatures = clean.unlockAllFeatures;
        base.unlockedFeatures = clean.unlockedFeatures;
      }
    } catch (err) {
      recordFirestoreError(err, "admin_inspect");
    }
  }

  if (!serverOk && !fsOk) {
    throw new Error(serverErrMsg || "تعذّر تحميل إحصائيات هذا الحساب حالياً.");
  }

  return base;
}

export async function saveUserOverrideAdmin(params: {
  userId: string;
  overrideLevel: number | null;
  unlockAllFeatures: boolean;
  unlockedFeatures: string[];
}): Promise<void> {
  const cleanUid = params.userId.trim();
  if (!VALID_UID_RE.test(cleanUid)) {
    throw new Error("معرّف المستخدم غير صالح.");
  }
  const currentUid = auth.currentUser?.uid;
  if (!currentUid) {
    throw new Error("يجب تسجيل الدخول بحساب المطوّر أولاً.");
  }
  const clean = sanitizeUserOverrides({
    overrideLevel: params.overrideLevel,
    unlockAllFeatures: params.unlockAllFeatures,
    unlockedFeatures: params.unlockedFeatures,
  });

  try {
    await setDoc(doc(db, "user_overrides", cleanUid), {
      userId: cleanUid,
      overrideLevel: clean.overrideLevel,
      unlockAllFeatures: clean.unlockAllFeatures,
      unlockedFeatures: clean.unlockedFeatures,
      updatedBy: currentUid,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    const kind = recordFirestoreError(err, "user_overrides");
    if (kind === "quota") {
      throw new Error("تم استنفاد حصة قاعدة البيانات السحابية مؤقتاً، حاول لاحقاً.");
    }
    throw err;
  }
}
