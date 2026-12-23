import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export type BroadcastTargetMode = "all" | "users";

export interface BroadcastPollOption {
  id: string;
  label: string;
}

export interface BroadcastTranslationEntry {
  title: string;
  body: string;
  pollQuestion?: string;
  pollOptions: Record<string, string>;
}

export interface BroadcastRecord {
  id: string;
  title: string;
  body: string;
  targetMode: BroadcastTargetMode;
  targetUserIds: string[];
  targetEmails: string[];
  pollQuestion?: string;
  pollOptions: BroadcastPollOption[];
  votes: Record<string, string>;
  dismissedBy: string[];
  active: boolean;
  createdAt: number;
  createdByEmail: string;
  translations: Record<string, BroadcastTranslationEntry>;
}

export interface PublicBroadcastView {
  id: string;
  title: string;
  body: string;
  pollQuestion?: string;
  pollOptions: Array<{ id: string; label: string; votes: number }>;
  totalVotes: number;
  myVote: string | null;
  createdAt: number;
}

export interface AdminBroadcastView extends BroadcastRecord {
  voteCounts: Record<string, number>;
  totalVotes: number;
  dismissCount: number;
}

interface BroadcastStoreData {
  broadcasts: BroadcastRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "broadcasts.json");
const MAX_BROADCASTS = 60;
const MAX_TITLE_LEN = 120;
const MAX_BODY_LEN = 1000;
const MAX_POLL_QUESTION_LEN = 200;
const MAX_POLL_OPTION_LEN = 120;
const MAX_POLL_OPTIONS = 6;
const MAX_TARGETS = 200;

function readStore(): BroadcastStoreData {
  try {
    if (!fs.existsSync(STORE_PATH)) return { broadcasts: [] };
    const raw = fs.readFileSync(STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<BroadcastStoreData>;
    return {
      broadcasts: Array.isArray(parsed.broadcasts) ? parsed.broadcasts : [],
    };
  } catch {
    return { broadcasts: [] };
  }
}

function writeStore(data: BroadcastStoreData): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpPath = `${STORE_PATH}.${crypto.randomBytes(6).toString("hex")}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), "utf8");
  fs.renameSync(tmpPath, STORE_PATH);
}

function computeVoteStats(rec: BroadcastRecord): {
  voteCounts: Record<string, number>;
  totalVotes: number;
} {
  const voteCounts: Record<string, number> = {};
  for (const opt of rec.pollOptions) voteCounts[opt.id] = 0;
  let totalVotes = 0;
  for (const optionId of Object.values(rec.votes || {})) {
    if (optionId in voteCounts) {
      voteCounts[optionId] += 1;
      totalVotes += 1;
    }
  }
  return { voteCounts, totalVotes };
}

function toAdminView(rec: BroadcastRecord): AdminBroadcastView {
  const { voteCounts, totalVotes } = computeVoteStats(rec);
  return {
    ...rec,
    voteCounts,
    totalVotes,
    dismissCount: Array.isArray(rec.dismissedBy) ? rec.dismissedBy.length : 0,
  };
}

export function listBroadcastsAdmin(): AdminBroadcastView[] {
  const store = readStore();
  return store.broadcasts
    .slice()
    .sort((a, b) => b.createdAt - a.createdAt)
    .map(toAdminView);
}

export function createBroadcastAdmin(input: {
  title: unknown;
  body: unknown;
  targetMode: unknown;
  targetUserIds?: unknown;
  targetEmails?: unknown;
  pollQuestion?: unknown;
  pollOptions?: unknown;
  createdByEmail: string;
}): { ok: true; broadcast: AdminBroadcastView } | { ok: false; status: number; error: string } {
  const title = typeof input.title === "string" ? input.title.trim().slice(0, MAX_TITLE_LEN) : "";
  const body = typeof input.body === "string" ? input.body.trim().slice(0, MAX_BODY_LEN) : "";
  if (!title && !body) {
    return { ok: false, status: 400, error: "اكتب عنواناً أو نصاً للإشعار." };
  }

  const targetMode: BroadcastTargetMode = input.targetMode === "users" ? "users" : "all";
  const targetUserIds = Array.isArray(input.targetUserIds)
    ? Array.from(
        new Set(
          input.targetUserIds
            .filter((x): x is string => typeof x === "string")
            .map((s) => s.trim())
            .filter((s) => s.length >= 2 && s.length <= 128),
        ),
      ).slice(0, MAX_TARGETS)
    : [];
  const targetEmails = Array.isArray(input.targetEmails)
    ? Array.from(
        new Set(
          input.targetEmails
            .filter((x): x is string => typeof x === "string")
            .map((s) => s.trim().toLowerCase())
            .filter((s) => s.includes("@") && s.length <= 160),
        ),
      ).slice(0, MAX_TARGETS)
    : [];

  if (targetMode === "users" && targetUserIds.length === 0 && targetEmails.length === 0) {
    return { ok: false, status: 400, error: "اختر مستخدماً واحداً على الأقل أو غيّر الإرسال للجميع." };
  }

  const rawOptions = Array.isArray(input.pollOptions)
    ? input.pollOptions
        .filter((x): x is string => typeof x === "string")
        .map((s) => s.trim().slice(0, MAX_POLL_OPTION_LEN))
        .filter(Boolean)
        .slice(0, MAX_POLL_OPTIONS)
    : [];

  const pollOptions: BroadcastPollOption[] =
    rawOptions.length >= 2
      ? rawOptions.map((label, idx) => ({ id: `opt_${idx + 1}`, label }))
      : [];

  const pollQuestion =
    pollOptions.length >= 2 && typeof input.pollQuestion === "string"
      ? input.pollQuestion.trim().slice(0, MAX_POLL_QUESTION_LEN)
      : undefined;

  const rec: BroadcastRecord = {
    id: `bc_${Date.now().toString(36)}_${crypto.randomBytes(4).toString("hex")}`,
    title: title || "إشعار من إدارة التطبيق",
    body,
    targetMode,
    targetUserIds,
    targetEmails,
    ...(pollQuestion ? { pollQuestion } : {}),
    pollOptions,
    votes: {},
    dismissedBy: [],
    active: true,
    createdAt: Date.now(),
    createdByEmail: input.createdByEmail,
    translations: {},
  };

  const store = readStore();
  store.broadcasts.unshift(rec);
  if (store.broadcasts.length > MAX_BROADCASTS) {
    store.broadcasts = store.broadcasts.slice(0, MAX_BROADCASTS);
  }
  writeStore(store);

  return { ok: true, broadcast: toAdminView(rec) };
}

export function setBroadcastActiveAdmin(
  id: string,
  active: boolean,
): { ok: true; broadcast: AdminBroadcastView } | { ok: false; status: number; error: string } {
  const store = readStore();
  const idx = store.broadcasts.findIndex((b) => b.id === id);
  if (idx === -1) return { ok: false, status: 404, error: "الإشعار غير موجود." };
  store.broadcasts[idx] = { ...store.broadcasts[idx], active: Boolean(active) };
  writeStore(store);
  return { ok: true, broadcast: toAdminView(store.broadcasts[idx]) };
}

export function deleteBroadcastAdmin(id: string): boolean {
  const store = readStore();
  const next = store.broadcasts.filter((b) => b.id !== id);
  if (next.length === store.broadcasts.length) return false;
  store.broadcasts = next;
  writeStore(store);
  return true;
}

export function doesBroadcastMatchCaller(
  rec: BroadcastRecord,
  caller: { uid?: string; email?: string } | null,
): boolean {
  if (!rec.active) return false;
  if (rec.targetMode === "all") return true;
  if (!caller) return false;
  const uid = (caller.uid || "").trim();
  const email = (caller.email || "").trim().toLowerCase();
  if (uid && rec.targetUserIds.includes(uid)) return true;
  if (email && rec.targetEmails.includes(email)) return true;
  return false;
}

export function getActiveBroadcastRecordsForCaller(
  caller: { uid?: string; email?: string } | null,
): BroadcastRecord[] {
  const store = readStore();
  const uid = caller?.uid?.trim() || "";
  return store.broadcasts
    .filter((rec) => {
      if (!doesBroadcastMatchCaller(rec, caller)) return false;
      if (uid && Array.isArray(rec.dismissedBy) && rec.dismissedBy.includes(uid)) return false;
      return true;
    })
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 3);
}

export function saveBroadcastTranslation(
  broadcastId: string,
  lang: string,
  entry: BroadcastTranslationEntry,
): void {
  const cleanLang = lang.trim().toLowerCase();
  if (!cleanLang || cleanLang === "ar") return;
  const store = readStore();
  const idx = store.broadcasts.findIndex((b) => b.id === broadcastId);
  if (idx === -1) return;
  store.broadcasts[idx] = {
    ...store.broadcasts[idx],
    translations: {
      ...(store.broadcasts[idx].translations || {}),
      [cleanLang]: entry,
    },
  };
  writeStore(store);
}

export function toPublicBroadcastView(
  rec: BroadcastRecord,
  callerUid: string | null,
  lang: string,
): PublicBroadcastView {
  const cleanLang = (lang || "ar").trim().toLowerCase();
  const baseLang = cleanLang.split("-")[0];
  const tr =
    baseLang !== "ar"
      ? rec.translations?.[cleanLang] ?? rec.translations?.[baseLang]
      : undefined;
  const { voteCounts, totalVotes } = computeVoteStats(rec);
  const myVote = callerUid && rec.votes?.[callerUid] ? rec.votes[callerUid] : null;
  return {
    id: rec.id,
    title: tr?.title || rec.title,
    body: tr?.body ?? rec.body,
    pollQuestion: tr?.pollQuestion || rec.pollQuestion,
    pollOptions: rec.pollOptions.map((opt) => ({
      id: opt.id,
      label: tr?.pollOptions?.[opt.id] || opt.label,
      votes: voteCounts[opt.id] ?? 0,
    })),
    totalVotes,
    myVote,
    createdAt: rec.createdAt,
  };
}

export function dismissBroadcastForUser(
  broadcastId: string,
  uid: string,
): { ok: true } | { ok: false; status: number; error: string } {
  const store = readStore();
  const idx = store.broadcasts.findIndex((b) => b.id === broadcastId);
  if (idx === -1) return { ok: false, status: 404, error: "الإشعار غير موجود." };
  const list = Array.isArray(store.broadcasts[idx].dismissedBy)
    ? store.broadcasts[idx].dismissedBy
    : [];
  if (!list.includes(uid)) {
    list.push(uid);
    store.broadcasts[idx] = { ...store.broadcasts[idx], dismissedBy: list };
    writeStore(store);
  }
  return { ok: true };
}

export function voteBroadcastForUser(input: {
  broadcastId: string;
  uid: string;
  email?: string;
  optionId: string;
}): { ok: true; broadcast: BroadcastRecord } | { ok: false; status: number; error: string } {
  const store = readStore();
  const idx = store.broadcasts.findIndex((b) => b.id === input.broadcastId);
  if (idx === -1) return { ok: false, status: 404, error: "الإشعار غير موجود." };
  const rec = store.broadcasts[idx];
  if (!doesBroadcastMatchCaller(rec, { uid: input.uid, email: input.email })) {
    return { ok: false, status: 403, error: "هذا التصويت غير متاح لحسابك." };
  }
  if (!rec.pollOptions.some((o) => o.id === input.optionId)) {
    return { ok: false, status: 400, error: "خيار التصويت غير صالح." };
  }
  const nextVotes = { ...(rec.votes || {}), [input.uid]: input.optionId };
  store.broadcasts[idx] = { ...rec, votes: nextVotes };
  writeStore(store);
  return { ok: true, broadcast: store.broadcasts[idx] };
}
