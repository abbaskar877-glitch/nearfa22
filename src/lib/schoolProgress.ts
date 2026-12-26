import { useEffect, useState } from "react";
import { getTodayDateKey } from "./analytics";
import { markDailyRoutineStep } from "./dailyRoutine";
import { recordGoalActivity } from "./goals";
import { scopedStorageKey } from "./prefs";
import { recordStudyActivity } from "./studyActivity";

const STORAGE_KEY = "lugha-school-progress";
const EVENT_NAME = "lugha-school-progress-change";

export interface SchoolProgressState {
  masteredIds: string[];
  bestScores: Record<string, number>;
  readIds: string[];
  understoodIds: string[];
}

const DEFAULT_STATE: SchoolProgressState = {
  masteredIds: [],
  bestScores: {},
  readIds: [],
  understoodIds: [],
};

export function readSchoolProgress(lang = "en"): SchoolProgressState {
  try {
    const raw = localStorage.getItem(scopedStorageKey(STORAGE_KEY, lang));
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<SchoolProgressState>;
    return {
      masteredIds: Array.isArray(parsed.masteredIds) ? parsed.masteredIds : [],
      bestScores:
        parsed.bestScores && typeof parsed.bestScores === "object"
          ? parsed.bestScores
          : {},
      readIds: Array.isArray(parsed.readIds) ? parsed.readIds : [],
      understoodIds: Array.isArray(parsed.understoodIds) ? parsed.understoodIds : [],
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function writeSchoolProgress(next: SchoolProgressState, lang = "en") {
  try {
    localStorage.setItem(scopedStorageKey(STORAGE_KEY, lang), JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  recordStudyActivity(lang);
  window.dispatchEvent(new Event(EVENT_NAME));
}

export function saveLessonScore(lessonId: string, pct: number, lang = "en") {
  const current = readSchoolProgress(lang);
  const prevBest = current.bestScores[lessonId] ?? 0;
  const bestScores = {
    ...current.bestScores,
    [lessonId]: Math.max(prevBest, pct),
  };
  const masteredSet = new Set(current.masteredIds);
  if (pct === 100) {
    masteredSet.add(lessonId);
  }
  writeSchoolProgress(
    {
      ...current,
      masteredIds: Array.from(masteredSet),
      bestScores,
    },
    lang,
  );
  markDailyRoutineStep("lesson", lang);
  if (pct >= 50) {
    recordGoalActivity(
      lang,
      { stages: 1, xp: Math.max(15, Math.round(pct / 4)) },
      `school:${lessonId}:${getTodayDateKey()}`,
    );
  }
}

export function toggleSchoolRead(itemId: string, lang = "en") {
  const current = readSchoolProgress(lang);
  const readSet = new Set(current.readIds);
  if (readSet.has(itemId)) {
    readSet.delete(itemId);
  } else {
    readSet.add(itemId);
  }
  writeSchoolProgress(
    {
      ...current,
      readIds: Array.from(readSet),
    },
    lang,
  );
}

export function toggleSchoolUnderstood(itemId: string, lang = "en") {
  const current = readSchoolProgress(lang);
  const understoodSet = new Set(current.understoodIds);
  const readSet = new Set(current.readIds);
  const added = !understoodSet.has(itemId);
  if (!added) {
    understoodSet.delete(itemId);
  } else {
    understoodSet.add(itemId);
    readSet.add(itemId);
  }
  writeSchoolProgress(
    {
      ...current,
      readIds: Array.from(readSet),
      understoodIds: Array.from(understoodSet),
    },
    lang,
  );
  if (added) {
    recordGoalActivity(lang, { words: 1, xp: 5 }, `school-u:${itemId}`);
  }
}

export function computeCheckStats(
  itemIds: string[],
  readSet: Set<string>,
  understoodSet: Set<string>,
) {
  const total = itemIds.length;
  if (total === 0) {
    return { total: 0, readCount: 0, understoodCount: 0, readPct: 0, understoodPct: 0 };
  }
  let readCount = 0;
  let understoodCount = 0;
  for (const id of itemIds) {
    if (readSet.has(id)) readCount++;
    if (understoodSet.has(id)) understoodCount++;
  }
  return {
    total,
    readCount,
    understoodCount,
    readPct: Math.round((readCount / total) * 100),
    understoodPct: Math.round((understoodCount / total) * 100),
  };
}

export function useSchoolProgress(lang = "en"): SchoolProgressState {
  const [state, setState] = useState<SchoolProgressState>(DEFAULT_STATE);

  useEffect(() => {
    setState(readSchoolProgress(lang));
    const sync = () => setState(readSchoolProgress(lang));
    window.addEventListener(EVENT_NAME, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT_NAME, sync);
      window.removeEventListener("storage", sync);
    };
  }, [lang]);

  return state;
}
