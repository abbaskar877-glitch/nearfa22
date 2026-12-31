import {
  collection,
  deleteDoc,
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
  updateDoc,
  where,
} from "firebase/firestore";
import type { AuthUser } from "./auth";
import { getVerifiedCallerAuthHeaders } from "./callerAuth";
import { isPrimaryAdminEmail } from "./communityStories";
import {
  auth,
  db,
  hasFirebaseCloudAccess,
  isFirestoreBlocked,
  recordFirestoreError,
} from "./firebase";
import { getAdminIdToken } from "./moderationAdmin";
import {
  acknowledgeSignalVersion,
  bumpSyncSignal,
  fetchSyncSignals,
  getChannelVersion,
  hasSignalAdvanced,
} from "./syncSignals";

export type BroadcastTargetMode = "all" | "users";

export interface PublicBroadcastPollOption {
  id: string;
  label: string;
  votes: number;
}

export interface PublicBroadcastItem {
  id: string;
  title: string;
  body: string;
  imageDataUrl?: string;
  actionLabel?: string;
  actionUrl?: string;
  pollQuestion?: string;
  pollOptions: PublicBroadcastPollOption[];
  totalVotes: number;
  myVote: string | null;
  createdAt: number;
}

export interface AdminBroadcastItem {
  id: string;
  title: string;
  body: string;
  imageDataUrl?: string;
  actionLabel?: string;
  actionUrl?: string;
  targetMode: BroadcastTargetMode;
  targetUserIds: string[];
  targetEmails: string[];
  pollQuestion?: string;
  pollOptions: Array<{ id: string; label: string }>;
  voteCounts: Record<string, number>;
  totalVotes: number;
  dismissCount: number;
  active: boolean;
  createdAt: number;
}

const GUEST_DISMISSED_KEY = "nearfa-dismissed-broadcasts-v1";
const MY_VOTES_KEY = "nearfa-broadcast-votes-v1";
const CACHED_BROADCASTS_KEY = "nearfa-cached-broadcasts-v1";
const HIDDEN_BUILTIN_KEY = "nearfa-hidden-builtin-broadcasts-v1";
export const LAUNCH_BROADCAST_ID = "bc_launch_nir_events_202612";
export const BROADCASTS_UPDATED_EVENT = "nearfa-broadcasts-updated";
const BROADCASTS_COL = () => collection(db, "broadcasts");

function readHiddenBuiltinIds(): string[] {
  try {
    const raw = localStorage.getItem(HIDDEN_BUILTIN_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function addHiddenBuiltinId(id: string): void {
  try {
    const list = readHiddenBuiltinIds();
    if (!list.includes(id)) {
      list.push(id);
      localStorage.setItem(HIDDEN_BUILTIN_KEY, JSON.stringify(list));
    }
  } catch {
    // ignore
  }
}

export function getBuiltInLaunchBroadcast(): PublicBroadcastItem | null {
  if (typeof window !== "undefined" && readHiddenBuiltinIds().includes(LAUNCH_BROADCAST_ID)) {
    return null;
  }
  return {
    id: LAUNCH_BROADCAST_ID,
    title: "تم إطلاق النير باس والأحداث للجميع 🎉",
    body: "أهلاً بك! تم فتح موسم النير باس الأول من الآن حتى 2/1 مع 30 محطة جوائز ومفاتيح وصناديق، كما أطلقنا قسم الأحداث والفعاليات الموسمية بمهام وتحديات يومية متجددة.",
    actionLabel: "استكشف النير باس الآن",
    actionUrl: "/nir-pass",
    pollOptions: [],
    totalVotes: 0,
    myVote: null,
    createdAt: Date.UTC(2026, 11, 26, 0, 0, 0),
  };
}

function mergeBuiltInBroadcasts(
  list: PublicBroadcastItem[],
  includeDismissed: boolean,
): PublicBroadcastItem[] {
  const builtIn = getBuiltInLaunchBroadcast();
  if (!builtIn) return list;
  const dismissed = includeDismissed ? new Set<string>() : new Set(readGuestDismissed());
  if (dismissed.has(builtIn.id) || list.some((b) => b.id === builtIn.id)) {
    return list;
  }
  return [builtIn, ...list];
}

function toEpochMs(val: unknown): number {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (val instanceof Timestamp) return val.toMillis();
  if (
    val &&
    typeof val === "object" &&
    "toMillis" in val &&
    typeof (val as { toMillis?: unknown }).toMillis === "function"
  ) {
    return Number((val as { toMillis: () => number }).toMillis()) || 0;
  }
  return Date.now();
}

function makeBroadcastId(): string {
  return `bc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function requirePrimaryAdminFirebase(): { uid: string; email: string } {
  const fb = auth.currentUser;
  const email = (fb?.email || "").trim().toLowerCase();
  if (!fb || !fb.emailVerified || !isPrimaryAdminEmail(email)) {
    throw new Error("صلاحية المطوّر غير مفعّلة. سجّل الدخول بحساب المطوّر عبر Google.");
  }
  return { uid: fb.uid, email };
}

function readGuestDismissed(): string[] {
  try {
    const raw = localStorage.getItem(GUEST_DISMISSED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function addGuestDismissed(id: string): void {
  try {
    const list = readGuestDismissed();
    if (!list.includes(id)) {
      list.push(id);
      localStorage.setItem(GUEST_DISMISSED_KEY, JSON.stringify(list.slice(-100)));
    }
  } catch {
    // ignore
  }
}

function readLocalVoteMap(): Record<string, string> {
  try {
    const raw = localStorage.getItem(MY_VOTES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return {};
    return parsed as Record<string, string>;
  } catch {
    return {};
  }
}

function saveLocalVote(broadcastId: string, optionId: string): void {
  try {
    const map = readLocalVoteMap();
    map[broadcastId] = optionId;
    localStorage.setItem(MY_VOTES_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

function readCachedBroadcastsRaw(): PublicBroadcastItem[] {
  try {
    const raw = localStorage.getItem(CACHED_BROADCASTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as PublicBroadcastItem[]) : [];
  } catch {
    return [];
  }
}

function saveCachedBroadcastsRaw(list: PublicBroadcastItem[]): void {
  try {
    localStorage.setItem(CACHED_BROADCASTS_KEY, JSON.stringify(list.slice(0, 30)));
  } catch {
    // ignore
  }
}

export function getCachedActiveBroadcasts(includeDismissed = true): PublicBroadcastItem[] {
  const list = readCachedBroadcastsRaw();
  const filtered = includeDismissed
    ? list
    : list.filter((b) => !new Set(readGuestDismissed()).has(b.id));
  return mergeBuiltInBroadcasts(filtered, includeDismissed);
}

export async function pushBroadcastsSyncNow(): Promise<void> {
  await bumpSyncSignal("broadcasts");
}

function mapBroadcastDocToPublic(
  id: string,
  data: Record<string, unknown>,
  myVote: string | null,
): PublicBroadcastItem {
  const rawOpts = Array.isArray(data.pollOptions) ? data.pollOptions : [];
  const pollOptions: PublicBroadcastPollOption[] = rawOpts
    .map((opt, idx) => {
      if (!opt || typeof opt !== "object") return null;
      const rec = opt as Record<string, unknown>;
      const optId = typeof rec.id === "string" && rec.id ? rec.id : `opt_${idx + 1}`;
      const label = typeof rec.label === "string" ? rec.label.trim() : "";
      if (!label) return null;
      return { id: optId, label, votes: myVote === optId ? 1 : 0 };
    })
    .filter((x): x is PublicBroadcastPollOption => Boolean(x));

  const imageDataUrl =
    typeof data.imageDataUrl === "string" &&
    data.imageDataUrl.length <= 300_000 &&
    /^data:image\/(jpeg|png|webp);base64,/i.test(data.imageDataUrl)
      ? data.imageDataUrl
      : undefined;
  const actionLabel =
    typeof data.actionLabel === "string" && data.actionLabel.trim()
      ? data.actionLabel.trim().slice(0, 60)
      : undefined;
  const actionUrl =
    typeof data.actionUrl === "string" &&
    data.actionUrl.trim().startsWith("/") &&
    data.actionUrl.trim().length <= 160
      ? data.actionUrl.trim()
      : undefined;

  return {
    id,
    title: typeof data.title === "string" ? data.title : "",
    body: typeof data.body === "string" ? data.body : "",
    ...(imageDataUrl ? { imageDataUrl } : {}),
    ...(actionLabel && actionUrl ? { actionLabel, actionUrl } : {}),
    pollQuestion: typeof data.pollQuestion === "string" && data.pollQuestion.trim() ? data.pollQuestion.trim() : undefined,
    pollOptions,
    totalVotes: myVote ? 1 : 0,
    myVote,
    createdAt: toEpochMs(data.createdAt),
  };
}

function friendlyFirestoreBroadcastError(err: unknown, fallback: string): string {
  const code = (err as { code?: string })?.code || "";
  const raw = err instanceof Error ? err.message : String(err ?? "");
  if (
    code === "permission-denied" ||
    /missing or insufficient permissions|insufficient permissions|permission[-_ ]denied/i.test(raw)
  ) {
    return "تعذّرت المزامنة مؤقتاً؛ أعد المحاولة بعد قليل.";
  }
  if (/client is offline|unavailable|network|failed to fetch/i.test(raw)) {
    return "تعذّر الاتصال بالخادم حالياً؛ تأكد من الإنترنت وحاول مجدداً.";
  }
  if (/[\u0600-\u06FF]/.test(raw) && !/firebaseerror|firestore/i.test(raw)) {
    return raw;
  }
  return fallback;
}

async function getAdminHeaders(): Promise<Record<string, string>> {
  const token = await getAdminIdToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function fetchActiveBroadcasts(params: {
  user: AuthUser | null;
  uiLang: string;
  uiLangName?: string;
  includeDismissed?: boolean;
}): Promise<PublicBroadcastItem[]> {
  const includeDismissed = Boolean(params.includeDismissed);
  const dismissedLocal = new Set(includeDismissed ? [] : readGuestDismissed());
  const localVotes = readLocalVoteMap();
  const queryLimit = includeDismissed ? 40 : 5;
  const maxItems = includeDismissed ? 30 : 5;

  if (db && !isFirestoreBlocked("broadcasts")) {
    try {
      const byId = new Map<string, Record<string, unknown>>();
      const qAll = query(
        BROADCASTS_COL(),
        where("active", "==", true),
        where("targetMode", "==", "all"),
        limit(queryLimit),
      );
      const allSnap = await getDocs(qAll);
      allSnap.forEach((d) => {
        byId.set(d.id, d.data() as Record<string, unknown>);
      });

      const fbUser = auth.currentUser;
      if (hasFirebaseCloudAccess(fbUser) && fbUser) {
        const qMine = query(
          BROADCASTS_COL(),
          where("active", "==", true),
          where("targetUserIds", "array-contains", fbUser.uid),
          limit(queryLimit),
        );
        const mineSnap = await getDocs(qMine).catch((err) => {
          recordFirestoreError(err, "broadcasts");
          return null;
        });
        mineSnap?.forEach((d) => {
          byId.set(d.id, d.data() as Record<string, unknown>);
        });
      }

      const activeEntries = Array.from(byId.entries())
        .filter(([id]) => includeDismissed || !dismissedLocal.has(id))
        .sort((a, b) => toEpochMs(b[1].createdAt) - toEpochMs(a[1].createdAt))
        .slice(0, maxItems);

      const canUseSubcollections = Boolean(fbUser && hasFirebaseCloudAccess(fbUser) && !isFirestoreBlocked("broadcasts"));
      const resolved = await Promise.all(
        activeEntries.map(async ([id, data]): Promise<PublicBroadcastItem | null> => {
          let myVote: string | null = localVotes[id] ?? null;
          const hasPollOptions = Array.isArray(data.pollOptions) && data.pollOptions.length > 0;
          if (canUseSubcollections && fbUser) {
            try {
              const [dismissSnap, voteSnap] = await Promise.all([
                !includeDismissed
                  ? getDoc(doc(db, "broadcasts", id, "dismissals", fbUser.uid))
                  : Promise.resolve(null),
                !myVote && hasPollOptions
                  ? getDoc(doc(db, "broadcasts", id, "votes", fbUser.uid))
                  : Promise.resolve(null),
              ]);
              if (dismissSnap?.exists()) {
                addGuestDismissed(id);
                return null;
              }
              if (voteSnap?.exists()) {
                const optId = (voteSnap.data() as { optionId?: unknown }).optionId;
                if (typeof optId === "string" && optId) {
                  myVote = optId;
                  saveLocalVote(id, optId);
                }
              }
            } catch (err) {
              recordFirestoreError(err, "broadcasts");
              // keep local state if subcollection lookup fails
            }
          }
          return mapBroadcastDocToPublic(id, data, myVote);
        }),
      );
      const results = resolved.filter((item): item is PublicBroadcastItem => item !== null);

      if (includeDismissed) {
        saveCachedBroadcastsRaw(results);
      }
      if (results.length > 0) return mergeBuiltInBroadcasts(results, includeDismissed);
      if (includeDismissed) saveCachedBroadcastsRaw([]);
    } catch (err) {
      recordFirestoreError(err, "broadcasts");
      // Fallback to Express backend if Firestore query fails
    }
  }

  const headers = params.user ? await getVerifiedCallerAuthHeaders(params.user) : {};
  const qs = new URLSearchParams({
    lang: params.uiLang || "ar",
    ...(params.uiLangName ? { langName: params.uiLangName } : {}),
  });
  try {
    const res = await fetch(`/api/broadcasts/active?${qs.toString()}`, {
      headers,
      cache: "no-store",
    });
    if (!res.ok) return getCachedActiveBroadcasts(includeDismissed);
    const data = (await res.json()) as { broadcasts?: PublicBroadcastItem[] };
    const list = Array.isArray(data.broadcasts) ? data.broadcasts : [];
    saveCachedBroadcastsRaw(list);
    const filtered = includeDismissed ? list : list.filter((b) => !dismissedLocal.has(b.id));
    return mergeBuiltInBroadcasts(filtered, includeDismissed);
  } catch {
    return getCachedActiveBroadcasts(includeDismissed);
  }
}

export async function syncActiveBroadcastsIfSignaled(params: {
  user: AuthUser | null;
  uiLang: string;
  uiLangName?: string;
  includeDismissed?: boolean;
  force?: boolean;
}): Promise<PublicBroadcastItem[]> {
  const includeDismissed = Boolean(params.includeDismissed);
  if (!params.force) {
    const signals = await fetchSyncSignals(false).catch(() => null);
    if (!signals || !hasSignalAdvanced(signals, "broadcasts")) {
      return getCachedActiveBroadcasts(includeDismissed);
    }
    const fetched = await fetchActiveBroadcasts(params);
    acknowledgeSignalVersion("broadcasts", getChannelVersion(signals, "broadcasts"));
    return fetched;
  }
  const fetched = await fetchActiveBroadcasts(params);
  const signals = await fetchSyncSignals(false).catch(() => null);
  if (signals) {
    acknowledgeSignalVersion("broadcasts", getChannelVersion(signals, "broadcasts"));
  }
  return fetched;
}

export async function dismissBroadcast(user: AuthUser | null, broadcastId: string): Promise<void> {
  addGuestDismissed(broadcastId);
  const fbUser = auth.currentUser;
  if (db && fbUser && hasFirebaseCloudAccess(fbUser) && !isFirestoreBlocked("broadcasts")) {
    await setDoc(doc(db, "broadcasts", broadcastId, "dismissals", fbUser.uid), {
      dismissedAt: serverTimestamp(),
    }).catch((err) => {
      recordFirestoreError(err, "broadcasts");
    });
  }
  if (!user) return;
  const headers = await getVerifiedCallerAuthHeaders(user);
  if (!headers.Authorization) return;
  await fetch(`/api/broadcasts/${encodeURIComponent(broadcastId)}/dismiss`, {
    method: "POST",
    headers,
  }).catch(() => {});
}

export async function voteOnBroadcast(params: {
  user: AuthUser | null;
  broadcastId: string;
  optionId: string;
  uiLang: string;
}): Promise<PublicBroadcastItem> {
  const fbUser = auth.currentUser;
  if (!params.user && !fbUser) {
    throw new Error("سجّل الدخول للمشاركة في التصويت.");
  }

  if (db && fbUser && hasFirebaseCloudAccess(fbUser) && !isFirestoreBlocked("broadcasts")) {
    try {
      await setDoc(doc(db, "broadcasts", params.broadcastId, "votes", fbUser.uid), {
        optionId: params.optionId,
        updatedAt: serverTimestamp(),
      });
      saveLocalVote(params.broadcastId, params.optionId);
      const snap = await getDoc(doc(db, "broadcasts", params.broadcastId));
      if (snap.exists()) {
        return mapBroadcastDocToPublic(
          snap.id,
          snap.data() as Record<string, unknown>,
          params.optionId,
        );
      }
    } catch (err) {
      recordFirestoreError(err, "broadcasts");
      // Try backend fallback below if Firestore rules aren't updated yet
    }
  }

  if (!params.user) {
    throw new Error("تعذّر تسجيل التصويت حالياً.");
  }
  const headers = await getVerifiedCallerAuthHeaders(params.user);
  if (!headers.Authorization) {
    throw new Error("يرجى تسجيل الدخول للمشاركة في التصويت.");
  }
  const res = await fetch(`/api/broadcasts/${encodeURIComponent(params.broadcastId)}/vote`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    body: JSON.stringify({
      optionId: params.optionId,
      lang: params.uiLang || "ar",
    }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    broadcast?: PublicBroadcastItem;
    error?: string;
  };
  if (!res.ok || !data.broadcast) {
    throw new Error(data.error || "تعذّر تسجيل التصويت حالياً.");
  }
  saveLocalVote(params.broadcastId, params.optionId);
  return data.broadcast;
}

export async function listBroadcastsAdminClient(): Promise<AdminBroadcastItem[]> {
  requirePrimaryAdminFirebase();
  try {
    const q = query(BROADCASTS_COL(), orderBy("createdAt", "desc"), limit(50));
    const snap = await getDocs(q);
    const items: AdminBroadcastItem[] = [];
    for (let idx = 0; idx < snap.docs.length; idx += 1) {
      const d = snap.docs[idx];
      const data = d.data() as Record<string, unknown>;
      const rawOpts = Array.isArray(data.pollOptions) ? data.pollOptions : [];
      const pollOptions = rawOpts
        .map((opt, optIdx) => {
          if (!opt || typeof opt !== "object") return null;
          const rec = opt as Record<string, unknown>;
          const id = typeof rec.id === "string" && rec.id ? rec.id : `opt_${optIdx + 1}`;
          const label = typeof rec.label === "string" ? rec.label.trim() : "";
          return label ? { id, label } : null;
        })
        .filter((x): x is { id: string; label: string } => Boolean(x));

      const voteCounts: Record<string, number> = {};
      let totalVotes = 0;
      let dismissCount = 0;

      if (idx < 8 && pollOptions.length > 0 && !isFirestoreBlocked("broadcasts")) {
        const votesSnap = await getDocs(
          query(collection(db, "broadcasts", d.id, "votes"), limit(100)),
        ).catch((err) => {
          recordFirestoreError(err, "broadcasts");
          return null;
        });
        votesSnap?.forEach((vDoc) => {
          const optId = (vDoc.data() as { optionId?: unknown }).optionId;
          if (typeof optId === "string" && optId) {
            voteCounts[optId] = (voteCounts[optId] || 0) + 1;
            totalVotes += 1;
          }
        });
      }
      if (idx < 8 && !isFirestoreBlocked("broadcasts")) {
        const countSnap = await getCountFromServer(
          collection(db, "broadcasts", d.id, "dismissals"),
        ).catch((err) => {
          recordFirestoreError(err, "broadcasts");
          return null;
        });
        if (countSnap) dismissCount = countSnap.data().count;
      }

      items.push({
        id: d.id,
        title: typeof data.title === "string" ? data.title : "",
        body: typeof data.body === "string" ? data.body : "",
        targetMode: data.targetMode === "users" ? "users" : "all",
        targetUserIds: Array.isArray(data.targetUserIds)
          ? data.targetUserIds.filter((x): x is string => typeof x === "string")
          : [],
        targetEmails: Array.isArray(data.targetEmails)
          ? data.targetEmails.filter((x): x is string => typeof x === "string")
          : [],
        pollQuestion:
          typeof data.pollQuestion === "string" && data.pollQuestion.trim()
            ? data.pollQuestion.trim()
            : undefined,
        pollOptions,
        voteCounts,
        totalVotes,
        dismissCount,
        active: Boolean(data.active),
        createdAt: toEpochMs(data.createdAt),
      });
    }
    return items;
  } catch (err) {
    const headers = await getAdminHeaders();
    if (headers.Authorization) {
      try {
        const res = await fetch("/api/admin/broadcasts", { headers, cache: "no-store" });
        const data = (await res.json().catch(() => ({}))) as {
          broadcasts?: AdminBroadcastItem[];
          error?: string;
        };
        if (res.ok && Array.isArray(data.broadcasts)) return data.broadcasts;
      } catch {
        // fall through to Firestore error
      }
    }
    throw new Error(friendlyFirestoreBroadcastError(err, "تعذّر تحميل الإشعارات."));
  }
}

export async function createBroadcastAdminClient(payload: {
  title: string;
  body: string;
  imageDataUrl?: string;
  actionLabel?: string;
  actionUrl?: string;
  targetMode: BroadcastTargetMode;
  targetUserIds?: string[];
  targetEmails?: string[];
  pollQuestion?: string;
  pollOptions?: string[];
  notifyUsers?: boolean;
}): Promise<AdminBroadcastItem> {
  const admin = requirePrimaryAdminFirebase();
  const title = payload.title.trim().slice(0, 200);
  const body = payload.body.trim().slice(0, 2000);
  if (!title && !body) {
    throw new Error("اكتب عنواناً أو نصاً للإشعار أولاً.");
  }
  const imageDataUrl =
    typeof payload.imageDataUrl === "string" &&
    payload.imageDataUrl.trim().length <= 300_000 &&
    /^data:image\/(jpeg|png|webp);base64,/i.test(payload.imageDataUrl.trim())
      ? payload.imageDataUrl.trim()
      : "";
  const actionLabel = (payload.actionLabel ?? "").trim().slice(0, 60);
  const rawActionUrl = (payload.actionUrl ?? "").trim().slice(0, 160);
  const actionUrl = rawActionUrl.startsWith("/") ? rawActionUrl : "";

  const id = makeBroadcastId();
  const targetMode: BroadcastTargetMode = payload.targetMode === "users" ? "users" : "all";
  const targetUserIds =
    targetMode === "users"
      ? Array.from(new Set((payload.targetUserIds ?? []).map((x) => x.trim()).filter(Boolean))).slice(0, 50)
      : [];
  const targetEmails =
    targetMode === "users"
      ? Array.from(new Set((payload.targetEmails ?? []).map((x) => x.trim().toLowerCase()).filter(Boolean))).slice(0, 50)
      : [];
  const pollQuestion = (payload.pollQuestion ?? "").trim().slice(0, 240);
  const pollOptions = (payload.pollOptions ?? [])
    .map((label) => label.trim().slice(0, 120))
    .filter(Boolean)
    .slice(0, 8)
    .map((label, idx) => ({ id: `opt_${idx + 1}`, label }));

  try {
    await setDoc(doc(db, "broadcasts", id), {
      id,
      title,
      body,
      ...(imageDataUrl ? { imageDataUrl } : {}),
      ...(actionLabel && actionUrl ? { actionLabel, actionUrl } : {}),
      targetMode,
      targetUserIds,
      targetEmails,
      pollQuestion,
      pollOptions,
      active: true,
      createdByUid: admin.uid,
      createdByEmail: admin.email,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    if (payload.notifyUsers) {
      void bumpSyncSignal("broadcasts");
    }
    window.dispatchEvent(new Event(BROADCASTS_UPDATED_EVENT));
    return {
      id,
      title,
      body,
      ...(imageDataUrl ? { imageDataUrl } : {}),
      ...(actionLabel && actionUrl ? { actionLabel, actionUrl } : {}),
      targetMode,
      targetUserIds,
      targetEmails,
      pollQuestion: pollQuestion || undefined,
      pollOptions,
      voteCounts: {},
      totalVotes: 0,
      dismissCount: 0,
      active: true,
      createdAt: Date.now(),
    };
  } catch (err) {
    // Fallback to Express endpoint if available
    const headers = await getAdminHeaders();
    if (headers.Authorization) {
      try {
        const res = await fetch("/api/admin/broadcasts", {
          method: "POST",
          headers: { "Content-Type": "application/json", ...headers },
          body: JSON.stringify(payload),
        });
        const data = (await res.json().catch(() => ({}))) as {
          broadcast?: AdminBroadcastItem;
          error?: string;
        };
        if (res.ok && data.broadcast) {
          if (payload.notifyUsers) {
            void bumpSyncSignal("broadcasts");
          }
          window.dispatchEvent(new Event(BROADCASTS_UPDATED_EVENT));
          return data.broadcast;
        }
      } catch {
        // fall through to Firestore error
      }
    }
    throw new Error(friendlyFirestoreBroadcastError(err, "تعذّر إرسال الإشعار."));
  }
}

export async function toggleBroadcastActiveAdminClient(
  id: string,
  active: boolean,
): Promise<AdminBroadcastItem> {
  requirePrimaryAdminFirebase();
  try {
    const ref = doc(db, "broadcasts", id);
    await updateDoc(ref, {
      active,
      updatedAt: serverTimestamp(),
    });
    const snap = await getDoc(ref);
    const data = (snap.data() || {}) as Record<string, unknown>;
    const rawOpts = Array.isArray(data.pollOptions) ? data.pollOptions : [];
    const pollOptions = rawOpts
      .map((opt, idx) => {
        if (!opt || typeof opt !== "object") return null;
        const rec = opt as Record<string, unknown>;
        const optId = typeof rec.id === "string" && rec.id ? rec.id : `opt_${idx + 1}`;
        const label = typeof rec.label === "string" ? rec.label.trim() : "";
        return label ? { id: optId, label } : null;
      })
      .filter((x): x is { id: string; label: string } => Boolean(x));

    window.dispatchEvent(new Event(BROADCASTS_UPDATED_EVENT));
    return {
      id,
      title: typeof data.title === "string" ? data.title : "",
      body: typeof data.body === "string" ? data.body : "",
      targetMode: data.targetMode === "users" ? "users" : "all",
      targetUserIds: Array.isArray(data.targetUserIds) ? (data.targetUserIds as string[]) : [],
      targetEmails: Array.isArray(data.targetEmails) ? (data.targetEmails as string[]) : [],
      pollQuestion: typeof data.pollQuestion === "string" && data.pollQuestion.trim() ? data.pollQuestion.trim() : undefined,
      pollOptions,
      voteCounts: {},
      totalVotes: 0,
      dismissCount: 0,
      active,
      createdAt: toEpochMs(data.createdAt),
    };
  } catch (err) {
    throw new Error(friendlyFirestoreBroadcastError(err, "تعذّر تحديث حالة الإشعار."));
  }
}

export async function deleteBroadcastAdminClient(id: string): Promise<void> {
  if (id === LAUNCH_BROADCAST_ID) {
    addHiddenBuiltinId(id);
    saveCachedBroadcastsRaw(readCachedBroadcastsRaw().filter((b) => b.id !== id));
    window.dispatchEvent(new Event(BROADCASTS_UPDATED_EVENT));
    return;
  }
  requirePrimaryAdminFirebase();
  try {
    await deleteDoc(doc(db, "broadcasts", id));
    saveCachedBroadcastsRaw(readCachedBroadcastsRaw().filter((b) => b.id !== id));
    window.dispatchEvent(new Event(BROADCASTS_UPDATED_EVENT));
  } catch (err) {
    throw new Error(friendlyFirestoreBroadcastError(err, "تعذّر حذف الإشعار."));
  }
}
