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
  where,
} from "firebase/firestore";
import type { AuthUser } from "./auth";
import { isDeveloperAdmin } from "./communityStories";
import { compressEventBannerImage } from "./eventsStore";
import {
  auth,
  db,
  isFirestoreBlocked,
  isFirestoreQuotaCooldownActive,
  isFirestoreQuotaExceeded,
  markFirestoreQuotaExceeded,
  recordFirestoreError,
} from "./firebase";

export const CHANNEL_ADS_COLLECTION = "channel_ads";
export const CHANNEL_ADS_CHANGE_EVENT = "nearfa-channel-ads-change";

const CHANNEL_ADS_CACHE_KEY = "nearfa-channel-ads-cache-v1";
const CHANNEL_ADS_SYNC_AT_KEY = "nearfa-channel-ads-sync-at-v1";
const CHANNEL_ADS_SYNC_TTL_MS = 6 * 60 * 60_000; // Express RAM check only (0 Firestore reads; server caches 7 days)
const CHANNEL_ADS_FS_FALLBACK_TTL_MS = 7 * 24 * 60 * 60_000; // Direct Firestore fallback capped to 7 days

export type ChannelAdStatus = "published" | "draft";
export type ChannelAdPlacement = "both" | "home" | "school";

export interface ChannelAd {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  channelUrl: string;
  ctaLabel: string;
  coverImage: string;
  galleryImages: string[];
  status: ChannelAdStatus;
  placement: ChannelAdPlacement;
  sortOrder: number;
  createdBy: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export function sanitizeChannelUrl(raw: unknown): string {
  const s = String(raw ?? "").trim().slice(0, 320);
  if (!s) return "";
  try {
    const candidate = /^https?:\/\//i.test(s) ? s : `https://${s}`;
    const parsed = new URL(candidate);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return "";
    if (!parsed.hostname || !parsed.hostname.includes(".")) return "";
    return parsed.toString().slice(0, 320);
  } catch {
    return "";
  }
}

export function sanitizeChannelCoverImage(raw: unknown): string {
  const s = String(raw ?? "").trim();
  if (!s || s.length > 300_000) return "";
  if (/^data:image\/(jpeg|png|webp);base64,/i.test(s)) return s;
  try {
    const parsed = new URL(s);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString().slice(0, 300_000);
    }
  } catch {
    return "";
  }
  return "";
}

export function sanitizeChannelGalleryImage(raw: unknown): string {
  const s = String(raw ?? "").trim();
  if (!s || s.length > 160_000) return "";
  if (/^data:image\/(jpeg|png|webp);base64,/i.test(s)) return s;
  try {
    const parsed = new URL(s);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString().slice(0, 160_000);
    }
  } catch {
    return "";
  }
  return "";
}

function safeId(raw: unknown): string {
  const cleaned = String(raw ?? "")
    .trim()
    .replace(/[^a-zA-Z0-9_\-]/g, "_")
    .slice(0, 64);
  if (cleaned.length >= 2) return cleaned;
  return `ad_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function clampInt(raw: unknown, min: number, max: number, fallback: number): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(n)));
}

export function generateChannelAdId(): string {
  return `cad_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function normalizeChannelAd(raw: Partial<ChannelAd>): ChannelAd {
  const now = Date.now();
  const status: ChannelAdStatus = raw.status === "draft" ? "draft" : "published";
  const placement: ChannelAdPlacement =
    raw.placement === "home" || raw.placement === "school" ? raw.placement : "both";
  const galleryImages = Array.isArray(raw.galleryImages)
    ? raw.galleryImages
        .map((img) => sanitizeChannelGalleryImage(img))
        .filter((img) => Boolean(img))
        .slice(0, 5)
    : [];
  return {
    id: safeId(raw.id),
    title: String(raw.title ?? "").trim().slice(0, 80) || "قناة مميّزة",
    subtitle: String(raw.subtitle ?? "").trim().slice(0, 180),
    description: String(raw.description ?? "").trim().slice(0, 2500),
    channelUrl: sanitizeChannelUrl(raw.channelUrl),
    ctaLabel: String(raw.ctaLabel ?? "").trim().slice(0, 32) || "انضم للقناة",
    coverImage: sanitizeChannelCoverImage(raw.coverImage),
    galleryImages,
    status,
    placement,
    sortOrder: clampInt(raw.sortOrder, 0, 9999, 10),
    createdBy: String(raw.createdBy ?? "dev").trim().slice(0, 128) || "dev",
    createdAtMs: clampInt(raw.createdAtMs, 0, 4_102_444_800_000, now),
    updatedAtMs: clampInt(raw.updatedAtMs, 0, 4_102_444_800_000, now),
  };
}

function readCachedRaw(): ChannelAd[] {
  try {
    const raw = localStorage.getItem(CHANNEL_ADS_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => normalizeChannelAd(item as Partial<ChannelAd>))
      .sort((a, b) => a.sortOrder - b.sortOrder || b.updatedAtMs - a.updatedAtMs);
  } catch {
    return [];
  }
}

function writeCachedRaw(items: ChannelAd[]): void {
  try {
    localStorage.setItem(CHANNEL_ADS_CACHE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}

function readLastSyncMs(): number {
  try {
    const v = Number(localStorage.getItem(CHANNEL_ADS_SYNC_AT_KEY) || "0");
    return Number.isFinite(v) ? v : 0;
  } catch {
    return 0;
  }
}

function writeLastSyncMs(ts: number): void {
  try {
    localStorage.setItem(CHANNEL_ADS_SYNC_AT_KEY, String(ts));
  } catch {
    // ignore
  }
}

function emitChannelAdsChange(): void {
  window.dispatchEvent(new CustomEvent(CHANNEL_ADS_CHANGE_EVENT));
}

export function filterAdsForPlacement(
  ads: ChannelAd[],
  placement: "home" | "school" | "all",
  includeDrafts = false,
): ChannelAd[] {
  return ads
    .filter((ad) => (includeDrafts ? true : ad.status === "published" && Boolean(ad.channelUrl)))
    .filter((ad) => {
      if (placement === "all") return true;
      return ad.placement === "both" || ad.placement === placement;
    })
    .sort((a, b) => a.sortOrder - b.sortOrder || b.updatedAtMs - a.updatedAtMs);
}

export function getCachedChannelAds(
  placement: "home" | "school" | "all" = "all",
  includeDrafts = false,
): ChannelAd[] {
  return filterAdsForPlacement(readCachedRaw(), placement, includeDrafts);
}

function canReadChannelAds(): boolean {
  return Boolean(db && !isFirestoreBlocked("channel_ads") && !isFirestoreQuotaCooldownActive());
}

async function invalidateChannelAdsServerCacheClient(): Promise<void> {
  try {
    const fb = auth?.currentUser;
    if (!fb) return;
    const token = await fb.getIdToken().catch(() => null);
    if (!token) return;
    await fetch("/api/public/channel-ads/invalidate", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    // non-fatal
  }
}

export async function listChannelAds(
  user: AuthUser | null,
  options: { adminMode?: boolean; forceCloud?: boolean } = {},
): Promise<{ ads: ChannelAd[]; source: "cloud" | "local" }> {
  const isDev = Boolean(options.adminMode) && isDeveloperAdmin(user);
  const cachedAll = readCachedRaw();
  const cached = isDev ? cachedAll : cachedAll.filter((ad) => ad.status === "published");

  const lastSync = readLastSyncMs();
  if (
    !options.forceCloud &&
    lastSync > 0 &&
    Date.now() - lastSync < CHANNEL_ADS_SYNC_TTL_MS
  ) {
    return { ads: cached, source: "local" };
  }

  // Regular users always try the shared Express 7-day cache first (0 Firestore reads per user).
  if (!isDev) {
    try {
      const ctrl = new AbortController();
      const timer = window.setTimeout(() => ctrl.abort(), 3500);
      try {
        const res = await fetch("/api/public/channel-ads", {
          signal: ctrl.signal,
          cache: options.forceCloud ? "no-store" : "default",
        });
        const ct = res.headers.get("content-type") || "";
        if (res.ok && ct.includes("application/json")) {
          const json = (await res.json()) as {
            ok?: boolean;
            docs?: Array<{ id?: string; data?: Partial<ChannelAd> }>;
          };
          if (json?.ok && Array.isArray(json.docs)) {
            const list = json.docs
              .map((row) => normalizeChannelAd({ ...(row.data ?? {}), id: row.id }))
              .filter((ad) => ad.status === "published")
              .sort((a, b) => a.sortOrder - b.sortOrder || b.updatedAtMs - a.updatedAtMs);
            writeCachedRaw(list);
            writeLastSyncMs(Date.now());
            emitChannelAdsChange();
            return { ads: list, source: "cloud" };
          }
        }
      } finally {
        window.clearTimeout(timer);
      }
    } catch {
      // fall through to 7-day guarded Firestore fallback
    }
  }

  if (!canReadChannelAds()) {
    return { ads: cached, source: "local" };
  }

  // Guard direct client Firestore fallback for non-dev users to at most once every 7 days.
  if (
    !isDev &&
    !options.forceCloud &&
    lastSync > 0 &&
    Date.now() - lastSync < CHANNEL_ADS_FS_FALLBACK_TTL_MS
  ) {
    return { ads: cached, source: "local" };
  }

  try {
    const colRef = collection(db, CHANNEL_ADS_COLLECTION);
    const snap =
      isDev && auth?.currentUser
        ? await getDocs(query(colRef, limit(50)))
        : await getDocs(query(colRef, where("status", "==", "published"), limit(50)));

    const list: ChannelAd[] = [];
    snap.forEach((d) => {
      const normalized = normalizeChannelAd({ ...(d.data() as Partial<ChannelAd>), id: d.id });
      if (isDev || normalized.status === "published") {
        list.push(normalized);
      }
    });
    list.sort((a, b) => a.sortOrder - b.sortOrder || b.updatedAtMs - a.updatedAtMs);
    writeCachedRaw(list);
    writeLastSyncMs(Date.now());
    emitChannelAdsChange();
    return { ads: list, source: "cloud" };
  } catch (err) {
    recordFirestoreError(err, "channel_ads");
    return { ads: cached, source: "local" };
  }
}

export async function getChannelAdById(
  user: AuthUser | null,
  adId: string,
): Promise<ChannelAd | null> {
  const cleanId = safeId(adId);
  const isDev = isDeveloperAdmin(user);
  const cached = readCachedRaw().find((a) => a.id === cleanId);
  if (cached && (isDev || cached.status === "published")) {
    return cached;
  }
  if (!canReadChannelAds()) return null;
  try {
    const snap = await getDoc(doc(db, CHANNEL_ADS_COLLECTION, cleanId));
    if (!snap.exists()) return null;
    const normalized = normalizeChannelAd({ ...(snap.data() as Partial<ChannelAd>), id: snap.id });
    if (!isDev && normalized.status !== "published") return null;
    const nextCache = [
      normalized,
      ...readCachedRaw().filter((a) => a.id !== normalized.id),
    ].sort((a, b) => a.sortOrder - b.sortOrder || b.updatedAtMs - a.updatedAtMs);
    writeCachedRaw(nextCache);
    return normalized;
  } catch (err) {
    recordFirestoreError(err, "channel_ads");
    return cached && (isDev || cached.status === "published") ? cached : null;
  }
}

export async function compressChannelAdCover(file: File): Promise<string> {
  const isImageMime = file.type && /^image\//i.test(file.type);
  const isImageExt = /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i.test(file.name || "");
  if (!isImageMime && !isImageExt) {
    throw new Error("اختر ملف صورة صالح من الهاتف.");
  }
  if (file.size > 20 * 1024 * 1024) {
    throw new Error("حجم الصورة كبير جداً (الحد الأقصى 20MB).");
  }
  try {
    return await compressEventBannerImage(file, 680, 230_000);
  } catch {
    // Fallback JPEG pass for browsers where MIME check or WebP encoding fails
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("تعذّر قراءة الصورة — جرّب صورة بصيغة JPG أو PNG."));
        el.src = objectUrl;
      });
      const maxSide = 600;
      const ratio = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
      let w = Math.max(1, Math.round((img.width || 1) * ratio));
      let h = Math.max(1, Math.round((img.height || 1) * ratio));
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("تعذّر ضغط الصورة في هذا المتصفح.");
      for (let i = 0; i < 6; i++) {
        canvas.width = w;
        canvas.height = h;
        ctx.fillStyle = "#FAF6EE";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const jpeg = canvas.toDataURL("image/jpeg", Math.max(0.42, 0.8 - i * 0.08));
        if (jpeg.length <= 240_000) return jpeg;
        w = Math.max(220, Math.round(w * 0.8));
        h = Math.max(160, Math.round(h * 0.8));
      }
      throw new Error("حجم الصورة لا يزال كبيراً — اختر صورة أصغر.");
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }
}

export async function compressChannelAdGalleryImage(file: File): Promise<string> {
  const isImageMime = file.type && /^image\//i.test(file.type);
  const isImageExt = /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i.test(file.name || "");
  if (!isImageMime && !isImageExt) {
    throw new Error("اختر ملف صورة صالح من الهاتف.");
  }
  if (file.size > 20 * 1024 * 1024) {
    throw new Error("حجم الصورة كبير جداً (الحد الأقصى 20MB).");
  }
  try {
    return await compressEventBannerImage(file, 720, 125_000);
  } catch {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("تعذّر قراءة الصورة — جرّب JPG أو PNG."));
        el.src = objectUrl;
      });
      const maxSide = 680;
      const ratio = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
      let w = Math.max(1, Math.round((img.width || 1) * ratio));
      let h = Math.max(1, Math.round((img.height || 1) * ratio));
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("تعذّر ضغط الصورة في هذا المتصفح.");
      for (let i = 0; i < 6; i++) {
        canvas.width = w;
        canvas.height = h;
        ctx.fillStyle = "#FAF6EE";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const jpeg = canvas.toDataURL("image/jpeg", Math.max(0.4, 0.78 - i * 0.08));
        if (jpeg.length <= 145_000) return jpeg;
        w = Math.max(240, Math.round(w * 0.8));
        h = Math.max(180, Math.round(h * 0.8));
      }
      throw new Error("حجم الصورة لا يزال كبيراً — اختر صورة أصغر.");
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }
}

export async function saveChannelAd(
  user: AuthUser | null,
  input: Partial<ChannelAd> & { title: string; channelUrl: string },
): Promise<{ ad: ChannelAd; source: "cloud" | "local"; errorMessage?: string }> {
  if (!isDeveloperAdmin(user)) {
    throw new Error("هذه الصلاحية مخصصة لمطوّر التطبيق فقط.");
  }

  const safeUrl = sanitizeChannelUrl(input.channelUrl);
  if (!safeUrl) {
    throw new Error("أدخل رابط قناة صحيح يبدأ بـ https:// (مثل https://t.me/...).");
  }

  const cleanTitle = String(input.title ?? "").trim().slice(0, 80);
  if (cleanTitle.length < 2) {
    throw new Error("أدخل اسم القناة (حرفين على الأقل).");
  }

  const now = Date.now();
  const id = input.id ? safeId(input.id) : generateChannelAdId();
  const existingLocal = readCachedRaw().find((a) => a.id === id);
  const uid = auth?.currentUser?.uid || user?.id || "dev";

  const normalized = normalizeChannelAd({
    ...input,
    id,
    title: cleanTitle,
    channelUrl: safeUrl,
    createdBy: existingLocal?.createdBy || input.createdBy || uid,
    createdAtMs: existingLocal?.createdAtMs || input.createdAtMs || now,
    updatedAtMs: now,
  });

  // Update local cache immediately
  const nextLocal = [
    normalized,
    ...readCachedRaw().filter((a) => a.id !== normalized.id),
  ].sort((a, b) => a.sortOrder - b.sortOrder || b.updatedAtMs - a.updatedAtMs);
  writeCachedRaw(nextLocal);
  emitChannelAdsChange();

  if (!db) {
    return { ad: normalized, source: "local", errorMessage: "اتصال قاعدة البيانات غير مفعّل." };
  }
  if (!auth?.currentUser) {
    return {
      ad: normalized,
      source: "local",
      errorMessage: "سجّل دخولك بحساب المطوّر لنشر القناة للجميع.",
    };
  }
  if (isFirestoreQuotaCooldownActive()) {
    return {
      ad: normalized,
      source: "local",
      errorMessage: "تم بلوغ حد Firestore المؤقت — سيتزامن لاحقاً.",
    };
  }

  try {
    const ref = doc(db, CHANNEL_ADS_COLLECTION, normalized.id);
    const snap = await getDoc(ref);
    const payloadBase = {
      id: normalized.id,
      title: normalized.title,
      subtitle: normalized.subtitle,
      description: normalized.description,
      channelUrl: normalized.channelUrl,
      ctaLabel: normalized.ctaLabel,
      coverImage: normalized.coverImage,
      galleryImages: normalized.galleryImages,
      status: normalized.status,
      placement: normalized.placement,
      sortOrder: normalized.sortOrder,
      createdBy: normalized.createdBy,
      createdAtMs: normalized.createdAtMs,
      updatedAtMs: normalized.updatedAtMs,
      updatedAt: serverTimestamp(),
    };

    if (snap.exists()) {
      const serverData = snap.data() as Partial<ChannelAd>;
      await setDoc(
        ref,
        {
          ...payloadBase,
          createdBy:
            typeof serverData.createdBy === "string" && serverData.createdBy
              ? serverData.createdBy
              : normalized.createdBy,
          createdAtMs:
            typeof serverData.createdAtMs === "number" && serverData.createdAtMs >= 0
              ? Math.floor(serverData.createdAtMs)
              : normalized.createdAtMs,
        },
        { merge: true },
      );
    } else {
      await setDoc(ref, { ...payloadBase, createdAt: serverTimestamp() }, { merge: false });
    }

    writeLastSyncMs(Date.now());
    emitChannelAdsChange();
    void invalidateChannelAdsServerCacheClient();
    return { ad: normalized, source: "cloud" };
  } catch (err) {
    if (isFirestoreQuotaExceeded(err)) markFirestoreQuotaExceeded();
    recordFirestoreError(err, "channel_ads");
    return {
      ad: normalized,
      source: "local",
      errorMessage: "تم الحفظ محلياً فقط — تعذّرت المزامنة مع السحابة الآن.",
    };
  }
}

export async function deleteChannelAd(
  user: AuthUser | null,
  adId: string,
): Promise<{ source: "cloud" | "local" }> {
  if (!isDeveloperAdmin(user)) {
    throw new Error("هذه الصلاحية مخصصة لمطوّر التطبيق فقط.");
  }
  const nextLocal = readCachedRaw().filter((a) => a.id !== adId);
  writeCachedRaw(nextLocal);
  emitChannelAdsChange();

  if (!db || !auth?.currentUser || isFirestoreQuotaCooldownActive()) {
    return { source: "local" };
  }

  try {
    await deleteDoc(doc(db, CHANNEL_ADS_COLLECTION, adId));
    writeLastSyncMs(Date.now());
    emitChannelAdsChange();
    void invalidateChannelAdsServerCacheClient();
    return { source: "cloud" };
  } catch (err) {
    if (isFirestoreQuotaExceeded(err)) markFirestoreQuotaExceeded();
    recordFirestoreError(err, "channel_ads");
    return { source: "local" };
  }
}
