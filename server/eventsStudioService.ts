import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { verifyHmacDigest, signHmacDigest } from "./security.ts";
import { recordSecurityEvent } from "./securityAudit.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "../data");
const EVENTS_STORE_FILE = path.join(DATA_DIR, "events-studio.json");

export type AppEventType =
  | "daily"
  | "weekly"
  | "monthly"
  | "personal"
  | "public"
  | "coop"
  | "goal";

export type AppEventMetric =
  | "xp"
  | "tasks"
  | "words"
  | "reviews"
  | "stories"
  | "streak"
  | "checkin";

export type CompanionTarget = "ni" | "na" | "both" | "app";
export type CompanionSlot = "hat" | "hair" | "outfit" | "accessory" | "aura";
export type CompanionAttachPoint = "head" | "torso" | "aura";
export type CosmeticUnlockSource = "free" | "badge" | "event" | "developer";

export type VectorLayerShape =
  | {
      type: "circle";
      cx: number;
      cy: number;
      r: number;
      fill: string;
      stroke?: string;
      strokeWidth?: number;
      opacity?: number;
    }
  | {
      type: "ellipse";
      cx: number;
      cy: number;
      rx: number;
      ry: number;
      fill: string;
      stroke?: string;
      strokeWidth?: number;
      opacity?: number;
    }
  | {
      type: "rect";
      x: number;
      y: number;
      width: number;
      height: number;
      rx?: number;
      fill: string;
      stroke?: string;
      strokeWidth?: number;
      opacity?: number;
    }
  | {
      type: "path";
      d: string;
      fill: string;
      stroke?: string;
      strokeWidth?: number;
      strokeLinecap?: "round" | "butt" | "square";
      opacity?: number;
    }
  | {
      type: "polygon";
      points: string;
      fill: string;
      stroke?: string;
      strokeWidth?: number;
      opacity?: number;
    };

export interface CompanionPaletteOverride {
  hairTop?: string;
  hairMid?: string;
  hairDeep?: string;
  hairSheen?: string;
  hatCrown?: string;
  hatBrim?: string;
  hatBand?: string;
  outfitAccent?: string;
  dressTrim?: string;
  eyeMain?: string;
  visorRim?: string;
}

export interface CustomCompanionItem {
  id: string;
  target: CompanionTarget;
  slot: CompanionSlot;
  attachPoint: CompanionAttachPoint;
  titleAr: string;
  descriptionAr: string;
  unlockSource: CosmeticUnlockSource;
  unlockBadgeId?: string;
  paletteOverride?: CompanionPaletteOverride;
  vectorLayers: VectorLayerShape[];
  createdBy: "system" | "developer" | "ai";
  createdAt: number;
}

export interface AppEventReward {
  xp?: number;
  normalKeys?: number;
  goldenKeys?: number;
  cosmeticId?: string;
  badgeTitleAr?: string;
  customNoteAr?: string;
}

export type AppEventStatus = "draft" | "published" | "paused";

export interface AppEventDraftSnapshot {
  titleAr: string;
  descriptionAr: string;
  eventType: AppEventType;
  metric: AppEventMetric;
  targetCount: number;
  startsAt: number;
  endsAt: number;
  coopGoal?: number;
  targetUserId?: string;
  reward: AppEventReward;
  devNotesAr?: string;
  savedAt: number;
}

export interface AppEvent {
  id: string;
  titleAr: string;
  descriptionAr: string;
  eventType: AppEventType;
  metric: AppEventMetric;
  targetCount: number;
  startsAt: number;
  endsAt: number;
  active: boolean;
  status?: AppEventStatus;
  devNotesAr?: string;
  pendingDraft?: AppEventDraftSnapshot;
  coopGoal?: number;
  coopProgress: number;
  participantsCount: number;
  targetUserId?: string;
  reward: AppEventReward;
  createdBy: string;
  createdAt: number;
  updatedAt: number;
}

function resolveEventStatus(ev: AppEvent): AppEventStatus {
  if (ev.status === "draft" || ev.status === "published" || ev.status === "paused") {
    return ev.status;
  }
  return ev.active ? "published" : "paused";
}

export interface UserEventClaimState {
  claimedAt?: number;
  checkins?: number;
  lastCheckinAt?: number;
}

interface EventsStudioStore {
  version: 1;
  events: AppEvent[];
  cosmetics: CustomCompanionItem[];
  userProgressByEvent: Record<string, Record<string, UserEventClaimState>>;
  hmac?: string;
}

const VALID_EVENT_TYPES = new Set<AppEventType>([
  "daily",
  "weekly",
  "monthly",
  "personal",
  "public",
  "coop",
  "goal",
]);

const VALID_EVENT_METRICS = new Set<AppEventMetric>([
  "xp",
  "tasks",
  "words",
  "reviews",
  "stories",
  "streak",
  "checkin",
]);

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;
const SVG_PATH_D_RE = /^[MmLlHhVvCcSsQqTtAaZz0-9.,\s+-]{2,520}$/;
const SVG_POINTS_RE = /^[0-9.,\s+-]{3,240}$/;

function cleanHexOrNone(raw: unknown, allowNone = false): string | undefined {
  if (typeof raw !== "string") return undefined;
  const val = raw.trim();
  if (allowNone && val === "none") return "none";
  return HEX_COLOR_RE.test(val) ? val : undefined;
}

function clampCoord(val: unknown, min = -24, max = 175, fallback = 62): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.round(Math.min(max, Math.max(min, n)) * 100) / 100;
}

function clampSize(val: unknown, min = 0.5, max = 140, fallback = 10): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.round(Math.min(max, Math.max(min, n)) * 100) / 100;
}

function clampOpacity(val: unknown): number | undefined {
  if (val === undefined || val === null) return undefined;
  const n = Number(val);
  if (!Number.isFinite(n)) return undefined;
  return Math.round(Math.min(1, Math.max(0.05, n)) * 100) / 100;
}

export function sanitizeVectorLayer(raw: unknown): VectorLayerShape | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const type = String(r.type ?? "").trim();
  const fill = cleanHexOrNone(r.fill, true);
  if (!fill) return null;
  const stroke = cleanHexOrNone(r.stroke, true);
  const strokeWidth =
    r.strokeWidth !== undefined ? clampSize(r.strokeWidth, 0.2, 8, 1.2) : undefined;
  const opacity = clampOpacity(r.opacity);

  if (type === "circle") {
    return {
      type: "circle",
      cx: clampCoord(r.cx, -15, 145, 62),
      cy: clampCoord(r.cy, -20, 165, 50),
      r: clampSize(r.r, 0.8, 55, 6),
      fill,
      ...(stroke ? { stroke } : {}),
      ...(strokeWidth !== undefined ? { strokeWidth } : {}),
      ...(opacity !== undefined ? { opacity } : {}),
    };
  }
  if (type === "ellipse") {
    return {
      type: "ellipse",
      cx: clampCoord(r.cx, -15, 145, 62),
      cy: clampCoord(r.cy, -20, 165, 50),
      rx: clampSize(r.rx, 0.8, 65, 12),
      ry: clampSize(r.ry, 0.8, 65, 8),
      fill,
      ...(stroke ? { stroke } : {}),
      ...(strokeWidth !== undefined ? { strokeWidth } : {}),
      ...(opacity !== undefined ? { opacity } : {}),
    };
  }
  if (type === "rect") {
    return {
      type: "rect",
      x: clampCoord(r.x, -15, 140, 40),
      y: clampCoord(r.y, -20, 160, 20),
      width: clampSize(r.width, 1, 110, 24),
      height: clampSize(r.height, 1, 110, 12),
      ...(r.rx !== undefined ? { rx: clampSize(r.rx, 0, 40, 4) } : {}),
      fill,
      ...(stroke ? { stroke } : {}),
      ...(strokeWidth !== undefined ? { strokeWidth } : {}),
      ...(opacity !== undefined ? { opacity } : {}),
    };
  }
  if (type === "path") {
    const d = typeof r.d === "string" ? r.d.trim() : "";
    if (!d || !SVG_PATH_D_RE.test(d)) return null;
    const strokeLinecap =
      r.strokeLinecap === "round" || r.strokeLinecap === "butt" || r.strokeLinecap === "square"
        ? r.strokeLinecap
        : undefined;
    return {
      type: "path",
      d,
      fill,
      ...(stroke ? { stroke } : {}),
      ...(strokeWidth !== undefined ? { strokeWidth } : {}),
      ...(strokeLinecap ? { strokeLinecap } : {}),
      ...(opacity !== undefined ? { opacity } : {}),
    };
  }
  if (type === "polygon") {
    const points = typeof r.points === "string" ? r.points.trim() : "";
    if (!points || !SVG_POINTS_RE.test(points)) return null;
    return {
      type: "polygon",
      points,
      fill,
      ...(stroke ? { stroke } : {}),
      ...(strokeWidth !== undefined ? { strokeWidth } : {}),
      ...(opacity !== undefined ? { opacity } : {}),
    };
  }
  return null;
}

export function sanitizePaletteOverride(raw: unknown): CompanionPaletteOverride | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const r = raw as Record<string, unknown>;
  const keys: Array<keyof CompanionPaletteOverride> = [
    "hairTop",
    "hairMid",
    "hairDeep",
    "hairSheen",
    "hatCrown",
    "hatBrim",
    "hatBand",
    "outfitAccent",
    "dressTrim",
    "eyeMain",
    "visorRim",
  ];
  const out: CompanionPaletteOverride = {};
  let hasAny = false;
  for (const key of keys) {
    const clean = cleanHexOrNone(r[key], false);
    if (clean) {
      out[key] = clean;
      hasAny = true;
    }
  }
  return hasAny ? out : undefined;
}

export function sanitizeCustomCompanionItem(
  raw: unknown,
  createdByFallback: "system" | "developer" | "ai" = "developer",
): CustomCompanionItem | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;

  const rawId = typeof r.id === "string" ? r.id.trim().toLowerCase() : "";
  const id = /^[a-z0-9_-]{3,64}$/.test(rawId)
    ? rawId
    : `cust-${crypto.randomBytes(4).toString("hex")}`;

  const target: CompanionTarget =
    r.target === "ni" || r.target === "na" || r.target === "both" || r.target === "app"
      ? r.target
      : "both";
  const slot: CompanionSlot =
    r.slot === "hat" ||
    r.slot === "hair" ||
    r.slot === "outfit" ||
    r.slot === "accessory" ||
    r.slot === "aura"
      ? r.slot
      : "accessory";
  const attachPoint: CompanionAttachPoint =
    r.attachPoint === "head" || r.attachPoint === "torso" || r.attachPoint === "aura"
      ? r.attachPoint
      : slot === "hat" || slot === "hair"
        ? "head"
        : slot === "aura"
          ? "aura"
          : "torso";

  const titleAr = String(r.titleAr ?? "").trim().slice(0, 64);
  if (!titleAr) return null;
  const descriptionAr = String(r.descriptionAr ?? "").trim().slice(0, 200);

  const unlockSource: CosmeticUnlockSource =
    r.unlockSource === "free" ||
    r.unlockSource === "badge" ||
    r.unlockSource === "event" ||
    r.unlockSource === "developer"
      ? r.unlockSource
      : "free";

  const rawLayers = Array.isArray(r.vectorLayers) ? r.vectorLayers : [];
  const vectorLayers = rawLayers
    .map(sanitizeVectorLayer)
    .filter((x): x is VectorLayerShape => x !== null)
    .slice(0, 14);

  const paletteOverride = sanitizePaletteOverride(r.paletteOverride);
  if (vectorLayers.length === 0 && !paletteOverride) {
    return null;
  }

  return {
    id,
    target,
    slot,
    attachPoint,
    titleAr,
    descriptionAr: descriptionAr || "إضافة مخصّصة لشخصيات نا وني داخل التطبيق.",
    unlockSource,
    ...(typeof r.unlockBadgeId === "string" && r.unlockBadgeId.trim()
      ? { unlockBadgeId: r.unlockBadgeId.trim().slice(0, 48) }
      : {}),
    ...(paletteOverride ? { paletteOverride } : {}),
    vectorLayers,
    createdBy:
      r.createdBy === "system" || r.createdBy === "developer" || r.createdBy === "ai"
        ? r.createdBy
        : createdByFallback,
    createdAt: Number(r.createdAt) || Date.now(),
  };
}

function sanitizeReward(raw: unknown): AppEventReward {
  if (!raw || typeof raw !== "object") return { xp: 100 };
  const r = raw as Record<string, unknown>;
  const out: AppEventReward = {};

  const xp = Math.floor(Number(r.xp) || 0);
  if (xp > 0) out.xp = Math.min(25_000, xp);

  const normalKeys = Math.floor(Number(r.normalKeys) || 0);
  if (normalKeys > 0) out.normalKeys = Math.min(15, normalKeys);

  const goldenKeys = Math.floor(Number(r.goldenKeys) || 0);
  if (goldenKeys > 0) out.goldenKeys = Math.min(20, goldenKeys);

  if (typeof r.cosmeticId === "string" && /^[a-z0-9_-]{3,64}$/.test(r.cosmeticId.trim())) {
    out.cosmeticId = r.cosmeticId.trim();
  }
  if (typeof r.badgeTitleAr === "string" && r.badgeTitleAr.trim()) {
    out.badgeTitleAr = r.badgeTitleAr.trim().slice(0, 64);
  }
  if (typeof r.customNoteAr === "string" && r.customNoteAr.trim()) {
    out.customNoteAr = r.customNoteAr.trim().slice(0, 120);
  }

  if (
    !out.xp &&
    !out.normalKeys &&
    !out.goldenKeys &&
    !out.cosmeticId &&
    !out.badgeTitleAr &&
    !out.customNoteAr
  ) {
    out.xp = 150;
  }
  return out;
}

function buildSeedStore(now = Date.now()): EventsStudioStore {
  const dayMs = 24 * 60 * 60 * 1000;
  const seedCosmetics: CustomCompanionItem[] = [
    {
      id: "ni-halo-gold",
      target: "ni",
      slot: "accessory",
      attachPoint: "head",
      titleAr: "هالة الإنجاز الذهبية لـ ني",
      descriptionAr: "تاج هالة نجمية متلألئة فوق قبعة ني.",
      unlockSource: "event",
      vectorLayers: [
        {
          type: "ellipse",
          cx: 62,
          cy: 6,
          rx: 18,
          ry: 4.5,
          fill: "none",
          stroke: "#FDE047",
          strokeWidth: 2.3,
          opacity: 0.92,
        },
        {
          type: "circle",
          cx: 46,
          cy: 6,
          r: 2,
          fill: "#FEF08A",
        },
        {
          type: "circle",
          cx: 78,
          cy: 6,
          r: 2,
          fill: "#FEF08A",
        },
      ],
      createdBy: "system",
      createdAt: now,
    },
    {
      id: "na-sakura-crown",
      target: "na",
      slot: "accessory",
      attachPoint: "head",
      titleAr: "طوق أزهار الكرز لـ نا",
      descriptionAr: "أزهار ناعمة تزيّن شعر نا وتضيء مع حركاتها.",
      unlockSource: "event",
      vectorLayers: [
        { type: "circle", cx: 42, cy: 27, r: 4.2, fill: "#FB7185", stroke: "#FFF1F2", strokeWidth: 0.9 },
        { type: "circle", cx: 42, cy: 27, r: 1.6, fill: "#FDE047" },
        { type: "circle", cx: 52, cy: 23, r: 3.8, fill: "#F472B6", stroke: "#FFF1F2", strokeWidth: 0.8 },
        { type: "circle", cx: 52, cy: 23, r: 1.4, fill: "#FEF08A" },
        { type: "circle", cx: 63, cy: 22, r: 4.2, fill: "#FB7185", stroke: "#FFF1F2", strokeWidth: 0.9 },
        { type: "circle", cx: 63, cy: 22, r: 1.6, fill: "#FDE047" },
      ],
      createdBy: "system",
      createdAt: now,
    },
  ];

  const seedEvents: AppEvent[] = [
    {
      id: "evt-daily-sprint",
      titleAr: "سبرنت التحدي اليومي",
      descriptionAr: "أنجز مهمتين تعليميتين اليوم أو سجّل دخولك اليومي للحصول على مفاتيح إضافية وXP.",
      eventType: "daily",
      metric: "tasks",
      targetCount: 2,
      startsAt: now - 3600_000,
      endsAt: now + dayMs,
      active: true,
      coopProgress: 0,
      participantsCount: 14,
      reward: {
        xp: 180,
        normalKeys: 3,
        badgeTitleAr: "بطل السبرنت اليومي",
      },
      createdBy: "system",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "evt-weekly-crown",
      titleAr: "أسبوع المراجعة والمفردات الذهبي",
      descriptionAr: "اجمع 25 كلمة ومراجعة خلال هذا الأسبوع وافتح هالة ني الذهبية + مفتاح ذهبي.",
      eventType: "weekly",
      metric: "words",
      targetCount: 25,
      startsAt: now - 3600_000,
      endsAt: now + 7 * dayMs,
      active: true,
      coopProgress: 0,
      participantsCount: 28,
      reward: {
        xp: 450,
        goldenKeys: 1,
        cosmeticId: "ni-halo-gold",
        badgeTitleAr: "متحدّي الأسبوع",
      },
      createdBy: "system",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "evt-monthly-coop",
      titleAr: "الحدث التعاوني الشهري: بستان اللغة",
      descriptionAr: "تعاون مع جميع متعلمي التطبيق للوصول إلى 200 مساهمة مشتركة وفتح طوق أزهار الكرز لـ نا!",
      eventType: "coop",
      metric: "checkin",
      targetCount: 1,
      coopGoal: 200,
      coopProgress: 42,
      participantsCount: 42,
      startsAt: now - 3600_000,
      endsAt: now + 28 * dayMs,
      active: true,
      reward: {
        xp: 750,
        goldenKeys: 2,
        cosmeticId: "na-sakura-crown",
        badgeTitleAr: "حامي بستان nearfa",
      },
      createdBy: "system",
      createdAt: now,
      updatedAt: now,
    },
  ];

  return {
    version: 1,
    events: seedEvents,
    cosmetics: seedCosmetics,
    userProgressByEvent: {},
  };
}

let cachedStore: EventsStudioStore | null = null;

function stripHmacPayload(store: EventsStudioStore): string {
  return JSON.stringify({
    version: store.version,
    events: store.events,
    cosmetics: store.cosmetics,
    userProgressByEvent: store.userProgressByEvent,
  });
}

function persistStore(store: EventsStudioStore): void {
  cachedStore = store;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const signed: EventsStudioStore = {
      ...store,
      hmac: signHmacDigest("events-studio-v1", stripHmacPayload(store)),
    };
    const tmpFile = `${EVENTS_STORE_FILE}.tmp-${process.pid}`;
    fs.writeFileSync(tmpFile, JSON.stringify(signed, null, 2), { encoding: "utf8", mode: 0o600 });
    fs.renameSync(tmpFile, EVENTS_STORE_FILE);
  } catch (err) {
    console.warn("[eventsStudio] persist failed:", (err as Error)?.message);
  }
}

function ensureStore(): EventsStudioStore {
  if (cachedStore) return cachedStore;
  try {
    if (fs.existsSync(EVENTS_STORE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(EVENTS_STORE_FILE, "utf8")) as EventsStudioStore;
      if (parsed && parsed.version === 1 && Array.isArray(parsed.events)) {
        const expected = stripHmacPayload(parsed);
        if (!parsed.hmac || verifyHmacDigest("events-studio-v1", expected, parsed.hmac)) {
          cachedStore = {
            version: 1,
            events: parsed.events,
            cosmetics: Array.isArray(parsed.cosmetics) ? parsed.cosmetics : [],
            userProgressByEvent:
              parsed.userProgressByEvent && typeof parsed.userProgressByEvent === "object"
                ? parsed.userProgressByEvent
                : {},
          };
          return cachedStore;
        }
      }
    }
  } catch {
    // rebuild clean seed store if missing/corrupt
  }
  const seeded = buildSeedStore();
  persistStore(seeded);
  return seeded;
}

export function listPublicCosmetics(): CustomCompanionItem[] {
  return ensureStore().cosmetics;
}

export function listEventsForCaller(callerUid: string | null, includeInactive = false) {
  const store = ensureStore();
  const now = Date.now();
  const visibleEvents = store.events
    .filter((ev) => {
      if (includeInactive) return true;
      const status = resolveEventStatus(ev);
      if (status !== "published" || !ev.active) return false;
      if (ev.targetUserId && callerUid && ev.targetUserId !== callerUid) return false;
      if (ev.targetUserId && !callerUid) return false;
      return true;
    })
    .map((ev) => {
      const userState = callerUid ? store.userProgressByEvent[ev.id]?.[callerUid] : undefined;
      const status = resolveEventStatus(ev);
      if (!includeInactive) {
        // Never expose unpublished drafts or developer notes to regular users
        const { pendingDraft: _pd, devNotesAr: _dn, ...publicEv } = ev;
        return {
          ...publicEv,
          status,
          isExpired: ev.endsAt > 0 && ev.endsAt < now,
          isUpcoming: ev.startsAt > now,
          userClaimedAt: userState?.claimedAt ?? null,
          userCheckins: userState?.checkins ?? 0,
        };
      }
      return {
        ...ev,
        status,
        isExpired: ev.endsAt > 0 && ev.endsAt < now,
        isUpcoming: ev.startsAt > now,
        userClaimedAt: userState?.claimedAt ?? null,
        userCheckins: userState?.checkins ?? 0,
      };
    });

  return {
    events: visibleEvents,
    cosmetics: store.cosmetics,
    serverNow: now,
  };
}

export function createOrUpdateEventAdmin(
  input: Record<string, unknown>,
  adminEmail: string,
  existingId?: string,
): { ok: true; event: AppEvent } | { ok: false; status: number; error: string } {
  const store = ensureStore();
  const now = Date.now();

  const existingIdx = existingId ? store.events.findIndex((e) => e.id === existingId) : -1;
  if (existingId && existingIdx === -1) {
    return { ok: false, status: 404, error: "الفعالية المطلوبة غير موجودة." };
  }
  const prev = existingIdx >= 0 ? store.events[existingIdx] : null;
  const prevStatus: AppEventStatus = prev ? resolveEventStatus(prev) : "draft";

  const saveModeRaw = typeof input.saveMode === "string" ? input.saveMode.trim() : "";
  const saveMode: "draft" | "publish" | "unpublish" | "discard_draft" | "pause" | "resume" | "" =
    saveModeRaw === "draft" ||
    saveModeRaw === "publish" ||
    saveModeRaw === "unpublish" ||
    saveModeRaw === "discard_draft" ||
    saveModeRaw === "pause" ||
    saveModeRaw === "resume"
      ? saveModeRaw
      : "";

  // Quick status/draft lifecycle transitions on an existing event
  if (prev && saveMode === "discard_draft") {
    const cleaned: AppEvent = { ...prev, updatedAt: now };
    delete cleaned.pendingDraft;
    store.events[existingIdx] = cleaned;
    persistStore(store);
    return { ok: true, event: cleaned };
  }

  if (prev && saveMode === "unpublish") {
    const base = prev.pendingDraft ?? prev;
    const reverted: AppEvent = {
      ...prev,
      titleAr: base.titleAr,
      descriptionAr: base.descriptionAr,
      eventType: base.eventType,
      metric: base.metric,
      targetCount: base.targetCount,
      startsAt: base.startsAt,
      endsAt: base.endsAt,
      ...(base.coopGoal !== undefined ? { coopGoal: base.coopGoal } : {}),
      ...(base.targetUserId ? { targetUserId: base.targetUserId } : {}),
      reward: base.reward,
      ...(base.devNotesAr ? { devNotesAr: base.devNotesAr } : {}),
      status: "draft",
      active: false,
      updatedAt: now,
    };
    delete reverted.pendingDraft;
    if (base.coopGoal === undefined) delete reverted.coopGoal;
    if (!base.targetUserId) delete reverted.targetUserId;
    store.events[existingIdx] = reverted;
    persistStore(store);
    return { ok: true, event: reverted };
  }

  if (prev && (saveMode === "pause" || saveMode === "resume")) {
    const nextStatus: AppEventStatus = saveMode === "resume" ? "published" : "paused";
    const toggled: AppEvent = {
      ...prev,
      status: nextStatus,
      active: nextStatus === "published",
      updatedAt: now,
    };
    store.events[existingIdx] = toggled;
    persistStore(store);
    return { ok: true, event: toggled };
  }

  // Fallback baseline for fields: if publishing without new payload fields, merge prev.pendingDraft
  const baseSource =
    prev && (saveMode === "publish" || saveMode === "draft") && prev.pendingDraft
      ? prev.pendingDraft
      : prev;

  const titleAr = String(input.titleAr ?? baseSource?.titleAr ?? "").trim().slice(0, 100);
  if (titleAr.length < 2) {
    return { ok: false, status: 400, error: "يرجى كتابة عنوان واضح للفعالية." };
  }
  const descriptionAr = String(input.descriptionAr ?? baseSource?.descriptionAr ?? "")
    .trim()
    .slice(0, 320);

  const eventType = VALID_EVENT_TYPES.has(input.eventType as AppEventType)
    ? (input.eventType as AppEventType)
    : baseSource?.eventType ?? "weekly";
  const metric = VALID_EVENT_METRICS.has(input.metric as AppEventMetric)
    ? (input.metric as AppEventMetric)
    : baseSource?.metric ?? "tasks";

  const targetCount = Math.max(
    1,
    Math.min(500_000, Math.floor(Number(input.targetCount ?? baseSource?.targetCount ?? 3) || 3)),
  );
  const defaultDuration =
    eventType === "daily"
      ? 24 * 3600_000
      : eventType === "weekly"
        ? 7 * 24 * 3600_000
        : 30 * 24 * 3600_000;

  let startsAt = Number(input.startsAt ?? baseSource?.startsAt ?? now);
  let endsAt = Number(input.endsAt ?? baseSource?.endsAt ?? startsAt + defaultDuration);
  if (!Number.isFinite(startsAt)) startsAt = now;
  if (!Number.isFinite(endsAt) || endsAt <= startsAt) endsAt = startsAt + defaultDuration;

  if (saveMode === "publish" && input.resetTimerFromNow === true) {
    const dur = Math.max(3600_000, endsAt - startsAt);
    startsAt = now;
    endsAt = now + dur;
  }

  const coopGoalRaw =
    input.coopGoal !== undefined ? Math.floor(Number(input.coopGoal) || 0) : baseSource?.coopGoal;
  const coopGoal =
    eventType === "coop" ? Math.max(5, Math.min(100_000, coopGoalRaw || 100)) : undefined;

  const targetUserId =
    typeof input.targetUserId === "string"
      ? input.targetUserId.trim().slice(0, 128) || undefined
      : baseSource?.targetUserId;

  const reward =
    input.reward !== undefined ? sanitizeReward(input.reward) : baseSource?.reward ?? { xp: 150 };

  const devNotesRaw =
    input.devNotesAr !== undefined
      ? String(input.devNotesAr ?? "").trim().slice(0, 800)
      : baseSource?.devNotesAr ?? "";
  const devNotesAr = devNotesRaw || undefined;

  // CASE A: Saving a staged draft edit on an ALREADY published/paused event (never leaks to users!)
  if (prev && prevStatus !== "draft" && saveMode === "draft") {
    const snapshot: AppEventDraftSnapshot = {
      titleAr,
      descriptionAr: descriptionAr || "أكمل التحدي واستلم جائزتك فوراً!",
      eventType,
      metric,
      targetCount,
      startsAt,
      endsAt,
      ...(coopGoal !== undefined ? { coopGoal } : {}),
      ...(targetUserId ? { targetUserId } : {}),
      reward,
      ...(devNotesAr ? { devNotesAr } : {}),
      savedAt: now,
    };
    const updated: AppEvent = {
      ...prev,
      status: prevStatus,
      pendingDraft: snapshot,
      updatedAt: now,
    };
    store.events[existingIdx] = updated;
    persistStore(store);
    return { ok: true, event: updated };
  }

  // CASE B: Creating new event (draft or published) OR updating an existing draft OR publishing changes live
  let nextStatus: AppEventStatus;
  let nextActive: boolean;

  if (saveMode === "draft") {
    nextStatus = "draft";
    nextActive = false;
  } else if (saveMode === "publish") {
    nextStatus = "published";
    nextActive = true;
  } else if (!prev) {
    // New event without explicit saveMode: default safely to draft unless active === true explicitly
    nextActive = input.active === true;
    nextStatus = nextActive ? "published" : "draft";
  } else {
    nextActive = input.active !== undefined ? Boolean(input.active) : prev.active;
    nextStatus = prevStatus === "draft" && !nextActive ? "draft" : nextActive ? "published" : "paused";
  }

  const id = prev?.id ?? `evt-${eventType}-${crypto.randomBytes(4).toString("hex")}`;

  const nextEvent: AppEvent = {
    id,
    titleAr,
    descriptionAr: descriptionAr || "أكمل التحدي واستلم جائزتك فوراً!",
    eventType,
    metric,
    targetCount,
    startsAt,
    endsAt,
    active: nextActive,
    status: nextStatus,
    ...(devNotesAr ? { devNotesAr } : {}),
    ...(coopGoal !== undefined ? { coopGoal } : {}),
    coopProgress: prev?.coopProgress ?? 0,
    participantsCount: prev?.participantsCount ?? 0,
    ...(targetUserId ? { targetUserId } : {}),
    reward,
    createdBy: prev?.createdBy ?? adminEmail,
    createdAt: prev?.createdAt ?? now,
    updatedAt: now,
  };

  if (existingIdx >= 0) {
    store.events[existingIdx] = nextEvent;
  } else {
    store.events.unshift(nextEvent);
  }
  persistStore(store);
  return { ok: true, event: nextEvent };
}

export function deleteEventAdmin(eventId: string): boolean {
  const store = ensureStore();
  const prevLen = store.events.length;
  store.events = store.events.filter((e) => e.id !== eventId);
  if (store.events.length === prevLen) return false;
  delete store.userProgressByEvent[eventId];
  persistStore(store);
  return true;
}

export function saveCustomCosmeticAdmin(
  raw: unknown,
  createdBy: "developer" | "ai" = "developer",
): { ok: true; item: CustomCompanionItem } | { ok: false; status: number; error: string } {
  const clean = sanitizeCustomCompanionItem(raw, createdBy);
  if (!clean) {
    return {
      ok: false,
      status: 400,
      error: "بيانات التصميم غير مكتملة (يجب تحديد اسم وعنصر رسم أو لون صالح).",
    };
  }
  const store = ensureStore();
  const idx = store.cosmetics.findIndex((c) => c.id === clean.id);
  if (idx >= 0) {
    store.cosmetics[idx] = clean;
  } else {
    store.cosmetics.unshift(clean);
  }
  persistStore(store);
  return { ok: true, item: clean };
}

export function deleteCustomCosmeticAdmin(id: string): boolean {
  const store = ensureStore();
  const prevLen = store.cosmetics.length;
  store.cosmetics = store.cosmetics.filter((c) => c.id !== id);
  if (store.cosmetics.length === prevLen) return false;
  persistStore(store);
  return true;
}

export function checkinEventForUser(
  eventId: string,
  uid: string,
): { ok: true; event: AppEvent; checkins: number } | { ok: false; status: number; error: string } {
  const store = ensureStore();
  const ev = store.events.find((e) => e.id === eventId);
  if (!ev) return { ok: false, status: 404, error: "الفعالية غير موجودة." };
  if (resolveEventStatus(ev) !== "published" || !ev.active) {
    return { ok: false, status: 400, error: "هذه الفعالية متوقفة حالياً." };
  }
  const now = Date.now();
  if (ev.endsAt > 0 && ev.endsAt < now) {
    return { ok: false, status: 400, error: "انتهى وقت هذه الفعالية." };
  }

  if (!store.userProgressByEvent[ev.id]) {
    store.userProgressByEvent[ev.id] = {};
  }
  const prevUser = store.userProgressByEvent[ev.id][uid] ?? { checkins: 0 };

  if (prevUser.lastCheckinAt && now - prevUser.lastCheckinAt < 15_000) {
    return { ok: true, event: ev, checkins: prevUser.checkins ?? 0 };
  }

  const isFirstJoin = !prevUser.checkins && !prevUser.claimedAt;
  const nextCheckins = (prevUser.checkins ?? 0) + 1;

  store.userProgressByEvent[ev.id][uid] = {
    ...prevUser,
    checkins: nextCheckins,
    lastCheckinAt: now,
  };

  if (isFirstJoin) {
    ev.participantsCount = (ev.participantsCount || 0) + 1;
  }
  if (ev.eventType === "coop" || ev.metric === "checkin") {
    ev.coopProgress = (ev.coopProgress || 0) + 1;
  }
  ev.updatedAt = now;
  persistStore(store);
  return { ok: true, event: ev, checkins: nextCheckins };
}

export function claimEventRewardForUser(
  eventId: string,
  uid: string,
  observedMetricValue: number,
  options?: { serverStreakDays?: number; clientIp?: string },
):
  | {
      ok: true;
      event: AppEvent;
      reward: AppEventReward;
      cosmeticItem?: CustomCompanionItem;
    }
  | { ok: false; status: number; error: string } {
  const store = ensureStore();
  const ev = store.events.find((e) => e.id === eventId);
  if (!ev) return { ok: false, status: 404, error: "الفعالية غير موجودة." };
  if (resolveEventStatus(ev) !== "published" || !ev.active) {
    return { ok: false, status: 400, error: "هذه الفعالية غير نشطة." };
  }

  const now = Date.now();
  if (ev.endsAt > 0 && ev.endsAt < now) {
    return { ok: false, status: 400, error: "انتهت مدة المطالبة بهذه الفعالية." };
  }
  if (ev.targetUserId && ev.targetUserId !== uid) {
    return { ok: false, status: 403, error: "هذه الفعالية مخصّصة لمستخدم آخر." };
  }

  if (!store.userProgressByEvent[ev.id]) {
    store.userProgressByEvent[ev.id] = {};
  }
  const userState = store.userProgressByEvent[ev.id][uid] ?? { checkins: 0 };
  if (userState.claimedAt) {
    return { ok: false, status: 409, error: "تم استلام جائزة هذه الفعالية مسبقاً." };
  }

  // Strictly ignore client-supplied metricValue for checkin and streak events!
  let effectiveProgress: number;
  if (ev.metric === "checkin") {
    effectiveProgress = Math.max(0, Math.floor(userState.checkins ?? 0));
  } else if (ev.metric === "streak") {
    effectiveProgress = Math.max(0, Math.floor(options?.serverStreakDays ?? 0));
  } else {
    effectiveProgress = Math.max(0, Math.floor(observedMetricValue));
  }

  if (effectiveProgress < ev.targetCount) {
    recordSecurityEvent(
      {
        type: "EVENT_CLAIM_DENIED",
        severity: "medium",
        ip: options?.clientIp,
        uid,
        path: `/api/events/${ev.id}/claim`,
        detail: `metric=${ev.metric}:server=${effectiveProgress}:target=${ev.targetCount}`,
      },
      { throttleKey: `ev-deny:${uid}:${ev.id}`, throttleMs: 15_000 },
    );
    return {
      ok: false,
      status: 400,
      error: `لم يكتمل الهدف بعد (${effectiveProgress} من ${ev.targetCount}).`,
    };
  }

  if (ev.eventType === "coop" && ev.coopGoal && ev.coopProgress < ev.coopGoal && effectiveProgress < ev.targetCount) {
    return {
      ok: false,
      status: 400,
      error: "الحدث التعاوني لم يصل للهدف الجماعي بعد.",
    };
  }

  const isNewParticipant = !userState.checkins;
  store.userProgressByEvent[ev.id][uid] = {
    ...userState,
    claimedAt: now,
  };
  if (isNewParticipant) {
    ev.participantsCount = (ev.participantsCount || 0) + 1;
  }
  ev.updatedAt = now;
  persistStore(store);

  const cosmeticItem = ev.reward.cosmeticId
    ? store.cosmetics.find((c) => c.id === ev.reward.cosmeticId)
    : undefined;

  return {
    ok: true,
    event: ev,
    reward: ev.reward,
    ...(cosmeticItem ? { cosmeticItem } : {}),
  };
}
