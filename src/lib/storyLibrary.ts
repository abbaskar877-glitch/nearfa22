import { useCallback, useEffect, useState } from "react";

export type StorySourceKind = "community" | "novel" | "illustrated" | "path" | "oxford";
export type StoryReadingStatus = "reading" | "read_later" | "completed";
export type StoryShelfFilter =
  | "all"
  | "favorite"
  | "saved"
  | "read_later"
  | "reading"
  | "completed"
  | "liked";

export interface StoryLibraryMeta {
  key: string;
  id: string;
  kind: StorySourceKind;
  title: string;
  arabicTitle?: string;
  authorName?: string;
  lang: string;
  level: number;
  cefrCode?: string;
  wordCount?: number;
  chaptersCount?: number;
  parts?: number;
  to: string;
  coverType?: "preset" | "image";
  coverPreset?: string;
  coverGlyph?: string;
  coverShowTitle?: boolean;
  aiArtId?: string;
  mood?: string;
  subject?: string;
}

export interface StoryLibraryEntry extends StoryLibraryMeta {
  liked: boolean;
  favorite: boolean;
  saved: boolean;
  status: StoryReadingStatus | null;
  updatedAt: number;
}

export const STORY_LIBRARY_STORAGE_KEY = "nearfa-story-library-v1";
export const STORY_LIBRARY_EVENT = "nearfa-story-library-sync";
const MAX_LIBRARY_ITEMS = 400;

export const STORY_SOURCE_LABELS: Record<StorySourceKind, string> = {
  community: "قصة عضو",
  novel: "رواية",
  illustrated: "قصة متدرجة",
  path: "قصة المسار",
  oxford: "قصة أوكسفورد",
};

export const STORY_STATUS_LABELS: Record<StoryReadingStatus, string> = {
  reading: "أقرؤها حالياً",
  read_later: "أقرؤها لاحقاً",
  completed: "تمت القراءة",
};

function sanitizeEntry(raw: unknown): StoryLibraryEntry | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const key = typeof obj.key === "string" ? obj.key.trim().slice(0, 120) : "";
  const id = typeof obj.id === "string" ? obj.id.trim().slice(0, 100) : "";
  const title = typeof obj.title === "string" ? obj.title.trim().slice(0, 140) : "";
  const to = typeof obj.to === "string" ? obj.to.trim().slice(0, 220) : "";
  if (!key || !id || !title || !to) return null;

  const kindRaw = obj.kind;
  const kind: StorySourceKind =
    kindRaw === "community" ||
    kindRaw === "novel" ||
    kindRaw === "illustrated" ||
    kindRaw === "path" ||
    kindRaw === "oxford"
      ? kindRaw
      : "novel";

  const statusRaw = obj.status;
  const status: StoryReadingStatus | null =
    statusRaw === "reading" || statusRaw === "read_later" || statusRaw === "completed"
      ? statusRaw
      : null;

  const liked = Boolean(obj.liked);
  const favorite = Boolean(obj.favorite);
  const saved = Boolean(obj.saved);

  // Drop completely empty/unmarked records
  if (!liked && !favorite && !saved && !status) return null;

  return {
    key,
    id,
    kind,
    title,
    ...(typeof obj.arabicTitle === "string" && obj.arabicTitle.trim()
      ? { arabicTitle: obj.arabicTitle.trim().slice(0, 140) }
      : {}),
    ...(typeof obj.authorName === "string" && obj.authorName.trim()
      ? { authorName: obj.authorName.trim().slice(0, 60) }
      : {}),
    lang: typeof obj.lang === "string" && obj.lang.trim() ? obj.lang.trim().slice(0, 12) : "en",
    level: Number.isFinite(Number(obj.level)) ? Math.max(0, Math.min(5, Math.floor(Number(obj.level)))) : 0,
    ...(typeof obj.cefrCode === "string" && obj.cefrCode.trim()
      ? { cefrCode: obj.cefrCode.trim().slice(0, 12) }
      : {}),
    ...(Number.isFinite(Number(obj.wordCount)) && Number(obj.wordCount) > 0
      ? { wordCount: Math.floor(Number(obj.wordCount)) }
      : {}),
    ...(Number.isFinite(Number(obj.chaptersCount)) && Number(obj.chaptersCount) > 0
      ? { chaptersCount: Math.floor(Number(obj.chaptersCount)) }
      : {}),
    ...(Number.isFinite(Number(obj.parts)) && Number(obj.parts) > 0
      ? { parts: Math.floor(Number(obj.parts)) }
      : {}),
    to,
    ...(obj.coverType === "preset" || obj.coverType === "image"
      ? { coverType: obj.coverType }
      : {}),
    ...(typeof obj.coverPreset === "string" && obj.coverPreset.trim()
      ? { coverPreset: obj.coverPreset.trim().slice(0, 28) }
      : {}),
    ...(typeof obj.coverGlyph === "string" && obj.coverGlyph.trim()
      ? { coverGlyph: obj.coverGlyph.trim().slice(0, 8) }
      : {}),
    ...(typeof obj.coverShowTitle === "boolean" ? { coverShowTitle: obj.coverShowTitle } : {}),
    ...(typeof obj.aiArtId === "string" && obj.aiArtId.trim()
      ? { aiArtId: obj.aiArtId.trim().slice(0, 64) }
      : {}),
    ...(typeof obj.mood === "string" && obj.mood.trim()
      ? { mood: obj.mood.trim().slice(0, 32) }
      : {}),
    ...(typeof obj.subject === "string" && obj.subject.trim()
      ? { subject: obj.subject.trim().slice(0, 48) }
      : {}),
    liked,
    favorite,
    saved,
    status,
    updatedAt:
      typeof obj.updatedAt === "number" && Number.isFinite(obj.updatedAt)
        ? obj.updatedAt
        : Date.now(),
  };
}

export function loadStoryLibrary(): StoryLibraryEntry[] {
  try {
    const raw = localStorage.getItem(STORY_LIBRARY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const out: StoryLibraryEntry[] = [];
    const seen = new Set<string>();
    for (const item of parsed) {
      const clean = sanitizeEntry(item);
      if (clean && !seen.has(clean.key)) {
        seen.add(clean.key);
        out.push(clean);
      }
    }
    return out.sort((a, b) => b.updatedAt - a.updatedAt).slice(0, MAX_LIBRARY_ITEMS);
  } catch {
    return [];
  }
}

function saveStoryLibrary(items: StoryLibraryEntry[]): void {
  const trimmed = items
    .filter((i) => i.liked || i.favorite || i.saved || i.status !== null)
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, MAX_LIBRARY_ITEMS);
  try {
    localStorage.setItem(STORY_LIBRARY_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // ignore storage quota errors
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(STORY_LIBRARY_EVENT));
  }
}

export function getStoryLibraryEntry(key: string): StoryLibraryEntry | null {
  return loadStoryLibrary().find((item) => item.key === key) ?? null;
}

export function updateStoryLibraryItem(
  meta: StoryLibraryMeta,
  patch: Partial<Pick<StoryLibraryEntry, "liked" | "favorite" | "saved" | "status">>,
): StoryLibraryEntry | null {
  const list = loadStoryLibrary();
  const idx = list.findIndex((i) => i.key === meta.key);
  const prev = idx >= 0 ? list[idx] : null;

  const next: StoryLibraryEntry = {
    ...(prev ?? {
      liked: false,
      favorite: false,
      saved: false,
      status: null,
    }),
    ...meta,
    ...(patch.liked !== undefined ? { liked: patch.liked } : {}),
    ...(patch.favorite !== undefined ? { favorite: patch.favorite } : {}),
    ...(patch.saved !== undefined ? { saved: patch.saved } : {}),
    ...(patch.status !== undefined ? { status: patch.status } : {}),
    updatedAt: Date.now(),
  };

  const keep = next.liked || next.favorite || next.saved || next.status !== null;
  const nextList = list.filter((i) => i.key !== meta.key);
  if (keep) {
    nextList.unshift(next);
  }
  saveStoryLibrary(nextList);
  return keep ? next : null;
}

export function removeStoryFromLibrary(key: string): void {
  const list = loadStoryLibrary().filter((i) => i.key !== key);
  saveStoryLibrary(list);
}

export function toggleStoryLibraryFlag(
  meta: StoryLibraryMeta,
  flag: "liked" | "favorite" | "saved",
  forceValue?: boolean,
): boolean {
  const current = getStoryLibraryEntry(meta.key);
  const nextVal = forceValue !== undefined ? forceValue : !(current?.[flag] ?? false);
  updateStoryLibraryItem(meta, { [flag]: nextVal });
  return nextVal;
}

export function setStoryReadingStatus(
  meta: StoryLibraryMeta,
  status: StoryReadingStatus | null,
): StoryReadingStatus | null {
  const current = getStoryLibraryEntry(meta.key);
  const nextStatus = current?.status === status ? null : status;
  updateStoryLibraryItem(meta, { status: nextStatus });
  return nextStatus;
}

export function buildAppShareUrl(to: string): string {
  if (typeof window === "undefined") return to;
  if (/^https?:\/\//i.test(to)) return to;
  const origin = window.location.origin;
  const normalized = to.startsWith("/") ? to : `/${to}`;
  if (normalized.startsWith("/#")) return `${origin}${normalized}`;
  return `${origin}/#${normalized}`;
}

export async function shareStoryLink(meta: {
  title: string;
  arabicTitle?: string;
  authorName?: string;
  to: string;
}): Promise<"shared" | "copied" | "failed"> {
  const url = buildAppShareUrl(meta.to);
  const displayTitle = meta.arabicTitle && meta.arabicTitle !== meta.title
    ? `${meta.arabicTitle} (${meta.title})`
    : meta.title;
  const shareText = meta.authorName
    ? `اقرأ قصة «${displayTitle}» بقلم ${meta.authorName} على تطبيق nearfa:`
    : `اقرأ قصة «${displayTitle}» على تطبيق nearfa:`;

  try {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      await navigator.share({
        title: displayTitle,
        text: shareText,
        url,
      });
      return "shared";
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return "shared";
    }
    // Otherwise fall through cleanly to clipboard copy
  }

  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(`${shareText}\n${url}`);
      return "copied";
    }
  } catch {
    // fallback below
  }

  try {
    const ta = document.createElement("textarea");
    ta.value = `${shareText}\n${url}`;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    ta.style.top = "0";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok ? "copied" : "failed";
  } catch {
    return "failed";
  }
}

export function useStoryLibrary(): StoryLibraryEntry[] {
  const [items, setItems] = useState<StoryLibraryEntry[]>(() => loadStoryLibrary());

  useEffect(() => {
    const refresh = () => setItems(loadStoryLibrary());
    window.addEventListener(STORY_LIBRARY_EVENT, refresh);
    window.addEventListener("storage", refresh);
    window.addEventListener("lugha-sync", refresh);
    return () => {
      window.removeEventListener(STORY_LIBRARY_EVENT, refresh);
      window.removeEventListener("storage", refresh);
      window.removeEventListener("lugha-sync", refresh);
    };
  }, []);

  return items;
}

export function useStoryLibraryItem(key: string) {
  const [entry, setEntry] = useState<StoryLibraryEntry | null>(() =>
    key ? getStoryLibraryEntry(key) : null,
  );

  const sync = useCallback(() => {
    setEntry(key ? getStoryLibraryEntry(key) : null);
  }, [key]);

  useEffect(() => {
    sync();
    window.addEventListener(STORY_LIBRARY_EVENT, sync);
    window.addEventListener("storage", sync);
    window.addEventListener("lugha-sync", sync);
    return () => {
      window.removeEventListener(STORY_LIBRARY_EVENT, sync);
      window.removeEventListener("storage", sync);
      window.removeEventListener("lugha-sync", sync);
    };
  }, [sync]);

  return entry;
}
