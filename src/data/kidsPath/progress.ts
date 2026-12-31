import { useCallback, useEffect, useState } from "react";
import type { KidsPathProgressState } from "./types";

const STORAGE_PREFIX = "nearfa-kids-path-v1";
const CHANGE_EVENT = "nearfa-kids-path-change";

const EMPTY: KidsPathProgressState = {
  completedStages: [],
  stars: {},
  totalStars: 0,
  lastStage: 1,
  soundMuted: false,
};

function getKey(lang: string, uid?: string | null): string {
  return `${STORAGE_PREFIX}:${uid || "dev"}:${lang}`;
}

export function readKidsPathProgress(lang: string, uid?: string | null): KidsPathProgressState {
  if (typeof window === "undefined") return EMPTY;
  try {
    const raw = localStorage.getItem(getKey(lang, uid));
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<KidsPathProgressState>;
    const completedStages = Array.isArray(parsed.completedStages)
      ? Array.from(new Set(parsed.completedStages.filter((n) => n >= 1 && n <= 300))).sort((a, b) => a - b)
      : [];
    const stars = parsed.stars && typeof parsed.stars === "object" ? parsed.stars : {};
    const totalStars = Object.values(stars).reduce((acc, s) => acc + (Number(s) || 0), 0);
    return {
      completedStages,
      stars,
      totalStars,
      lastStage:
        typeof parsed.lastStage === "number" && parsed.lastStage >= 1 && parsed.lastStage <= 300
          ? parsed.lastStage
          : 1,
      soundMuted: Boolean(parsed.soundMuted),
    };
  } catch {
    return EMPTY;
  }
}

function writeKidsPathProgress(lang: string, next: KidsPathProgressState, uid?: string | null): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(getKey(lang, uid), JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function useKidsPathProgress(lang: string, uid?: string | null) {
  const [state, setState] = useState<KidsPathProgressState>(() => readKidsPathProgress(lang, uid));

  useEffect(() => {
    const sync = () => setState(readKidsPathProgress(lang, uid));
    sync();
    window.addEventListener(CHANGE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [lang, uid]);

  const completeStage = useCallback(
    (stageNumber: number, earnedStars = 3) => {
      const current = readKidsPathProgress(lang, uid);
      const set = new Set(current.completedStages);
      set.add(stageNumber);
      const stars = {
        ...current.stars,
        [stageNumber]: Math.max(current.stars[stageNumber] ?? 0, Math.min(3, Math.max(1, earnedStars))),
      };
      const totalStars = Object.values(stars).reduce((acc, s) => acc + (Number(s) || 0), 0);
      writeKidsPathProgress(
        lang,
        {
          ...current,
          completedStages: Array.from(set).sort((a, b) => a - b),
          stars,
          totalStars,
          lastStage: Math.min(300, stageNumber + 1),
        },
        uid,
      );
    },
    [lang, uid],
  );

  const toggleSoundMuted = useCallback(() => {
    const current = readKidsPathProgress(lang, uid);
    writeKidsPathProgress(lang, { ...current, soundMuted: !current.soundMuted }, uid);
  }, [lang, uid]);

  return {
    progress: state,
    completedCount: state.completedStages.length,
    completeStage,
    toggleSoundMuted,
  };
}
