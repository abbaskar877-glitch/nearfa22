import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "../data");
const STORE_FILE = path.join(DATA_DIR, "live_presence.json");

const ONLINE_WINDOW_MS = 5 * 60_000; // 5 minutes active heartbeat window
const MAX_RECORDS = 1500;

export type LocationSource = "gps" | "network" | "timezone";
export type LocationPermissionState = "granted" | "denied" | "prompt" | "unsupported";
export type DeviceType = "phone" | "tablet" | "desktop";

export interface LivePresenceRecord {
  userId: string;
  displayName: string;
  avatarUrl?: string;
  email?: string;
  accountType: "google" | "quick";
  countryCode: string; // ISO-2 uppercase or "UN"
  countryNameAr: string;
  city?: string;
  region?: string;
  timezone?: string;
  lat?: number;
  lng?: number;
  locationSource: LocationSource;
  permissionState: LocationPermissionState;
  currentPath: string;
  learningLang: string;
  deviceType: DeviceType;
  dateKey: string;
  firstSeenTodayAt: number;
  lastSeenAt: number;
  explicitOffline?: boolean;
  todayActiveSeconds: number;
}

export interface AdminLiveUserItem extends LivePresenceRecord {
  isOnline: boolean;
}

export interface AdminCountrySummary {
  countryCode: string;
  countryNameAr: string;
  onlineCount: number;
  todayCount: number;
  totalCount: number;
  gpsCount: number;
}

export interface AdminLiveUsersSnapshot {
  generatedAt: number;
  dateKey: string;
  onlineNowCount: number;
  activeTodayCount: number;
  gpsEnabledCount: number;
  totalTrackedCount: number;
  countries: AdminCountrySummary[];
  users: AdminLiveUserItem[];
}

export interface ResolvedGeoLocation {
  countryCode: string;
  countryNameAr: string;
  city?: string;
  region?: string;
  lat: number;
  lng: number;
  source: "gps";
}

const ARABIC_COUNTRY_FALLBACKS: Record<string, string> = {
  IQ: "العراق",
  SA: "السعودية",
  EG: "مصر",
  AE: "الإمارات",
  KW: "الكويت",
  QA: "قطر",
  BH: "البحرين",
  OM: "عُمان",
  JO: "الأردن",
  LB: "لبنان",
  SY: "سوريا",
  PS: "فلسطين",
  YE: "اليمن",
  SD: "السودان",
  LY: "ليبيا",
  TN: "تونس",
  DZ: "الجزائر",
  MA: "المغرب",
  MR: "موريتانيا",
  SO: "الصومال",
  DJ: "جيبوتي",
  KM: "جزر القمر",
  TR: "تركيا",
  DE: "ألمانيا",
  GB: "بريطانيا",
  US: "الولايات المتحدة",
  CA: "كندا",
  FR: "فرنسا",
  NL: "هولندا",
  SE: "السويد",
  ES: "إسبانيا",
  IT: "إيطاليا",
  AU: "أستراليا",
  MY: "ماليزيا",
  ID: "إندونيسيا",
  PK: "باكستان",
  IN: "الهند",
  RU: "روسيا",
  JP: "اليابان",
  KR: "كوريا الجنوبية",
  CN: "الصين",
  BR: "البرازيل",
  MX: "المكسيك",
};

function getArabicCountryName(code: string, fallbackName?: string): string {
  const upper = code.trim().toUpperCase();
  if (ARABIC_COUNTRY_FALLBACKS[upper]) return ARABIC_COUNTRY_FALLBACKS[upper];
  if (/^[A-Z]{2}$/.test(upper)) {
    try {
      const dn = new Intl.DisplayNames(["ar"], { type: "region" });
      const resolved = dn.of(upper);
      if (resolved && resolved !== upper) return resolved;
    } catch {
      // ignore
    }
  }
  return fallbackName?.trim() || "غير محدد";
}

function getTodayDateKeyUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

function clampString(val: unknown, maxLen: number): string {
  if (typeof val !== "string") return "";
  return val.replace(/[\u0000-\u001F\u007F]/g, "").trim().slice(0, maxLen);
}

function loadStore(): Map<string, LivePresenceRecord> {
  const map = new Map<string, LivePresenceRecord>();
  try {
    if (fs.existsSync(STORE_FILE)) {
      const raw = JSON.parse(fs.readFileSync(STORE_FILE, "utf8")) as unknown;
      if (raw && typeof raw === "object" && !Array.isArray(raw)) {
        for (const [uid, rec] of Object.entries(raw as Record<string, LivePresenceRecord>)) {
          if (!rec || typeof rec !== "object" || rec.userId !== uid) continue;
          if (!/^[a-zA-Z0-9_-]{1,128}$/.test(uid)) continue;
          map.set(uid, rec);
        }
      }
    }
  } catch {
    // ignore corrupt cache file
  }
  return map;
}

const presenceMap = loadStore();
let persistTimer: NodeJS.Timeout | null = null;

function schedulePersist(): void {
  if (persistTimer) return;
  persistTimer = setTimeout(() => {
    persistTimer = null;
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      // Cap total stored records by recency
      if (presenceMap.size > MAX_RECORDS) {
        const sorted = Array.from(presenceMap.values()).sort(
          (a, b) => b.lastSeenAt - a.lastSeenAt,
        );
        presenceMap.clear();
        for (const item of sorted.slice(0, MAX_RECORDS)) {
          presenceMap.set(item.userId, item);
        }
      }
      const obj = Object.fromEntries(presenceMap.entries());
      const tmp = `${STORE_FILE}.tmp.${process.pid}.${Date.now()}`;
      fs.writeFileSync(tmp, JSON.stringify(obj), { encoding: "utf8", mode: 0o600 });
      fs.renameSync(tmp, STORE_FILE);
    } catch {
      // ignore disk write errors
    }
  }, 1500);
}

export function upsertLivePresence(input: {
  userId: string;
  accountType: "google" | "quick";
  displayName?: string;
  avatarUrl?: string;
  email?: string;
  countryCode?: string;
  countryNameAr?: string;
  city?: string;
  region?: string;
  timezone?: string;
  lat?: number;
  lng?: number;
  locationSource?: LocationSource;
  permissionState?: LocationPermissionState;
  currentPath?: string;
  learningLang?: string;
  deviceType?: DeviceType;
  offline?: boolean;
}): LivePresenceRecord {
  const now = Date.now();
  const todayKey = getTodayDateKeyUtc();
  const existing = presenceMap.get(input.userId);

  const rawCode = clampString(input.countryCode, 2).toUpperCase();
  const validCode = /^[A-Z]{2}$/.test(rawCode)
    ? rawCode
    : existing?.countryCode || "UN";

  const incomingSource: LocationSource =
    input.locationSource === "gps" ||
    input.locationSource === "network" ||
    input.locationSource === "timezone"
      ? input.locationSource
      : existing?.locationSource || "timezone";

  // Never downgrade an existing GPS fix to a lower-precision timezone guess unless GPS is newly updated
  const keepExistingGps =
    existing?.locationSource === "gps" &&
    incomingSource !== "gps" &&
    input.permissionState !== "denied";

  const finalCountryCode = keepExistingGps ? existing.countryCode : validCode;
  const finalCountryNameAr = keepExistingGps
    ? existing.countryNameAr
    : clampString(input.countryNameAr, 60) || getArabicCountryName(finalCountryCode);
  const finalCity = keepExistingGps
    ? existing.city
    : clampString(input.city, 80) || existing?.city || undefined;
  const finalRegion = keepExistingGps
    ? existing.region
    : clampString(input.region, 80) || existing?.region || undefined;
  const finalSource: LocationSource = keepExistingGps ? "gps" : incomingSource;

  const latNum =
    typeof input.lat === "number" && Number.isFinite(input.lat) && input.lat >= -90 && input.lat <= 90
      ? Math.round(input.lat * 100) / 100
      : existing?.lat;
  const lngNum =
    typeof input.lng === "number" && Number.isFinite(input.lng) && input.lng >= -180 && input.lng <= 180
      ? Math.round(input.lng * 100) / 100
      : existing?.lng;

  const permissionState: LocationPermissionState =
    input.permissionState === "granted" ||
    input.permissionState === "denied" ||
    input.permissionState === "prompt" ||
    input.permissionState === "unsupported"
      ? input.permissionState
      : existing?.permissionState || "prompt";

  const deviceType: DeviceType =
    input.deviceType === "phone" || input.deviceType === "tablet" || input.deviceType === "desktop"
      ? input.deviceType
      : existing?.deviceType || "phone";

  const isSameDay = existing?.dateKey === todayKey;
  const deltaSec =
    isSameDay && existing && !input.offline
      ? Math.min(90, Math.max(0, Math.round((now - existing.lastSeenAt) / 1000)))
      : 0;
  const todayActiveSeconds = isSameDay
    ? Math.min(86400, (existing?.todayActiveSeconds ?? 0) + (deltaSec >= 5 ? deltaSec : 0))
    : 15;

  const avatarClean = clampString(input.avatarUrl, 16000);
  const record: LivePresenceRecord = {
    userId: input.userId,
    displayName: clampString(input.displayName, 40) || existing?.displayName || "متعلّم nearfa",
    avatarUrl: avatarClean || existing?.avatarUrl,
    email: clampString(input.email, 120) || existing?.email,
    accountType: input.accountType,
    countryCode: finalCountryCode,
    countryNameAr: finalCountryNameAr,
    city: finalCity,
    region: finalRegion,
    timezone: clampString(input.timezone, 64) || existing?.timezone,
    lat: finalSource === "gps" ? latNum : undefined,
    lng: finalSource === "gps" ? lngNum : undefined,
    locationSource: finalSource,
    permissionState,
    currentPath: clampString(input.currentPath, 80) || existing?.currentPath || "/",
    learningLang: clampString(input.learningLang, 12) || existing?.learningLang || "en",
    deviceType,
    dateKey: todayKey,
    firstSeenTodayAt: isSameDay && existing ? existing.firstSeenTodayAt : now,
    lastSeenAt: now,
    explicitOffline: Boolean(input.offline),
    todayActiveSeconds,
  };

  presenceMap.set(input.userId, record);
  schedulePersist();
  return record;
}

export function listAllLivePresenceRecords(): LivePresenceRecord[] {
  return Array.from(presenceMap.values()).sort((a, b) => b.lastSeenAt - a.lastSeenAt);
}

export function getLivePresenceByUid(uid: string): LivePresenceRecord | null {
  const clean = uid.trim();
  if (!clean) return null;
  return presenceMap.get(clean) ?? null;
}

export function getAdminLiveUsersSnapshot(): AdminLiveUsersSnapshot {
  const now = Date.now();
  const todayKey = getTodayDateKeyUtc();

  const users: AdminLiveUserItem[] = [];
  const countryAgg = new Map<string, AdminCountrySummary>();
  let onlineNowCount = 0;
  let activeTodayCount = 0;
  let gpsEnabledCount = 0;

  for (const rec of presenceMap.values()) {
    const isOnline = !rec.explicitOffline && now - rec.lastSeenAt <= ONLINE_WINDOW_MS;
    const isToday = rec.dateKey === todayKey || now - rec.lastSeenAt <= 24 * 60 * 60 * 1000;
    if (isOnline) onlineNowCount++;
    if (isToday) activeTodayCount++;
    if (rec.locationSource === "gps" || rec.permissionState === "granted") gpsEnabledCount++;

    const code = rec.countryCode || "UN";
    const countryNameAr = rec.countryNameAr || getArabicCountryName(code);
    let agg = countryAgg.get(code);
    if (!agg) {
      agg = {
        countryCode: code,
        countryNameAr,
        onlineCount: 0,
        todayCount: 0,
        totalCount: 0,
        gpsCount: 0,
      };
      countryAgg.set(code, agg);
    }
    agg.totalCount++;
    if (isOnline) agg.onlineCount++;
    if (isToday) agg.todayCount++;
    if (rec.locationSource === "gps" || rec.permissionState === "granted") agg.gpsCount++;

    users.push({
      ...rec,
      countryNameAr,
      isOnline,
    });
  }

  users.sort((a, b) => {
    if (a.isOnline !== b.isOnline) return a.isOnline ? -1 : 1;
    return b.lastSeenAt - a.lastSeenAt;
  });

  const countries = Array.from(countryAgg.values()).sort(
    (a, b) =>
      b.onlineCount - a.onlineCount ||
      b.todayCount - a.todayCount ||
      b.totalCount - a.totalCount,
  );

  return {
    generatedAt: now,
    dateKey: todayKey,
    onlineNowCount,
    activeTodayCount,
    gpsEnabledCount,
    totalTrackedCount: users.length,
    countries,
    users: users.slice(0, 400),
  };
}

/**
 * Server-side reverse-geocoding for verified GPS coordinates.
 * Uses free zero-key BigDataCloud + OpenStreetMap Nominatim fallback with strict timeout.
 */
export async function resolveCoordinatesToLocation(
  lat: number,
  lng: number,
): Promise<ResolvedGeoLocation> {
  const safeLat = Math.round(lat * 1000) / 1000;
  const safeLng = Math.round(lng * 1000) / 1000;

  // Primary: BigDataCloud client-free reverse geocode (fast, Arabic locality support, no key)
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3800);
    const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(String(safeLat))}&longitude=${encodeURIComponent(String(safeLng))}&localityLanguage=ar`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    }).finally(() => clearTimeout(timer));

    if (res.ok) {
      const data = (await res.json()) as {
        countryCode?: string;
        countryName?: string;
        city?: string;
        locality?: string;
        principalSubdivision?: string;
      };
      const code = clampString(data.countryCode, 2).toUpperCase();
      if (/^[A-Z]{2}$/.test(code)) {
        return {
          countryCode: code,
          countryNameAr: getArabicCountryName(code, data.countryName),
          city: clampString(data.city || data.locality, 80) || undefined,
          region: clampString(data.principalSubdivision, 80) || undefined,
          lat: Math.round(lat * 100) / 100,
          lng: Math.round(lng * 100) / 100,
          source: "gps",
        };
      }
    }
  } catch {
    // try fallback
  }

  // Fallback: OpenStreetMap Nominatim reverse geocode
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4200);
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(String(safeLat))}&lon=${encodeURIComponent(String(safeLng))}&accept-language=ar`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        "User-Agent": "nearfa-language-app/1.0",
      },
    }).finally(() => clearTimeout(timer));

    if (res.ok) {
      const data = (await res.json()) as {
        address?: {
          country_code?: string;
          country?: string;
          city?: string;
          town?: string;
          village?: string;
          state?: string;
          governorate?: string;
        };
      };
      const addr = data.address;
      const code = clampString(addr?.country_code, 2).toUpperCase();
      if (/^[A-Z]{2}$/.test(code)) {
        return {
          countryCode: code,
          countryNameAr: getArabicCountryName(code, addr?.country),
          city:
            clampString(addr?.city || addr?.town || addr?.village, 80) || undefined,
          region: clampString(addr?.state || addr?.governorate, 80) || undefined,
          lat: Math.round(lat * 100) / 100,
          lng: Math.round(lng * 100) / 100,
          source: "gps",
        };
      }
    }
  } catch {
    // graceful offline fallback
  }

  return {
    countryCode: "UN",
    countryNameAr: "غير محدد",
    lat: Math.round(lat * 100) / 100,
    lng: Math.round(lng * 100) / 100,
    source: "gps",
  };
}
