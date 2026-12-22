import { scopedStorageKey } from "./prefs";

const ACTIVITY_DAYS_KEY = "lugha-activity-days";
export const ACTIVITY_EVENT = "lugha-activity-change";

export function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function readActivityDays(lang = "en"): string[] {
  try {
    const key = scopedStorageKey(ACTIVITY_DAYS_KEY, lang);
    const raw = JSON.parse(localStorage.getItem(key) ?? "[]");
    if (!Array.isArray(raw)) return [];
    return Array.from(
      new Set(raw.filter((x): x is string => typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x))),
    ).sort();
  } catch {
    return [];
  }
}

export function recordStudyActivity(lang = "en"): string[] {
  const today = toLocalDateKey(new Date());
  const days = readActivityDays(lang);
  if (!days.includes(today)) {
    const updated = [...days, today].sort().slice(-365);
    try {
      const key = scopedStorageKey(ACTIVITY_DAYS_KEY, lang);
      localStorage.setItem(key, JSON.stringify(updated));
    } catch {
      // ignore storage errors
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(ACTIVITY_EVENT));
    }
    return updated;
  }
  return days;
}

export function computeConsecutiveStreak(days: string[]): number {
  if (!days.length) return 0;
  const set = new Set(days);
  const cursor = new Date();
  const todayKey = toLocalDateKey(cursor);

  if (!set.has(todayKey)) {
    cursor.setDate(cursor.getDate() - 1);
    if (!set.has(toLocalDateKey(cursor))) return 0;
  }

  let streak = 0;
  while (set.has(toLocalDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}
