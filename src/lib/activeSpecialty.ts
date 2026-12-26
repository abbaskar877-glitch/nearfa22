import { useEffect, useState } from "react";
import { getTodayDateKey } from "./analytics";
import { markDailyRoutineStep } from "./dailyRoutine";
import { recordGoalActivity } from "./goals";
import { scopedStorageKey } from "./prefs";
import { recordStudyActivity } from "./studyActivity";

const ACTIVE_SPECIALTY_KEY = "lugha-active-specialty";
const ACTIVE_SPECIALTY_EVENT = "lugha-active-specialty-change";
const MED_PROGRESS_KEY = "lugha-med-progress";

export interface MedProgressMap {
  [specialtyUnitKey: string]: number; // stars 1..3
}

export function readMedProgress(lang = "en"): MedProgressMap {
  try {
    const key = scopedStorageKey(MED_PROGRESS_KEY, lang);
    return JSON.parse(localStorage.getItem(key) ?? "{}");
  } catch {
    return {};
  }
}

export function saveMedStars(specialty: string, unit: number, stars: number, lang = "en") {
  try {
    const prev = readMedProgress(lang);
    const key = `${specialty}:${unit}`;
    prev[key] = Math.max(prev[key] ?? 0, stars);
    localStorage.setItem(scopedStorageKey(MED_PROGRESS_KEY, lang), JSON.stringify(prev));
    setActiveSpecialtyId(specialty, lang);
    recordStudyActivity(lang);
    markDailyRoutineStep("lesson", lang);
    recordGoalActivity(lang, { stages: 1, xp: 25 }, `med:${specialty}:${unit}:${getTodayDateKey()}`);
    window.dispatchEvent(new Event("lugha-sync"));
  } catch {
    // ignore
  }
}

function inferSpecialtyFromProgress(lang = "en"): string | null {
  try {
    const raw = readMedProgress(lang);
    const entries = Object.keys(raw);
    if (!entries.length) return null;
    const lastKey = entries[entries.length - 1];
    const colon = lastKey.indexOf(":");
    return colon > 0 ? lastKey.slice(0, colon) : null;
  } catch {
    return null;
  }
}

export function getActiveSpecialtyId(lang = "en"): string | null {
  try {
    const saved = localStorage.getItem(scopedStorageKey(ACTIVE_SPECIALTY_KEY, lang));
    if (saved && saved.trim()) return saved.trim();
    return inferSpecialtyFromProgress(lang);
  } catch {
    return null;
  }
}

export function setActiveSpecialtyId(specialtyId: string, lang = "en") {
  const clean = specialtyId.trim();
  if (!clean) return;
  try {
    localStorage.setItem(scopedStorageKey(ACTIVE_SPECIALTY_KEY, lang), clean);
  } catch {
    // ignore storage errors
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(ACTIVE_SPECIALTY_EVENT));
  }
}

export function useActiveSpecialty(lang = "en"): [string | null, (id: string) => void] {
  const [activeId, setActiveId] = useState<string | null>(() => getActiveSpecialtyId(lang));

  useEffect(() => {
    const sync = () => setActiveId(getActiveSpecialtyId(lang));
    sync();
    window.addEventListener(ACTIVE_SPECIALTY_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(ACTIVE_SPECIALTY_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [lang]);

  const update = (id: string) => {
    setActiveSpecialtyId(id, lang);
    setActiveId(id);
  };

  return [activeId, update];
}
