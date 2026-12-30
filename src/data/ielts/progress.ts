import { useCallback, useEffect, useState } from "react";
import type {
  IeltsErrorLogEntry,
  IeltsModuleKey,
  IeltsProgressState,
  IeltsStageProgressRecord,
} from "./types";

export const IELTS_TOTAL_STAGES = 300;
const STORAGE_PREFIX = "nearfa-ielts-mastery-v1";
const CHANGE_EVENT = "nearfa-ielts-mastery-change";
const MAX_ERROR_LOG = 180;

const EMPTY_STATE: IeltsProgressState = {
  completedStages: [],
  stages: {},
  masteredVocabIds: [],
  errorLog: [],
  lastVisitedStage: 1,
};

function getKey(uid?: string | null): string {
  return `${STORAGE_PREFIX}:${uid || "dev"}`;
}

export function readIeltsProgress(uid?: string | null): IeltsProgressState {
  if (typeof window === "undefined") return EMPTY_STATE;
  try {
    const raw = localStorage.getItem(getKey(uid));
    if (!raw) return EMPTY_STATE;
    const parsed = JSON.parse(raw) as Partial<IeltsProgressState>;
    return {
      completedStages: Array.isArray(parsed.completedStages)
        ? Array.from(new Set(parsed.completedStages.filter((n) => n >= 1 && n <= IELTS_TOTAL_STAGES))).sort(
            (a, b) => a - b,
          )
        : [],
      stages: parsed.stages && typeof parsed.stages === "object" ? parsed.stages : {},
      masteredVocabIds: Array.isArray(parsed.masteredVocabIds)
        ? Array.from(new Set(parsed.masteredVocabIds))
        : [],
      errorLog: Array.isArray(parsed.errorLog) ? parsed.errorLog.slice(0, MAX_ERROR_LOG) : [],
      lastVisitedStage:
        typeof parsed.lastVisitedStage === "number" &&
        parsed.lastVisitedStage >= 1 &&
        parsed.lastVisitedStage <= IELTS_TOTAL_STAGES
          ? parsed.lastVisitedStage
          : 1,
    };
  } catch {
    return EMPTY_STATE;
  }
}

function writeIeltsProgress(next: IeltsProgressState, uid?: string | null): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(getKey(uid), JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function ensureStageRecord(
  stages: Record<number, IeltsStageProgressRecord>,
  stageNumber: number,
): IeltsStageProgressRecord {
  const existing = stages[stageNumber];
  if (existing) return { ...existing, modules: { ...existing.modules } };
  return { completed: false, modules: {} };
}

export function useIeltsProgress(uid?: string | null) {
  const [state, setState] = useState<IeltsProgressState>(() => readIeltsProgress(uid));

  useEffect(() => {
    const sync = () => setState(readIeltsProgress(uid));
    sync();
    window.addEventListener(CHANGE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [uid]);

  const markVisitedStage = useCallback(
    (stageNumber: number) => {
      const current = readIeltsProgress(uid);
      if (current.lastVisitedStage === stageNumber) return;
      writeIeltsProgress({ ...current, lastVisitedStage: stageNumber }, uid);
    },
    [uid],
  );

  const toggleVocabMastered = useCallback(
    (vocabId: string) => {
      const current = readIeltsProgress(uid);
      const set = new Set(current.masteredVocabIds);
      if (set.has(vocabId)) set.delete(vocabId);
      else set.add(vocabId);
      writeIeltsProgress({ ...current, masteredVocabIds: Array.from(set) }, uid);
    },
    [uid],
  );

  const markModuleComplete = useCallback(
    (stageNumber: number, module: IeltsModuleKey, scorePct?: number) => {
      const current = readIeltsProgress(uid);
      const stages = { ...current.stages };
      const rec = ensureStageRecord(stages, stageNumber);
      rec.modules[module] = true;
      if (module === "listening" && typeof scorePct === "number") {
        rec.listeningBestPct = Math.max(rec.listeningBestPct ?? 0, scorePct);
      }
      if (module === "reading" && typeof scorePct === "number") {
        rec.readingBestPct = Math.max(rec.readingBestPct ?? 0, scorePct);
      }
      stages[stageNumber] = rec;
      writeIeltsProgress({ ...current, stages }, uid);
    },
    [uid],
  );

  const completeStage = useCallback(
    (stageNumber: number) => {
      const current = readIeltsProgress(uid);
      const completedSet = new Set(current.completedStages);
      completedSet.add(stageNumber);
      const stages = { ...current.stages };
      const rec = ensureStageRecord(stages, stageNumber);
      rec.completed = true;
      rec.completedAt = Date.now();
      rec.modules = {
        vocab: true,
        listening: true,
        reading: true,
        speaking: true,
        ...rec.modules,
      };
      stages[stageNumber] = rec;
      writeIeltsProgress(
        {
          ...current,
          completedStages: Array.from(completedSet).sort((a, b) => a - b),
          stages,
          lastVisitedStage: Math.min(IELTS_TOTAL_STAGES, stageNumber + 1),
        },
        uid,
      );
    },
    [uid],
  );

  const logErrors = useCallback(
    (entries: Omit<IeltsErrorLogEntry, "id" | "createdAt">[]) => {
      if (!entries.length) return;
      const current = readIeltsProgress(uid);
      const now = Date.now();
      const fresh: IeltsErrorLogEntry[] = entries.map((e, i) => ({
        ...e,
        id: `${e.stageNumber}-${e.module}-${now}-${i}`,
        createdAt: now,
      }));
      // Deduplicate same stage+questionPrompt keeping the newest
      const seen = new Set(fresh.map((f) => `${f.stageNumber}:${f.module}:${f.questionPrompt}`));
      const retained = current.errorLog.filter(
        (old) => !seen.has(`${old.stageNumber}:${old.module}:${old.questionPrompt}`),
      );
      writeIeltsProgress(
        { ...current, errorLog: [...fresh, ...retained].slice(0, MAX_ERROR_LOG) },
        uid,
      );
    },
    [uid],
  );

  const clearErrorLog = useCallback(() => {
    const current = readIeltsProgress(uid);
    writeIeltsProgress({ ...current, errorLog: [] }, uid);
  }, [uid]);

  return {
    progress: state,
    completedCount: state.completedStages.length,
    totalStages: IELTS_TOTAL_STAGES,
    markVisitedStage,
    toggleVocabMastered,
    markModuleComplete,
    completeStage,
    logErrors,
    clearErrorLog,
  };
}
