import { useCallback, useEffect, useState } from "react";

export const MAX_KEYS = 15;
export const COMPENSATION_MAX_KEYS = 60;
export const MAX_GOLDEN_KEYS = 10;
export const FREE_KEYS_CAP = 9;
export const INITIAL_KEYS = 9;
export const INITIAL_GOLDEN_KEYS = 2;
export const STAGE_UNLOCK_COST = 3;
export const MAX_UNPLAYED_UNLOCKED_STAGES = 2;
export const FREE_KEY_INTERVAL_MS = 15 * 60 * 1000;

export const COMPENSATION_NORMAL_KEYS = 60;
export const COMPENSATION_GOLDEN_KEYS = 0;
export const COMPENSATION_CLAIM_KEY = "nearfa-update-gift-60keys-20261223-v2";
// 3-day window covering Dec 23 through Dec 26, 2026
export const COMPENSATION_START_MS = Date.UTC(2026, 11, 23, 0, 0, 0);
export const COMPENSATION_END_MS = Date.UTC(2026, 11, 26, 23, 59, 59);

export const STAGE_KEYS_STORAGE_KEY = "nearfa-stage-keys-v2";
const LEGACY_STAGE_KEYS_STORAGE_KEY = "nearfa-stage-keys-v1";
const PATH_PROGRESS_STORAGE_KEY = "lugha-path";
export const STAGE_KEYS_EVENT = "nearfa-stage-keys-change";

export interface DailyTop300ClaimRecord {
  normalClaimed?: boolean;
  goldenTierGranted?: number;
  lastRank?: number;
}

export type VoucherColor = "green" | "red" | "yellow";

export interface StageKeysStoreState {
  keys: number;
  goldenKeys: number;
  gems: number;
  vouchers?: number;
  vouchersGreen?: number;
  vouchersRed?: number;
  vouchersYellow?: number;
  lastFreeKeyAt: number;
  unlockedByLang: Record<string, number[]>;
  dailyTop300Claims: Record<string, DailyTop300ClaimRecord>;
}

export interface RankRewardResult {
  normalGranted: number;
  goldenGranted: number;
  rank: number;
}

function emitKeysChange() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(STAGE_KEYS_EVENT));
  }
}

export function getLocalAdDateKey(now = Date.now()): string {
  const d = new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function clampKeys(val: unknown, fallback = 0): number {
  const n = Math.floor(Number(val));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(COMPENSATION_MAX_KEYS, Math.max(0, n));
}

function clampGoldenKeys(val: unknown, fallback = 0): number {
  const n = Math.floor(Number(val));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(MAX_GOLDEN_KEYS, Math.max(0, n));
}

function clampGems(val: unknown, fallback = 0): number {
  const n = Math.floor(Number(val));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(9999, Math.max(0, n));
}

function sanitizeUnlockedByLang(raw: unknown): Record<string, number[]> {
  if (!raw || typeof raw !== "object") return {};
  const result: Record<string, number[]> = {};
  for (const [lang, arr] of Object.entries(raw as Record<string, unknown>)) {
    if (!Array.isArray(arr)) continue;
    const valid = Array.from(
      new Set(
        arr
          .map((n) => Math.floor(Number(n)))
          .filter((n) => Number.isInteger(n) && n >= 0 && n < 936),
      ),
    ).sort((a, b) => a - b);
    if (valid.length > 0) result[lang] = valid;
  }
  return result;
}

function sanitizeDailyClaims(raw: unknown): Record<string, DailyTop300ClaimRecord> {
  if (!raw || typeof raw !== "object") return {};
  const out: Record<string, DailyTop300ClaimRecord> = {};
  // Keep recent 14 days to prevent unbounded localStorage growth
  const keys = Object.keys(raw as Record<string, unknown>).sort().slice(-14);
  for (const dateKey of keys) {
    const rec = (raw as Record<string, unknown>)[dateKey];
    if (!rec || typeof rec !== "object") continue;
    const r = rec as Partial<DailyTop300ClaimRecord>;
    out[dateKey] = {
      normalClaimed: Boolean(r.normalClaimed),
      goldenTierGranted:
        typeof r.goldenTierGranted === "number" && Number.isFinite(r.goldenTierGranted)
          ? Math.min(3, Math.max(0, Math.floor(r.goldenTierGranted)))
          : 0,
      lastRank:
        typeof r.lastRank === "number" && Number.isFinite(r.lastRank)
          ? Math.max(1, Math.floor(r.lastRank))
          : undefined,
    };
  }
  return out;
}

/**
 * Reads the persisted state from localStorage and applies any elapsed 15-minute
 * free key accrual up to FREE_KEYS_CAP (9). Rewards & gifts can push keys higher.
 */
export function readAndSyncStageKeys(now = Date.now()): StageKeysStoreState {
  let state: StageKeysStoreState;
  let needsWrite = false;

  try {
    const raw = localStorage.getItem(STAGE_KEYS_STORAGE_KEY);
    if (!raw) {
      let migratedFromLegacy: Partial<StageKeysStoreState> | null = null;
      try {
        const legacyRaw = localStorage.getItem(LEGACY_STAGE_KEYS_STORAGE_KEY);
        if (legacyRaw) {
          migratedFromLegacy = JSON.parse(legacyRaw) as Partial<StageKeysStoreState>;
        }
      } catch {
        migratedFromLegacy = null;
      }

      if (migratedFromLegacy) {
        const legacyKeys = clampKeys(migratedFromLegacy.keys, INITIAL_KEYS);
        state = {
          keys: Math.min(INITIAL_KEYS, legacyKeys),
          goldenKeys: INITIAL_GOLDEN_KEYS,
          gems: 0,
          lastFreeKeyAt: now,
          unlockedByLang: sanitizeUnlockedByLang(migratedFromLegacy.unlockedByLang),
          dailyTop300Claims: {},
        };
      } else {
        state = {
          keys: INITIAL_KEYS,
          goldenKeys: INITIAL_GOLDEN_KEYS,
          gems: 0,
          lastFreeKeyAt: now,
          unlockedByLang: {},
          dailyTop300Claims: {},
        };
      }
      needsWrite = true;
    } else {
      const parsed = JSON.parse(raw) as Partial<StageKeysStoreState>;
      const rawLast = Number(parsed.lastFreeKeyAt);
      const clampedKeys = clampKeys(parsed.keys, INITIAL_KEYS);
      const clampedGolden = clampGoldenKeys(parsed.goldenKeys, INITIAL_GOLDEN_KEYS);
      if (
        (typeof parsed.keys === "number" && parsed.keys !== clampedKeys) ||
        (typeof parsed.goldenKeys === "number" && parsed.goldenKeys !== clampedGolden)
      ) {
        needsWrite = true;
      }
      state = {
        keys: clampedKeys,
        goldenKeys: clampedGolden,
        gems: clampGems(parsed.gems, 0),
        vouchers: clampGems(parsed.vouchers, 0),
        vouchersGreen: clampGems(parsed.vouchersGreen, 0),
        vouchersRed: clampGems(parsed.vouchersRed, 0),
        vouchersYellow: clampGems(parsed.vouchersYellow, 0),
        lastFreeKeyAt:
          Number.isFinite(rawLast) && rawLast > 0 && rawLast <= now + 60_000
            ? rawLast
            : now,
        unlockedByLang: sanitizeUnlockedByLang(parsed.unlockedByLang),
        dailyTop300Claims: sanitizeDailyClaims(parsed.dailyTop300Claims),
      };
    }
  } catch {
    state = {
      keys: INITIAL_KEYS,
      goldenKeys: INITIAL_GOLDEN_KEYS,
      gems: 0,
      lastFreeKeyAt: now,
      unlockedByLang: {},
      dailyTop300Claims: {},
    };
    needsWrite = true;
  }

  // Apply 15-minute free key accrual (capped at FREE_KEYS_CAP = 9)
  if (state.keys >= FREE_KEYS_CAP) {
    if (state.lastFreeKeyAt !== now && now - state.lastFreeKeyAt >= FREE_KEY_INTERVAL_MS) {
      state = { ...state, lastFreeKeyAt: now };
      needsWrite = true;
    }
  } else {
    const elapsed = now - state.lastFreeKeyAt;
    if (elapsed >= FREE_KEY_INTERVAL_MS) {
      const ticks = Math.floor(elapsed / FREE_KEY_INTERVAL_MS);
      const nextKeys = Math.min(FREE_KEYS_CAP, state.keys + ticks);
      const nextLastFreeKeyAt =
        nextKeys >= FREE_KEYS_CAP ? now : state.lastFreeKeyAt + ticks * FREE_KEY_INTERVAL_MS;
      state = {
        ...state,
        keys: nextKeys,
        lastFreeKeyAt: nextLastFreeKeyAt,
      };
      needsWrite = true;
    }
  }

  if (needsWrite) {
    writeStageKeysRaw(state);
  }

  return state;
}

function writeStageKeysRaw(state: StageKeysStoreState): void {
  try {
    localStorage.setItem(STAGE_KEYS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

function saveStageKeys(state: StageKeysStoreState): void {
  writeStageKeysRaw(state);
  emitKeysChange();
}

export function getMsUntilNextFreeKey(state: StageKeysStoreState, now = Date.now()): number {
  if (state.keys >= FREE_KEYS_CAP) return 0;
  const elapsed = Math.max(0, now - state.lastFreeKeyAt);
  const rem = FREE_KEY_INTERVAL_MS - (elapsed % FREE_KEY_INTERVAL_MS);
  return rem === FREE_KEY_INTERVAL_MS && elapsed >= FREE_KEY_INTERVAL_MS ? 0 : rem;
}

export function formatCountdownMmSs(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function addNormalKeys(amount: number, now = Date.now()): {
  state: StageKeysStoreState;
  added: number;
} {
  const add = Math.max(0, Math.floor(amount));
  const current = readAndSyncStageKeys(now);
  if (add <= 0) return { state: current, added: 0 };

  const nextKeys = Math.max(current.keys, Math.min(MAX_KEYS, current.keys + add));
  const added = nextKeys - current.keys;
  const nextState: StageKeysStoreState = {
    ...current,
    keys: nextKeys,
    lastFreeKeyAt: nextKeys >= FREE_KEYS_CAP ? now : current.lastFreeKeyAt,
  };
  saveStageKeys(nextState);
  return { state: nextState, added };
}

export function spendNormalKeys(
  amount: number,
  now = Date.now(),
): { ok: true; state: StageKeysStoreState } | { ok: false; state: StageKeysStoreState; reason: "insufficient_keys" } {
  const cost = Math.max(0, Math.floor(amount));
  const current = readAndSyncStageKeys(now);
  if (cost === 0) return { ok: true, state: current };
  if (current.keys < cost) {
    return { ok: false, state: current, reason: "insufficient_keys" };
  }
  const nextKeys = current.keys - cost;
  const nextState: StageKeysStoreState = {
    ...current,
    keys: nextKeys,
    lastFreeKeyAt:
      current.keys >= FREE_KEYS_CAP && nextKeys < FREE_KEYS_CAP ? now : current.lastFreeKeyAt,
  };
  saveStageKeys(nextState);
  return { ok: true, state: nextState };
}

export function spendGoldenKeys(
  amount: number,
  now = Date.now(),
): { ok: true; state: StageKeysStoreState } | { ok: false; state: StageKeysStoreState; reason: "insufficient_golden_keys" } {
  const cost = Math.max(0, Math.floor(amount));
  const current = readAndSyncStageKeys(now);
  if (cost === 0) return { ok: true, state: current };
  if (current.goldenKeys < cost) {
    return { ok: false, state: current, reason: "insufficient_golden_keys" };
  }
  const nextState: StageKeysStoreState = {
    ...current,
    goldenKeys: current.goldenKeys - cost,
  };
  saveStageKeys(nextState);
  return { ok: true, state: nextState };
}

export function addGoldenKeys(amount: number, now = Date.now()): {
  state: StageKeysStoreState;
  added: number;
} {
  const add = Math.max(0, Math.floor(amount));
  const current = readAndSyncStageKeys(now);
  if (add <= 0) return { state: current, added: 0 };

  const nextGolden = Math.min(MAX_GOLDEN_KEYS, current.goldenKeys + add);
  const added = nextGolden - current.goldenKeys;
  const nextState: StageKeysStoreState = {
    ...current,
    goldenKeys: nextGolden,
  };
  saveStageKeys(nextState);
  return { state: nextState, added };
}

export function addGems(amount: number, now = Date.now()): {
  state: StageKeysStoreState;
  added: number;
} {
  const add = Math.max(0, Math.floor(amount));
  const current = readAndSyncStageKeys(now);
  if (add <= 0) return { state: current, added: 0 };

  const nextGems = Math.min(9999, current.gems + add);
  const added = nextGems - current.gems;
  const nextState: StageKeysStoreState = {
    ...current,
    gems: nextGems,
  };
  saveStageKeys(nextState);
  return { state: nextState, added };
}

export function addBonusNormalKeys(amount: number, now = Date.now()): {
  state: StageKeysStoreState;
  added: number;
} {
  const add = Math.max(0, Math.floor(amount));
  const current = readAndSyncStageKeys(now);
  if (add <= 0) return { state: current, added: 0 };

  const nextKeys = Math.min(COMPENSATION_MAX_KEYS, current.keys + add);
  const added = nextKeys - current.keys;
  const nextState: StageKeysStoreState = {
    ...current,
    keys: nextKeys,
    lastFreeKeyAt: nextKeys >= FREE_KEYS_CAP ? now : current.lastFreeKeyAt,
  };
  saveStageKeys(nextState);
  return { state: nextState, added };
}

export function addVouchers(amount: number, now = Date.now()): {
  state: StageKeysStoreState;
  added: number;
} {
  const add = Math.max(0, Math.floor(amount));
  const current = readAndSyncStageKeys(now);
  if (add <= 0) return { state: current, added: 0 };

  const curVouchers = clampGems(current.vouchers, 0);
  const nextVouchers = Math.min(9999, curVouchers + add);
  const added = nextVouchers - curVouchers;
  const nextState: StageKeysStoreState = {
    ...current,
    vouchers: nextVouchers,
  };
  saveStageKeys(nextState);
  return { state: nextState, added };
}

export function spendGems(
  amount: number,
  now = Date.now(),
): { ok: true; state: StageKeysStoreState } | { ok: false; state: StageKeysStoreState; reason: "insufficient_gems" } {
  const cost = Math.max(0, Math.floor(amount));
  const current = readAndSyncStageKeys(now);
  if (cost === 0) return { ok: true, state: current };
  if (current.gems < cost) {
    return { ok: false, state: current, reason: "insufficient_gems" };
  }
  const nextState: StageKeysStoreState = {
    ...current,
    gems: current.gems - cost,
  };
  saveStageKeys(nextState);
  return { ok: true, state: nextState };
}

function getColorVoucherKey(color: VoucherColor): "vouchersGreen" | "vouchersRed" | "vouchersYellow" {
  if (color === "green") return "vouchersGreen";
  if (color === "red") return "vouchersRed";
  return "vouchersYellow";
}

export function addColorVouchers(
  color: VoucherColor,
  amount: number,
  now = Date.now(),
): { state: StageKeysStoreState; added: number } {
  const add = Math.max(0, Math.floor(amount));
  const current = readAndSyncStageKeys(now);
  if (add <= 0) return { state: current, added: 0 };
  const field = getColorVoucherKey(color);
  const curVal = clampGems(current[field], 0);
  const nextVal = Math.min(9999, curVal + add);
  const added = nextVal - curVal;
  const nextState: StageKeysStoreState = {
    ...current,
    [field]: nextVal,
  };
  saveStageKeys(nextState);
  return { state: nextState, added };
}

export function spendColorVouchers(
  color: VoucherColor,
  amount: number,
  now = Date.now(),
):
  | { ok: true; state: StageKeysStoreState }
  | { ok: false; state: StageKeysStoreState; reason: "insufficient_vouchers" } {
  const cost = Math.max(0, Math.floor(amount));
  const current = readAndSyncStageKeys(now);
  if (cost === 0) return { ok: true, state: current };
  const field = getColorVoucherKey(color);
  const curVal = clampGems(current[field], 0);
  if (curVal < cost) {
    return { ok: false, state: current, reason: "insufficient_vouchers" };
  }
  const nextState: StageKeysStoreState = {
    ...current,
    [field]: curVal - cost,
  };
  saveStageKeys(nextState);
  return { ok: true, state: nextState };
}

function readPathProgressForLang(lang: string): {
  next: number;
  stars?: Record<string, number>;
  done?: Record<string, boolean>;
} | null {
  try {
    const raw = localStorage.getItem(PATH_PROGRESS_STORAGE_KEY);
    if (!raw) return null;
    const all = JSON.parse(raw) as Record<
      string,
      { next?: unknown; stars?: Record<string, number>; done?: Record<string, boolean> }
    >;
    const entry = all?.[lang];
    if (!entry || typeof entry !== "object") return null;
    return {
      next: typeof entry.next === "number" && Number.isFinite(entry.next) ? entry.next : 0,
      stars: entry.stars && typeof entry.stars === "object" ? entry.stars : undefined,
      done: entry.done && typeof entry.done === "object" ? entry.done : undefined,
    };
  } catch {
    return null;
  }
}

function isNodeCompletedInPath(node: number, lang: string): boolean {
  const progress = readPathProgressForLang(lang);
  if (!progress) return false;
  return (
    node < progress.next ||
    Boolean(progress.done?.[String(node)]) ||
    Boolean(progress.stars?.[String(node)])
  );
}

/**
 * Returns unlocked stage nodes that have not yet been played/completed in the path.
 */
export function getUnplayedUnlockedNodes(
  state: StageKeysStoreState,
  lang: string,
): number[] {
  const unlockedList = state.unlockedByLang[lang] ?? [];
  return unlockedList.filter((n) => n !== 0 && !isNodeCompletedInPath(n, lang));
}

export function isNodeKeyUnlocked(
  state: StageKeysStoreState,
  lang: string,
  node: number,
): boolean {
  const arr = state.unlockedByLang[lang];
  return Array.isArray(arr) && arr.includes(node);
}

export function unlockStageWithKeys(
  lang: string,
  node: number,
  method: "normal" | "golden",
  now = Date.now(),
): {
  ok: boolean;
  reason?:
    | "invalid_node"
    | "already_unlocked"
    | "too_many_unplayed"
    | "insufficient_keys"
    | "insufficient_golden_keys";
  unplayedNodes?: number[];
  state: StageKeysStoreState;
} {
  if (!Number.isInteger(node) || node < 0 || node >= 936) {
    return { ok: false, reason: "invalid_node", state: readAndSyncStageKeys(now) };
  }

  const current = readAndSyncStageKeys(now);
  const langList = current.unlockedByLang[lang] ?? [];
  if (node === 0 || langList.includes(node)) {
    return { ok: true, reason: "already_unlocked", state: current };
  }

  const unplayedNodes = getUnplayedUnlockedNodes(current, lang);
  if (unplayedNodes.length >= MAX_UNPLAYED_UNLOCKED_STAGES) {
    return {
      ok: false,
      reason: "too_many_unplayed",
      unplayedNodes,
      state: current,
    };
  }

  if (method === "golden") {
    if (current.goldenKeys < 1) {
      return { ok: false, reason: "insufficient_golden_keys", state: current };
    }
    const nextState: StageKeysStoreState = {
      ...current,
      goldenKeys: current.goldenKeys - 1,
      unlockedByLang: {
        ...current.unlockedByLang,
        [lang]: [...langList, node].sort((a, b) => a - b),
      },
    };
    saveStageKeys(nextState);
    return { ok: true, state: nextState };
  }

  if (current.keys < STAGE_UNLOCK_COST) {
    return { ok: false, reason: "insufficient_keys", state: current };
  }

  const wasAtFreeCap = current.keys >= FREE_KEYS_CAP;
  const nextKeys = current.keys - STAGE_UNLOCK_COST;
  const nextState: StageKeysStoreState = {
    ...current,
    keys: nextKeys,
    // Start a fresh 15-minute timer if keys dropped below the 9-key free cap
    lastFreeKeyAt: wasAtFreeCap && nextKeys < FREE_KEYS_CAP ? now : current.lastFreeKeyAt,
    unlockedByLang: {
      ...current.unlockedByLang,
      [lang]: [...langList, node].sort((a, b) => a - b),
    },
  };
  saveStageKeys(nextState);
  return { ok: true, state: nextState };
}

/**
 * Grants daily Top 300 key rewards ONLY after the day closes (at 12:00 AM midnight rollover):
 * - Never grants rewards while `dateKey >= todayDateKey` (the day is still live and ranks can change).
 * - Only settles completed days (`dateKey < todayDateKey`) once, based on final end-of-day rank:
 *   - Rank #1: 3 Golden Keys
 *   - Rank #2: 2 Golden Keys
 *   - Rank #3: 1 Golden Key
 *   - Ranks #4–#10: 5 Normal Keys (capped at MAX_KEYS = 15)
 */
export function syncTop300RankRewards(
  dateKey: string,
  rank: number | null | undefined,
  todayDateKey: string,
  now = Date.now(),
): RankRewardResult | null {
  if (!dateKey || !todayDateKey || dateKey >= todayDateKey) {
    return null;
  }

  const current = readAndSyncStageKeys(now);
  const existingClaim = current.dailyTop300Claims[dateKey];
  // Already settled after midnight for this closed day
  if (existingClaim) {
    return null;
  }

  if (typeof rank !== "number" || !Number.isInteger(rank) || rank < 1 || rank > 10) {
    return null;
  }

  let nextKeys = current.keys;
  let nextGolden = current.goldenKeys;
  let nextLastFree = current.lastFreeKeyAt;
  let normalGranted = 0;
  let goldenGranted = 0;

  let nextNormalClaimed = false;
  let nextGoldenTierGranted = 0;

  if (rank >= 1 && rank <= 3) {
    const targetGolden = rank === 1 ? 3 : rank === 2 ? 2 : 1;
    const clamped = Math.min(MAX_GOLDEN_KEYS, nextGolden + targetGolden);
    goldenGranted = clamped - nextGolden;
    nextGolden = clamped;
    nextGoldenTierGranted = targetGolden;
  } else if (rank >= 4 && rank <= 10) {
    const clamped = Math.max(nextKeys, Math.min(MAX_KEYS, nextKeys + 5));
    normalGranted = clamped - nextKeys;
    nextKeys = clamped;
    if (nextKeys >= FREE_KEYS_CAP) {
      nextLastFree = now;
    }
    nextNormalClaimed = true;
  }

  const nextState: StageKeysStoreState = {
    ...current,
    keys: nextKeys,
    goldenKeys: nextGolden,
    lastFreeKeyAt: nextLastFree,
    dailyTop300Claims: {
      ...current.dailyTop300Claims,
      [dateKey]: {
        normalClaimed: nextNormalClaimed,
        goldenTierGranted: nextGoldenTierGranted,
        lastRank: rank,
      },
    },
  };
  saveStageKeys(nextState);

  if (normalGranted === 0 && goldenGranted === 0) {
    return null;
  }

  return { normalGranted, goldenGranted, rank };
}

export interface CompensationGiftResult {
  granted: boolean;
  normalAdded: number;
  goldenAdded: number;
}

/**
 * Grants the one-time 3-day update gift (+60 normal keys)
 * to anyone entering the app between Dec 23 and Dec 26, 2026.
 */
export function grantCompensationGiftIfEligible(now = Date.now()): CompensationGiftResult {
  if (typeof window === "undefined") {
    return { granted: false, normalAdded: 0, goldenAdded: 0 };
  }
  if (now < COMPENSATION_START_MS || now > COMPENSATION_END_MS) {
    return { granted: false, normalAdded: 0, goldenAdded: 0 };
  }
  try {
    if (localStorage.getItem(COMPENSATION_CLAIM_KEY) === "1") {
      return { granted: false, normalAdded: 0, goldenAdded: 0 };
    }
  } catch {
    return { granted: false, normalAdded: 0, goldenAdded: 0 };
  }

  const current = readAndSyncStageKeys(now);
  const nextKeys = Math.min(COMPENSATION_MAX_KEYS, current.keys + COMPENSATION_NORMAL_KEYS);
  const nextGolden = Math.min(MAX_GOLDEN_KEYS, current.goldenKeys + COMPENSATION_GOLDEN_KEYS);
  const normalAdded = Math.max(0, nextKeys - current.keys);
  const goldenAdded = Math.max(0, nextGolden - current.goldenKeys);

  try {
    localStorage.setItem(COMPENSATION_CLAIM_KEY, "1");
  } catch {
    // ignore storage errors
  }

  const nextState: StageKeysStoreState = {
    ...current,
    keys: nextKeys,
    goldenKeys: nextGolden,
    lastFreeKeyAt: nextKeys >= FREE_KEYS_CAP ? now : current.lastFreeKeyAt,
  };
  saveStageKeys(nextState);

  return {
    granted: normalAdded > 0 || goldenAdded > 0,
    normalAdded,
    goldenAdded,
  };
}

export function useStageKeys(lang = "en") {
  const [state, setState] = useState<StageKeysStoreState>(() => readAndSyncStageKeys());

  const refresh = useCallback(() => {
    setState(readAndSyncStageKeys(Date.now()));
  }, []);

  useEffect(() => {
    refresh();
    const onSync = () => refresh();
    window.addEventListener(STAGE_KEYS_EVENT, onSync);
    window.addEventListener("storage", onSync);
    return () => {
      window.removeEventListener(STAGE_KEYS_EVENT, onSync);
      window.removeEventListener("storage", onSync);
    };
  }, [refresh]);

  // Check every 30s for free key accrual without triggering per-second parent page re-renders.
  // Live mm:ss countdown rendering is isolated inside <LiveFreeKeyCountdown />.
  useEffect(() => {
    const id = window.setInterval(() => {
      const next = readAndSyncStageKeys(Date.now());
      setState((prev) =>
        prev.keys === next.keys &&
        prev.goldenKeys === next.goldenKeys &&
        prev.gems === next.gems &&
        (prev.vouchers ?? 0) === (next.vouchers ?? 0) &&
        (prev.vouchersGreen ?? 0) === (next.vouchersGreen ?? 0) &&
        (prev.vouchersRed ?? 0) === (next.vouchersRed ?? 0) &&
        (prev.vouchersYellow ?? 0) === (next.vouchersYellow ?? 0) &&
        (prev.unlockedByLang[lang]?.length ?? 0) === (next.unlockedByLang[lang]?.length ?? 0)
          ? prev
          : next,
      );
    }, 30_000);
    return () => window.clearInterval(id);
  }, [lang]);

  const msUntilNextFreeKey = getMsUntilNextFreeKey(state, Date.now());
  const countdownText = formatCountdownMmSs(msUntilNextFreeKey);
  const unlockedNodes = state.unlockedByLang[lang] ?? [];
  const unplayedUnlockedNodes = getUnplayedUnlockedNodes(state, lang);
  const unplayedUnlockedCount = unplayedUnlockedNodes.length;

  const unlockWithKeys = useCallback(
    (node: number, method: "normal" | "golden" = "normal") => {
      const res = unlockStageWithKeys(lang, node, method);
      setState(res.state);
      return res;
    },
    [lang],
  );

  return {
    keys: state.keys,
    goldenKeys: state.goldenKeys,
    gems: state.gems,
    vouchers: state.vouchers ?? 0,
    vouchersGreen: state.vouchersGreen ?? 0,
    vouchersRed: state.vouchersRed ?? 0,
    vouchersYellow: state.vouchersYellow ?? 0,
    maxKeys: MAX_KEYS,
    freeKeysCap: FREE_KEYS_CAP,
    unlockCost: STAGE_UNLOCK_COST,
    maxUnplayedStages: MAX_UNPLAYED_UNLOCKED_STAGES,
    unplayedUnlockedNodes,
    unplayedUnlockedCount,
    isUnplayedLimitReached: unplayedUnlockedCount >= MAX_UNPLAYED_UNLOCKED_STAGES,
    isFreeCapReached: state.keys >= FREE_KEYS_CAP,
    isFull: state.keys >= MAX_KEYS,
    msUntilNextFreeKey,
    countdownText,
    unlockedNodes,
    unlockWithKeys,
    refresh,
  };
}
