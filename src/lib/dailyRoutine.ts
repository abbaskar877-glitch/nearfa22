import { useEffect, useState } from "react";
import { getTodayDateKey } from "./analytics";
import { AVAILABLE_LANGS } from "./prefs";
import { recordStudyActivity } from "./studyActivity";

export interface DailyRoutineRecord {
  dateKey: string;
  lang: string;
  lessonDone: boolean;
  reviewsCount: number;
  immersionDone: boolean;
  updatedAt: number;
}

export const DAILY_ROUTINE_REVIEW_TARGET = 5;
const STORAGE_KEY = "nearfa-daily-routine-v1";
export const DAILY_ROUTINE_EVENT = "nearfa-daily-routine-change";

function makeEntryKey(dateKey: string, lang: string): string {
  return `${dateKey}::${lang || "en"}`;
}

function emptyRecord(lang = "en", dateKey = getTodayDateKey()): DailyRoutineRecord {
  return {
    dateKey,
    lang: lang || "en",
    lessonDone: false,
    reviewsCount: 0,
    immersionDone: false,
    updatedAt: 0,
  };
}

function normalizeRecord(raw: unknown, fallbackLang = "en", fallbackDate = getTodayDateKey()): DailyRoutineRecord | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Partial<DailyRoutineRecord>;
  const dateKey =
    typeof obj.dateKey === "string" && /^\d{4}-\d{2}-\d{2}$/.test(obj.dateKey)
      ? obj.dateKey
      : fallbackDate;
  const lang =
    typeof obj.lang === "string" && obj.lang.trim() ? obj.lang.trim() : fallbackLang;
  const reviews = Number(obj.reviewsCount);
  const updatedAt = Number(obj.updatedAt);
  return {
    dateKey,
    lang,
    lessonDone: Boolean(obj.lessonDone),
    reviewsCount: Number.isFinite(reviews) && reviews > 0 ? Math.min(500, Math.floor(reviews)) : 0,
    immersionDone: Boolean(obj.immersionDone),
    updatedAt: Number.isFinite(updatedAt) && updatedAt > 0 ? Math.floor(updatedAt) : 0,
  };
}

function pruneRoutineMap(map: Record<string, DailyRoutineRecord>): Record<string, DailyRoutineRecord> {
  const entries = Object.entries(map)
    .filter(([, rec]) => Boolean(rec))
    .sort((a, b) => {
      if (a[1].dateKey !== b[1].dateKey) {
        return b[1].dateKey.localeCompare(a[1].dateKey);
      }
      return b[1].updatedAt - a[1].updatedAt;
    })
    .slice(0, 40);
  const out: Record<string, DailyRoutineRecord> = {};
  for (const [k, v] of entries) {
    out[k] = v;
  }
  return out;
}

export function readAllDailyRoutines(): Record<string, DailyRoutineRecord> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object") return {};
    const out: Record<string, DailyRoutineRecord> = {};
    for (const [k, val] of Object.entries(parsed)) {
      const [dPart, lPart] = k.split("::");
      const normalized = normalizeRecord(val, lPart || "en", dPart || getTodayDateKey());
      if (normalized) {
        out[makeEntryKey(normalized.dateKey, normalized.lang)] = normalized;
      }
    }
    return pruneRoutineMap(out);
  } catch {
    return {};
  }
}

function writeAllDailyRoutines(map: Record<string, DailyRoutineRecord>, emit = true) {
  const pruned = pruneRoutineMap(map);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(pruned));
  } catch {
    // ignore storage errors
  }
  if (emit && typeof window !== "undefined") {
    window.dispatchEvent(new Event(DAILY_ROUTINE_EVENT));
  }
}

export function readDailyRoutine(lang = "en", dateKey = getTodayDateKey()): DailyRoutineRecord {
  const cleanLang = AVAILABLE_LANGS.includes(lang) ? lang : lang || "en";
  const all = readAllDailyRoutines();
  return all[makeEntryKey(dateKey, cleanLang)] ?? emptyRecord(cleanLang, dateKey);
}

export function markDailyRoutineStep(step: "lesson" | "immersion", lang = "en") {
  if (typeof window === "undefined") return;
  const cleanLang = lang || "en";
  const today = getTodayDateKey();
  const key = makeEntryKey(today, cleanLang);
  const all = readAllDailyRoutines();
  const curr = all[key] ?? emptyRecord(cleanLang, today);
  const alreadyDone = step === "lesson" ? curr.lessonDone : curr.immersionDone;
  if (alreadyDone) return;

  all[key] = {
    ...curr,
    lessonDone: step === "lesson" ? true : curr.lessonDone,
    immersionDone: step === "immersion" ? true : curr.immersionDone,
    updatedAt: Date.now(),
  };
  writeAllDailyRoutines(all, true);
  recordStudyActivity(cleanLang);
}

export function incrementDailyReviewCount(lang = "en", count = 1) {
  if (typeof window === "undefined") return;
  const cleanLang = lang || "en";
  const today = getTodayDateKey();
  const key = makeEntryKey(today, cleanLang);
  const all = readAllDailyRoutines();
  const curr = all[key] ?? emptyRecord(cleanLang, today);
  const inc = Math.max(1, Math.floor(count));
  all[key] = {
    ...curr,
    reviewsCount: Math.min(500, curr.reviewsCount + inc),
    updatedAt: Date.now(),
  };
  writeAllDailyRoutines(all, true);
  recordStudyActivity(cleanLang);
}

export function mergeDailyRoutines(
  remoteMap: Record<string, unknown> | undefined | null,
  emit = false,
): Record<string, DailyRoutineRecord> {
  const local = readAllDailyRoutines();
  if (!remoteMap || typeof remoteMap !== "object") return local;

  const merged: Record<string, DailyRoutineRecord> = { ...local };
  for (const [k, rawVal] of Object.entries(remoteMap)) {
    const [dPart, lPart] = k.split("::");
    const rem = normalizeRecord(rawVal, lPart || "en", dPart || getTodayDateKey());
    if (!rem) continue;
    const key = makeEntryKey(rem.dateKey, rem.lang);
    const loc = merged[key];
    if (!loc) {
      merged[key] = rem;
    } else {
      merged[key] = {
        dateKey: rem.dateKey,
        lang: rem.lang,
        lessonDone: loc.lessonDone || rem.lessonDone,
        reviewsCount: Math.max(loc.reviewsCount, rem.reviewsCount),
        immersionDone: loc.immersionDone || rem.immersionDone,
        updatedAt: Math.max(loc.updatedAt, rem.updatedAt),
      };
    }
  }
  const pruned = pruneRoutineMap(merged);
  writeAllDailyRoutines(pruned, emit);
  return pruned;
}

export function useDailyRoutine(lang = "en") {
  const [routine, setRoutine] = useState<DailyRoutineRecord>(() => readDailyRoutine(lang));

  useEffect(() => {
    const sync = () => setRoutine(readDailyRoutine(lang));
    sync();
    window.addEventListener(DAILY_ROUTINE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(DAILY_ROUTINE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [lang]);

  const reviewDone = routine.reviewsCount >= DAILY_ROUTINE_REVIEW_TARGET;
  const completedSteps =
    (routine.lessonDone ? 1 : 0) + (reviewDone ? 1 : 0) + (routine.immersionDone ? 1 : 0);

  return {
    routine,
    reviewDone,
    reviewTarget: DAILY_ROUTINE_REVIEW_TARGET,
    completedSteps,
    totalSteps: 3,
    isAllDone: completedSteps === 3,
  };
}
