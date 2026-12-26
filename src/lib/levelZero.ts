import { useCallback, useEffect, useState } from "react";
import { getTodayDateKey } from "./analytics";
import { markDailyRoutineStep } from "./dailyRoutine";
import { recordGoalActivity } from "./goals";
import { LEVEL_ZERO_LESSONS } from "./levelZeroData";
import { scopedStorageKey } from "./prefs";
import { recordStudyActivity } from "./studyActivity";

export * from "./levelZeroData";

export type LetterSpeakMode = "letter" | "letter_and_word";

export interface LevelZeroProgress {
  completedIds: string[];
  stars: Record<string, number>;
  graduated: boolean;
  dismissedBanner: boolean;
  masteredWords: string[];
  letterSpeakMode: LetterSpeakMode;
}

const LZ_KEY = "lugha-level-zero";
const EMPTY_LZ: LevelZeroProgress = {
  completedIds: [],
  stars: {},
  graduated: false,
  dismissedBanner: false,
  masteredWords: [],
  letterSpeakMode: "letter",
};

export function readLevelZeroProgress(lang = "en"): LevelZeroProgress {
  try {
    const raw = JSON.parse(localStorage.getItem(scopedStorageKey(LZ_KEY, lang)) ?? "null");
    if (!raw || typeof raw !== "object") return EMPTY_LZ;
    return {
      completedIds: Array.isArray(raw.completedIds) ? raw.completedIds : [],
      stars: raw.stars && typeof raw.stars === "object" ? raw.stars : {},
      graduated: Boolean(raw.graduated),
      dismissedBanner: Boolean(raw.dismissedBanner),
      masteredWords: Array.isArray(raw.masteredWords) ? raw.masteredWords : [],
      letterSpeakMode:
        raw.letterSpeakMode === "letter_and_word" ? "letter_and_word" : "letter",
    };
  } catch {
    return EMPTY_LZ;
  }
}

export function useLevelZeroProgress(lang = "en") {
  const [progress, setProgress] = useState<LevelZeroProgress>(EMPTY_LZ);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setProgress(readLevelZeroProgress(lang));
    setReady(true);
    const sync = () => setProgress(readLevelZeroProgress(lang));
    window.addEventListener("lugha-sync", sync);
    return () => window.removeEventListener("lugha-sync", sync);
  }, [lang]);

  const save = useCallback(
    (next: LevelZeroProgress) => {
      try {
        localStorage.setItem(scopedStorageKey(LZ_KEY, lang), JSON.stringify(next));
      } catch {
        // ignore
      }
      setProgress(next);
      window.dispatchEvent(new Event("lugha-sync"));
    },
    [lang],
  );

  const completeLesson = useCallback(
    (lessonId: string, starsEarned: number) => {
      const curr = readLevelZeroProgress(lang);
      const set = new Set(curr.completedIds);
      set.add(lessonId);
      const completedIds = [...set];
      const finalId = LEVEL_ZERO_LESSONS[LEVEL_ZERO_LESSONS.length - 1]?.id ?? "lz-18";
      const graduated =
        curr.graduated ||
        lessonId === finalId ||
        completedIds.length >= LEVEL_ZERO_LESSONS.length;
      save({
        ...curr,
        completedIds,
        stars: {
          ...curr.stars,
          [lessonId]: Math.max(curr.stars[lessonId] ?? 0, starsEarned),
        },
        graduated,
      });
      recordStudyActivity(lang);
      markDailyRoutineStep("lesson", lang);
      recordGoalActivity(lang, { stages: 1, xp: 25 }, `lz:${lessonId}:${getTodayDateKey()}`);
    },
    [lang, save],
  );

  const setLetterSpeakMode = useCallback(
    (mode: LetterSpeakMode) => {
      const curr = readLevelZeroProgress(lang);
      save({ ...curr, letterSpeakMode: mode });
    },
    [lang, save],
  );

  const toggleMasteredWord = useCallback(
    (wordId: string) => {
      const curr = readLevelZeroProgress(lang);
      const set = new Set(curr.masteredWords);
      const added = !set.has(wordId);
      if (added) set.add(wordId);
      else set.delete(wordId);
      save({ ...curr, masteredWords: [...set] });
      if (added) {
        recordStudyActivity(lang);
        recordGoalActivity(lang, { words: 1, xp: 5 }, `lz-w:${wordId}`);
      }
    },
    [lang, save],
  );

  const dismissBanner = useCallback(() => {
    const curr = readLevelZeroProgress(lang);
    save({ ...curr, dismissedBanner: true });
  }, [lang, save]);

  return {
    progress,
    ready,
    completedCount: progress.completedIds.length,
    totalCount: LEVEL_ZERO_LESSONS.length,
    completeLesson,
    setLetterSpeakMode,
    toggleMasteredWord,
    dismissBanner,
  };
}
