import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, "..", "data");
const STORE_FILE = path.join(DATA_DIR, "community-stories.json");
const BANS_FILE = path.join(DATA_DIR, "banned-authors.json");

export interface ServerBannedAuthorRecord {
  authorId: string;
  authorName: string;
  reason: string;
  bannedBy: string;
  bannedByEmail?: string;
  createdAt: number;
  updatedAt: number;
}

export interface ServerCommunityChapter {
  chapterId: string;
  order: number;
  title: string;
  content: string;
  wordCount: number;
  createdAt: number;
  updatedAt: number;
}

export interface ServerCommunityStoryRecord {
  storyId: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  ownerKeyHash: string;
  title: string;
  arabicTitle?: string;
  synopsis?: string;
  lang: string;
  level: number;
  genre?: string;
  coverType: "preset" | "image";
  coverPreset: string;
  coverImage?: string;
  coverShowTitle: boolean;
  coverGlyph?: string;
  chaptersCount: number;
  wordCount: number;
  likesCount: number;
  likedBy: string[];
  isPublished: boolean;
  chapters: ServerCommunityChapter[];
  createdAt: number;
  updatedAt: number;
}

export interface PublicCommunityStorySummary {
  storyId: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  title: string;
  arabicTitle?: string;
  synopsis?: string;
  lang: string;
  level: number;
  genre?: string;
  coverType: "preset" | "image";
  coverPreset: string;
  coverImage?: string;
  coverShowTitle: boolean;
  coverGlyph?: string;
  chaptersCount: number;
  wordCount: number;
  likesCount: number;
  isPublished: boolean;
  createdAt: number;
  updatedAt: number;
  storage: "server";
}

export interface PublicCommunityStoryDetail extends PublicCommunityStorySummary {
  chapters: ServerCommunityChapter[];
  likedByViewer: boolean;
}

const STORY_ID_RE = /^[a-zA-Z0-9_-]{10,80}$/;
const AUTHOR_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;
const LANG_RE = /^[a-z]{2,4}(-[a-z]{2,4})?$/;
const PRESET_RE = /^[a-z0-9-]{1,24}$/;

let cachedRecords: Map<string, ServerCommunityStoryRecord> | null = null;
let cachedBans: Map<string, ServerBannedAuthorRecord> | null = null;

function ensureStoreLoaded(): Map<string, ServerCommunityStoryRecord> {
  if (cachedRecords) return cachedRecords;
  const map = new Map<string, ServerCommunityStoryRecord>();
  try {
    if (fs.existsSync(STORE_FILE)) {
      const raw = JSON.parse(fs.readFileSync(STORE_FILE, "utf8")) as unknown;
      if (Array.isArray(raw)) {
        for (const item of raw) {
          if (item && typeof item === "object" && typeof (item as ServerCommunityStoryRecord).storyId === "string") {
            const rec = item as ServerCommunityStoryRecord;
            map.set(rec.storyId, rec);
          }
        }
      }
    }
  } catch {
    // ignore corrupt/missing initial file
  }
  cachedRecords = map;
  return map;
}

function ensureBansLoaded(): Map<string, ServerBannedAuthorRecord> {
  if (cachedBans) return cachedBans;
  const map = new Map<string, ServerBannedAuthorRecord>();
  try {
    if (fs.existsSync(BANS_FILE)) {
      const raw = JSON.parse(fs.readFileSync(BANS_FILE, "utf8")) as unknown;
      if (Array.isArray(raw)) {
        for (const item of raw) {
          if (item && typeof item === "object" && typeof (item as ServerBannedAuthorRecord).authorId === "string") {
            const rec = item as ServerBannedAuthorRecord;
            map.set(rec.authorId, rec);
          }
        }
      }
    }
  } catch {
    // ignore corrupt/missing initial file
  }
  cachedBans = map;
  return map;
}

function persistStore(): void {
  const map = ensureStoreLoaded();
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${STORE_FILE}.tmp`;
  const payload = JSON.stringify(Array.from(map.values()));
  fs.writeFileSync(tmpFile, payload, "utf8");
  fs.renameSync(tmpFile, STORE_FILE);
}

function persistBans(): void {
  const map = ensureBansLoaded();
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${BANS_FILE}.tmp`;
  const payload = JSON.stringify(Array.from(map.values()));
  fs.writeFileSync(tmpFile, payload, "utf8");
  fs.renameSync(tmpFile, BANS_FILE);
}

export function getServerAuthorBan(authorId: string): ServerBannedAuthorRecord | null {
  const clean = String(authorId ?? "").trim();
  if (!clean) return null;
  return ensureBansLoaded().get(clean) ?? null;
}

export function isServerAuthorBanned(authorId: string): boolean {
  return Boolean(getServerAuthorBan(authorId));
}

export function listServerBannedAuthors(): ServerBannedAuthorRecord[] {
  return Array.from(ensureBansLoaded().values()).sort((a, b) => b.updatedAt - a.updatedAt);
}

export function banServerAuthor(params: {
  authorId: string;
  authorName?: string;
  reason?: string;
  bannedBy: string;
  bannedByEmail?: string;
  removeStories?: boolean;
}): { ok: true; ban: ServerBannedAuthorRecord; removedStoriesCount: number } | { ok: false; status: number; error: string } {
  const authorId = String(params.authorId ?? "").trim();
  if (!AUTHOR_ID_RE.test(authorId) || authorId === "guest") {
    return { ok: false, status: 400, error: "معرّف المستخدم غير صالح." };
  }
  const bans = ensureBansLoaded();
  const prev = bans.get(authorId);
  const now = Date.now();
  const cleanName =
    String(params.authorName ?? prev?.authorName ?? "مستخدم")
      .replace(/@.*/g, "")
      .trim()
      .slice(0, 40) || "مستخدم";
  const cleanReason =
    String(params.reason ?? "مخالفة معايير المحتوى والأدب العام في نشر القصص.")
      .trim()
      .slice(0, 300) || "مخالفة معايير المحتوى.";

  const record: ServerBannedAuthorRecord = {
    authorId,
    authorName: cleanName,
    reason: cleanReason,
    bannedBy: String(params.bannedBy).trim().slice(0, 128),
    ...(params.bannedByEmail ? { bannedByEmail: String(params.bannedByEmail).trim().slice(0, 160) } : {}),
    createdAt: prev?.createdAt ?? now,
    updatedAt: now,
  };
  bans.set(authorId, record);
  persistBans();

  let removedStoriesCount = 0;
  if (params.removeStories !== false) {
    const store = ensureStoreLoaded();
    for (const [storyId, story] of store.entries()) {
      if (story.authorId === authorId) {
        store.delete(storyId);
        removedStoriesCount += 1;
      }
    }
    if (removedStoriesCount > 0) {
      persistStore();
    }
  }

  return { ok: true, ban: record, removedStoriesCount };
}

export function unbanServerAuthor(authorId: string): boolean {
  const clean = String(authorId ?? "").trim();
  if (!clean) return false;
  const bans = ensureBansLoaded();
  const existed = bans.delete(clean);
  if (existed) persistBans();
  return existed;
}

export function adminDeleteServerStory(storyId: string): boolean {
  if (!STORY_ID_RE.test(storyId)) return false;
  const store = ensureStoreLoaded();
  const existed = store.delete(storyId);
  if (existed) persistStore();
  return existed;
}

function hashOwnerKey(ownerKey: string): string {
  return crypto.createHash("sha256").update(ownerKey).digest("hex");
}

function verifyOwnerKey(ownerKey: string, expectedHash: string): boolean {
  if (!ownerKey || !expectedHash) return false;
  const actualBuf = Buffer.from(hashOwnerKey(ownerKey), "utf8");
  const expectedBuf = Buffer.from(expectedHash, "utf8");
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

export function verifyLegacyAuthorClaim(authorId: string, legacyOwnerKey?: string): boolean {
  const cleanUid = String(authorId ?? "").trim();
  if (!cleanUid) return false;
  const store = ensureStoreLoaded();
  const ownedWithHashes: ServerCommunityStoryRecord[] = [];
  for (const rec of store.values()) {
    if (rec.authorId === cleanUid && rec.ownerKeyHash) {
      ownedWithHashes.push(rec);
    }
  }
  if (ownedWithHashes.length === 0) return true;
  const key = String(legacyOwnerKey ?? "").trim();
  if (!key) return false;
  return ownedWithHashes.some((rec) => verifyOwnerKey(key, rec.ownerKeyHash));
}

function sanitizeOptionalText(val: unknown, maxLen: number): string | undefined {
  if (typeof val !== "string") return undefined;
  const clean = val.trim().slice(0, maxLen);
  return clean || undefined;
}

function countWords(text: string): number {
  const clean = text.trim();
  if (!clean) return 0;
  return clean.split(/\s+/).filter(Boolean).length;
}

function toSummary(rec: ServerCommunityStoryRecord): PublicCommunityStorySummary {
  return {
    storyId: rec.storyId,
    authorId: rec.authorId,
    authorName: rec.authorName,
    ...(rec.authorAvatar ? { authorAvatar: rec.authorAvatar } : {}),
    title: rec.title,
    ...(rec.arabicTitle ? { arabicTitle: rec.arabicTitle } : {}),
    ...(rec.synopsis ? { synopsis: rec.synopsis } : {}),
    lang: rec.lang,
    level: rec.level,
    ...(rec.genre ? { genre: rec.genre } : {}),
    coverType: rec.coverType,
    coverPreset: rec.coverPreset,
    ...(rec.coverImage ? { coverImage: rec.coverImage } : {}),
    coverShowTitle: rec.coverShowTitle,
    ...(rec.coverGlyph ? { coverGlyph: rec.coverGlyph } : {}),
    chaptersCount: rec.chaptersCount,
    wordCount: rec.wordCount,
    likesCount: rec.likesCount,
    isPublished: rec.isPublished,
    createdAt: rec.createdAt,
    updatedAt: rec.updatedAt,
    storage: "server",
  };
}

export function listServerCommunityStories(options?: {
  authorId?: string;
}): PublicCommunityStorySummary[] {
  const store = ensureStoreLoaded();
  const viewerAuthorId = options?.authorId?.trim() || "";
  const items: PublicCommunityStorySummary[] = [];
  for (const rec of store.values()) {
    if (isServerAuthorBanned(rec.authorId)) continue;
    if (rec.isPublished || (viewerAuthorId && rec.authorId === viewerAuthorId)) {
      items.push(toSummary(rec));
    }
  }
  items.sort((a, b) => b.updatedAt - a.updatedAt);
  return items;
}

export function getServerCommunityStory(
  storyId: string,
  options?: { viewerId?: string; ownerKey?: string },
): PublicCommunityStoryDetail | null {
  if (!STORY_ID_RE.test(storyId)) return null;
  const store = ensureStoreLoaded();
  const rec = store.get(storyId);
  if (!rec) return null;
  if (isServerAuthorBanned(rec.authorId)) return null;

  const viewerId = options?.viewerId?.trim() || "";
  const isOwner =
    Boolean(viewerId && viewerId === rec.authorId) ||
    Boolean(options?.ownerKey && verifyOwnerKey(options.ownerKey, rec.ownerKeyHash));

  if (!rec.isPublished && !isOwner) {
    return null;
  }

  return {
    ...toSummary(rec),
    chapters: [...rec.chapters].sort((a, b) => a.order - b.order),
    likedByViewer: Boolean(viewerId && rec.likedBy.includes(viewerId)),
  };
}

export function saveServerCommunityStory(input: {
  storyId?: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  ownerKey?: string;
  callerVerified?: boolean;
  title: string;
  arabicTitle?: string;
  synopsis?: string;
  lang: string;
  level: number;
  genre?: string;
  coverType: string;
  coverPreset: string;
  coverImage?: string;
  coverShowTitle?: boolean;
  coverGlyph?: string;
  isPublished?: boolean;
  chapters: Array<{ title?: string; content?: string }>;
}): { ok: true; story: PublicCommunityStoryDetail } | { ok: false; status: number; error: string } {
  const authorId = String(input.authorId ?? "").trim();
  if (!AUTHOR_ID_RE.test(authorId) || authorId === "guest") {
    return { ok: false, status: 401, error: "يجب تسجيل الدخول أولاً لنشر القصة." };
  }

  const activeBan = getServerAuthorBan(authorId);
  if (activeBan) {
    return {
      ok: false,
      status: 403,
      error: `تم حظر حسابك من نشر القصص: ${activeBan.reason}`,
    };
  }

  let ownerKey = String(input.ownerKey ?? "").trim();
  if (!input.callerVerified) {
    if (ownerKey.length < 8 || ownerKey.length > 128) {
      return { ok: false, status: 401, error: "رمز ملكية الكاتب غير صالح." };
    }
  } else if (ownerKey.length < 8 || ownerKey.length > 128) {
    ownerKey = crypto.randomBytes(24).toString("hex");
  }

  const authorName = String(input.authorName ?? "")
    .replace(/@.*/g, "")
    .trim()
    .slice(0, 40);
  if (!authorName) {
    return { ok: false, status: 400, error: "اسم الكاتب مطلوب." };
  }

  const title = String(input.title ?? "").trim().slice(0, 120);
  if (title.length < 2) {
    return { ok: false, status: 400, error: "عنوان القصة يجب أن يكون من حرفين على الأقل." };
  }

  const lang = String(input.lang ?? "en").trim().toLowerCase();
  if (!LANG_RE.test(lang)) {
    return { ok: false, status: 400, error: "رمز اللغة غير صالح." };
  }

  const level = Math.min(5, Math.max(0, Math.round(Number(input.level ?? 0) || 0)));
  const coverType: "preset" | "image" = input.coverType === "image" ? "image" : "preset";
  const coverPresetRaw = String(input.coverPreset ?? "emerald").trim().toLowerCase();
  const coverPreset = PRESET_RE.test(coverPresetRaw) ? coverPresetRaw : "emerald";

  let coverImage = typeof input.coverImage === "string" ? input.coverImage.trim() : "";
  if (coverImage && (!coverImage.startsWith("data:image/") || coverImage.length > 220_000)) {
    return { ok: false, status: 400, error: "صورة الغلاف كبيرة جداً أو غير صالحة." };
  }
  if (coverType === "preset") {
    coverImage = "";
  } else if (!coverImage) {
    return { ok: false, status: 400, error: "اختر صورة غلاف من جهازك أو اختر غلافاً تطبيقياً." };
  }

  const authorAvatarRaw = sanitizeOptionalText(input.authorAvatar, 16_000);
  const authorAvatar =
    authorAvatarRaw && (authorAvatarRaw.startsWith("data:image/") || authorAvatarRaw.startsWith("https://"))
      ? authorAvatarRaw
      : undefined;

  if (!Array.isArray(input.chapters) || input.chapters.length === 0 || input.chapters.length > 40) {
    return { ok: false, status: 400, error: "يجب أن تحتوي القصة على فصل واحد إلى ٤٠ فصلاً." };
  }

  const now = Date.now();
  const cleanChapters: ServerCommunityChapter[] = [];
  for (let i = 0; i < input.chapters.length; i += 1) {
    const ch = input.chapters[i];
    const chTitle = String(ch?.title ?? `الفصل ${i + 1}`).trim().slice(0, 120) || `الفصل ${i + 1}`;
    const chContent = String(ch?.content ?? "").trim().slice(0, 45_000);
    if (!chContent) {
      return { ok: false, status: 400, error: `محتوى "${chTitle}" فارغ.` };
    }
    cleanChapters.push({
      chapterId: `ch_${i + 1}`,
      order: i,
      title: chTitle,
      content: chContent,
      wordCount: Math.max(1, countWords(chContent)),
      createdAt: now,
      updatedAt: now,
    });
  }

  const totalWords = cleanChapters.reduce((acc, c) => acc + c.wordCount, 0);
  if (totalWords < 1 || totalWords > 500_000) {
    return { ok: false, status: 400, error: "عدد كلمات القصة غير صالح." };
  }

  const store = ensureStoreLoaded();
  const requestedId = String(input.storyId ?? "").trim();
  const existing = requestedId && STORY_ID_RE.test(requestedId) ? store.get(requestedId) : undefined;

  if (existing) {
    if (
      existing.authorId !== authorId ||
      (!input.callerVerified && !verifyOwnerKey(ownerKey, existing.ownerKeyHash))
    ) {
      return { ok: false, status: 403, error: "لا تملك صلاحية تعديل هذه القصة." };
    }
    const updated: ServerCommunityStoryRecord = {
      ...existing,
      authorName,
      authorAvatar,
      title,
      arabicTitle: sanitizeOptionalText(input.arabicTitle, 120),
      synopsis: sanitizeOptionalText(input.synopsis, 400),
      lang,
      level,
      genre: sanitizeOptionalText(input.genre, 40),
      coverType,
      coverPreset,
      coverImage: coverImage || undefined,
      coverShowTitle: input.coverShowTitle !== false,
      coverGlyph: sanitizeOptionalText(input.coverGlyph, 8),
      chaptersCount: cleanChapters.length,
      wordCount: totalWords,
      isPublished: input.isPublished !== false,
      chapters: cleanChapters.map((c, idx) => ({
        ...c,
        createdAt: existing.chapters[idx]?.createdAt ?? now,
      })),
      updatedAt: now,
    };
    store.set(existing.storyId, updated);
    persistStore();
    return {
      ok: true,
      story: {
        ...toSummary(updated),
        chapters: updated.chapters,
        likedByViewer: updated.likedBy.includes(authorId),
      },
    };
  }

  const newId =
    requestedId && STORY_ID_RE.test(requestedId)
      ? requestedId
      : `st_${now.toString(36)}_${crypto.randomBytes(6).toString("hex")}`;

  const created: ServerCommunityStoryRecord = {
    storyId: newId,
    authorId,
    authorName,
    authorAvatar,
    ownerKeyHash: hashOwnerKey(ownerKey),
    title,
    arabicTitle: sanitizeOptionalText(input.arabicTitle, 120),
    synopsis: sanitizeOptionalText(input.synopsis, 400),
    lang,
    level,
    genre: sanitizeOptionalText(input.genre, 40),
    coverType,
    coverPreset,
    coverImage: coverImage || undefined,
    coverShowTitle: input.coverShowTitle !== false,
    coverGlyph: sanitizeOptionalText(input.coverGlyph, 8),
    chaptersCount: cleanChapters.length,
    wordCount: totalWords,
    likesCount: 0,
    likedBy: [],
    isPublished: input.isPublished !== false,
    chapters: cleanChapters,
    createdAt: now,
    updatedAt: now,
  };

  store.set(newId, created);
  persistStore();
  return {
    ok: true,
    story: {
      ...toSummary(created),
      chapters: created.chapters,
      likedByViewer: false,
    },
  };
}

export function deleteServerCommunityStory(params: {
  storyId: string;
  authorId: string;
  ownerKey?: string;
  callerVerified?: boolean;
}): { ok: true } | { ok: false; status: number; error: string } {
  if (!STORY_ID_RE.test(params.storyId)) {
    return { ok: false, status: 404, error: "القصة غير موجودة." };
  }
  const store = ensureStoreLoaded();
  const existing = store.get(params.storyId);
  if (!existing) {
    return { ok: false, status: 404, error: "القصة غير موجودة." };
  }
  if (
    existing.authorId !== params.authorId ||
    (!params.callerVerified && !verifyOwnerKey(params.ownerKey ?? "", existing.ownerKeyHash))
  ) {
    return { ok: false, status: 403, error: "لا تملك صلاحية حذف هذه القصة." };
  }
  store.delete(params.storyId);
  persistStore();
  return { ok: true };
}

export function toggleServerCommunityStoryLike(params: {
  storyId: string;
  viewerId: string;
}): { ok: true; likesCount: number; liked: boolean } | { ok: false; status: number; error: string } {
  if (!STORY_ID_RE.test(params.storyId)) {
    return { ok: false, status: 404, error: "القصة غير موجودة." };
  }
  const viewerId = params.viewerId.trim();
  if (!AUTHOR_ID_RE.test(viewerId) || viewerId === "guest") {
    return { ok: false, status: 401, error: "سجّل الدخول للإعجاب بالقصص." };
  }
  const store = ensureStoreLoaded();
  const existing = store.get(params.storyId);
  if (!existing || !existing.isPublished) {
    return { ok: false, status: 404, error: "القصة غير موجودة." };
  }

  const idx = existing.likedBy.indexOf(viewerId);
  let liked: boolean;
  if (idx >= 0) {
    existing.likedBy.splice(idx, 1);
    liked = false;
  } else {
    existing.likedBy.push(viewerId);
    liked = true;
  }
  existing.likesCount = existing.likedBy.length;
  store.set(params.storyId, existing);
  persistStore();

  return { ok: true, likesCount: existing.likesCount, liked };
}
