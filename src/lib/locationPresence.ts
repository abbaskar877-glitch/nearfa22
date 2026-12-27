import { useEffect, useRef, useState } from "react";
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  type Timestamp,
} from "firebase/firestore";
import type { AuthUser, UserProfile } from "./auth";
import { getVerifiedCallerAuthHeaders } from "./callerAuth";
import { detectBrowserCountryCode, getCountryInfo } from "./countryRegions";
import {
  auth,
  db,
  hasFirebaseCloudAccess,
  isFirestoreBlocked,
  recordFirestoreError,
} from "./firebase";
import { fetchWithAdminToken } from "./moderationAdmin";

function readActiveLearningLang(): string {
  try {
    const raw = localStorage.getItem("nearfa-prefs");
    if (raw) {
      const parsed = JSON.parse(raw) as { active?: string };
      if (typeof parsed.active === "string" && parsed.active.length >= 2) {
        return parsed.active.slice(0, 12);
      }
    }
  } catch {
    // ignore
  }
  return "en";
}

function resolveCountrySafe(code?: string | null): { code: string; nameAr: string; flag: string } {
  const clean = (code || "").trim().toUpperCase();
  const hit = clean ? getCountryInfo(clean) : null;
  if (hit) {
    return { code: hit.code, nameAr: hit.nameAr, flag: hit.flag };
  }
  return {
    code: /^[A-Z]{2}$/.test(clean) ? clean : "IQ",
    nameAr: "غير محدد",
    flag: "🌍",
  };
}

const LOCATION_STORAGE_KEY = "nearfa-user-location-v1";
const PROMPT_DISMISSED_KEY = "nearfa-location-prompt-dismissed-v1";
const LOCATION_EVENT = "nearfa-user-location-changed";

export type ClientLocationSource = "gps" | "network" | "timezone";
export type ClientLocationPermission = "granted" | "denied" | "prompt" | "unsupported";
export type ClientDeviceType = "phone" | "tablet" | "desktop";

export interface StoredUserLocation {
  countryCode: string;
  countryNameAr: string;
  flag: string;
  city?: string;
  region?: string;
  timezone: string;
  lat?: number;
  lng?: number;
  source: ClientLocationSource;
  permissionState: ClientLocationPermission;
  updatedAt: number;
}

export interface AdminLiveUserEntry {
  userId: string;
  displayName: string;
  avatarUrl?: string;
  email?: string;
  accountType: "google" | "quick";
  countryCode: string;
  countryNameAr: string;
  city?: string;
  region?: string;
  timezone?: string;
  lat?: number;
  lng?: number;
  locationSource: ClientLocationSource;
  permissionState: ClientLocationPermission;
  currentPath: string;
  learningLang: string;
  deviceType: ClientDeviceType;
  dateKey: string;
  firstSeenTodayAt: number;
  lastSeenAt: number;
  isOnline: boolean;
  todayActiveSeconds: number;
}

export interface AdminLiveCountrySummary {
  countryCode: string;
  countryNameAr: string;
  onlineCount: number;
  todayCount: number;
  totalCount: number;
  gpsCount: number;
}

export interface AdminLiveUsersData {
  generatedAt: number;
  dateKey: string;
  onlineNowCount: number;
  activeTodayCount: number;
  gpsEnabledCount: number;
  totalTrackedCount: number;
  totalUsersCount?: number;
  countries: AdminLiveCountrySummary[];
  users: AdminLiveUserEntry[];
}

function getBrowserTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

export function detectDeviceType(): ClientDeviceType {
  if (typeof window === "undefined") return "phone";
  const w = window.innerWidth;
  if (w >= 1024) return "desktop";
  if (w >= 720) return "tablet";
  return "phone";
}

function buildFallbackLocation(permissionState: ClientLocationPermission = "prompt"): StoredUserLocation {
  const code = detectBrowserCountryCode() || "IQ";
  const info = resolveCountrySafe(code);
  return {
    countryCode: info.code,
    countryNameAr: info.nameAr,
    flag: info.flag,
    timezone: getBrowserTimezone(),
    source: "timezone",
    permissionState,
    updatedAt: Date.now(),
  };
}

export function getCachedUserLocation(): StoredUserLocation {
  try {
    const raw = localStorage.getItem(LOCATION_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredUserLocation>;
      if (parsed && typeof parsed.countryCode === "string" && parsed.countryCode.length === 2) {
        const info = resolveCountrySafe(parsed.countryCode);
        return {
          countryCode: info.code,
          countryNameAr: parsed.countryNameAr || info.nameAr,
          flag: info.flag,
          city: typeof parsed.city === "string" ? parsed.city : undefined,
          region: typeof parsed.region === "string" ? parsed.region : undefined,
          timezone: typeof parsed.timezone === "string" ? parsed.timezone : getBrowserTimezone(),
          lat: typeof parsed.lat === "number" ? parsed.lat : undefined,
          lng: typeof parsed.lng === "number" ? parsed.lng : undefined,
          source:
            parsed.source === "gps" || parsed.source === "network" || parsed.source === "timezone"
              ? parsed.source
              : "timezone",
          permissionState:
            parsed.permissionState === "granted" ||
            parsed.permissionState === "denied" ||
            parsed.permissionState === "prompt" ||
            parsed.permissionState === "unsupported"
              ? parsed.permissionState
              : "prompt",
          updatedAt: typeof parsed.updatedAt === "number" ? parsed.updatedAt : Date.now(),
        };
      }
    }
  } catch {
    // ignore
  }
  return buildFallbackLocation("prompt");
}

function saveUserLocation(loc: StoredUserLocation): void {
  try {
    localStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(loc));
  } catch {
    // ignore storage quota errors
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(LOCATION_EVENT, { detail: loc }));
  }
}

export function hasDismissedLocationPrompt(): boolean {
  try {
    return localStorage.getItem(PROMPT_DISMISSED_KEY) === "1";
  } catch {
    return false;
  }
}

export function dismissLocationPromptForSession(): void {
  try {
    localStorage.setItem(PROMPT_DISMISSED_KEY, "1");
  } catch {
    // ignore
  }
}

export function useUserLocation(): StoredUserLocation {
  const [loc, setLoc] = useState<StoredUserLocation>(() => getCachedUserLocation());

  useEffect(() => {
    const onChange = (evt: Event) => {
      const detail = (evt as CustomEvent<StoredUserLocation>).detail;
      if (detail) setLoc(detail);
      else setLoc(getCachedUserLocation());
    };
    window.addEventListener(LOCATION_EVENT, onChange);
    return () => window.removeEventListener(LOCATION_EVENT, onChange);
  }, []);

  return loc;
}

/**
 * Triggers real browser Geolocation permission prompt, resolves exact country + city + region
 * via the server proxy, persists locally, and returns the updated location.
 */
export async function requestUserLocationPermission(
  user?: AuthUser | null,
): Promise<{ ok: boolean; location: StoredUserLocation; error?: string }> {
  if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
    const unsupported = buildFallbackLocation("unsupported");
    saveUserLocation(unsupported);
    return { ok: false, location: unsupported, error: "المتصفح الحالي لا يدعم خدمة الموقع الجغرافي." };
  }

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        let resolved: StoredUserLocation = {
          ...buildFallbackLocation("granted"),
          lat: Math.round(lat * 100) / 100,
          lng: Math.round(lng * 100) / 100,
          source: "gps",
          permissionState: "granted",
          updatedAt: Date.now(),
        };

        try {
          const headers = await getVerifiedCallerAuthHeaders(user);
          const res = await fetch("/api/location/resolve", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...headers,
            },
            body: JSON.stringify({ lat, lng }),
          });
          if (res.ok) {
            const data = (await res.json()) as {
              countryCode?: string;
              countryNameAr?: string;
              city?: string;
              region?: string;
              lat?: number;
              lng?: number;
            };
            const code =
              data.countryCode && /^[A-Z]{2}$/.test(data.countryCode)
                ? data.countryCode
                : resolved.countryCode;
            const info = resolveCountrySafe(code);
            resolved = {
              countryCode: info.code,
              countryNameAr: data.countryNameAr || info.nameAr,
              flag: info.flag,
              city: data.city || undefined,
              region: data.region || undefined,
              timezone: getBrowserTimezone(),
              lat: typeof data.lat === "number" ? data.lat : resolved.lat,
              lng: typeof data.lng === "number" ? data.lng : resolved.lng,
              source: "gps",
              permissionState: "granted",
              updatedAt: Date.now(),
            };
          }
        } catch {
          // keep GPS granted + timezone country fallback
        }

        saveUserLocation(resolved);
        resolve({ ok: true, location: resolved });
      },
      (geoErr) => {
        const denied = geoErr.code === geoErr.PERMISSION_DENIED;
        const fallback = buildFallbackLocation(denied ? "denied" : "prompt");
        saveUserLocation(fallback);
        const msg = denied
          ? "تم رفض إذن الموقع من المتصفح. يمكنك تفعيله لاحقاً من إعدادات المتصفح."
          : "تعذّر تحديد الموقع حالياً، حاول مرة أخرى.";
        resolve({ ok: false, location: fallback, error: msg });
      },
      {
        enableHighAccuracy: false,
        timeout: 12000,
        maximumAge: 10 * 60 * 1000,
      },
    );
  });
}

const ONLINE_WINDOW_MS = 5 * 60_000;
const FIRESTORE_PRESENCE_INTERVAL_MS = 60 * 60_000;
const FIRESTORE_PRESENCE_META_KEY = "nearfa-fs-presence-write-v1";
let lastFirestoreSyncAt = 0;
let lastFirestoreSyncUid = "";

function readLastPresenceMeta(): { uid: string; at: number } | null {
  if (lastFirestoreSyncUid && lastFirestoreSyncAt > 0) {
    return { uid: lastFirestoreSyncUid, at: lastFirestoreSyncAt };
  }
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(FIRESTORE_PRESENCE_META_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as { uid?: unknown; at?: unknown };
    if (typeof p.uid === "string" && typeof p.at === "number") {
      lastFirestoreSyncUid = p.uid;
      lastFirestoreSyncAt = p.at;
      return { uid: p.uid, at: p.at };
    }
  } catch {
    // ignore
  }
  return null;
}

function writeLastPresenceMeta(uid: string, at: number): void {
  lastFirestoreSyncUid = uid;
  lastFirestoreSyncAt = at;
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(FIRESTORE_PRESENCE_META_KEY, JSON.stringify({ uid, at }));
  } catch {
    // ignore
  }
}

function getUtcDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

async function syncPresenceToFirestoreIfVerified(params: {
  user: AuthUser;
  displayName: string;
  location: StoredUserLocation;
  currentPath: string;
  activeLang: string;
  deviceType: ClientDeviceType;
  force?: boolean;
}): Promise<void> {
  const fb = auth.currentUser;
  if (!db || !fb || fb.uid !== params.user.id || !hasFirebaseCloudAccess(fb) || isFirestoreBlocked("live_presence")) return;

  const now = Date.now();
  const cleanPath = (params.currentPath || "/").slice(0, 80) || "/";
  const prevMeta = readLastPresenceMeta();
  const sameUser = prevMeta?.uid === fb.uid;
  const elapsed = prevMeta ? now - prevMeta.at : Number.POSITIVE_INFINITY;

  if (!params.force && sameUser && elapsed < FIRESTORE_PRESENCE_INTERVAL_MS) {
    return;
  }

  writeLastPresenceMeta(fb.uid, now);

  const cleanCode = /^[A-Z]{2}$/.test(params.location.countryCode)
    ? params.location.countryCode
    : "UN";
  const cleanName = (params.displayName || "متعلّم nearfa").trim().slice(0, 40) || "متعلّم nearfa";
  const cleanCountryName =
    (params.location.countryNameAr || "غير محدد").trim().slice(0, 60) || "غير محدد";
  const cleanLang = (params.activeLang || "en").trim().slice(0, 12);
  const safeLang = cleanLang.length >= 2 ? cleanLang : "en";

  try {
    await setDoc(doc(db, "live_presence", fb.uid), {
      userId: fb.uid,
      displayName: cleanName,
      accountType: fb.uid.startsWith("u_") ? "quick" : "google",
      countryCode: cleanCode,
      countryNameAr: cleanCountryName,
      city: (params.location.city || "").slice(0, 80),
      region: (params.location.region || "").slice(0, 80),
      timezone: (params.location.timezone || getBrowserTimezone()).slice(0, 64),
      locationSource: params.location.source,
      permissionState: params.location.permissionState,
      currentPath: cleanPath,
      learningLang: safeLang,
      deviceType: params.deviceType,
      dateKey: getUtcDateKey(),
      lastSeenMs: Math.floor(now),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    recordFirestoreError(err, "live_presence");
    // non-fatal; Express server presence continues independently
  }
}

async function pushPresenceHeartbeat(params: {
  user: AuthUser;
  profile: UserProfile | null;
  location: StoredUserLocation;
  currentPath: string;
  offline?: boolean;
  forceFirestore?: boolean;
}): Promise<void> {
  const { user, profile, location, currentPath, offline = false, forceFirestore = false } = params;
  const activeLang = readActiveLearningLang();
  const displayName = (profile?.name || user.email?.split("@")[0] || "متعلّم nearfa").trim().slice(0, 40);
  const avatarUrl = (profile?.avatarSrc || "").slice(0, 16000) || undefined;
  const deviceType = detectDeviceType();
  const cleanPath = currentPath.slice(0, 80) || "/";

  const payload = {
    displayName,
    avatarUrl,
    email: user.email || undefined,
    countryCode: location.countryCode,
    countryNameAr: location.countryNameAr,
    city: location.city,
    region: location.region,
    timezone: location.timezone,
    lat: location.source === "gps" ? location.lat : undefined,
    lng: location.source === "gps" ? location.lng : undefined,
    locationSource: location.source,
    permissionState: location.permissionState,
    currentPath: cleanPath,
    learningLang: activeLang,
    deviceType,
    offline,
  };

  const tasks: Array<Promise<unknown>> = [];

  tasks.push(
    (async () => {
      try {
        const headers = await getVerifiedCallerAuthHeaders(user, user.id);
        if (headers.Authorization) {
          await fetch("/api/presence/heartbeat", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...headers,
            },
            body: JSON.stringify(payload),
            keepalive: offline,
          });
        }
      } catch {
        // ignore transient offline errors
      }
    })(),
  );

  if (!offline) {
    tasks.push(
      syncPresenceToFirestoreIfVerified({
        user,
        displayName,
        location,
        currentPath: cleanPath,
        activeLang,
        deviceType,
        force: forceFirestore,
      }),
    );
  }

  await Promise.allSettled(tasks);
}

export async function pingCurrentUserPresenceNow(
  user: AuthUser | null,
  profile: UserProfile | null,
  currentPath = "/",
): Promise<void> {
  if (!user) return;
  await pushPresenceHeartbeat({
    user,
    profile,
    location: getCachedUserLocation(),
    currentPath,
    forceFirestore: true,
  });
}

/**
 * Mounts automatic live presence & location sync once a user is signed in.
 */
export function useLivePresenceTracker(
  user: AuthUser | null,
  profile: UserProfile | null,
  currentPath: string,
): void {
  const location = useUserLocation();
  const latestRef = useRef({ user, profile, location, currentPath });
  latestRef.current = { user, profile, location, currentPath };

  // If browser geolocation permission is already granted, silently refresh coordinates once per session
  const autoCheckedRef = useRef(false);
  useEffect(() => {
    if (!user || autoCheckedRef.current) return;
    autoCheckedRef.current = true;

    const current = getCachedUserLocation();
    const isFreshGps =
      current.source === "gps" &&
      current.permissionState === "granted" &&
      Date.now() - current.updatedAt < 30 * 60 * 1000;
    if (isFreshGps) return;

    if (typeof navigator !== "undefined" && navigator.permissions?.query) {
      navigator.permissions
        .query({ name: "geolocation" })
        .then((status) => {
          if (status.state === "granted") {
            void requestUserLocationPermission(user);
          } else if (status.state === "denied" && current.permissionState !== "denied") {
            saveUserLocation(buildFallbackLocation("denied"));
          }
        })
        .catch(() => {});
    }
  }, [user]);

  // Send lightweight Express heartbeat without triggering forced Firestore presence writes on routes/GPS
  useEffect(() => {
    if (!user) return;

    void pushPresenceHeartbeat({
      user,
      profile,
      location,
      currentPath,
      forceFirestore: false,
    });

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "hidden") return;
      const cur = latestRef.current;
      if (!cur.user) return;
      void pushPresenceHeartbeat({
        user: cur.user,
        profile: cur.profile,
        location: cur.location,
        currentPath: cur.currentPath,
      });
    }, 5 * 60_000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [user?.id, profile?.name, location.countryCode, location.city, location.permissionState, location.source, currentPath]);
}

/**
 * Developer-only live presence & location fetch.
 * Merges Express server live presence (Google + Quick accounts) with Firestore `/live_presence`
 * (strictly gated by admin auth on both server and Firestore rules).
 */
export async function fetchAdminLiveUsers(user: AuthUser | null): Promise<AdminLiveUsersData> {
  const now = Date.now();
  const todayKey = getUtcDateKey();

  let serverData: AdminLiveUsersData | null = null;
  let serverAuthDenied = false;
  let serverErrorMsg: string | null = null;

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3500);
    try {
      const res = auth.currentUser?.emailVerified
        ? await fetchWithAdminToken("/api/admin/live-users", {
            headers: { Accept: "application/json" },
            cache: "no-store",
            signal: controller.signal,
          })
        : await fetch("/api/admin/live-users", {
            headers: {
              Accept: "application/json",
              ...(await getVerifiedCallerAuthHeaders(user)),
            },
            cache: "no-store",
            signal: controller.signal,
          });

      const ct = res.headers.get("content-type") || "";
      if (res.ok && ct.includes("application/json")) {
        serverData = (await res.json()) as AdminLiveUsersData;
      } else if (ct.includes("application/json")) {
        const errData = (await res.json().catch(() => null)) as { error?: string } | null;
        serverErrorMsg = errData?.error || null;
        if (res.status === 401 || res.status === 403) {
          serverAuthDenied = true;
        }
      }
    } finally {
      window.clearTimeout(timer);
    }
  } catch {
    // Allow Firestore live_presence fallback when server fetch fails transiently
  }

  const merged = new Map<string, AdminLiveUserEntry>();
  if (serverData?.users) {
    for (const u of serverData.users) {
      const recomputedOnline =
        u.isOnline || now - u.lastSeenAt <= ONLINE_WINDOW_MS;
      merged.set(u.userId, { ...u, isOnline: recomputedOnline });
    }
  }

  let firestoreSucceeded = false;
  let firestoreUsersCount = 0;
  try {
    const needFirestoreFallback = !serverData?.users || serverData.users.length === 0;
    if (
      needFirestoreFallback &&
      auth.currentUser?.emailVerified &&
      db &&
      !isFirestoreBlocked("live_presence")
    ) {
      const [presenceRes, usersRes] = await Promise.allSettled([
        getDocs(query(collection(db, "live_presence"), limit(150))),
        getDocs(query(collection(db, "users"), limit(150))),
      ]);
      if (presenceRes.status === "rejected") recordFirestoreError(presenceRes.reason, "live_presence");
      if (usersRes.status === "rejected") recordFirestoreError(usersRes.reason, "users_admin");

      if (presenceRes.status === "fulfilled") {
        firestoreSucceeded = true;
        presenceRes.value.forEach((d) => {
          const data = d.data() as Record<string, unknown>;
          const uid = typeof data.userId === "string" ? data.userId : d.id;
          const tsObj = data.updatedAt as Timestamp | undefined;
          const lastSeenAt =
            typeof data.lastSeenMs === "number"
              ? data.lastSeenMs
              : tsObj && typeof tsObj.toMillis === "function"
                ? tsObj.toMillis()
                : 0;
          const existing = merged.get(uid);
          const fsIsOnline = lastSeenAt > 0 && now - lastSeenAt <= ONLINE_WINDOW_MS;
          if (!existing || lastSeenAt >= existing.lastSeenAt) {
            const code = typeof data.countryCode === "string" ? data.countryCode : "UN";
            const info = resolveCountrySafe(code);
            merged.set(uid, {
              userId: uid,
              displayName:
                typeof data.displayName === "string" && data.displayName
                  ? data.displayName
                  : existing?.displayName || "متعلّم nearfa",
              avatarUrl: existing?.avatarUrl,
              email: existing?.email,
              accountType:
                data.accountType === "quick" || data.accountType === "google"
                  ? data.accountType
                  : existing?.accountType || "google",
              countryCode: info.code,
              countryNameAr:
                typeof data.countryNameAr === "string" && data.countryNameAr
                  ? data.countryNameAr
                  : info.nameAr,
              city: typeof data.city === "string" && data.city ? data.city : existing?.city,
              region: typeof data.region === "string" && data.region ? data.region : existing?.region,
              timezone: typeof data.timezone === "string" ? data.timezone : existing?.timezone,
              locationSource:
                data.locationSource === "gps" ||
                data.locationSource === "network" ||
                data.locationSource === "timezone"
                  ? data.locationSource
                  : existing?.locationSource || "timezone",
              permissionState:
                data.permissionState === "granted" ||
                data.permissionState === "denied" ||
                data.permissionState === "prompt" ||
                data.permissionState === "unsupported"
                  ? data.permissionState
                  : existing?.permissionState || "prompt",
              currentPath:
                typeof data.currentPath === "string" ? data.currentPath : existing?.currentPath || "/",
              learningLang:
                typeof data.learningLang === "string" ? data.learningLang : existing?.learningLang || "en",
              deviceType:
                data.deviceType === "phone" || data.deviceType === "tablet" || data.deviceType === "desktop"
                  ? data.deviceType
                  : existing?.deviceType || "phone",
              dateKey: typeof data.dateKey === "string" ? data.dateKey : todayKey,
              firstSeenTodayAt: existing?.firstSeenTodayAt || lastSeenAt,
              lastSeenAt,
              isOnline: fsIsOnline || Boolean(existing?.isOnline && now - existing.lastSeenAt <= ONLINE_WINDOW_MS),
              todayActiveSeconds: existing?.todayActiveSeconds ?? 0,
            });
          }
        });
      }

      if (usersRes.status === "fulfilled") {
        firestoreSucceeded = true;
        firestoreUsersCount = usersRes.value.size;
        usersRes.value.forEach((d) => {
          const data = d.data() as Record<string, unknown>;
          const uid = typeof data.userId === "string" ? data.userId : d.id;
          if (!uid || uid === "guest") return;
          const existing = merged.get(uid);
          const avatarSrc =
            typeof data.avatarSrc === "string" && data.avatarSrc ? data.avatarSrc : undefined;
          const displayName =
            (typeof data.displayName === "string" && data.displayName.trim()) ||
            (typeof data.nameCustom === "string" && data.nameCustom.trim()) ||
            "متعلّم nearfa";
          const tsObj = data.updatedAt as Timestamp | undefined;
          const updatedMs =
            Number(data.clientUpdatedAt) ||
            (tsObj && typeof tsObj.toMillis === "function" ? tsObj.toMillis() : 0);

          if (existing) {
            if (!existing.avatarUrl && avatarSrc) existing.avatarUrl = avatarSrc;
            if (existing.displayName === "متعلّم nearfa" && displayName) {
              existing.displayName = displayName;
            }
            if (updatedMs > existing.lastSeenAt) {
              existing.lastSeenAt = updatedMs;
            }
          } else {
            merged.set(uid, {
              userId: uid,
              displayName,
              avatarUrl: avatarSrc,
              accountType: uid.startsWith("u_") ? "quick" : "google",
              countryCode: "UN",
              countryNameAr: "غير محدد",
              locationSource: "timezone",
              permissionState: "prompt",
              currentPath: "/",
              learningLang:
                typeof data.activeLang === "string" && data.activeLang ? data.activeLang : "en",
              deviceType: "phone",
              dateKey: updatedMs > 0 ? new Date(updatedMs).toISOString().slice(0, 10) : "",
              firstSeenTodayAt: updatedMs,
              lastSeenAt: updatedMs,
              isOnline: false,
              todayActiveSeconds: 0,
            });
          }
        });
      }
    }
  } catch {
    // Firestore merge is supplemental unless server also failed
  }

  if (!serverData && !firestoreSucceeded) {
    throw new Error(
      serverErrorMsg ||
        (serverAuthDenied
          ? "صلاحية عرض بيانات المتصلين حصرية لمطوّر التطبيق فقط."
          : "تعذّر تحميل بيانات المتصلين الآن."),
    );
  }

  const users = Array.from(merged.values()).sort((a, b) => {
    if (a.isOnline !== b.isOnline) return a.isOnline ? -1 : 1;
    return b.lastSeenAt - a.lastSeenAt;
  });

  const countryMap = new Map<string, AdminLiveCountrySummary>();
  let onlineNowCount = 0;
  let activeTodayCount = 0;
  let gpsEnabledCount = 0;

  for (const u of users) {
    const isToday = u.dateKey === todayKey || (u.lastSeenAt > 0 && now - u.lastSeenAt <= 24 * 60 * 60 * 1000);
    if (u.isOnline) onlineNowCount++;
    if (isToday) activeTodayCount++;
    if (u.locationSource === "gps" || u.permissionState === "granted") gpsEnabledCount++;
    if (u.countryCode && u.countryCode !== "UN") {
      const code = u.countryCode;
      const agg = countryMap.get(code) ?? {
        countryCode: code,
        countryNameAr: u.countryNameAr,
        onlineCount: 0,
        todayCount: 0,
        totalCount: 0,
        gpsCount: 0,
      };
      agg.totalCount++;
      if (u.isOnline) agg.onlineCount++;
      if (isToday) agg.todayCount++;
      if (u.locationSource === "gps" || u.permissionState === "granted") agg.gpsCount++;
      countryMap.set(code, agg);
    }
  }

  return {
    generatedAt: serverData?.generatedAt ?? now,
    dateKey: serverData?.dateKey ?? todayKey,
    onlineNowCount,
    activeTodayCount,
    gpsEnabledCount,
    totalTrackedCount: users.length,
    totalUsersCount: Math.max(users.length, activeTodayCount, firestoreUsersCount),
    countries: Array.from(countryMap.values()).sort(
      (a, b) =>
        b.onlineCount - a.onlineCount ||
        b.todayCount - a.todayCount ||
        b.totalCount - a.totalCount,
    ),
    users,
  };
}
