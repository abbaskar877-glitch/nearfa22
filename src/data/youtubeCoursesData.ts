import { useCallback, useEffect, useState } from "react";
import { hasSpecialFullLearningAccess } from "../lib/userHandle";

export const YOUTUBE_EXEMPT_UIDS = new Set<string>([
  "tmTZl7HbuqcRh1NjDglYvUQQXOw2",
]);

/**
 * Visible ONLY to developer admin or the explicitly exempted account.
 * Respects developer "preview as user" mode when caller passes isDev = false.
 */
export function canAccessYoutubeVideos(
  user?: { id?: string | null; name?: string | null; email?: string | null } | null,
  isDev = false,
  profileName?: string | null,
): boolean {
  if (isDev) return true;
  const uid = (user?.id || "").trim();
  if (!uid || uid === "guest") return false;
  if (YOUTUBE_EXEMPT_UIDS.has(uid)) return true;
  return hasSpecialFullLearningAccess(user, profileName);
}

export type YoutubeVideoCategory =
  | "all"
  | "speaking"
  | "listening"
  | "vocabulary"
  | "tips";

export interface YoutubeChannelProfile {
  id: string;
  handle: string;
  name: string;
  roleAr: string;
  bioAr: string;
  avatarUrl: string;
  channelUrl: string;
  instagramUrl?: string;
  tiktokUrl?: string;
  telegramUrl?: string;
  whatsappUrl?: string;
  verified: boolean;
}

export interface YoutubeVideoItem {
  id: string;
  channelId: string;
  title: string;
  rawTitle: string;
  description: string;
  thumbnailUrl: string;
  watchUrl: string;
  publishedAt: string;
  views: number;
  likes: number;
  isShort: boolean;
  category: Exclude<YoutubeVideoCategory, "all">;
  tags: string[];
  order: number;
  isCustom?: boolean;
}

export interface YoutubeNote {
  id: string;
  videoId: string;
  text: string;
  createdAt: number;
}

export interface YoutubePlaylist {
  id: string;
  name: string;
  videoIds: string[];
  createdAt: number;
}

export interface YoutubeSavedState {
  watchedIds: string[];
  watchLater: string[];
  favorites: string[];
  lastWatchedId: string | null;
  playlists: YoutubePlaylist[];
  notes: YoutubeNote[];
  customVideos: YoutubeVideoItem[];
}

export const YOUTUBE_CATEGORIES: Array<{ id: YoutubeVideoCategory; label: string }> = [
  { id: "all", label: "الكل" },
  { id: "speaking", label: "محادثة وشادوينغ" },
  { id: "listening", label: "استماع يومي" },
  { id: "vocabulary", label: "اختلافات ومفردات" },
  { id: "tips", label: "نصائح التعلّم" },
];

export const FEATURED_YOUTUBE_CHANNELS: YoutubeChannelProfile[] = [
  {
    id: "UCSusr0P7awheNd9vAytW7xw",
    handle: "@study_en04",
    name: "Miss Fatima Qasim",
    roleAr: "مدرّسة ومدرّبة لغة إنجليزية · دروس تقوية ومحادثة وتأسيس",
    bioAr:
      "دروس تقوية، محادثة، تأسيس، تدريب أطفال، وقراءة باللغة الإنجليزية. خبرة في المدارس والمعاهد والتدريب اللغوي أونلاين.",
    avatarUrl:
      "https://yt3.googleusercontent.com/CrSpJljbHEvMJh8lCHbS1nDGS_Zma9-DqaXbkNexfRZ3ixdSBraRql5rtru9-OA7nWXwvF7u=s900-c-k-c0x00ffffff-no-rj",
    channelUrl: "https://youtube.com/@study_en04?si=SdPGKHDYqv0yyvZ6",
    instagramUrl: "https://www.instagram.com/study_en04",
    tiktokUrl: "https://www.tiktok.com/@study_en04",
    telegramUrl: "https://t.me/study_en04",
    whatsappUrl: "https://whatsapp.com/channel/0029VbEW5W8C1FuKNyTwxg0u",
    verified: true,
  },
];

export const PRIMARY_YOUTUBE_CHANNEL = FEATURED_YOUTUBE_CHANNELS[0];

/**
 * Real videos fetched from https://youtube.com/@study_en04 (RSS feed)
 * so the section loads instantaneously and works offline too.
 */
export const BUNDLED_YOUTUBE_VIDEOS: YoutubeVideoItem[] = [
  {
    id: "YwJrutTupyo",
    channelId: PRIMARY_YOUTUBE_CHANNEL.id,
    title: "إذا محتار منين تبدي بالإنكليزي — ابدأ بالاستماع اليومي",
    rawTitle:
      "إذا محتار منين تبدي بالإنكليزي، ابدأ 📍بالاستماع اليومي ذاكرتك راح تلتقط العبارات والجمل بشكل طبيعي.",
    description:
      "إذا محتار منين تبدي بالإنكليزي، ابدأ بالاستماع اليومي؛ ذاكرتك راح تلتقط العبارات والجمل بشكل طبيعي وبدون حفظ ممل.",
    thumbnailUrl: "https://i2.ytimg.com/vi/YwJrutTupyo/hqdefault.jpg",
    watchUrl: "https://www.youtube.com/shorts/YwJrutTupyo",
    publishedAt: "2026-12-26T18:51:46+00:00",
    views: 1173,
    likes: 25,
    isShort: true,
    category: "listening",
    tags: ["استماع", "تأسيس", "نصائح"],
    order: 1,
  },
  {
    id: "lXJEJ-7q7UI",
    channelId: PRIMARY_YOUTUBE_CHANNEL.id,
    title: "تفهمون إنجليزي بس ما تطلع الكلمات بطلاقة؟ السر بتقنية الشادوينغ",
    rawTitle:
      "🗣️ تفهمون إنجليزي بس ما تطلع الكلمات بطلاقة؟🎧 السر بتقنية الشادوينغ! #fyp #learnenglish #اكسبلور",
    description:
      "كيف تكسر حاجز الصمت وتحوّل الفهم إلى كلام سلس وواضح باستخدام تقنية الترديد الصوتي (Shadowing).",
    thumbnailUrl: "https://i1.ytimg.com/vi/lXJEJ-7q7UI/hqdefault.jpg",
    watchUrl: "https://www.youtube.com/shorts/lXJEJ-7q7UI",
    publishedAt: "2026-12-27T19:09:13+00:00",
    views: 1194,
    likes: 21,
    isShort: true,
    category: "speaking",
    tags: ["شادوينغ", "طلاقة", "محادثة"],
    order: 2,
  },
  {
    id: "IklqC04x35E",
    channelId: PRIMARY_YOUTUBE_CHANNEL.id,
    title: "جنتو تعرفون هذا الاختلاف من قبل؟",
    rawTitle:
      "جنتو تعرفون هذا الاختلاف من قبل؟  #edit #explore #englishlearning #englishspeaking # #اكسبلور #fyp",
    description:
      "فرق مهم ودقيق في اللغة الإنجليزية يساعدك تتجنّب الأخطاء الشائعة وتتكلم بأسلوب طبيعي أكثر.",
    thumbnailUrl: "https://i2.ytimg.com/vi/IklqC04x35E/hqdefault.jpg",
    watchUrl: "https://www.youtube.com/shorts/IklqC04x35E",
    publishedAt: "2026-12-27T23:32:44+00:00",
    views: 783,
    likes: 4,
    isShort: true,
    category: "vocabulary",
    tags: ["اختلافات", "مفردات", "قواعد"],
    order: 3,
  },
  {
    id: "kdYVOdByb4A",
    channelId: PRIMARY_YOUTUBE_CHANNEL.id,
    title: "يا طريقة فادتكم بتعلّم اللغة الإنجليزية؟",
    rawTitle:
      "يا طريقة فادتكم؟ #اكسبلور #englishlearning #explore #learnenglish #fypシ #fyp #explore",
    description:
      "مقارنة سريعة وتفاعل مع طرق تعلّم الإنجليزية الأكثر فعالية — أي طريقة كانت الأفضل إلك؟",
    thumbnailUrl: "https://i4.ytimg.com/vi/kdYVOdByb4A/hqdefault.jpg",
    watchUrl: "https://www.youtube.com/shorts/kdYVOdByb4A",
    publishedAt: "2026-12-28T16:35:18+00:00",
    views: 1206,
    likes: 25,
    isShort: true,
    category: "tips",
    tags: ["طرق التعلّم", "تحفيز", "نصائح"],
    order: 4,
  },
];

const YT_SAVED_KEY = "nearfa-youtube-courses-saved-v1";
const YT_FEED_CACHE_KEY = "nearfa-youtube-feed-cache-v1";
const YT_FEED_TTL_MS = 6 * 60 * 60 * 1000;
const YT_CHANGE_EVENT = "nearfa-youtube-courses-change";

const DEFAULT_SAVED: YoutubeSavedState = {
  watchedIds: [],
  watchLater: [],
  favorites: [],
  lastWatchedId: null,
  playlists: [],
  notes: [],
  customVideos: [],
};

export function extractYoutubeVideoId(raw: string): string | null {
  const s = (raw || "").trim();
  if (!s) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(s)) return s;
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    const host = u.hostname.replace(/^www\./i, "").toLowerCase();
    if (host === "youtu.be") {
      const id = u.pathname.replace(/^\/+/, "").split("/")[0];
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (host.endsWith("youtube.com")) {
      const v = u.searchParams.get("v");
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
      const parts = u.pathname.split("/").filter(Boolean);
      const idx = parts.findIndex((p) => p === "shorts" || p === "embed" || p === "live");
      if (idx >= 0 && parts[idx + 1] && /^[a-zA-Z0-9_-]{11}$/.test(parts[idx + 1])) {
        return parts[idx + 1];
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function cleanYoutubeTitle(raw: string): string {
  const noTags = (raw || "")
    .replace(/#[\p{L}\p{N}_]+/gu, "")
    .replace(/[🗣️🎧📍✨🔥💯]+/gu, "")
    .replace(/\s+#\s*/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
  return noTags || (raw || "").trim() || "مقطع تعليمي";
}

function classifyVideoCategory(text: string): Exclude<YoutubeVideoCategory, "all"> {
  const t = text.toLowerCase();
  if (/شادوينغ|shadowing|طلاقة|تحدث|محادثة|speaking|نطق/.test(t)) return "speaking";
  if (/استماع|listening|اسمع|أذن|عبارات/.test(t)) return "listening";
  if (/اختلاف|فرق|معنى|مفرد|كلمات|grammar|vocab|idiom/.test(t)) return "vocabulary";
  return "tips";
}

function extractArabicTags(text: string): string[] {
  const out: string[] = [];
  if (/استماع|listening/i.test(text)) out.push("استماع");
  if (/شادوينغ|shadowing/i.test(text)) out.push("شادوينغ");
  if (/طلاقة|محادثة|speaking/i.test(text)) out.push("محادثة");
  if (/اختلاف|فرق/i.test(text)) out.push("اختلافات");
  if (/تأسيس|ابدأ|تبدي/i.test(text)) out.push("تأسيس");
  if (/طريقة|نصائح|تعلم/i.test(text)) out.push("نصائح");
  return out.length > 0 ? out.slice(0, 3) : ["إنجليزي"];
}

export function formatYtCount(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "0";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(Math.floor(n));
}

export function formatYtDateAr(iso: string): string {
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return "";
  try {
    return new Intl.DateTimeFormat("ar-IQ", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(new Date(ts));
  } catch {
    return iso.slice(0, 10);
  }
}

export function readYoutubeSavedState(): YoutubeSavedState {
  if (typeof window === "undefined") return { ...DEFAULT_SAVED };
  try {
    const raw = localStorage.getItem(YT_SAVED_KEY);
    if (!raw) return { ...DEFAULT_SAVED };
    const p = JSON.parse(raw) as Partial<YoutubeSavedState>;
    return {
      watchedIds: Array.isArray(p.watchedIds) ? p.watchedIds.filter((x) => typeof x === "string") : [],
      watchLater: Array.isArray(p.watchLater) ? p.watchLater.filter((x) => typeof x === "string") : [],
      favorites: Array.isArray(p.favorites) ? p.favorites.filter((x) => typeof x === "string") : [],
      lastWatchedId: typeof p.lastWatchedId === "string" ? p.lastWatchedId : null,
      playlists: Array.isArray(p.playlists) ? p.playlists : [],
      notes: Array.isArray(p.notes) ? p.notes : [],
      customVideos: Array.isArray(p.customVideos) ? p.customVideos : [],
    };
  } catch {
    return { ...DEFAULT_SAVED };
  }
}

function writeYoutubeSavedState(next: YoutubeSavedState): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(YT_SAVED_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  window.dispatchEvent(new Event(YT_CHANGE_EVENT));
}

export function toggleYoutubeListItem(
  list: "watchedIds" | "watchLater" | "favorites",
  videoId: string,
): boolean {
  const cur = readYoutubeSavedState();
  const exists = cur[list].includes(videoId);
  const nextList = exists
    ? cur[list].filter((id) => id !== videoId)
    : [videoId, ...cur[list]];
  writeYoutubeSavedState({ ...cur, [list]: nextList });
  return !exists;
}

export function markYoutubeVideoWatched(videoId: string, watched = true): void {
  const cur = readYoutubeSavedState();
  const set = new Set(cur.watchedIds);
  if (watched) set.add(videoId);
  else set.delete(videoId);
  writeYoutubeSavedState({
    ...cur,
    watchedIds: Array.from(set),
    lastWatchedId: watched ? videoId : cur.lastWatchedId,
  });
}

export function setYoutubeLastWatched(videoId: string): void {
  const cur = readYoutubeSavedState();
  if (cur.lastWatchedId === videoId) return;
  writeYoutubeSavedState({ ...cur, lastWatchedId: videoId });
}

export function createYoutubePlaylist(name: string): YoutubePlaylist | null {
  const clean = name.trim().slice(0, 60);
  if (!clean) return null;
  const cur = readYoutubeSavedState();
  const pl: YoutubePlaylist = {
    id: `ytpl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name: clean,
    videoIds: [],
    createdAt: Date.now(),
  };
  writeYoutubeSavedState({ ...cur, playlists: [pl, ...cur.playlists] });
  return pl;
}

export function deleteYoutubePlaylist(playlistId: string): void {
  const cur = readYoutubeSavedState();
  writeYoutubeSavedState({
    ...cur,
    playlists: cur.playlists.filter((p) => p.id !== playlistId),
  });
}

export function toggleVideoInYoutubePlaylist(playlistId: string, videoId: string): boolean {
  const cur = readYoutubeSavedState();
  let added = false;
  const playlists = cur.playlists.map((p) => {
    if (p.id !== playlistId) return p;
    const exists = p.videoIds.includes(videoId);
    added = !exists;
    return {
      ...p,
      videoIds: exists ? p.videoIds.filter((id) => id !== videoId) : [videoId, ...p.videoIds],
    };
  });
  writeYoutubeSavedState({ ...cur, playlists });
  return added;
}

export function addYoutubeNote(videoId: string, text: string): YoutubeNote | null {
  const clean = text.trim().slice(0, 600);
  if (!clean) return null;
  const cur = readYoutubeSavedState();
  const note: YoutubeNote = {
    id: `ytn_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    videoId,
    text: clean,
    createdAt: Date.now(),
  };
  writeYoutubeSavedState({ ...cur, notes: [note, ...cur.notes] });
  return note;
}

export function deleteYoutubeNote(noteId: string): void {
  const cur = readYoutubeSavedState();
  writeYoutubeSavedState({ ...cur, notes: cur.notes.filter((n) => n.id !== noteId) });
}

export function addCustomYoutubeVideo(input: {
  url: string;
  title: string;
  description?: string;
  category?: Exclude<YoutubeVideoCategory, "all">;
}): YoutubeVideoItem | null {
  const id = extractYoutubeVideoId(input.url);
  if (!id) return null;
  const cleanTitle = input.title.trim().slice(0, 140) || "مقطع تعليمي جديد";
  const isShort = /\/shorts\//i.test(input.url);
  const item: YoutubeVideoItem = {
    id,
    channelId: PRIMARY_YOUTUBE_CHANNEL.id,
    title: cleanTitle,
    rawTitle: cleanTitle,
    description: (input.description || "").trim().slice(0, 500),
    thumbnailUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    watchUrl: isShort
      ? `https://www.youtube.com/shorts/${id}`
      : `https://www.youtube.com/watch?v=${id}`,
    publishedAt: new Date().toISOString(),
    views: 0,
    likes: 0,
    isShort,
    category: input.category || classifyVideoCategory(cleanTitle),
    tags: extractArabicTags(cleanTitle),
    order: 999,
    isCustom: true,
  };
  const cur = readYoutubeSavedState();
  const nextCustom = [item, ...cur.customVideos.filter((v) => v.id !== id)];
  writeYoutubeSavedState({ ...cur, customVideos: nextCustom });
  return item;
}

export function removeCustomYoutubeVideo(videoId: string): void {
  const cur = readYoutubeSavedState();
  writeYoutubeSavedState({
    ...cur,
    customVideos: cur.customVideos.filter((v) => v.id !== videoId),
  });
}

function readCachedFeedVideos(): { at: number; videos: YoutubeVideoItem[] } | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(YT_FEED_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { at?: unknown; videos?: unknown };
    if (typeof parsed.at === "number" && Array.isArray(parsed.videos)) {
      return { at: parsed.at, videos: parsed.videos as YoutubeVideoItem[] };
    }
  } catch {
    // ignore
  }
  return null;
}

function writeCachedFeedVideos(videos: YoutubeVideoItem[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(YT_FEED_CACHE_KEY, JSON.stringify({ at: Date.now(), videos }));
  } catch {
    // ignore
  }
}

export async function fetchLiveChannelVideos(
  channelId = PRIMARY_YOUTUBE_CHANNEL.id,
  force = false,
): Promise<YoutubeVideoItem[]> {
  const cached = readCachedFeedVideos();
  if (!force && cached && Date.now() - cached.at < YT_FEED_TTL_MS && cached.videos.length > 0) {
    return cached.videos;
  }

  try {
    const res = await fetch(
      `/api/youtube/channel-feed?channelId=${encodeURIComponent(channelId)}${force ? "&force=1" : ""}`,
      { cache: force ? "no-store" : "default" },
    );
    const ct = res.headers.get("content-type") || "";
    if (!res.ok || !ct.includes("application/json")) {
      return cached?.videos ?? BUNDLED_YOUTUBE_VIDEOS;
    }
    const json = (await res.json()) as {
      ok?: boolean;
      videos?: Array<{
        videoId?: string;
        title?: string;
        link?: string;
        published?: string;
        thumbnail?: string;
        views?: number;
        likes?: number;
      }>;
    };
    if (!json?.ok || !Array.isArray(json.videos) || json.videos.length === 0) {
      return cached?.videos ?? BUNDLED_YOUTUBE_VIDEOS;
    }

    const bundledById = new Map(BUNDLED_YOUTUBE_VIDEOS.map((b) => [b.id, b]));
    const parsed: YoutubeVideoItem[] = [];
    json.videos.forEach((raw, idx) => {
      const id = (raw.videoId || "").trim();
      if (!/^[a-zA-Z0-9_-]{11}$/.test(id)) return;
      const base = bundledById.get(id);
      const rawTitle = (raw.title || base?.rawTitle || "").trim();
      const title = base?.title || cleanYoutubeTitle(rawTitle);
      const link = raw.link || base?.watchUrl || `https://www.youtube.com/watch?v=${id}`;
      parsed.push({
        id,
        channelId,
        title,
        rawTitle,
        description: base?.description || title,
        thumbnailUrl: raw.thumbnail || base?.thumbnailUrl || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
        watchUrl: link,
        publishedAt: raw.published || base?.publishedAt || "",
        views: typeof raw.views === "number" && raw.views > 0 ? raw.views : base?.views ?? 0,
        likes: typeof raw.likes === "number" && raw.likes > 0 ? raw.likes : base?.likes ?? 0,
        isShort: base?.isShort ?? /\/shorts\//i.test(link),
        category: base?.category || classifyVideoCategory(rawTitle),
        tags: base?.tags || extractArabicTags(rawTitle),
        order: idx + 1,
      });
    });

    if (parsed.length > 0) {
      writeCachedFeedVideos(parsed);
      return parsed;
    }
  } catch {
    // offline or static preview fallback
  }
  return cached?.videos ?? BUNDLED_YOUTUBE_VIDEOS;
}

export function mergeYoutubeCatalog(
  feedVideos: YoutubeVideoItem[],
  customVideos: YoutubeVideoItem[],
): YoutubeVideoItem[] {
  const byId = new Map<string, YoutubeVideoItem>();
  for (const v of BUNDLED_YOUTUBE_VIDEOS) byId.set(v.id, v);
  for (const v of feedVideos) byId.set(v.id, v);
  for (const v of customVideos) byId.set(v.id, v);
  return Array.from(byId.values()).sort((a, b) => {
    const tA = Date.parse(a.publishedAt) || 0;
    const tB = Date.parse(b.publishedAt) || 0;
    return tB - tA || a.order - b.order;
  });
}

export function useYoutubeCoursesCatalog() {
  const [saved, setSaved] = useState<YoutubeSavedState>(() => readYoutubeSavedState());
  const [feedVideos, setFeedVideos] = useState<YoutubeVideoItem[]>(() => {
    const cached = readCachedFeedVideos();
    return cached?.videos?.length ? cached.videos : BUNDLED_YOUTUBE_VIDEOS;
  });
  const [refreshing, setRefreshing] = useState(false);

  const syncSaved = useCallback(() => {
    setSaved(readYoutubeSavedState());
  }, []);

  useEffect(() => {
    window.addEventListener(YT_CHANGE_EVENT, syncSaved);
    window.addEventListener("storage", syncSaved);
    return () => {
      window.removeEventListener(YT_CHANGE_EVENT, syncSaved);
      window.removeEventListener("storage", syncSaved);
    };
  }, [syncSaved]);

  const refreshFeed = useCallback(async (force = false) => {
    setRefreshing(true);
    try {
      const next = await fetchLiveChannelVideos(PRIMARY_YOUTUBE_CHANNEL.id, force);
      setFeedVideos(next);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void refreshFeed(false);
  }, [refreshFeed]);

  const videos = mergeYoutubeCatalog(feedVideos, saved.customVideos);
  const watchedCount = videos.filter((v) => saved.watchedIds.includes(v.id)).length;
  const percent = videos.length > 0 ? Math.round((watchedCount / videos.length) * 100) : 0;

  return {
    channel: PRIMARY_YOUTUBE_CHANNEL,
    channels: FEATURED_YOUTUBE_CHANNELS,
    videos,
    saved,
    watchedCount,
    percent,
    refreshing,
    refreshFeed,
  };
}
