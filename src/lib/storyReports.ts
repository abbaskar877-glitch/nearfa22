import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from "firebase/firestore";
import { getOrCreateQuickUid, type AuthUser, type UserProfile } from "./auth";
import {
  auth,
  db,
  hasFirebaseCloudAccess,
  isFirestoreBlocked,
  recordFirestoreError,
} from "./firebase";
import { fetchWithAdminToken } from "./moderationAdmin";
import type { StoryLibraryMeta, StorySourceKind } from "./storyLibrary";
import { getVerifiedCallerAuthHeaders } from "./callerAuth";

export type StoryReportReason =
  | "inappropriate"
  | "offensive"
  | "text_error"
  | "technical"
  | "other";

export type StoryReportStatus = "open" | "resolved";

export interface StoryReport {
  reportId: string;
  storyKey: string;
  storyId: string;
  storyKind: StorySourceKind;
  storyTitle: string;
  storyUrl: string;
  authorName?: string;
  reporterId: string;
  reporterName: string;
  reason: StoryReportReason;
  details: string;
  status: StoryReportStatus;
  createdAt: number;
  updatedAt: number;
}

export const STORY_REPORT_REASON_LABELS: Record<StoryReportReason, string> = {
  inappropriate: "محتوى غير لائق",
  offensive: "ألفاظ مسيئة",
  text_error: "خطأ في النص أو الترجمة",
  technical: "مشكلة تقنية",
  other: "مشكلة أخرى",
};

const REPORTS_COLLECTION = "story_reports";
const REPORTS_FS_CACHE_TTL_MS = 60 * 60 * 1000;
const REPORTS_LOCAL_STORAGE_KEY = "nearfa-admin-story-reports-v1";
let adminReportsFsCache: { at: number; items: StoryReport[] } | null = null;

export function getCachedStoryReportsAdmin(): StoryReport[] {
  if (adminReportsFsCache) return adminReportsFsCache.items;
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(REPORTS_LOCAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as { at?: unknown; items?: unknown };
    if (Array.isArray(parsed?.items)) {
      const items = parsed.items as StoryReport[];
      adminReportsFsCache = {
        at: typeof parsed.at === "number" ? parsed.at : 0,
        items,
      };
      return items;
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

function saveAdminReportsCache(items: StoryReport[]): void {
  const entry = { at: Date.now(), items };
  adminReportsFsCache = entry;
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(REPORTS_LOCAL_STORAGE_KEY, JSON.stringify(entry));
  } catch {
    // ignore storage quota errors
  }
}

function toEpochMs(val: unknown): number {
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
  return Date.now();
}

function makeReportId(): string {
  const rand =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 12)
      : Math.random().toString(36).slice(2, 12);
  return `rep_${Date.now().toString(36)}_${rand}`;
}

function mapReportDoc(docId: string, data: Record<string, unknown>): StoryReport {
  const kindRaw = String(data.storyKind ?? "community");
  const storyKind: StorySourceKind =
    kindRaw === "community" ||
    kindRaw === "novel" ||
    kindRaw === "illustrated" ||
    kindRaw === "path" ||
    kindRaw === "oxford"
      ? kindRaw
      : "community";
  const reasonRaw = String(data.reason ?? "other");
  const reason: StoryReportReason =
    reasonRaw === "inappropriate" ||
    reasonRaw === "offensive" ||
    reasonRaw === "text_error" ||
    reasonRaw === "technical" ||
    reasonRaw === "other"
      ? reasonRaw
      : "other";

  return {
    reportId: String(data.reportId ?? docId),
    storyKey: String(data.storyKey ?? ""),
    storyId: String(data.storyId ?? ""),
    storyKind,
    storyTitle: String(data.storyTitle ?? "قصة"),
    storyUrl: String(data.storyUrl ?? "/stories"),
    ...(typeof data.authorName === "string" && data.authorName
      ? { authorName: data.authorName }
      : {}),
    reporterId: String(data.reporterId ?? "guest"),
    reporterName: String(data.reporterName ?? "مستخدم nearfa"),
    reason,
    details: String(data.details ?? ""),
    status: data.status === "resolved" ? "resolved" : "open",
    createdAt: toEpochMs(data.createdAt),
    updatedAt: toEpochMs(data.updatedAt),
  };
}

function mergeReports(serverList: StoryReport[], fsList: StoryReport[]): StoryReport[] {
  const map = new Map<string, StoryReport>();
  for (const r of fsList) map.set(r.reportId, r);
  for (const r of serverList) {
    const prev = map.get(r.reportId);
    if (!prev || r.updatedAt >= prev.updatedAt) {
      map.set(r.reportId, r);
    }
  }
  return Array.from(map.values()).sort((a, b) => b.createdAt - a.createdAt);
}

export async function submitStoryReport(input: {
  meta: StoryLibraryMeta;
  user: AuthUser | null;
  profile: UserProfile | null;
  reason: StoryReportReason;
  details: string;
}): Promise<StoryReport> {
  const details = input.details.trim().slice(0, 1000);
  if (details.length < 3) {
    throw new Error("اكتب وصفاً مختصراً للمشكلة أولاً.");
  }

  const reportId = makeReportId();
  const isGoogle = Boolean(auth.currentUser && !auth.currentUser.isAnonymous);
  const reporterId = isGoogle
    ? auth.currentUser!.uid
    : input.user?.id && input.user.id !== "guest"
      ? input.user.id
      : getOrCreateQuickUid();

  const rawName =
    input.profile?.name?.trim() ||
    input.user?.email?.split("@")[0]?.trim() ||
    "متعلّم nearfa";
  const reporterName = (rawName.replace(/@.*/g, "").trim() || "متعلّم nearfa").slice(0, 40);

  const payload = {
    reportId,
    storyKey: input.meta.key,
    storyId: input.meta.id,
    storyKind: input.meta.kind,
    storyTitle: (input.meta.arabicTitle || input.meta.title).slice(0, 140),
    storyUrl: input.meta.to.startsWith("/") ? input.meta.to.slice(0, 220) : "/stories",
    ...(input.meta.authorName ? { authorName: input.meta.authorName.slice(0, 60) } : {}),
    reporterId,
    reporterName,
    reason: input.reason,
    details,
  };

  let serverReport: StoryReport | null = null;
  let serverError: string | null = null;

  try {
    const authHeaders = await getVerifiedCallerAuthHeaders(input.user, reporterId);
    const res = await fetch("/api/story-reports", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders },
      body: JSON.stringify(payload),
    });
    const body = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      report?: StoryReport;
      error?: string;
    };
    if (res.ok && body.report) {
      serverReport = body.report;
    } else if (body.error) {
      serverError = body.error;
    }
  } catch {
    // fallback to Firestore mirror below
  }

  let fsSaved = false;
  if (db && hasFirebaseCloudAccess(auth.currentUser) && !isFirestoreBlocked("story_reports")) {
    try {
      const ref = doc(db, REPORTS_COLLECTION, reportId);
      await setDoc(ref, {
        ...payload,
        status: "open",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      fsSaved = true;
      adminReportsFsCache = null;
    } catch (err) {
      recordFirestoreError(err, "story_reports");
      // ignore if Firestore rules/network fail when server succeeded
    }
  }

  if (serverReport) return serverReport;
  if (fsSaved) {
    const now = Date.now();
    return {
      ...payload,
      status: "open",
      createdAt: now,
      updatedAt: now,
    };
  }
  throw new Error(serverError || "تعذّر إرسال البلاغ حالياً. حاول مجدداً.");
}

export async function fetchAllStoryReportsAdmin(forceFresh = false): Promise<StoryReport[]> {
  let serverList: StoryReport[] = [];
  try {
    const res = await fetchWithAdminToken("/api/admin/story-reports", {
      cache: "no-store",
    });
    if (res.ok) {
      const data = (await res.json()) as { reports?: StoryReport[] };
      if (Array.isArray(data.reports)) serverList = data.reports;
    }
  } catch {
    // ignore server fetch error
  }

  let fsList: StoryReport[] = [];
  if (
    !forceFresh &&
    (adminReportsFsCache || getCachedStoryReportsAdmin().length > 0) &&
    adminReportsFsCache &&
    Date.now() - adminReportsFsCache.at < REPORTS_FS_CACHE_TTL_MS
  ) {
    fsList = adminReportsFsCache.items;
  } else if (!db || isFirestoreBlocked("story_reports")) {
    fsList = getCachedStoryReportsAdmin();
  } else {
    try {
      const q = query(
        collection(db, REPORTS_COLLECTION),
        orderBy("createdAt", "desc"),
        limit(120),
      );
      const snap = await getDocs(q);
      fsList = snap.docs.map((d) =>
        mapReportDoc(d.id, d.data() as Record<string, unknown>),
      );
      saveAdminReportsCache(fsList);
    } catch (err) {
      recordFirestoreError(err, "story_reports");
      fsList = getCachedStoryReportsAdmin();
    }
  }

  const merged = mergeReports(serverList, fsList);
  if (merged.length > 0) saveAdminReportsCache(merged);
  return merged;
}

export async function setStoryReportStatusAdmin(
  reportId: string,
  status: StoryReportStatus,
): Promise<void> {
  try {
    await fetchWithAdminToken(`/api/admin/story-reports/${encodeURIComponent(reportId)}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ status }),
    });
  } catch {
    // ignore transient server failure
  }
  if (db && !isFirestoreBlocked("story_reports")) {
    try {
      await updateDoc(doc(db, REPORTS_COLLECTION, reportId), {
        status,
        updatedAt: serverTimestamp(),
      });
      if (adminReportsFsCache) {
        saveAdminReportsCache(
          adminReportsFsCache.items.map((r) =>
            r.reportId === reportId ? { ...r, status, updatedAt: Date.now() } : r,
          ),
        );
      }
    } catch (err) {
      recordFirestoreError(err, "story_reports");
    }
  }
}

export async function deleteStoryReportAdmin(reportId: string): Promise<void> {
  try {
    await fetchWithAdminToken(`/api/admin/story-reports/${encodeURIComponent(reportId)}`, {
      method: "DELETE",
    });
  } catch {
    // ignore transient server failure
  }
  if (db && !isFirestoreBlocked("story_reports")) {
    try {
      await deleteDoc(doc(db, REPORTS_COLLECTION, reportId));
      if (adminReportsFsCache) {
        saveAdminReportsCache(
          adminReportsFsCache.items.filter((r) => r.reportId !== reportId),
        );
      }
    } catch (err) {
      recordFirestoreError(err, "story_reports");
    }
  }
}
