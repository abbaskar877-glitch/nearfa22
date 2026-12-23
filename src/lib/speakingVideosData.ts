import { useCallback, useEffect, useState } from "react";
import { queryOptions } from "@tanstack/react-query";
import { markDailyRoutineStep } from "./dailyRoutine";
import { recordGoalActivity } from "./goals";
import { scopedStorageKey } from "./prefs";
import { recordStudyActivity } from "./studyActivity";

export type SpeakingSceneTheme =
  | "greeting"
  | "cafe"
  | "street"
  | "office"
  | "travel"
  | "studio";

export interface SpeakingVideoLine {
  id: string;
  speaker: "A" | "B";
  speakerNameAr: string;
  text: string;
  pron: string;
  ar: string;
  fastNoteAr?: string;
}

export interface SpeakingVideoQuizItem {
  id: string;
  listenLineIdx: number;
  questionAr: string;
  optionsAr: string[];
  correctIdx: number;
}

export interface SpeakingVideoLesson {
  id: string;
  levelIdx: number;
  levelCode: "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
  levelNameAr: string;
  speedLabelAr: string;
  recommendedRate: number;
  titleAr: string;
  subtitleAr: string;
  sceneTheme: SpeakingSceneTheme;
  durationSec: number;
  speedTipAr: string;
  lines: SpeakingVideoLine[];
  quiz: SpeakingVideoQuizItem[];
}

export interface SpeakingLevelMeta {
  levelIdx: number;
  code: "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
  nameAr: string;
  speedLabelAr: string;
  recommendedRate: number;
  goalAr: string;
}

export interface SpeakingVideosCatalogResponse {
  levels: SpeakingLevelMeta[];
  videos: SpeakingVideoLesson[];
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json() as Promise<T>;
}

export const speakingVideosCatalogQuery = (lang = "en", uiLang = "ar") =>
  queryOptions({
    queryKey: ["speaking-videos", lang, uiLang],
    queryFn: () =>
      fetchJson<SpeakingVideosCatalogResponse>(
        `/api/speaking-videos?lang=${encodeURIComponent(lang)}&uiLang=${encodeURIComponent(uiLang)}`,
      ),
    staleTime: 300000,
    gcTime: 1800000,
  });

export const speakingVideoDetailQuery = (videoId: string, lang = "en", uiLang = "ar") =>
  queryOptions({
    queryKey: ["speaking-video", videoId, lang, uiLang],
    queryFn: () =>
      fetchJson<SpeakingVideoLesson>(
        `/api/speaking-videos/${encodeURIComponent(videoId)}?lang=${encodeURIComponent(lang)}&uiLang=${encodeURIComponent(uiLang)}`,
      ),
    staleTime: 300000,
    gcTime: 1800000,
  });

export interface SpeakingVideoCompletion {
  videoId: string;
  stars: number;
  accuracy: number;
  maxRateMastered: number;
  completedAt: number;
}

export interface SpeakingVideosProgressState {
  completed: Record<string, SpeakingVideoCompletion>;
  xp: number;
}

const STORAGE_KEY = "lugha-speaking-videos-v1";
const CHANGE_EVENT = "lugha-speaking-videos-change";

const EMPTY_PROGRESS: SpeakingVideosProgressState = {
  completed: {},
  xp: 0,
};

export function readSpeakingVideosProgress(lang = "en"): SpeakingVideosProgressState {
  try {
    const raw = JSON.parse(
      localStorage.getItem(scopedStorageKey(STORAGE_KEY, lang)) ?? "null",
    );
    if (!raw || typeof raw !== "object") return EMPTY_PROGRESS;
    return {
      completed:
        raw.completed && typeof raw.completed === "object" ? raw.completed : {},
      xp: Number(raw.xp) || 0,
    };
  } catch {
    return EMPTY_PROGRESS;
  }
}

export function useSpeakingVideosProgress(lang = "en") {
  const [state, setState] = useState<SpeakingVideosProgressState>(() =>
    readSpeakingVideosProgress(lang),
  );

  useEffect(() => {
    setState(readSpeakingVideosProgress(lang));
    const sync = () => setState(readSpeakingVideosProgress(lang));
    window.addEventListener(CHANGE_EVENT, sync);
    window.addEventListener("lugha-sync", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync);
      window.removeEventListener("lugha-sync", sync);
      window.removeEventListener("storage", sync);
    };
  }, [lang]);

  const recordCompletion = useCallback(
    (entry: Omit<SpeakingVideoCompletion, "completedAt">, xpEarned = 45) => {
      const current = readSpeakingVideosProgress(lang);
      const prev = current.completed[entry.videoId];
      const next: SpeakingVideosProgressState = {
        completed: {
          ...current.completed,
          [entry.videoId]: {
            videoId: entry.videoId,
            stars: Math.max(prev?.stars ?? 0, entry.stars),
            accuracy: Math.max(prev?.accuracy ?? 0, entry.accuracy),
            maxRateMastered: Math.max(
              prev?.maxRateMastered ?? 0,
              entry.maxRateMastered,
            ),
            completedAt: Date.now(),
          },
        },
        xp: current.xp + xpEarned,
      };
      try {
        localStorage.setItem(
          scopedStorageKey(STORAGE_KEY, lang),
          JSON.stringify(next),
        );
      } catch {
        // ignore storage errors
      }
      setState(next);
      recordStudyActivity(lang);
      recordGoalActivity(lang, { xp: xpEarned }, `speaking:${entry.videoId}`);
      markDailyRoutineStep("lesson", lang);
      window.dispatchEvent(new Event(CHANGE_EVENT));
      window.dispatchEvent(new Event("lugha-sync"));
    },
    [lang],
  );

  const completedCount = Object.keys(state.completed).length;

  return {
    progress: state,
    completedCount,
    recordCompletion,
  };
}
