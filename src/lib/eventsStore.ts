import {
  collection,
  count,
  deleteDoc,
  doc,
  getAggregateFromServer,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  sum,
  where,
} from "firebase/firestore";
import type { LearningSummary } from "./achievements";
import type { AuthUser } from "./auth";
import { isDeveloperAdmin } from "./communityStories";
import {
  auth,
  db,
  hasFirebaseCloudAccess,
  isFirestoreBlocked,
  isFirestoreQuotaCooldownActive,
  isFirestoreQuotaExceeded,
  markFirestoreQuotaExceeded,
  recordFirestoreError,
} from "./firebase";
import { addAccountBonusXp } from "./levelSystem";
import { grantNirPassCardCharges, rollMysteryChestLoot, type ChestLootOutcome } from "./nirPass";
import { REWARD_ASSETS } from "./rewardAssets";
import {
  addGems,
  addGoldenKeys,
  addNormalKeys,
  addVouchers,
  readAndSyncStageKeys,
} from "./stageKeys";
import {
  acknowledgeSignalVersion,
  bumpSyncSignal,
  fetchSyncSignals,
  getChannelVersion,
  hasSignalAdvanced,
} from "./syncSignals";

export const APP_EVENTS_COLLECTION = "app_events";
export const APP_EVENTS_CHANGE_EVENT = "nearfa-app-events-change";

const EVENTS_CACHE_KEY = "nearfa-app-events-cache-v1";
const EVENTS_SYNC_AT_KEY = "nearfa-app-events-sync-at-v1";
const EVENTS_SYNC_TTL_MS = 2 * 60 * 60_000;
const EVENTS_PROGRESS_CACHE_KEY = "nearfa-app-events-progress-v1";
const EVENTS_PROGRESS_SYNC_AT_KEY = "nearfa-app-events-progress-sync-at-v1";
const EVENTS_PROGRESS_SYNC_TTL_MS = 2 * 60 * 60_000;
const EVENT_CONTRIB_PUSH_AT_KEY = "nearfa-event-contrib-push-v1";
const EVENT_CONTRIB_PUSH_COOLDOWN_MS = 60 * 60_000;
const COLLECTIVE_STATS_CACHE_PREFIX = "nearfa-collective-stats-v1:";
const COLLECTIVE_STATS_TTL_MS = 15 * 60_000;
const COLLECTIVE_STATS_ERR_COOLDOWN_MS = 60 * 60_000;
const GEM_ASSET = "/assets/aistudio/1798115625759_cd0aa159.webp";

export type EventCategory =
  | "daily"
  | "weekly"
  | "monthly"
  | "special"
  | "global"
  | "coop"
  | "goal";

export type EventBannerStyle =
  | "classic"
  | "royal_arch"
  | "editorial"
  | "diagonal_glow"
  | "minimal"
  | "night_stars";

export type EventStatus = "draft" | "published" | "paused";
export type EventVisibility = "dev_only" | "all" | "single_user";
export type EventRecurrenceMode = "once" | "daily" | "weekly_rotating";

export type EventThemeId =
  | "terracotta"
  | "jade"
  | "amber"
  | "espresso"
  | "plum"
  | "midnight";

export type EventRewardKind =
  | "none"
  | "xp"
  | "normalKey"
  | "goldenKey"
  | "gem"
  | "cardGreen"
  | "cardRed"
  | "cardGold"
  | "chestStandard"
  | "chestEpic"
  | "chestGolden";

export type EventCoverAssetId =
  | "cardGreen"
  | "cardRed"
  | "cardGold"
  | "keyNormal"
  | "keyGolden"
  | "chestStandard"
  | "chestEpic"
  | "chestGolden"
  | "xpBadge"
  | "gem";

export type EventMissionMetric =
  | "xp"
  | "tasks"
  | "words"
  | "reviews"
  | "stories"
  | "streak"
  | "checkin"
  | "stages";

export interface EventRewardSpec {
  kind: EventRewardKind;
  amount: number;
}

export interface EventDecorConfig {
  clouds: boolean;
  lanterns: boolean;
  shimmer: boolean;
  mascot: boolean;
  stars?: boolean;
  ribbon?: boolean;
  bannerStyle?: EventBannerStyle;
  customFrom?: string;
  customTo?: string;
  customAccent?: string;
  bannerImageUrl?: string;
  badgeText: string;
  coverAsset: EventCoverAssetId;
}

export interface EventCollectiveConfig {
  enabled: boolean;
  metric: EventMissionMetric;
  globalTarget: number;
  minUserContribution: number;
  reward: EventRewardSpec;
}

export interface CollectiveStats {
  total: number;
  participantsCount: number;
  qualifiedCount: number;
  myContribution: number;
  myQualified: boolean;
}

export interface EventMissionConfig {
  id: string;
  title: string;
  metric: EventMissionMetric;
  target: number;
  points: number;
  bonusReward: EventRewardSpec;
  href: string;
}

export type EventMilestoneMetric = "points" | EventMissionMetric;

export interface EventMilestoneConfig {
  id: string;
  metric?: EventMilestoneMetric;
  pointsRequired: number;
  label: string;
  targetPath?: string;
  reward: EventRewardSpec;
}

export interface EventDailyDaySchedule {
  dayNumber: number; // 1..7
  title?: string;
  missions: EventMissionConfig[];
  bonusReward?: EventRewardSpec;
}

export interface AppEventConfig {
  id: string;
  title: string;
  subtitle: string;
  eventType: EventCategory;
  status: EventStatus;
  visibility: EventVisibility;
  targetUserId?: string;
  targetEmail?: string;
  targetUserName?: string;
  recurrence?: EventRecurrenceMode;
  dailySchedules?: EventDailyDaySchedule[];
  featured: boolean;
  sortOrder: number;
  startsAt: number;
  endsAt: number;
  theme: EventThemeId;
  decor: EventDecorConfig;
  missions: EventMissionConfig[];
  milestones: EventMilestoneConfig[];
  collective?: EventCollectiveConfig;
  devNotes: string;
  createdBy: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface UserEventProgress {
  eventId: string;
  userId: string;
  joinedAt: number;
  checkins: number;
  claimedMissionIds: string[];
  claimedMilestoneIds: string[];
  earnedEventPoints: number;
  contribution?: number;
  qualified?: boolean;
  updatedAtMs: number;
}

export interface EventThemePalette {
  id: EventThemeId;
  labelAr: string;
  from: string;
  via: string;
  to: string;
  accent: string;
  accentSoft: string;
  border: string;
  cloudFill: string;
  text: string;
  chipBg: string;
}

export const EVENT_THEME_PALETTES: Record<EventThemeId, EventThemePalette> = {
  terracotta: {
    id: "terracotta",
    labelAr: "قرميدي دافئ",
    from: "#8D4325",
    via: "#A85630",
    to: "#6E2F1A",
    accent: "#F3C37A",
    accentSoft: "#FCEBD0",
    border: "rgba(243, 195, 122, 0.42)",
    cloudFill: "rgba(248, 224, 190, 0.22)",
    text: "#FFF8EC",
    chipBg: "rgba(42, 18, 10, 0.44)",
  },
  jade: {
    id: "jade",
    labelAr: "زمردي هادئ",
    from: "#1E5B4C",
    via: "#2D7764",
    to: "#143F34",
    accent: "#EAD08C",
    accentSoft: "#E6F4EE",
    border: "rgba(234, 208, 140, 0.38)",
    cloudFill: "rgba(222, 246, 236, 0.19)",
    text: "#F5FBF8",
    chipBg: "rgba(12, 39, 32, 0.46)",
  },
  amber: {
    id: "amber",
    labelAr: "عسلي ذهبي",
    from: "#9B621D",
    via: "#BD7B29",
    to: "#6E4212",
    accent: "#FFF0C2",
    accentSoft: "#FDF4DD",
    border: "rgba(255, 240, 194, 0.42)",
    cloudFill: "rgba(255, 242, 205, 0.22)",
    text: "#FFFBF0",
    chipBg: "rgba(56, 31, 6, 0.42)",
  },
  espresso: {
    id: "espresso",
    labelAr: "قهوة فاخرة",
    from: "#3D2618",
    via: "#5A3823",
    to: "#28170E",
    accent: "#E8B67A",
    accentSoft: "#F3E6D3",
    border: "rgba(232, 182, 122, 0.38)",
    cloudFill: "rgba(232, 182, 122, 0.16)",
    text: "#FAF6EE",
    chipBg: "rgba(20, 11, 6, 0.52)",
  },
  plum: {
    id: "plum",
    labelAr: "توتي ملكي",
    from: "#5B2A4A",
    via: "#7B3A63",
    to: "#3B1A30",
    accent: "#F3C9A2",
    accentSoft: "#F8E9F1",
    border: "rgba(243, 201, 162, 0.36)",
    cloudFill: "rgba(250, 224, 238, 0.16)",
    text: "#FDF5FA",
    chipBg: "rgba(33, 12, 26, 0.48)",
  },
  midnight: {
    id: "midnight",
    labelAr: "كحلي ليلي",
    from: "#1F2E4A",
    via: "#2D4268",
    to: "#141F33",
    accent: "#F2C97D",
    accentSoft: "#E6ECF7",
    border: "rgba(242, 201, 125, 0.36)",
    cloudFill: "rgba(218, 232, 255, 0.15)",
    text: "#F5F8FD",
    chipBg: "rgba(10, 18, 32, 0.52)",
  },
};

export const EVENT_CATEGORY_META: Record<
  EventCategory,
  { labelAr: string; shortAr: string }
> = {
  global: { labelAr: "حدث عالمي", shortAr: "عالمي" },
  daily: { labelAr: "حدث يومي", shortAr: "يومي" },
  weekly: { labelAr: "حدث أسبوعي", shortAr: "أسبوعي" },
  monthly: { labelAr: "حدث شهري", shortAr: "شهري" },
  special: { labelAr: "موسمي خاص", shortAr: "خاص" },
  coop: { labelAr: "تحدّي جماعي", shortAr: "جماعي" },
  goal: { labelAr: "هدف تعليمي", shortAr: "هدف" },
};

export const EVENT_BANNER_STYLE_OPTIONS: Array<{
  id: EventBannerStyle;
  labelAr: string;
}> = [
  { id: "classic", labelAr: "دافئ منحني" },
  { id: "royal_arch", labelAr: "قوس ملكي" },
  { id: "editorial", labelAr: "تحريري هادئ" },
  { id: "diagonal_glow", labelAr: "توهّج مائل" },
  { id: "minimal", labelAr: "أنيق بسيط" },
  { id: "night_stars", labelAr: "سماء ونجوم" },
];

export const EVENT_METRIC_OPTIONS: Array<{
  id: EventMissionMetric;
  labelAr: string;
  unitAr: string;
  defaultHref: string;
}> = [
  { id: "stories", labelAr: "قراءة قصص", unitAr: "قصة", defaultHref: "/stories" },
  { id: "words", labelAr: "تعلّم مفردات", unitAr: "كلمة", defaultHref: "/words" },
  { id: "reviews", labelAr: "مراجعة ذكية", unitAr: "مراجعة", defaultHref: "/review" },
  { id: "tasks", labelAr: "إنجاز مهام", unitAr: "مهمة", defaultHref: "/learn" },
  { id: "stages", labelAr: "إكمال مراحل", unitAr: "مرحلة", defaultHref: "/learn" },
  { id: "xp", labelAr: "جمع نقاط خبرة", unitAr: "XP", defaultHref: "/learn" },
  { id: "streak", labelAr: "أيام متتالية", unitAr: "يوم", defaultHref: "/learn" },
  { id: "checkin", labelAr: "تسجيل حضور بالحدث", unitAr: "مرة", defaultHref: "/events" },
];

export const EVENT_ROUTE_OPTIONS: Array<{ href: string; labelAr: string }> = [
  { href: "/stories", labelAr: "القصص" },
  { href: "/stories-path", labelAr: "مسار القصص" },
  { href: "/words", labelAr: "المفردات" },
  { href: "/words?tab=sentences", labelAr: "الجمل" },
  { href: "/review", labelAr: "المراجعة السريعة" },
  { href: "/learn", labelAr: "المسار الرئيسي" },
  { href: "/oxford-path", labelAr: "مسار أوكسفورد" },
  { href: "/listening", labelAr: "الاستماع" },
  { href: "/podcasts", labelAr: "البودكاست" },
  { href: "/grammar", labelAr: "القواعد" },
  { href: "/specialties", labelAr: "التخصصات" },
  { href: "/places", labelAr: "الأماكن" },
  { href: "/events", labelAr: "داخل الحدث نفسه" },
];

export const EVENT_REWARD_OPTIONS: Array<{
  id: EventRewardKind;
  labelAr: string;
  shortAr: string;
  maxSuggested: number;
}> = [
  { id: "none", labelAr: "بدون مكافأة إضافية", shortAr: "بدون", maxSuggested: 0 },
  { id: "xp", labelAr: "نقاط XP", shortAr: "XP", maxSuggested: 500 },
  { id: "normalKey", labelAr: "مفتاح عادي", shortAr: "مفتاح", maxSuggested: 5 },
  { id: "goldenKey", labelAr: "مفتاح ذهبي", shortAr: "ذهبي", maxSuggested: 3 },
  { id: "gem", labelAr: "جوهرة", shortAr: "جوهرة", maxSuggested: 10 },
  { id: "cardGreen", labelAr: "بطاقة تغيير مهمة", shortAr: "تغيير مهمة", maxSuggested: 5 },
  { id: "cardRed", labelAr: "بطاقة مضاعفة ×1.5", shortAr: "مضاعفة ×1.5", maxSuggested: 5 },
  { id: "cardGold", labelAr: "البطاقة الذهبية ×2", shortAr: "مضاعفة ×2", maxSuggested: 3 },
  { id: "chestStandard", labelAr: "صندوق عادي (عشوائي)", shortAr: "صندوق عادي", maxSuggested: 1 },
  { id: "chestEpic", labelAr: "صندوق مميز (عشوائي)", shortAr: "صندوق مميز", maxSuggested: 1 },
  { id: "chestGolden", labelAr: "صندوق ذهبي (عشوائي)", shortAr: "صندوق ذهبي", maxSuggested: 1 },
];

export const EVENT_COVER_ASSET_OPTIONS: Array<{
  id: EventCoverAssetId;
  labelAr: string;
}> = [
  { id: "cardGreen", labelAr: "بطاقة خضراء" },
  { id: "cardRed", labelAr: "بطاقة حمراء" },
  { id: "cardGold", labelAr: "بطاقة ذهبية" },
  { id: "keyNormal", labelAr: "مفتاح عادي" },
  { id: "keyGolden", labelAr: "مفتاح ذهبي" },
  { id: "chestStandard", labelAr: "صندوق عادي" },
  { id: "chestEpic", labelAr: "صندوق إبك" },
  { id: "chestGolden", labelAr: "صندوق ذهبي" },
  { id: "xpBadge", labelAr: "شعار XP" },
  { id: "gem", labelAr: "جوهرة" },
];

export function getEventRewardAssetSrc(
  kind: EventRewardKind | EventCoverAssetId,
): string {
  switch (kind) {
    case "cardGreen":
      return REWARD_ASSETS.cardGreen;
    case "cardRed":
      return REWARD_ASSETS.cardRed;
    case "cardGold":
      return REWARD_ASSETS.cardGold;
    case "keyNormal":
      return REWARD_ASSETS.keyNormal;
    case "keyGolden":
      return REWARD_ASSETS.keyGolden;
    case "chestStandard":
      return REWARD_ASSETS.chestStandard;
    case "chestEpic":
      return REWARD_ASSETS.chestEpic;
    case "chestGolden":
      return REWARD_ASSETS.chestGolden;
    case "gem":
      return GEM_ASSET;
    case "xp":
    case "xpBadge":
    default:
      return REWARD_ASSETS.xpBadge;
  }
}

export function formatEventRewardLabel(reward: EventRewardSpec): string {
  if (!reward || reward.kind === "none" || reward.amount <= 0) return "";
  const amt = Math.max(1, Math.floor(reward.amount));
  switch (reward.kind) {
    case "xp":
      return `+${amt} XP`;
    case "normalKey":
      return amt === 1 ? "مفتاح" : `${amt} مفاتيح`;
    case "goldenKey":
      return amt === 1 ? "مفتاح ذهبي" : `${amt} ذهبية`;
    case "gem":
      return amt === 1 ? "جوهرة" : `${amt} جواهر`;
    case "cardGreen":
      return amt === 1 ? "بطاقة خضراء" : `${amt} بطاقات`;
    case "cardRed":
      return amt === 1 ? "بطاقة حمراء" : `${amt} بطاقات`;
    case "cardGold":
      return amt === 1 ? "بطاقة ذهبية" : `${amt} بطاقات`;
    case "chestStandard":
      return "صندوق عادي";
    case "chestEpic":
      return "صندوق إبك";
    case "chestGolden":
      return "صندوق ذهبي";
    default:
      return "";
  }
}

export function computeEventMetricValue(
  metric: EventMissionMetric,
  summary: LearningSummary,
  userCheckins: number,
): number {
  switch (metric) {
    case "xp":
      return Math.max(0, summary.xp);
    case "tasks":
      return Math.max(0, summary.completedTasks);
    case "stages":
      return Math.max(0, summary.completedStages);
    case "words":
      return Math.max(0, summary.wordsLearned);
    case "reviews":
      return Math.max(0, summary.reviewsDone);
    case "stories":
      return Math.max(0, summary.storiesRead ?? (summary.cartoonScenesDone + summary.levelZeroDone));
    case "streak":
      return Math.max(0, summary.streakDays);
    case "checkin":
      return Math.max(0, userCheckins);
  }
}

export function formatEventCountdownAr(
  startsAt: number,
  endsAt: number,
  now = Date.now(),
): { state: "upcoming" | "active" | "ended"; text: string } {
  if (now < startsAt) {
    const diff = startsAt - now;
    const hours = Math.floor(diff / 3_600_000);
    const days = Math.floor(hours / 24);
    if (days >= 1) return { state: "upcoming", text: `يبدأ بعد ${days} يوم` };
    if (hours >= 1) return { state: "upcoming", text: `يبدأ خلال ${hours} ساعة` };
    return { state: "upcoming", text: "يبدأ قريباً" };
  }
  const diff = endsAt - now;
  if (diff <= 0) {
    return { state: "ended", text: "انتهى الحدث" };
  }
  const mins = Math.floor(diff / 60_000);
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);
  if (days >= 1) {
    return { state: "active", text: `متبقي: ${days}ي ${hours % 24}س` };
  }
  if (hours >= 1) {
    return { state: "active", text: `متبقي: ${hours} ساعة` };
  }
  return { state: "active", text: `متبقي: ${Math.max(1, mins)} دقيقة` };
}

export function emitEventsChange() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(APP_EVENTS_CHANGE_EVENT));
  }
}

export function generateEventId(prefix = "evt"): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  const n = Math.floor(Number(val));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function safeId(raw: unknown, fallbackPrefix = "item"): string {
  const str = String(raw ?? "")
    .replace(/[^a-zA-Z0-9_-]/g, "")
    .slice(0, 64);
  return str.length >= 2 ? str : generateEventId(fallbackPrefix);
}

export function normalizeEventConfig(raw: Partial<AppEventConfig> & { id?: string }): AppEventConfig {
  const now = Date.now();
  const validThemes = Object.keys(EVENT_THEME_PALETTES) as EventThemeId[];
  const validCategories = Object.keys(EVENT_CATEGORY_META) as EventCategory[];
  const validMetrics = EVENT_METRIC_OPTIONS.map((m) => m.id);
  const validRewards = EVENT_REWARD_OPTIONS.map((r) => r.id);
  const validCovers = EVENT_COVER_ASSET_OPTIONS.map((c) => c.id);

  const theme: EventThemeId =
    raw.theme && validThemes.includes(raw.theme) ? raw.theme : "terracotta";
  const eventType: EventCategory =
    raw.eventType && validCategories.includes(raw.eventType) ? raw.eventType : "weekly";
  const status: EventStatus =
    raw.status === "published" || raw.status === "paused" || raw.status === "draft"
      ? raw.status
      : "draft";
  const visibility: EventVisibility =
    raw.visibility === "all" || raw.visibility === "single_user"
      ? raw.visibility
      : "dev_only";
  const recurrence: EventRecurrenceMode =
    raw.recurrence === "daily" || raw.recurrence === "weekly_rotating"
      ? raw.recurrence
      : "once";

  const missions: EventMissionConfig[] = Array.isArray(raw.missions)
    ? raw.missions.slice(0, 12).map((m, idx) => {
        const metric =
          m?.metric && validMetrics.includes(m.metric) ? m.metric : "words";
        const bonusKind =
          m?.bonusReward?.kind && validRewards.includes(m.bonusReward.kind)
            ? m.bonusReward.kind
            : "none";
        return {
          id: safeId(m?.id, `m${idx + 1}`),
          title: String(m?.title ?? "").trim().slice(0, 120) || `مهمة ${idx + 1}`,
          metric,
          target: clampInt(m?.target, 1, 10000, 1),
          points: clampInt(m?.points, 0, 500, 20),
          bonusReward: {
            kind: bonusKind,
            amount: bonusKind === "none" ? 0 : clampInt(m?.bonusReward?.amount, 1, 500, 1),
          },
          href: String(m?.href ?? "/learn").startsWith("/")
            ? String(m?.href).slice(0, 80)
            : "/learn",
        };
      })
    : [];

  const validMilestoneMetrics: EventMilestoneMetric[] = ["points", ...validMetrics];
  const milestones: EventMilestoneConfig[] = Array.isArray(raw.milestones)
    ? raw.milestones.slice(0, 5).map((ms, idx) => {
        const rewardKind =
          ms?.reward?.kind && validRewards.includes(ms.reward.kind)
            ? ms.reward.kind
            : "normalKey";
        const metric: EventMilestoneMetric =
          ms?.metric && validMilestoneMetrics.includes(ms.metric)
            ? ms.metric
            : "points";
        const targetPath = String(ms?.targetPath ?? "").trim().slice(0, 80);
        return {
          id: safeId(ms?.id, `ms${idx + 1}`),
          metric,
          pointsRequired: clampInt(ms?.pointsRequired, 1, 10000, (idx + 1) * 25),
          label: String(ms?.label ?? "").trim().slice(0, 60) || `مرحلة ${idx + 1}`,
          ...(targetPath ? { targetPath } : {}),
          reward: {
            kind: rewardKind,
            amount:
              rewardKind === "none" ? 0 : clampInt(ms?.reward?.amount, 1, 2000, 1),
          },
        };
      })
    : [];

  milestones.sort((a, b) => a.pointsRequired - b.pointsRequired);

  const rawDecor: Partial<EventDecorConfig> = raw.decor ?? {};
  const validBannerStyles: EventBannerStyle[] = [
    "classic",
    "royal_arch",
    "editorial",
    "diagonal_glow",
    "minimal",
    "night_stars",
  ];
  const bannerStyle: EventBannerStyle =
    rawDecor.bannerStyle && validBannerStyles.includes(rawDecor.bannerStyle)
      ? rawDecor.bannerStyle
      : "classic";
  const coverAsset: EventCoverAssetId =
    rawDecor.coverAsset && validCovers.includes(rawDecor.coverAsset)
      ? rawDecor.coverAsset
      : "cardGreen";
  const cleanHex = (v: unknown): string => {
    const s = String(v ?? "").trim();
    return /^#[0-9a-fA-F]{6}$/.test(s) ? s : "";
  };
  const cleanBannerImageUrl = (v: unknown): string => {
    if (typeof v !== "string") return "";
    const trimmed = v.trim();
    if (!trimmed || trimmed.length > 300_000) return "";
    return /^data:image\/(jpeg|png|webp);base64,/i.test(trimmed) ? trimmed : "";
  };
  const rawCollective = raw.collective;
  const collectiveRewardKind: EventRewardKind =
    rawCollective?.reward?.kind && validRewards.includes(rawCollective.reward.kind)
      ? rawCollective.reward.kind
      : "chestEpic";
  const collective: EventCollectiveConfig = {
    enabled: Boolean(rawCollective?.enabled),
    metric:
      rawCollective?.metric && validMetrics.includes(rawCollective.metric)
        ? rawCollective.metric
        : "stories",
    globalTarget: clampInt(rawCollective?.globalTarget, 1, 1_000_000, 200),
    minUserContribution: clampInt(rawCollective?.minUserContribution, 0, 100_000, 2),
    reward: {
      kind: collectiveRewardKind,
      amount:
        collectiveRewardKind === "none"
          ? 0
          : clampInt(rawCollective?.reward?.amount, 1, 5000, 1),
    },
  };

  const startsAt = clampInt(raw.startsAt, 0, 4102444800000, now);
  const endsAt = clampInt(raw.endsAt, startsAt + 60_000, 4102444800000, now + 7 * 86_400_000);

  const dailySchedules: EventDailyDaySchedule[] = Array.isArray(raw.dailySchedules)
    ? raw.dailySchedules.slice(0, 7).map((ds, dIdx) => {
        const dayMissions: EventMissionConfig[] = Array.isArray(ds?.missions)
          ? ds.missions.slice(0, 6).map((m, idx) => {
              const metric =
                m?.metric && validMetrics.includes(m.metric) ? m.metric : "words";
              const bonusKind =
                m?.bonusReward?.kind && validRewards.includes(m.bonusReward.kind)
                  ? m.bonusReward.kind
                  : "none";
              return {
                id: safeId(m?.id, `d${dIdx + 1}m${idx + 1}`),
                title: String(m?.title ?? "").trim().slice(0, 120) || `مهمة اليوم ${dIdx + 1}`,
                metric,
                target: clampInt(m?.target, 1, 10000, 1),
                points: clampInt(m?.points, 0, 500, 20),
                bonusReward: {
                  kind: bonusKind,
                  amount: bonusKind === "none" ? 0 : clampInt(m?.bonusReward?.amount, 1, 500, 1),
                },
                href: String(m?.href ?? "/learn").startsWith("/")
                  ? String(m?.href).slice(0, 80)
                  : "/learn",
              };
            })
          : [];
        const bKind: EventRewardKind =
          ds?.bonusReward?.kind && validRewards.includes(ds.bonusReward.kind)
            ? ds.bonusReward.kind
            : "none";
        return {
          dayNumber: clampInt(ds?.dayNumber, 1, 7, dIdx + 1),
          title: String(ds?.title ?? "").trim().slice(0, 60),
          missions: dayMissions,
          bonusReward: {
            kind: bKind,
            amount: bKind === "none" ? 0 : clampInt(ds?.bonusReward?.amount, 1, 500, 1),
          },
        };
      })
    : [];

  return {
    id: safeId(raw.id, "evt"),
    title: String(raw.title ?? "").trim().slice(0, 120) || "حدث جديد",
    subtitle: String(raw.subtitle ?? "").trim().slice(0, 280),
    eventType,
    status,
    visibility,
    targetUserId: String(raw.targetUserId ?? "").trim().slice(0, 128),
    targetEmail: String(raw.targetEmail ?? "").trim().toLowerCase().slice(0, 160),
    targetUserName: String(raw.targetUserName ?? "").trim().slice(0, 80),
    recurrence,
    dailySchedules,
    featured: Boolean(raw.featured),
    sortOrder: clampInt(raw.sortOrder, 0, 9999, 10),
    startsAt,
    endsAt,
    theme,
    decor: {
      clouds: rawDecor.clouds !== false,
      lanterns: rawDecor.lanterns !== false,
      shimmer: rawDecor.shimmer !== false,
      mascot: false,
      stars: Boolean(rawDecor.stars),
      ribbon: Boolean(rawDecor.ribbon),
      bannerStyle,
      customFrom: cleanHex(rawDecor.customFrom),
      customTo: cleanHex(rawDecor.customTo),
      customAccent: cleanHex(rawDecor.customAccent),
      bannerImageUrl: cleanBannerImageUrl(rawDecor.bannerImageUrl),
      badgeText: String(rawDecor.badgeText ?? "").trim().slice(0, 40),
      coverAsset,
    },
    missions,
    milestones,
    collective,
    devNotes: String(raw.devNotes ?? "").trim().slice(0, 500),
    createdBy: String(raw.createdBy ?? "dev").slice(0, 128),
    createdAtMs: clampInt(raw.createdAtMs, 0, 4102444800000, now),
    updatedAtMs: clampInt(raw.updatedAtMs, 0, 4102444800000, now),
  };
}

/**
 * Creates a clean, modest, editable starter template (NOT auto-saved to Firestore).
 * Rewards are intentionally light and balanced; the developer can customize anything.
 */
export function buildModestStarterEvent(createdBy = "dev"): AppEventConfig {
  const now = Date.now();
  return normalizeEventConfig({
    id: generateEventId("evt"),
    title: "تحدّي الممارسة الأسبوعي",
    subtitle: "أكمل مهامك الخفيفة واجمع نقاط الحدث لفتح المكافآت التدريجية.",
    eventType: "weekly",
    status: "draft",
    visibility: "dev_only",
    featured: true,
    sortOrder: 1,
    startsAt: now,
    endsAt: now + 7 * 24 * 60 * 60 * 1000,
    theme: "terracotta",
    decor: {
      clouds: true,
      lanterns: true,
      shimmer: true,
      mascot: true,
      badgeText: "تحدّي خاص",
      coverAsset: "cardGreen",
    },
    missions: [
      {
        id: "m_story",
        title: "اقرأ قصة قصيرة بلغتك المستهدفة",
        metric: "stories",
        target: 1,
        points: 25,
        bonusReward: { kind: "cardGreen", amount: 1 },
        href: "/stories",
      },
      {
        id: "m_words",
        title: "تعلّم 10 مفردات جديدة",
        metric: "words",
        target: 10,
        points: 25,
        bonusReward: { kind: "normalKey", amount: 1 },
        href: "/words",
      },
      {
        id: "m_review",
        title: "أكمل جلسة مراجعة سريعة",
        metric: "reviews",
        target: 1,
        points: 30,
        bonusReward: { kind: "xp", amount: 25 },
        href: "/review",
      },
    ],
    milestones: [
      {
        id: "ms_1",
        pointsRequired: 25,
        label: "مفتاح عادي",
        reward: { kind: "normalKey", amount: 1 },
      },
      {
        id: "ms_2",
        pointsRequired: 50,
        label: "صندوق عادي",
        reward: { kind: "chestStandard", amount: 1 },
      },
      {
        id: "ms_3",
        pointsRequired: 80,
        label: "صندوق إبك",
        reward: { kind: "chestEpic", amount: 1 },
      },
    ],
    devNotes: "قالب متوازن مبدئي — يمكنك تعديل الاسم والألوان والمهام والجوائز قبل النشر.",
    createdBy,
    createdAtMs: now,
    updatedAtMs: now,
  });
}

export const LAUNCH_SEASON1_EVENT_ID = "evt_season1_launch_202612";
const HIDDEN_LAUNCH_EVT_KEY = "nearfa-hidden-launch-evt-v1";

function isLaunchEventSuppressed(): boolean {
  try {
    return localStorage.getItem(HIDDEN_LAUNCH_EVT_KEY) === "1";
  } catch {
    return false;
  }
}

export function buildLaunchSeason1Event(): AppEventConfig {
  return normalizeEventConfig({
    id: LAUNCH_SEASON1_EVENT_ID,
    title: "حدث افتتاح الموسم الأول",
    subtitle: "موسم الإطلاق الرسمي مع النير باس حتى 2/1 — أنجز مهامك اليومية واجمع المفاتيح والصناديق.",
    eventType: "special",
    status: "published",
    visibility: "all",
    recurrence: "daily",
    featured: true,
    sortOrder: 0,
    startsAt: Date.UTC(2026, 11, 25, 0, 0, 0),
    endsAt: Date.UTC(2027, 1, 1, 23, 59, 59),
    theme: "terracotta",
    decor: {
      clouds: true,
      lanterns: true,
      shimmer: true,
      mascot: false,
      stars: true,
      ribbon: true,
      bannerStyle: "royal_arch",
      badgeText: "إطلاق الموسم · حتى 2/1",
      coverAsset: "chestEpic",
    },
    missions: [
      {
        id: "m_launch_story",
        title: "اقرأ قصة واحدة بلغتك",
        metric: "stories",
        target: 1,
        points: 30,
        bonusReward: { kind: "normalKey", amount: 2 },
        href: "/stories",
      },
      {
        id: "m_launch_words",
        title: "تعلّم 10 مفردات جديدة",
        metric: "words",
        target: 10,
        points: 30,
        bonusReward: { kind: "normalKey", amount: 2 },
        href: "/words",
      },
      {
        id: "m_launch_review",
        title: "أكمل جلسة مراجعة سريعة",
        metric: "reviews",
        target: 1,
        points: 30,
        bonusReward: { kind: "xp", amount: 40 },
        href: "/review",
      },
    ],
    milestones: [
      {
        id: "ms_launch_1",
        pointsRequired: 30,
        label: "3 مفاتيح",
        reward: { kind: "normalKey", amount: 3 },
      },
      {
        id: "ms_launch_2",
        pointsRequired: 60,
        label: "صندوق عادي",
        reward: { kind: "chestStandard", amount: 1 },
      },
      {
        id: "ms_launch_3",
        pointsRequired: 90,
        label: "صندوق إبك",
        reward: { kind: "chestEpic", amount: 1 },
      },
    ],
    devNotes: "حدث الافتتاح التلقائي للموسم الأول حتى 2/1.",
    createdBy: "system",
    createdAtMs: Date.UTC(2026, 11, 26, 0, 0, 0),
    updatedAtMs: Date.UTC(2026, 11, 26, 0, 0, 0),
  });
}

function mergeLaunchSeason1Event(events: AppEventConfig[]): AppEventConfig[] {
  if (isLaunchEventSuppressed()) return events;
  const hasPublishedGlobal = events.some(
    (e) => e.status === "published" && e.visibility === "all",
  );
  if (hasPublishedGlobal || events.some((e) => e.id === LAUNCH_SEASON1_EVENT_ID)) {
    return events;
  }
  return [buildLaunchSeason1Event(), ...events];
}

function readCachedEvents(): AppEventConfig[] {
  try {
    const raw = localStorage.getItem(EVENTS_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => normalizeEventConfig(item));
  } catch {
    return [];
  }
}

function writeCachedEvents(events: AppEventConfig[]): void {
  try {
    localStorage.setItem(EVENTS_CACHE_KEY, JSON.stringify(events));
  } catch {
    // ignore storage quota errors
  }
}

function readAllCachedProgress(): Record<string, UserEventProgress> {
  try {
    const raw = localStorage.getItem(EVENTS_PROGRESS_CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeAllCachedProgress(map: Record<string, UserEventProgress>): void {
  try {
    localStorage.setItem(EVENTS_PROGRESS_CACHE_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

function emptyProgress(eventId: string, userId = "local"): UserEventProgress {
  return {
    eventId,
    userId,
    joinedAt: 0,
    checkins: 0,
    claimedMissionIds: [],
    claimedMilestoneIds: [],
    earnedEventPoints: 0,
    updatedAtMs: Date.now(),
  };
}

function getEffectiveUid(user: AuthUser | null): string {
  return auth?.currentUser?.uid || user?.id || "local";
}

function canUseFirestore(scope = "app_events"): boolean {
  return Boolean(db && auth?.currentUser && !isFirestoreBlocked(scope));
}

function isEventVisibleToUser(ev: AppEventConfig, user: AuthUser | null): boolean {
  if (ev.status !== "published") return false;
  if (ev.visibility === "all") return true;
  if (ev.visibility === "single_user" && user) {
    const uid = auth?.currentUser?.uid || user.id || "";
    const email = (auth?.currentUser?.email || user.email || "").trim().toLowerCase();
    if (ev.targetUserId && uid && ev.targetUserId === uid) return true;
    if (ev.targetEmail && email && ev.targetEmail.toLowerCase() === email) return true;
  }
  return false;
}

export function resolveEventForToday(
  ev: AppEventConfig,
  nowMs = Date.now(),
): {
  effectiveEvent: AppEventConfig;
  cycleLabelAr: string;
  dayNumber: number;
  totalDays: number;
  cycleKey: string;
} {
  const mode: EventRecurrenceMode = ev.recurrence || "once";
  const d = new Date(nowMs);
  const todayKey = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;

  if (mode === "daily") {
    return {
      effectiveEvent: ev,
      cycleLabelAr: "يتكرر يومياً",
      dayNumber: 1,
      totalDays: 1,
      cycleKey: todayKey,
    };
  }

  if (mode === "weekly_rotating") {
    const elapsedDays = Math.max(0, Math.floor((nowMs - ev.startsAt) / 86_400_000));
    const dayNumber = (elapsedDays % 7) + 1;
    const sched = (ev.dailySchedules || []).find((s) => s.dayNumber === dayNumber);
    const effectiveMissions =
      sched && sched.missions.length > 0 ? sched.missions : ev.missions;
    return {
      effectiveEvent: {
        ...ev,
        missions: effectiveMissions,
      },
      cycleLabelAr: sched?.title
        ? `اليوم ${dayNumber} من 7 · ${sched.title}`
        : `اليوم ${dayNumber} من 7`,
      dayNumber,
      totalDays: 7,
      cycleKey: `${todayKey}:d${dayNumber}`,
    };
  }

  return {
    effectiveEvent: ev,
    cycleLabelAr: "",
    dayNumber: 1,
    totalDays: 1,
    cycleKey: "once",
  };
}

export function getCachedAppEvents(
  includeDevOnly = false,
  user: AuthUser | null = null,
): AppEventConfig[] {
  const all = mergeLaunchSeason1Event(
    readCachedEvents().sort(
      (a, b) => a.sortOrder - b.sortOrder || b.updatedAtMs - a.updatedAtMs,
    ),
  );
  if (includeDevOnly) return all;
  return all.filter((e) => isEventVisibleToUser(e, user));
}

export function getCachedEventProgress(
  eventId: string,
  user: AuthUser | null,
): UserEventProgress {
  const map = readAllCachedProgress();
  const key = `${getEffectiveUid(user)}:${eventId}`;
  return map[key] ?? emptyProgress(eventId, getEffectiveUid(user));
}

function saveCachedEventProgress(progress: UserEventProgress): void {
  const map = readAllCachedProgress();
  map[`${progress.userId}:${progress.eventId}`] = progress;
  writeAllCachedProgress(map);
  emitEventsChange();
}

function toFirestoreEventDoc(ev: AppEventConfig, isCreate: boolean) {
  return {
    id: ev.id,
    title: ev.title,
    subtitle: ev.subtitle,
    eventType: ev.eventType,
    status: ev.status,
    visibility: ev.visibility,
    targetUserId: ev.targetUserId || "",
    targetEmail: ev.targetEmail || "",
    targetUserName: ev.targetUserName || "",
    recurrence: ev.recurrence || "once",
    dailySchedules: (ev.dailySchedules || []).slice(0, 7).map((ds) => ({
      dayNumber: ds.dayNumber,
      title: ds.title || "",
      missions: ds.missions.map((m) => ({
        id: m.id,
        title: m.title,
        metric: m.metric,
        target: m.target,
        points: m.points,
        bonusReward: { kind: m.bonusReward.kind, amount: m.bonusReward.amount },
        href: m.href,
      })),
      ...(ds.bonusReward
        ? { bonusReward: { kind: ds.bonusReward.kind, amount: ds.bonusReward.amount } }
        : {}),
    })),
    featured: ev.featured,
    sortOrder: ev.sortOrder,
    startsAt: ev.startsAt,
    endsAt: ev.endsAt,
    theme: ev.theme,
    decor: {
      clouds: ev.decor.clouds,
      lanterns: ev.decor.lanterns,
      shimmer: ev.decor.shimmer,
      mascot: false,
      stars: Boolean(ev.decor.stars),
      ribbon: Boolean(ev.decor.ribbon),
      bannerStyle: ev.decor.bannerStyle || "classic",
      customFrom: ev.decor.customFrom || "",
      customTo: ev.decor.customTo || "",
      customAccent: ev.decor.customAccent || "",
      bannerImageUrl: ev.decor.bannerImageUrl || "",
      badgeText: ev.decor.badgeText,
      coverAsset: ev.decor.coverAsset,
    },
    ...(ev.collective
      ? {
          collective: {
            enabled: Boolean(ev.collective.enabled),
            metric: ev.collective.metric,
            globalTarget: Math.max(1, Math.floor(ev.collective.globalTarget)),
            minUserContribution: Math.max(0, Math.floor(ev.collective.minUserContribution)),
            reward: {
              kind: ev.collective.reward.kind,
              amount:
                ev.collective.reward.kind === "none"
                  ? 0
                  : Math.max(1, Math.floor(ev.collective.reward.amount || 1)),
            },
          },
        }
      : {}),
    missions: ev.missions.map((m) => ({
      id: m.id,
      title: m.title,
      metric: m.metric,
      target: m.target,
      points: m.points,
      bonusReward: {
        kind: m.bonusReward.kind,
        amount: m.bonusReward.amount,
      },
      href: m.href,
    })),
    milestones: ev.milestones.map((ms) => ({
      id: ms.id,
      metric: ms.metric || "points",
      pointsRequired: ms.pointsRequired,
      label: ms.label,
      ...(ms.targetPath ? { targetPath: ms.targetPath } : {}),
      reward: {
        kind: ms.reward.kind,
        amount: ms.reward.amount,
      },
    })),
    devNotes: ev.devNotes,
    createdBy: ev.createdBy,
    createdAtMs: ev.createdAtMs,
    updatedAtMs: ev.updatedAtMs,
    ...(isCreate ? { createdAt: serverTimestamp() } : {}),
    updatedAt: serverTimestamp(),
  };
}

const UNSYNCED_EVENTS_KEY = "nearfa-app-events-unsynced-v1";

function readUnsyncedEventIds(): Set<string> {
  try {
    const raw = localStorage.getItem(UNSYNCED_EVENTS_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return new Set(Array.isArray(arr) ? arr.filter((x) => typeof x === "string") : []);
  } catch {
    return new Set();
  }
}

function setEventUnsynced(eventId: string, unsynced: boolean): void {
  try {
    const ids = readUnsyncedEventIds();
    if (unsynced) ids.add(eventId);
    else ids.delete(eventId);
    localStorage.setItem(UNSYNCED_EVENTS_KEY, JSON.stringify(Array.from(ids)));
  } catch {
    // ignore
  }
}

export function getUnsyncedEventIds(): string[] {
  return Array.from(readUnsyncedEventIds());
}

function formatCloudErrorAr(err: unknown): string {
  const code =
    typeof err === "object" && err !== null && "code" in err
      ? String((err as { code?: unknown }).code)
      : "";
  const msg = err instanceof Error ? err.message : String(err ?? "");
  if (
    code === "permission-denied" ||
    /missing or insufficient permissions|insufficient permissions|permission[-_ ]denied/i.test(msg)
  ) {
    return "تعذّرت المزامنة السحابية مؤقتاً؛ بياناتك محفوظة محلياً بأمان.";
  }
  if (code === "invalid-argument") {
    return "بيانات الحدث تحتوي على حقل غير صالح في المزامنة.";
  }
  if (isFirestoreQuotaExceeded(err)) {
    return "الخدمة مزدحمة مؤقتاً الآن؛ تم حفظ تقدّمك محلياً وسيتم التحديث لاحقاً.";
  }
  if (/[\u0600-\u06FF]/.test(msg) && !/firebaseerror|firestore/i.test(msg)) {
    return `تعذرت المزامنة السحابية: ${msg.slice(0, 120)}`;
  }
  return "تعذرت المزامنة السحابية مؤقتاً.";
}

function readEventsLastSyncMs(): number {
  try {
    return Math.max(0, Number(localStorage.getItem(EVENTS_SYNC_AT_KEY)) || 0);
  } catch {
    return 0;
  }
}

function writeEventsLastSyncMs(ts = Date.now()): void {
  try {
    localStorage.setItem(EVENTS_SYNC_AT_KEY, String(ts));
  } catch {
    // ignore
  }
}

function readProgressSyncAtMap(): Record<string, number> {
  try {
    const raw = localStorage.getItem(EVENTS_PROGRESS_SYNC_AT_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === "object" ? (parsed as Record<string, number>) : {};
  } catch {
    return {};
  }
}

function writeProgressSyncAt(key: string, ts = Date.now()): void {
  try {
    const map = readProgressSyncAtMap();
    map[key] = ts;
    localStorage.setItem(EVENTS_PROGRESS_SYNC_AT_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

async function invalidatePublicEventsServerCacheClient(): Promise<void> {
  try {
    const fb = auth?.currentUser;
    if (!fb) return;
    const token = await fb.getIdToken().catch(() => null);
    if (!token) return;
    await fetch("/api/public/events/invalidate", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    // non-fatal
  }
}

export async function listAppEvents(
  user: AuthUser | null,
  adminMode = false,
  forceCloud = false,
): Promise<{ events: AppEventConfig[]; source: "cloud" | "local" }> {
  const isDev = adminMode && isDeveloperAdmin(user);
  const cached = getCachedAppEvents(isDev, user);

  const signals = !forceCloud ? await fetchSyncSignals(false).catch(() => null) : null;
  const signalAdvanced = signals ? hasSignalAdvanced(signals, "events") : false;
  const lastSync = readEventsLastSyncMs();

  if (
    !forceCloud &&
    !signalAdvanced &&
    lastSync > 0 &&
    Date.now() - lastSync < EVENTS_SYNC_TTL_MS
  ) {
    return { events: cached, source: "local" };
  }

  // Non-dev users read public events via the shared Express cache first (0 direct Firestore reads).
  if (!isDev) {
    try {
      const ctrl = new AbortController();
      const timer = window.setTimeout(() => ctrl.abort(), 3500);
      try {
        const res = await fetch("/api/public/events", {
          signal: ctrl.signal,
          cache: forceCloud || signalAdvanced ? "no-store" : "default",
        });
        const ct = res.headers.get("content-type") || "";
        if (res.ok && ct.includes("application/json")) {
          const json = (await res.json()) as {
            ok?: boolean;
            docs?: Array<{ id?: string; data?: Partial<AppEventConfig> }>;
          };
          if (json?.ok && Array.isArray(json.docs)) {
            const cloudList: AppEventConfig[] = [];
            const cloudIds = new Set<string>();
            for (const row of json.docs) {
              if (!row?.id || cloudIds.has(row.id)) continue;
              const normalized = normalizeEventConfig({ ...(row.data ?? {}), id: row.id });
              cloudIds.add(normalized.id);
              if (isEventVisibleToUser(normalized, user)) {
                cloudList.push(normalized);
              }
            }
            cloudList.sort((a, b) => a.sortOrder - b.sortOrder || b.updatedAtMs - a.updatedAtMs);
            writeCachedEvents(cloudList);
            writeEventsLastSyncMs(Date.now());
            if (signals && signalAdvanced) {
              acknowledgeSignalVersion("events", getChannelVersion(signals, "events"));
            }
            const visibleResult = mergeLaunchSeason1Event(cloudList);
            return {
              events: visibleResult.filter((e) => isEventVisibleToUser(e, user)),
              source: "cloud",
            };
          }
        }
      } finally {
        window.clearTimeout(timer);
      }
    } catch {
      // fall through to Firestore fallback if server cache is unavailable
    }
  }

  if (!canUseFirestore()) {
    return { events: cached, source: "local" };
  }

  try {
    const cloudList: AppEventConfig[] = [];
    const cloudIds = new Set<string>();
    const addDocs = (snap: Awaited<ReturnType<typeof getDocs>>) => {
      snap.forEach((d) => {
        if (cloudIds.has(d.id)) return;
        const data = d.data() as Partial<AppEventConfig>;
        const normalized = normalizeEventConfig({ ...data, id: d.id });
        cloudIds.add(normalized.id);
        if (isDev || isEventVisibleToUser(normalized, user)) {
          cloudList.push(normalized);
        }
      });
    };

    if (isDev && hasFirebaseCloudAccess(auth.currentUser)) {
      const snap = await getDocs(
        query(collection(db, APP_EVENTS_COLLECTION), limit(30)),
      );
      addDocs(snap);
    } else {
      const publicSnap = await getDocs(
        query(
          collection(db, APP_EVENTS_COLLECTION),
          where("status", "==", "published"),
          where("visibility", "==", "all"),
          limit(30),
        ),
      );
      addDocs(publicSnap);

      const fb = auth.currentUser;
      if (fb && hasFirebaseCloudAccess(fb)) {
        const targetedSnap = await getDocs(
          query(
            collection(db, APP_EVENTS_COLLECTION),
            where("status", "==", "published"),
            where("visibility", "==", "single_user"),
            where("targetUserId", "==", fb.uid),
            limit(10),
          ),
        ).catch((err) => {
          recordFirestoreError(err, "app_events");
          return null;
        });
        if (targetedSnap) addDocs(targetedSnap);
      }
    }

    // Preserve any locally-saved events that have not yet synced to Firestore so they NEVER disappear
    const unsynced = readUnsyncedEventIds();
    if (isDev && unsynced.size > 0) {
      for (const localEv of readCachedEvents()) {
        if (unsynced.has(localEv.id) && !cloudIds.has(localEv.id)) {
          cloudList.push(localEv);
        }
      }
    }

    cloudList.sort((a, b) => a.sortOrder - b.sortOrder || b.updatedAtMs - a.updatedAtMs);
    writeCachedEvents(cloudList);
    writeEventsLastSyncMs(Date.now());
    if (signals && signalAdvanced) {
      acknowledgeSignalVersion("events", getChannelVersion(signals, "events"));
    }
    const visibleResult = mergeLaunchSeason1Event(cloudList);
    return { events: isDev ? visibleResult : visibleResult.filter((e) => isEventVisibleToUser(e, user)), source: "cloud" };
  } catch (err) {
    recordFirestoreError(err, "app_events");
    return { events: cached, source: "local" };
  }
}

export async function saveAppEvent(
  user: AuthUser | null,
  input: AppEventConfig,
): Promise<{ event: AppEventConfig; source: "cloud" | "local"; errorMessage?: string }> {
  if (!isDeveloperAdmin(user)) {
    throw new Error("هذه الصلاحية مخصصة لمطوّر التطبيق فقط.");
  }
  const now = Date.now();
  const existingLocal = readCachedEvents().find((e) => e.id === input.id);
  const uid = getEffectiveUid(user);
  const normalized = normalizeEventConfig({
    ...input,
    createdBy: existingLocal?.createdBy || input.createdBy || uid,
    createdAtMs: existingLocal?.createdAtMs || input.createdAtMs || now,
    updatedAtMs: now,
  });

  // Always update local cache immediately for instant UI responsiveness
  const nextLocal = [
    normalized,
    ...readCachedEvents().filter((e) => e.id !== normalized.id),
  ].sort((a, b) => a.sortOrder - b.sortOrder || b.updatedAtMs - a.updatedAtMs);
  writeCachedEvents(nextLocal);
  setEventUnsynced(normalized.id, true);
  emitEventsChange();

  if (!db) {
    return { event: normalized, source: "local", errorMessage: "اتصال قاعدة البيانات غير مفعّل." };
  }
  if (!auth?.currentUser) {
    return { event: normalized, source: "local", errorMessage: "سجّل دخولك بحساب المطوّر للمزامنة السحابية." };
  }
  if (isFirestoreQuotaCooldownActive()) {
    return { event: normalized, source: "local", errorMessage: "تم بلوغ حد Firestore المؤقت — سيتزامن لاحقاً." };
  }

  try {
    const ref = doc(db, APP_EVENTS_COLLECTION, normalized.id);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const serverData = snap.data() as Partial<AppEventConfig>;
      const mergedEv = normalizeEventConfig({
        ...normalized,
        createdBy:
          typeof serverData.createdBy === "string" && serverData.createdBy
            ? serverData.createdBy
            : normalized.createdBy,
        createdAtMs:
          typeof serverData.createdAtMs === "number" && serverData.createdAtMs >= 0
            ? Math.floor(serverData.createdAtMs)
            : normalized.createdAtMs,
      });
      await setDoc(ref, toFirestoreEventDoc(mergedEv, false), { merge: true });
      setEventUnsynced(mergedEv.id, false);
      const updatedLocal = [
        mergedEv,
        ...readCachedEvents().filter((e) => e.id !== mergedEv.id),
      ].sort((a, b) => a.sortOrder - b.sortOrder || b.updatedAtMs - a.updatedAtMs);
      writeCachedEvents(updatedLocal);
      emitEventsChange();
      void invalidatePublicEventsServerCacheClient();
      if (mergedEv.status === "published" && mergedEv.visibility === "all") {
        void bumpSyncSignal("events");
      }
      return { event: mergedEv, source: "cloud" };
    }

    await setDoc(ref, toFirestoreEventDoc(normalized, true), { merge: false });
    setEventUnsynced(normalized.id, false);
    void invalidatePublicEventsServerCacheClient();
    if (normalized.status === "published" && normalized.visibility === "all") {
      void bumpSyncSignal("events");
    }
    return { event: normalized, source: "cloud" };
  } catch (err) {
    if (isFirestoreQuotaExceeded(err)) {
      markFirestoreQuotaExceeded();
    }
    console.warn("Event cloud save fallback to local cache:", err);
    return { event: normalized, source: "local", errorMessage: formatCloudErrorAr(err) };
  }
}

export async function deleteAppEvent(
  user: AuthUser | null,
  eventId: string,
): Promise<{ source: "cloud" | "local" }> {
  if (!isDeveloperAdmin(user)) {
    throw new Error("هذه الصلاحية مخصصة لمطوّر التطبيق فقط.");
  }
  if (eventId === LAUNCH_SEASON1_EVENT_ID) {
    try {
      localStorage.setItem(HIDDEN_LAUNCH_EVT_KEY, "1");
    } catch {
      // ignore
    }
  }
  const nextLocal = readCachedEvents().filter((e) => e.id !== eventId);
  writeCachedEvents(nextLocal);
  setEventUnsynced(eventId, false);
  emitEventsChange();

  if (!canUseFirestore()) {
    return { source: "local" };
  }

  try {
    await deleteDoc(doc(db, APP_EVENTS_COLLECTION, eventId));
    void invalidatePublicEventsServerCacheClient();
    return { source: "cloud" };
  } catch (err) {
    if (isFirestoreQuotaExceeded(err)) {
      markFirestoreQuotaExceeded();
    }
    return { source: "local" };
  }
}

export async function loadUserEventProgress(
  user: AuthUser | null,
  eventId: string,
  forceCloud = false,
): Promise<UserEventProgress> {
  const cached = getCachedEventProgress(eventId, user);
  const fb = auth?.currentUser;
  const uid = fb?.uid;
  // Firestore rules allow any signed-in user (`isSignedIn()`) to read/write their own event progress.
  if (!canUseFirestore("app_events_progress") || !uid) return cached;
  if (
    eventId === LAUNCH_SEASON1_EVENT_ID &&
    !readCachedEvents().some((e) => e.id === LAUNCH_SEASON1_EVENT_ID)
  ) {
    return cached;
  }

  const syncKey = `${uid}:${eventId}`;
  const lastSync = readProgressSyncAtMap()[syncKey] ?? 0;
  if (!forceCloud && lastSync > 0 && Date.now() - lastSync < EVENTS_PROGRESS_SYNC_TTL_MS) {
    return cached;
  }

  try {
    const snap = await getDoc(doc(db, APP_EVENTS_COLLECTION, eventId, "progress", uid));
    writeProgressSyncAt(syncKey, Date.now());
    if (!snap.exists()) return cached;
    const data = snap.data() as Partial<UserEventProgress>;
    const mergedContribution = Math.max(
      typeof cached.contribution === "number" ? cached.contribution : 0,
      typeof data.contribution === "number" ? Math.max(0, Math.floor(data.contribution)) : 0,
    );
    const merged: UserEventProgress = {
      eventId,
      userId: uid,
      joinedAt: Math.max(cached.joinedAt, Number(data.joinedAt) || 0),
      checkins: Math.max(cached.checkins, Number(data.checkins) || 0),
      claimedMissionIds: Array.from(
        new Set([
          ...cached.claimedMissionIds,
          ...(Array.isArray(data.claimedMissionIds) ? data.claimedMissionIds : []),
        ]),
      ).slice(0, 20),
      claimedMilestoneIds: Array.from(
        new Set([
          ...cached.claimedMilestoneIds,
          ...(Array.isArray(data.claimedMilestoneIds) ? data.claimedMilestoneIds : []),
        ]),
      ).slice(0, 10),
      earnedEventPoints: Math.max(
        cached.earnedEventPoints,
        Number(data.earnedEventPoints) || 0,
      ),
      ...(mergedContribution > 0 || typeof data.contribution === "number" || typeof cached.contribution === "number"
        ? { contribution: mergedContribution }
        : {}),
      ...(typeof data.qualified === "boolean" || typeof cached.qualified === "boolean"
        ? { qualified: Boolean(cached.qualified || data.qualified) }
        : {}),
      updatedAtMs: Date.now(),
    };
    saveCachedEventProgress(merged);
    return merged;
  } catch (err) {
    recordFirestoreError(err, "app_events_progress");
    return cached;
  }
}

async function persistUserEventProgress(progress: UserEventProgress): Promise<void> {
  saveCachedEventProgress(progress);
  const fb = auth?.currentUser;
  const uid = fb?.uid;
  // Firestore rules allow any signed-in user (`isSignedIn()`) to write their own event progress.
  if (!canUseFirestore("app_events_progress") || !uid) return;
  if (
    progress.eventId === LAUNCH_SEASON1_EVENT_ID &&
    !readCachedEvents().some((e) => e.id === LAUNCH_SEASON1_EVENT_ID)
  ) {
    return;
  }

  try {
    const ref = doc(db, APP_EVENTS_COLLECTION, progress.eventId, "progress", uid);
    await setDoc(ref, {
      eventId: progress.eventId,
      userId: uid,
      joinedAt: progress.joinedAt,
      checkins: Math.min(10000, Math.max(0, Math.floor(progress.checkins))),
      claimedMissionIds: progress.claimedMissionIds.slice(0, 20),
      claimedMilestoneIds: progress.claimedMilestoneIds.slice(0, 10),
      earnedEventPoints: Math.min(100000, Math.max(0, Math.floor(progress.earnedEventPoints))),
      ...(typeof progress.contribution === "number"
        ? { contribution: Math.min(1_000_000, Math.max(0, Math.floor(progress.contribution))) }
        : {}),
      ...(typeof progress.qualified === "boolean" ? { qualified: progress.qualified } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    recordFirestoreError(err, "app_events_progress");
  }
}

/**
 * Compresses any phone image (free aspect ratio) to a Firestore-safe data URL.
 */
export async function compressEventBannerImage(
  file: File,
  maxSide = 960,
  maxChars = 250_000,
): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("اختر ملف صورة صالح من الهاتف.");
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error("حجم الصورة كبير جداً (الحد الأقصى 15MB).");
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("تعذّر قراءة الصورة."));
      el.src = objectUrl;
    });
    const ratio = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
    let w = Math.max(1, Math.round(img.width * ratio));
    let h = Math.max(1, Math.round(img.height * ratio));
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("تعذّر ضغط الصورة في هذا المتصفح.");

    for (let attempt = 0; attempt < 5; attempt++) {
      canvas.width = w;
      canvas.height = h;
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      const quality = Math.max(0.45, 0.78 - attempt * 0.08);
      const webp = canvas.toDataURL("image/webp", quality);
      if (webp.startsWith("data:image/webp;base64,") && webp.length <= maxChars) {
        return webp;
      }
      const jpeg = canvas.toDataURL("image/jpeg", quality);
      if (jpeg.length <= maxChars) {
        return jpeg;
      }
      w = Math.max(240, Math.round(w * 0.8));
      h = Math.max(160, Math.round(h * 0.8));
    }
    throw new Error("الصورة كبيرة جداً بعد الضغط — جرّب صورة أصغر.");
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Lightweight helper that pushes the current signed-in user's contribution to Firestore
 * without running a collective aggregation query. Ideal for Home / background sync.
 */
function readContribPushMap(): Record<string, number> {
  try {
    const raw = localStorage.getItem(EVENT_CONTRIB_PUSH_AT_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as Record<string, number>) : {};
  } catch {
    return {};
  }
}

function writeContribPushAt(key: string, ts: number): void {
  try {
    const map = readContribPushMap();
    map[key] = ts;
    localStorage.setItem(EVENT_CONTRIB_PUSH_AT_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export async function pushCollectiveContributionIfNeeded(
  ev: AppEventConfig,
  summary: LearningSummary,
  currentProgress: UserEventProgress,
): Promise<boolean> {
  const col = ev.collective;
  if (!col || !col.enabled) return false;
  const uid = auth?.currentUser?.uid;
  if (!uid || !canUseFirestore("app_events_progress")) return false;
  const eventExistsInCloud = !(
    ev.id === LAUNCH_SEASON1_EVENT_ID &&
    !readCachedEvents().some((e) => e.id === LAUNCH_SEASON1_EVENT_ID)
  );
  if (!eventExistsInCloud) return false;

  const myValue = Math.max(
    0,
    Math.floor(computeEventMetricValue(col.metric, summary, currentProgress.checkins)),
  );
  const myQualified = myValue >= Math.max(0, col.minUserContribution);
  const prevValue = currentProgress.contribution ?? -1;
  const newlyQualified = myQualified && currentProgress.qualified !== true;
  if (myValue <= prevValue && !newlyQualified) {
    return false;
  }

  const nextContribution = Math.max(myValue, currentProgress.contribution ?? 0);
  const updated: UserEventProgress = {
    ...currentProgress,
    userId: uid,
    joinedAt: currentProgress.joinedAt || (nextContribution > 0 ? Date.now() : 0),
    contribution: nextContribution,
    qualified: myQualified,
    updatedAtMs: Date.now(),
  };

  // Persist locally immediately so UI stays up-to-date, while throttling cloud writes to 30m per event
  const pushKey = `${uid}:${ev.id}`;
  const lastPushAt = Number(readContribPushMap()[pushKey] || 0);
  if (!newlyQualified && lastPushAt > 0 && Date.now() - lastPushAt < EVENT_CONTRIB_PUSH_COOLDOWN_MS) {
    saveCachedEventProgress(updated);
    return false;
  }

  writeContribPushAt(pushKey, Date.now());
  await persistUserEventProgress(updated);
  return true;
}

export async function syncAndLoadCollectiveStats(
  _user: AuthUser | null,
  ev: AppEventConfig,
  summary: LearningSummary,
  currentProgress: UserEventProgress,
  forceRefresh = false,
): Promise<CollectiveStats> {
  const col = ev.collective;
  if (!col || !col.enabled) {
    return { total: 0, participantsCount: 0, qualifiedCount: 0, myContribution: 0, myQualified: false };
  }
  const minRequired = Math.max(0, col.minUserContribution);
  const myValue = Math.max(
    0,
    Math.floor(computeEventMetricValue(col.metric, summary, currentProgress.checkins)),
  );
  const myQualified = myValue >= minRequired;
  const uid = auth?.currentUser?.uid;

  // Push our own contribution (throttled to 30m per event) without bypassing cached collective totals.
  const prevContribution = Math.max(0, currentProgress.contribution ?? 0);
  await pushCollectiveContributionIfNeeded(ev, summary, currentProgress);

  let cachedStats: {
    at: number;
    total: number;
    participantsCount: number;
    qualifiedCount: number;
    isErrorCooldown?: boolean;
  } | null = null;
  if (!forceRefresh) {
    try {
      const raw = localStorage.getItem(`${COLLECTIVE_STATS_CACHE_PREFIX}${ev.id}`);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          at?: unknown;
          total?: unknown;
          participantsCount?: unknown;
          qualifiedCount?: unknown;
          isErrorCooldown?: unknown;
        };
        const ttl = parsed.isErrorCooldown ? COLLECTIVE_STATS_ERR_COOLDOWN_MS : COLLECTIVE_STATS_TTL_MS;
        if (typeof parsed.at === "number" && Date.now() - parsed.at < ttl) {
          cachedStats = {
            at: parsed.at,
            total: Math.max(0, Number(parsed.total) || 0),
            participantsCount: Math.max(0, Number(parsed.participantsCount) || 0),
            qualifiedCount: Math.max(0, Number(parsed.qualifiedCount) || 0),
            isErrorCooldown: Boolean(parsed.isErrorCooldown),
          };
        }
      }
    } catch {
      // ignore storage errors
    }
  }

  const myDelta = Math.max(0, myValue - prevContribution);
  let total = Math.max(myValue, (cachedStats?.total ?? 0) + (cachedStats ? myDelta : 0));
  let participantsCount = Math.max(myValue > 0 ? 1 : 0, cachedStats?.participantsCount ?? 0);
  let qualifiedCount = Math.max(myQualified ? 1 : 0, cachedStats?.qualifiedCount ?? 0);

  const eventExistsInCloud = !(
    ev.id === LAUNCH_SEASON1_EVENT_ID &&
    !readCachedEvents().some((e) => e.id === LAUNCH_SEASON1_EVENT_ID)
  );
  if (
    eventExistsInCloud &&
    canUseFirestore("app_events_progress") &&
    Boolean(uid) &&
    !cachedStats
  ) {
    const colRef = collection(db, APP_EVENTS_COLLECTION, ev.id, "progress");
    const saveStatsCache = (t: number, p: number, q: number, isErrorCooldown = false) => {
      try {
        localStorage.setItem(
          `${COLLECTIVE_STATS_CACHE_PREFIX}${ev.id}`,
          JSON.stringify({ at: Date.now(), total: t, participantsCount: p, qualifiedCount: q, isErrorCooldown }),
        );
      } catch {
        // ignore storage errors
      }
    };

    try {
      // Use Firestore server-side aggregation so participants are counted with minimal read units.
      const contribQuery = query(colRef, where("contribution", ">", 0));
      const qualifiedQuery = query(colRef, where("qualified", "==", true));
      const [aggSnap, qualSnap] = await Promise.all([
        getAggregateFromServer(contribQuery, {
          totalContribution: sum("contribution"),
          participants: count(),
        }),
        getCountFromServer(qualifiedQuery),
      ]);
      const aggData = aggSnap.data();
      total = Math.max(myValue, Math.floor(Number(aggData.totalContribution) || 0));
      participantsCount = Math.max(
        myValue > 0 ? 1 : 0,
        Math.floor(Number(aggData.participants) || 0),
      );
      qualifiedCount = Math.max(
        myQualified ? 1 : 0,
        Math.floor(Number(qualSnap.data().count) || 0),
      );
      saveStatsCache(total, participantsCount, qualifiedCount);
    } catch (aggErr) {
      // Safe bounded fallback capped at 60 docs + 60m error cooldown to prevent repeated expensive scans.
      try {
        const snap = await getDocs(
          query(colRef, where("contribution", ">", 0), limit(60)),
        );
        let aggTotal = 0;
        let aggParticipants = 0;
        let aggQualified = 0;
        let sawSelf = false;
        snap.forEach((d) => {
          const data = d.data() as Partial<UserEventProgress>;
          const c = Math.max(0, Number(data.contribution) || 0);
          const q = Boolean(data.qualified) || c >= minRequired;
          if (d.id === uid) {
            sawSelf = true;
            const selfC = Math.max(c, myValue);
            aggTotal += selfC;
            if (selfC > 0) aggParticipants += 1;
            if (selfC >= minRequired) aggQualified += 1;
          } else {
            aggTotal += c;
            if (c > 0) aggParticipants += 1;
            if (q && c > 0) aggQualified += 1;
          }
        });
        if (!sawSelf && myValue > 0) {
          aggTotal += myValue;
          aggParticipants += 1;
          if (myQualified) aggQualified += 1;
        }
        total = aggTotal;
        participantsCount = aggParticipants;
        qualifiedCount = aggQualified;
        saveStatsCache(total, participantsCount, qualifiedCount, true);
      } catch (err) {
        saveStatsCache(total, participantsCount, qualifiedCount, true);
        recordFirestoreError(err ?? aggErr, "app_events_progress");
      }
    }
  }

  return { total, participantsCount, qualifiedCount, myContribution: myValue, myQualified };
}

export interface GrantedRewardSummary {
  labelAr: string;
  rewardKind: EventRewardKind;
  xpGranted: number;
  chestLoot?: ChestLootOutcome;
}

export function grantEventRewardNow(reward: EventRewardSpec): GrantedRewardSummary {
  if (!reward || reward.kind === "none" || reward.amount <= 0) {
    return { labelAr: "", rewardKind: "none", xpGranted: 0 };
  }
  const amount = Math.max(1, Math.floor(reward.amount));

  if (
    reward.kind === "chestStandard" ||
    reward.kind === "chestEpic" ||
    reward.kind === "chestGolden"
  ) {
    const tier =
      reward.kind === "chestGolden"
        ? "golden"
        : reward.kind === "chestEpic"
          ? "epic"
          : "standard";
    const keysState = readAndSyncStageKeys();
    const loot = rollMysteryChestLoot(tier, keysState.keys);
    if (loot.xpGranted > 0) addAccountBonusXp(loot.xpGranted);
    if (loot.normalKeysGranted > 0) addNormalKeys(loot.normalKeysGranted);
    if (loot.goldenKeysGranted > 0) addGoldenKeys(loot.goldenKeysGranted);
    if (loot.gemsGranted > 0) addGems(loot.gemsGranted);
    return {
      labelAr: loot.items.join(" · "),
      rewardKind: reward.kind,
      xpGranted: loot.xpGranted,
      chestLoot: loot,
    };
  }

  switch (reward.kind) {
    case "xp":
      addAccountBonusXp(amount);
      return { labelAr: `+${amount} XP`, rewardKind: "xp", xpGranted: amount };
    case "normalKey":
      addNormalKeys(amount);
      return {
        labelAr: amount === 1 ? "+1 مفتاح عادي" : `+${amount} مفاتيح عادية`,
        rewardKind: "normalKey",
        xpGranted: 0,
      };
    case "goldenKey":
      addGoldenKeys(amount);
      return {
        labelAr: amount === 1 ? "+1 مفتاح ذهبي" : `+${amount} مفاتيح ذهبية`,
        rewardKind: "goldenKey",
        xpGranted: 0,
      };
    case "gem":
      addGems(amount);
      return {
        labelAr: amount === 1 ? "+1 جوهرة" : `+${amount} جواهر`,
        rewardKind: "gem",
        xpGranted: 0,
      };
    case "cardGreen":
      addVouchers(amount);
      grantNirPassCardCharges({ reroll: amount });
      return {
        labelAr: formatEventRewardLabel(reward),
        rewardKind: reward.kind,
        xpGranted: 0,
      };
    case "cardRed":
      addVouchers(amount);
      grantNirPassCardCharges({ boost: amount });
      return {
        labelAr: formatEventRewardLabel(reward),
        rewardKind: reward.kind,
        xpGranted: 0,
      };
    case "cardGold":
      addVouchers(amount);
      grantNirPassCardCharges({ goldBoost: amount });
      return {
        labelAr: formatEventRewardLabel(reward),
        rewardKind: reward.kind,
        xpGranted: 0,
      };
    default:
      return { labelAr: "", rewardKind: "none", xpGranted: 0 };
  }
}

export async function joinAppEvent(
  user: AuthUser | null,
  eventId: string,
): Promise<UserEventProgress> {
  const current = await loadUserEventProgress(user, eventId);
  const next: UserEventProgress = {
    ...current,
    userId: getEffectiveUid(user),
    joinedAt: current.joinedAt || Date.now(),
    updatedAtMs: Date.now(),
  };
  await persistUserEventProgress(next);
  emitEventsChange();
  return next;
}

export async function recordEventCheckin(
  user: AuthUser | null,
  eventId: string,
): Promise<UserEventProgress> {
  const current = await loadUserEventProgress(user, eventId);
  const next: UserEventProgress = {
    ...current,
    userId: getEffectiveUid(user),
    joinedAt: current.joinedAt || Date.now(),
    checkins: current.checkins + 1,
    updatedAtMs: Date.now(),
  };
  await persistUserEventProgress(next);
  emitEventsChange();
  return next;
}

export async function claimEventMission(
  user: AuthUser | null,
  ev: AppEventConfig,
  mission: EventMissionConfig,
): Promise<{ progress: UserEventProgress; granted: GrantedRewardSummary }> {
  const current = await loadUserEventProgress(user, ev.id);
  if (current.claimedMissionIds.includes(mission.id)) {
    throw new Error("تم استلام هذه المهمة بالفعل.");
  }

  const granted = grantEventRewardNow(mission.bonusReward);
  const next: UserEventProgress = {
    ...current,
    userId: getEffectiveUid(user),
    joinedAt: current.joinedAt || Date.now(),
    claimedMissionIds: [...current.claimedMissionIds, mission.id].slice(0, 20),
    earnedEventPoints: current.earnedEventPoints + Math.max(0, mission.points),
    updatedAtMs: Date.now(),
  };
  await persistUserEventProgress(next);
  emitEventsChange();
  return { progress: next, granted };
}

export async function claimEventMilestone(
  user: AuthUser | null,
  ev: AppEventConfig,
  milestone: EventMilestoneConfig,
  summary?: LearningSummary,
): Promise<{ progress: UserEventProgress; granted: GrantedRewardSummary }> {
  const current = await loadUserEventProgress(user, ev.id);
  if (current.claimedMilestoneIds.includes(milestone.id)) {
    throw new Error("تم استلام هذه المكافأة بالفعل.");
  }
  const metric = milestone.metric || "points";
  if (metric === "points") {
    if (current.earnedEventPoints < milestone.pointsRequired) {
      throw new Error("لم تصل إلى النقاط المطلوبة بعد.");
    }
  } else if (summary) {
    const val = computeEventMetricValue(metric, summary, current.checkins);
    if (val < milestone.pointsRequired) {
      throw new Error("لم تكمل المطلوب لهذه المرحلة بعد.");
    }
  }

  const granted = grantEventRewardNow(milestone.reward);
  const next: UserEventProgress = {
    ...current,
    userId: getEffectiveUid(user),
    joinedAt: current.joinedAt || Date.now(),
    claimedMilestoneIds: [...current.claimedMilestoneIds, milestone.id].slice(0, 10),
    updatedAtMs: Date.now(),
  };
  await persistUserEventProgress(next);
  emitEventsChange();
  return { progress: next, granted };
}
