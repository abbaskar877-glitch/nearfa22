import { useCallback, useEffect, useState } from "react";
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
  updateDoc,
} from "firebase/firestore";
import {
  auth,
  db,
  handleFirestoreError,
  isFirestoreBlocked,
  OperationType,
} from "./firebase";
import type { AuthUser } from "./auth";
import {
  extractYoutubeVideoId,
  PRIMARY_YOUTUBE_CHANNEL,
  type YoutubeVideoCategory,
  type YoutubeVideoItem,
} from "../data/youtubeCoursesData";

export const YT_QUIZ_MAX_QUESTIONS = 15;
export const YT_QUIZ_CHANGE_EVENT = "nearfa-yt-quiz-change";
export const YT_SUPERVISOR_CHANGE_EVENT = "nearfa-yt-supervisor-change";
export const YT_CUSTOM_VIDEOS_CHANGE_EVENT = "nearfa-yt-custom-videos-change";

const QUIZZES_CACHE_PREFIX = "nearfa-yt-quizzes-v1:";
const QUIZZES_CACHE_TTL_MS = 10 * 60 * 1000;
const SUPERVISOR_CACHE_PREFIX = "nearfa-yt-sup-v1:";
const SUPERVISOR_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const CUSTOM_VIDEOS_CACHE_PREFIX = "nearfa-yt-cvid-v1:";
const CUSTOM_VIDEOS_CACHE_TTL_MS = 15 * 60 * 1000;
const PROGRESS_LOCAL_KEY = "nearfa-yt-quiz-progress-v1";

export interface YoutubeQuizQuestion {
  id: string;
  text: string;
  options: string[];
  correctIndex: number;
  /**
   * Checkpoint second inside the video when the player pauses and asks this question.
   * Use `0` for before watching / start, or `-1` for end-of-video / before completing.
   */
  atSecond: number;
  explanation?: string;
  required: boolean;
}

export interface YoutubeChannelSupervisor {
  userId: string;
  channelId: string;
  displayName: string;
  email?: string;
  assignedBy: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface YoutubeVideoQuizDoc {
  videoId: string;
  channelId: string;
  questions: YoutubeQuizQuestion[];
  updatedBy: string;
  updatedAtMs: number;
}

function getFirebaseUid(user?: AuthUser | null): string | null {
  const fbUid = auth?.currentUser?.uid?.trim();
  if (fbUid) return fbUid;
  const uid = user?.id?.trim();
  if (uid && uid !== "guest" && !uid.startsWith("u_")) return uid;
  return null;
}

function canUseFirestore(): boolean {
  return Boolean(db && auth?.currentUser && !isFirestoreBlocked());
}

export function formatCheckpointTime(atSecond: number): string {
  if (atSecond === -1) return "نهاية المقطع";
  if (!Number.isFinite(atSecond) || atSecond <= 0) return "بداية المقطع";
  const total = Math.floor(atSecond);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function sortQuizQuestions(questions: YoutubeQuizQuestion[]): YoutubeQuizQuestion[] {
  return [...questions].sort((a, b) => {
    const aEnd = a.atSecond === -1 ? Number.MAX_SAFE_INTEGER : a.atSecond;
    const bEnd = b.atSecond === -1 ? Number.MAX_SAFE_INTEGER : b.atSecond;
    return aEnd - bEnd;
  });
}

function normalizeQuestion(raw: Partial<YoutubeQuizQuestion>, idx: number): YoutubeQuizQuestion | null {
  const text = String(raw.text ?? "").trim().slice(0, 300);
  if (!text) return null;
  const rawOptions = Array.isArray(raw.options)
    ? raw.options.map((o) => String(o ?? "").trim().slice(0, 140)).filter(Boolean)
    : [];
  const options = rawOptions.slice(0, 4);
  if (options.length < 2) return null;
  const rawCorrect = Number(raw.correctIndex);
  const correctIndex = Number.isFinite(rawCorrect)
    ? Math.max(0, Math.min(options.length - 1, Math.floor(rawCorrect)))
    : 0;
  const rawSec = Number(raw.atSecond);
  const atSecond = Number.isFinite(rawSec)
    ? rawSec < 0
      ? -1
      : Math.min(36000, Math.floor(rawSec))
    : -1;
  const explanation = String(raw.explanation ?? "").trim().slice(0, 300);
  const id = String(raw.id ?? "").trim().replace(/[^a-zA-Z0-9_\-]/g, "_").slice(0, 64)
    || `q_${Date.now().toString(36)}_${idx}`;
  return {
    id,
    text,
    options,
    correctIndex,
    atSecond,
    ...(explanation ? { explanation } : {}),
    required: raw.required !== false,
  };
}

function readJsonCache<T>(key: string, ttlMs: number): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { at?: number; data?: T };
    if (typeof parsed.at !== "number" || Date.now() - parsed.at > ttlMs) return null;
    return parsed.data ?? null;
  } catch {
    return null;
  }
}

function writeJsonCache<T>(key: string, data: T): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify({ at: Date.now(), data }));
  } catch {
    // ignore storage limits
  }
}

function removeCache(key: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

// =========================================================================
// 1. CHANNEL SUPERVISORS (Dev assigns/removes per channel)
// =========================================================================

export async function checkIsChannelSupervisor(
  channelId: string,
  user?: AuthUser | null,
  force = false,
): Promise<boolean> {
  const uid = getFirebaseUid(user);
  if (!uid || !channelId) return false;
  const cacheKey = `${SUPERVISOR_CACHE_PREFIX}${channelId}:${uid}`;
  if (!force) {
    const cached = readJsonCache<boolean>(cacheKey, SUPERVISOR_CACHE_TTL_MS);
    if (typeof cached === "boolean") return cached;
  }
  if (!canUseFirestore()) return false;
  const path = `yt_channels/${channelId}/supervisors/${uid}`;
  try {
    const snap = await getDoc(doc(db, "yt_channels", channelId, "supervisors", uid));
    const isSup = snap.exists();
    writeJsonCache(cacheKey, isSup);
    return isSup;
  } catch {
    return false;
  }
}

export async function listChannelSupervisors(
  channelId = PRIMARY_YOUTUBE_CHANNEL.id,
): Promise<YoutubeChannelSupervisor[]> {
  if (!canUseFirestore()) return [];
  const path = `yt_channels/${channelId}/supervisors`;
  try {
    const q = query(collection(db, "yt_channels", channelId, "supervisors"), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        userId: String(data.userId || d.id),
        channelId: String(data.channelId || channelId),
        displayName: String(data.displayName || "مشرف"),
        email: typeof data.email === "string" ? data.email : undefined,
        assignedBy: String(data.assignedBy || ""),
        createdAtMs:
          data.createdAt && typeof (data.createdAt as { toMillis?: () => number }).toMillis === "function"
            ? (data.createdAt as { toMillis: () => number }).toMillis()
            : Date.now(),
        updatedAtMs:
          data.updatedAt && typeof (data.updatedAt as { toMillis?: () => number }).toMillis === "function"
            ? (data.updatedAt as { toMillis: () => number }).toMillis()
            : Date.now(),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
    return [];
  }
}

export async function assignChannelSupervisor(input: {
  channelId: string;
  userId: string;
  displayName: string;
  email?: string;
}): Promise<void> {
  const adminUid = auth?.currentUser?.uid;
  if (!canUseFirestore() || !adminUid) {
    throw new Error("يجب تسجيل الدخول بحساب المطوّر لإضافة مشرف.");
  }
  const cleanUid = input.userId.trim();
  const cleanChannelId = input.channelId.trim();
  const cleanName = input.displayName.trim().slice(0, 60) || "مشرف القناة";
  const cleanEmail = (input.email || "").trim().slice(0, 160);
  if (!/^[a-zA-Z0-9_\-]{1,128}$/.test(cleanUid)) {
    throw new Error("معرّف المستخدم (UID) غير صالح.");
  }

  const ref = doc(db, "yt_channels", cleanChannelId, "supervisors", cleanUid);
  const path = `yt_channels/${cleanChannelId}/supervisors/${cleanUid}`;
  try {
    const existing = await getDoc(ref);
    const payload: Record<string, unknown> = {
      userId: cleanUid,
      channelId: cleanChannelId,
      displayName: cleanName,
      assignedBy: adminUid,
      updatedAt: serverTimestamp(),
      ...(cleanEmail ? { email: cleanEmail } : {}),
    };
    if (existing.exists()) {
      await updateDoc(ref, {
        displayName: cleanName,
        assignedBy: adminUid,
        updatedAt: serverTimestamp(),
        ...(cleanEmail ? { email: cleanEmail } : {}),
      });
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
    removeCache(`${SUPERVISOR_CACHE_PREFIX}${cleanChannelId}:${cleanUid}`);
    window.dispatchEvent(new Event(YT_SUPERVISOR_CHANGE_EVENT));
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
    throw err;
  }
}

export async function removeChannelSupervisor(
  channelId: string,
  userId: string,
): Promise<void> {
  if (!canUseFirestore()) return;
  const path = `yt_channels/${channelId}/supervisors/${userId}`;
  try {
    await deleteDoc(doc(db, "yt_channels", channelId, "supervisors", userId));
    removeCache(`${SUPERVISOR_CACHE_PREFIX}${channelId}:${userId}`);
    window.dispatchEvent(new Event(YT_SUPERVISOR_CHANGE_EVENT));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
    throw err;
  }
}

// =========================================================================
// 2. VIDEO QUIZZES (Bounded 1 doc per video, max 15 questions)
// =========================================================================

export async function fetchChannelQuizzesMap(
  channelId = PRIMARY_YOUTUBE_CHANNEL.id,
  force = false,
): Promise<Record<string, YoutubeQuizQuestion[]>> {
  const cacheKey = `${QUIZZES_CACHE_PREFIX}${channelId}`;
  if (!force) {
    const cached = readJsonCache<Record<string, YoutubeQuizQuestion[]>>(
      cacheKey,
      QUIZZES_CACHE_TTL_MS,
    );
    if (cached) return cached;
  }
  if (!canUseFirestore()) {
    return readJsonCache<Record<string, YoutubeQuizQuestion[]>>(cacheKey, 24 * 60 * 60 * 1000) ?? {};
  }
  const path = `yt_channels/${channelId}/video_quizzes`;
  try {
    const q = query(collection(db, "yt_channels", channelId, "video_quizzes"), limit(100));
    const snap = await getDocs(q);
    const out: Record<string, YoutubeQuizQuestion[]> = {};
    for (const d of snap.docs) {
      const data = d.data() as { questions?: unknown };
      if (!Array.isArray(data.questions)) continue;
      const normalized = data.questions
        .map((qItem, idx) => normalizeQuestion(qItem as Partial<YoutubeQuizQuestion>, idx))
        .filter((x): x is YoutubeQuizQuestion => Boolean(x))
        .slice(0, YT_QUIZ_MAX_QUESTIONS);
      if (normalized.length > 0) {
        out[d.id] = sortQuizQuestions(normalized);
      }
    }
    writeJsonCache(cacheKey, out);
    return out;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
    return {};
  }
}

export async function saveVideoQuizQuestions(input: {
  channelId: string;
  videoId: string;
  questions: YoutubeQuizQuestion[];
}): Promise<YoutubeQuizQuestion[]> {
  const uid = auth?.currentUser?.uid;
  if (!canUseFirestore() || !uid) {
    throw new Error("يجب تسجيل الدخول لحفظ الأسئلة.");
  }
  const cleanChannelId = input.channelId.trim();
  const cleanVideoId = input.videoId.trim();
  const cleanQuestions = sortQuizQuestions(
    input.questions
      .map((q, idx) => normalizeQuestion(q, idx))
      .filter((x): x is YoutubeQuizQuestion => Boolean(x))
      .slice(0, YT_QUIZ_MAX_QUESTIONS),
  );

  const ref = doc(db, "yt_channels", cleanChannelId, "video_quizzes", cleanVideoId);
  const path = `yt_channels/${cleanChannelId}/video_quizzes/${cleanVideoId}`;
  try {
    if (cleanQuestions.length === 0) {
      await deleteDoc(ref);
    } else {
      const existing = await getDoc(ref);
      if (existing.exists()) {
        await updateDoc(ref, {
          questions: cleanQuestions,
          updatedBy: uid,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          videoId: cleanVideoId,
          channelId: cleanChannelId,
          questions: cleanQuestions,
          updatedBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    // Update local cache immediately (0 extra reads)
    const cacheKey = `${QUIZZES_CACHE_PREFIX}${cleanChannelId}`;
    const existingCache =
      readJsonCache<Record<string, YoutubeQuizQuestion[]>>(cacheKey, 24 * 60 * 60 * 1000) ?? {};
    const nextCache = { ...existingCache };
    if (cleanQuestions.length === 0) delete nextCache[cleanVideoId];
    else nextCache[cleanVideoId] = cleanQuestions;
    writeJsonCache(cacheKey, nextCache);
    window.dispatchEvent(new Event(YT_QUIZ_CHANGE_EVENT));
    return cleanQuestions;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
    throw err;
  }
}

// =========================================================================
// 3. SHARED CUSTOM VIDEOS (Added by Dev or Channel Supervisor)
// =========================================================================

export async function fetchChannelCustomVideos(
  channelId = PRIMARY_YOUTUBE_CHANNEL.id,
  force = false,
): Promise<YoutubeVideoItem[]> {
  const cacheKey = `${CUSTOM_VIDEOS_CACHE_PREFIX}${channelId}`;
  if (!force) {
    const cached = readJsonCache<YoutubeVideoItem[]>(cacheKey, CUSTOM_VIDEOS_CACHE_TTL_MS);
    if (cached) return cached;
  }
  if (!canUseFirestore()) {
    return readJsonCache<YoutubeVideoItem[]>(cacheKey, 7 * 24 * 60 * 60 * 1000) ?? [];
  }
  const path = `yt_channels/${channelId}/custom_videos`;
  try {
    const q = query(collection(db, "yt_channels", channelId, "custom_videos"), limit(100));
    const snap = await getDocs(q);
    const items: YoutubeVideoItem[] = snap.docs.map((d, idx) => {
      const data = d.data() as Record<string, unknown>;
      const videoId = String(data.videoId || d.id);
      const isShort = Boolean(data.isShort);
      const watchUrl =
        typeof data.watchUrl === "string" && data.watchUrl
          ? data.watchUrl
          : isShort
            ? `https://www.youtube.com/shorts/${videoId}`
            : `https://www.youtube.com/watch?v=${videoId}`;
      const ts =
        data.createdAt && typeof (data.createdAt as { toMillis?: () => number }).toMillis === "function"
          ? (data.createdAt as { toMillis: () => number }).toMillis()
          : Date.now();
      return {
        id: videoId,
        channelId,
        title: String(data.title || "مقطع تعليمي"),
        rawTitle: String(data.title || "مقطع تعليمي"),
        description: typeof data.description === "string" ? data.description : "",
        thumbnailUrl:
          typeof data.thumbnailUrl === "string" && data.thumbnailUrl
            ? data.thumbnailUrl
            : `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        watchUrl,
        publishedAt: new Date(ts).toISOString(),
        views: 0,
        likes: 0,
        isShort,
        category: (["speaking", "listening", "vocabulary", "tips"].includes(String(data.category))
          ? String(data.category)
          : "tips") as Exclude<YoutubeVideoCategory, "all">,
        tags: ["إنجليزي"],
        order: 900 + idx,
        isCustom: true,
      };
    });
    writeJsonCache(cacheKey, items);
    return items;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
    return [];
  }
}

export async function saveChannelCustomVideo(input: {
  channelId: string;
  url: string;
  title: string;
  description?: string;
  category: Exclude<YoutubeVideoCategory, "all">;
}): Promise<YoutubeVideoItem> {
  const uid = auth?.currentUser?.uid;
  if (!canUseFirestore() || !uid) {
    throw new Error("يجب تسجيل الدخول لإضافة مقطع للقناة.");
  }
  const videoId = extractYoutubeVideoId(input.url);
  if (!videoId) {
    throw new Error("أدخل رابط يوتيوب صحيح (watch أو shorts أو youtu.be).");
  }
  const isShort = /\/shorts\//i.test(input.url);
  const watchUrl = isShort
    ? `https://www.youtube.com/shorts/${videoId}`
    : `https://www.youtube.com/watch?v=${videoId}`;
  const thumbnailUrl = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
  const title = input.title.trim().slice(0, 140) || "مقطع تعليمي جديد";
  const description = (input.description || "").trim().slice(0, 500);
  const cleanChannelId = input.channelId.trim();

  const ref = doc(db, "yt_channels", cleanChannelId, "custom_videos", videoId);
  const path = `yt_channels/${cleanChannelId}/custom_videos/${videoId}`;
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        title,
        description,
        watchUrl,
        thumbnailUrl,
        category: input.category,
        isShort,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        videoId,
        channelId: cleanChannelId,
        title,
        description,
        watchUrl,
        thumbnailUrl,
        category: input.category,
        isShort,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    const item: YoutubeVideoItem = {
      id: videoId,
      channelId: cleanChannelId,
      title,
      rawTitle: title,
      description,
      thumbnailUrl,
      watchUrl,
      publishedAt: new Date().toISOString(),
      views: 0,
      likes: 0,
      isShort,
      category: input.category,
      tags: ["إنجليزي"],
      order: 999,
      isCustom: true,
    };
    const cacheKey = `${CUSTOM_VIDEOS_CACHE_PREFIX}${cleanChannelId}`;
    const existingCache =
      readJsonCache<YoutubeVideoItem[]>(cacheKey, 7 * 24 * 60 * 60 * 1000) ?? [];
    writeJsonCache(cacheKey, [item, ...existingCache.filter((v) => v.id !== videoId)]);
    window.dispatchEvent(new Event(YT_CUSTOM_VIDEOS_CHANGE_EVENT));
    return item;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
    throw err;
  }
}

export async function deleteChannelCustomVideo(
  channelId: string,
  videoId: string,
): Promise<void> {
  if (!canUseFirestore()) return;
  const path = `yt_channels/${channelId}/custom_videos/${videoId}`;
  try {
    await deleteDoc(doc(db, "yt_channels", channelId, "custom_videos", videoId));
    const cacheKey = `${CUSTOM_VIDEOS_CACHE_PREFIX}${channelId}`;
    const existingCache =
      readJsonCache<YoutubeVideoItem[]>(cacheKey, 7 * 24 * 60 * 60 * 1000) ?? [];
    writeJsonCache(
      cacheKey,
      existingCache.filter((v) => v.id !== videoId),
    );
    window.dispatchEvent(new Event(YT_CUSTOM_VIDEOS_CHANGE_EVENT));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
    throw err;
  }
}

// =========================================================================
// 4. VIEWER QUIZ PROGRESS (localStorage + owner-only cloud sync on pass)
// =========================================================================

function readAllLocalProgress(): Record<string, string[]> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(PROGRESS_LOCAL_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const out: Record<string, string[]> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (Array.isArray(v)) out[k] = v.filter((x): x is string => typeof x === "string").slice(0, YT_QUIZ_MAX_QUESTIONS);
    }
    return out;
  } catch {
    return {};
  }
}

function writeAllLocalProgress(map: Record<string, string[]>): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(PROGRESS_LOCAL_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(YT_QUIZ_CHANGE_EVENT));
}

export function readPassedQuestionIds(videoId: string): string[] {
  return readAllLocalProgress()[videoId] ?? [];
}

export async function syncVideoQuizProgressFromCloud(
  videoId: string,
): Promise<string[]> {
  const local = readPassedQuestionIds(videoId);
  const uid = auth?.currentUser?.uid;
  if (!canUseFirestore() || !uid || !videoId) return local;
  try {
    const snap = await getDoc(doc(db, "users", uid, "yt_quiz_progress", videoId));
    if (!snap.exists()) return local;
    const data = snap.data() as { passedQuestionIds?: unknown };
    const cloud = Array.isArray(data.passedQuestionIds)
      ? data.passedQuestionIds.filter((x): x is string => typeof x === "string")
      : [];
    const merged = Array.from(new Set([...local, ...cloud])).slice(0, YT_QUIZ_MAX_QUESTIONS);
    if (merged.length !== local.length) {
      const all = readAllLocalProgress();
      all[videoId] = merged;
      writeAllLocalProgress(all);
    }
    return merged;
  } catch {
    return local;
  }
}

export async function markQuestionPassed(input: {
  channelId: string;
  videoId: string;
  questionId: string;
}): Promise<string[]> {
  const all = readAllLocalProgress();
  const prev = all[input.videoId] ?? [];
  if (prev.includes(input.questionId)) return prev;
  const next = [...prev, input.questionId].slice(0, YT_QUIZ_MAX_QUESTIONS);
  all[input.videoId] = next;
  writeAllLocalProgress(all);

  const uid = auth?.currentUser?.uid;
  if (canUseFirestore() && uid) {
    const path = `users/${uid}/yt_quiz_progress/${input.videoId}`;
    try {
      const ref = doc(db, "users", uid, "yt_quiz_progress", input.videoId);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, {
          passedQuestionIds: next,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          userId: uid,
          channelId: input.channelId,
          videoId: input.videoId,
          passedQuestionIds: next,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  }
  return next;
}

export function resetVideoQuizProgressLocal(videoId: string): void {
  const all = readAllLocalProgress();
  delete all[videoId];
  writeAllLocalProgress(all);
}

// =========================================================================
// 5. REACT HOOKS
// =========================================================================

export function useChannelSupervisorStatus(
  channelId = PRIMARY_YOUTUBE_CHANNEL.id,
  user?: AuthUser | null,
) {
  const uid = getFirebaseUid(user);
  const [isSupervisor, setIsSupervisor] = useState(false);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(
    async (force = false) => {
      if (!uid) {
        setIsSupervisor(false);
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const res = await checkIsChannelSupervisor(channelId, user, force);
        setIsSupervisor(res);
      } finally {
        setLoading(false);
      }
    },
    [channelId, uid, user],
  );

  useEffect(() => {
    void refresh(false);
    const handler = () => void refresh(true);
    window.addEventListener(YT_SUPERVISOR_CHANGE_EVENT, handler);
    return () => window.removeEventListener(YT_SUPERVISOR_CHANGE_EVENT, handler);
  }, [refresh]);

  return { isSupervisor, loading, refresh };
}

export function useChannelQuizzes(channelId = PRIMARY_YOUTUBE_CHANNEL.id) {
  const [quizzes, setQuizzes] = useState<Record<string, YoutubeQuizQuestion[]>>(
    () =>
      readJsonCache<Record<string, YoutubeQuizQuestion[]>>(
        `${QUIZZES_CACHE_PREFIX}${channelId}`,
        24 * 60 * 60 * 1000,
      ) ?? {},
  );

  const refresh = useCallback(
    async (force = false) => {
      const next = await fetchChannelQuizzesMap(channelId, force);
      setQuizzes(next);
    },
    [channelId],
  );

  useEffect(() => {
    void refresh(false);
    const handler = () => {
      const cached = readJsonCache<Record<string, YoutubeQuizQuestion[]>>(
        `${QUIZZES_CACHE_PREFIX}${channelId}`,
        24 * 60 * 60 * 1000,
      );
      if (cached) setQuizzes(cached);
    };
    window.addEventListener(YT_QUIZ_CHANGE_EVENT, handler);
    return () => window.removeEventListener(YT_QUIZ_CHANGE_EVENT, handler);
  }, [channelId, refresh]);

  return { quizzes, refresh };
}

export function useChannelCustomVideos(channelId = PRIMARY_YOUTUBE_CHANNEL.id) {
  const [customVideos, setCustomVideos] = useState<YoutubeVideoItem[]>(
    () =>
      readJsonCache<YoutubeVideoItem[]>(
        `${CUSTOM_VIDEOS_CACHE_PREFIX}${channelId}`,
        7 * 24 * 60 * 60 * 1000,
      ) ?? [],
  );

  const refresh = useCallback(
    async (force = false) => {
      const next = await fetchChannelCustomVideos(channelId, force);
      setCustomVideos(next);
    },
    [channelId],
  );

  useEffect(() => {
    void refresh(false);
    const handler = () => {
      const cached = readJsonCache<YoutubeVideoItem[]>(
        `${CUSTOM_VIDEOS_CACHE_PREFIX}${channelId}`,
        7 * 24 * 60 * 60 * 1000,
      );
      if (cached) setCustomVideos(cached);
    };
    window.addEventListener(YT_CUSTOM_VIDEOS_CHANGE_EVENT, handler);
    return () => window.removeEventListener(YT_CUSTOM_VIDEOS_CHANGE_EVENT, handler);
  }, [channelId, refresh]);

  return { customVideos, refresh };
}

export function usePassedQuizQuestions(videoId: string | undefined) {
  const [passedIds, setPassedIds] = useState<string[]>(() =>
    videoId ? readPassedQuestionIds(videoId) : [],
  );

  useEffect(() => {
    if (!videoId) {
      setPassedIds([]);
      return;
    }
    setPassedIds(readPassedQuestionIds(videoId));
    void syncVideoQuizProgressFromCloud(videoId).then(setPassedIds);

    const handler = () => setPassedIds(readPassedQuestionIds(videoId));
    window.addEventListener(YT_QUIZ_CHANGE_EVENT, handler);
    return () => window.removeEventListener(YT_QUIZ_CHANGE_EVENT, handler);
  }, [videoId]);

  return passedIds;
}
