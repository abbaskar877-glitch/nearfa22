import { useCallback, useEffect, useState } from "react";
import type {
  IeltsErrorLogEntry,
  IeltsMockRecord,
  IeltsModuleKey,
  IeltsProgressState,
  IeltsSavedSession,
  IeltsStageProgressRecord,
} from "./types";

export const IELTS_TOTAL_STAGES = 500;
export const IELTS_STAGES_PER_LEVEL = 84;
export const IELTS_STAGES_PER_UNIT = 5;

export interface IeltsBandLevelMeta {
  index: number;
  code: string;
  name: string;
  subtitle: string;
  startStage: number;
  endStage: number;
}

export const IELTS_BAND_LEVELS: IeltsBandLevelMeta[] = [
  {
    index: 0,
    code: "Band 6.5",
    name: "الأساس الأكاديمي والمنطقي",
    subtitle: "بناء مفردات البحث العلمي وتفادي فخاخ الاستماع الأولى",
    startStage: 1,
    endStage: 80,
  },
  {
    index: 1,
    code: "Band 7.0",
    name: "البناء التحليلي وإعادة الصياغة",
    subtitle: "إتقان المتلازمات الأكاديمية وقراءة النصوص متعددة الفقرات",
    startStage: 81,
    endStage: 160,
  },
  {
    index: 2,
    code: "Band 7.5",
    name: "الدقة اللغوية وحجج النقاش",
    subtitle: "نقل الأسلوب إلى اللغة الأكاديمية الرصينة وتحليل الخرائط والأرقام",
    startStage: 161,
    endStage: 240,
  },
  {
    index: 3,
    code: "Band 8.0",
    name: "الفروق الدقيقة والتراكيب المتقدمة",
    subtitle: "الاستماع التحليلي للحوارات الجامعية وبناء الجمل المقلوبة والمعقّدة",
    startStage: 241,
    endStage: 320,
  },
  {
    index: 4,
    code: "Band 8.5",
    name: "الاستنتاج وكشف المعنى الضمني",
    subtitle: "أسئلة الاستدلال المتقدّمة والرد الدبلوماسي في القسم الثالث للمحادثة",
    startStage: 321,
    endStage: 410,
  },
  {
    index: 5,
    code: "Band 9.0",
    name: "التمكّن الكامل بمعيار الممتحن",
    subtitle: "إتقان أقصى درجات الدقة والمرونة الأسلوبية على مستوى Band 9+",
    startStage: 411,
    endStage: 500,
  },
];

const STORAGE_PREFIX = "nearfa-ielts-mastery-v1";
const CHANGE_EVENT = "nearfa-ielts-mastery-change";
const MAX_ERROR_LOG = 220;

const EMPTY_STATE: IeltsProgressState = {
  completedStages: [],
  stages: {},
  stars: {},
  totalXp: 0,
  sessions: {},
  masteredVocabIds: [],
  errorLog: [],
  lastVisitedStage: 1,
};

function getKey(uid?: string | null): string {
  return `${STORAGE_PREFIX}:${uid || "dev"}`;
}

export function getIeltsLevelForStage(stageNumber: number): number {
  const safe = Math.max(1, Math.min(IELTS_TOTAL_STAGES, Math.floor(stageNumber)));
  const found = IELTS_BAND_LEVELS.findIndex((lvl) => safe >= lvl.startStage && safe <= lvl.endStage);
  return found >= 0 ? found : 0;
}

export function computeIeltsStars(
  correct: number,
  wrong: number,
  missedCount: number,
  total: number,
): number {
  const attempts = correct + wrong;
  const accuracy = attempts > 0 ? correct / attempts : 0;
  const firstTryRatio = total > 0 ? (total - missedCount) / total : 0;
  if (accuracy >= 0.88 && firstTryRatio >= 0.82) return 3;
  if (accuracy >= 0.65 || firstTryRatio >= 0.6) return 2;
  return 1;
}

export function estimateBandFromAccuracy(accuracyPct: number, stageNumber: number): string {
  const levelOffset = getIeltsLevelForStage(stageNumber) * 0.35;
  const raw = 5.5 + (accuracyPct / 100) * 2.2 + levelOffset;
  const roundedHalf = Math.min(9.0, Math.max(6.0, Math.round(raw * 2) / 2));
  return roundedHalf.toFixed(1);
}

export function readIeltsProgress(uid?: string | null): IeltsProgressState {
  if (typeof window === "undefined") return EMPTY_STATE;
  try {
    const raw = localStorage.getItem(getKey(uid));
    if (!raw) return EMPTY_STATE;
    const parsed = JSON.parse(raw) as Partial<IeltsProgressState>;
    const completedStages = Array.isArray(parsed.completedStages)
      ? Array.from(
          new Set(parsed.completedStages.filter((n) => n >= 1 && n <= IELTS_TOTAL_STAGES)),
        ).sort((a, b) => a - b)
      : [];
    const stages = parsed.stages && typeof parsed.stages === "object" ? parsed.stages : {};
    const stars: Record<number, number> =
      parsed.stars && typeof parsed.stars === "object" ? { ...parsed.stars } : {};
    // Backfill stars for previously completed stages
    for (const sNum of completedStages) {
      if (!stars[sNum] || stars[sNum] < 1) {
        stars[sNum] = stages[sNum]?.stars ?? 3;
      }
    }
    return {
      completedStages,
      stages,
      stars,
      totalXp: typeof parsed.totalXp === "number" && Number.isFinite(parsed.totalXp) ? parsed.totalXp : 0,
      sessions: parsed.sessions && typeof parsed.sessions === "object" ? parsed.sessions : {},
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
      mockHistory: Array.isArray(parsed.mockHistory) ? parsed.mockHistory.slice(0, 20) : [],
      writingLabDoneIds: Array.isArray(parsed.writingLabDoneIds)
        ? Array.from(new Set(parsed.writingLabDoneIds))
        : [],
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

export function getSavedIeltsSession(
  stageNumber: number,
  uid?: string | null,
): IeltsSavedSession | null {
  const state = readIeltsProgress(uid);
  return state.sessions[stageNumber] ?? null;
}

export function getAllSavedIeltsSessions(uid?: string | null): IeltsSavedSession[] {
  const state = readIeltsProgress(uid);
  return Object.values(state.sessions)
    .filter((s) => s && Array.isArray(s.queue) && s.pos > 0)
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

export function getTotalIeltsStars(state: IeltsProgressState): number {
  let sum = 0;
  for (const val of Object.values(state.stars || {})) {
    sum += Number(val) || 0;
  }
  return sum;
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

  const saveSession = useCallback(
    (session: Omit<IeltsSavedSession, "updatedAt">) => {
      const current = readIeltsProgress(uid);
      const nextSessions = {
        ...current.sessions,
        [session.stageNumber]: { ...session, updatedAt: Date.now() },
      };
      writeIeltsProgress({ ...current, sessions: nextSessions }, uid);
    },
    [uid],
  );

  const clearSession = useCallback(
    (stageNumber: number) => {
      const current = readIeltsProgress(uid);
      if (!current.sessions[stageNumber]) return;
      const nextSessions = { ...current.sessions };
      delete nextSessions[stageNumber];
      writeIeltsProgress({ ...current, sessions: nextSessions }, uid);
    },
    [uid],
  );

  const recordPartialStar = useCallback(
    (stageNumber: number, starValue = 1) => {
      const current = readIeltsProgress(uid);
      const existing = current.stars[stageNumber] ?? 0;
      if (existing >= starValue) return;
      writeIeltsProgress(
        {
          ...current,
          stars: { ...current.stars, [stageNumber]: starValue },
        },
        uid,
      );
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

  const markVocabBatchMastered = useCallback(
    (vocabIds: string[]) => {
      if (!vocabIds.length) return;
      const current = readIeltsProgress(uid);
      const set = new Set([...current.masteredVocabIds, ...vocabIds]);
      if (set.size === current.masteredVocabIds.length) return;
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
    (
      stageNumber: number,
      opts?: { stars?: number; xpEarned?: number; accuracyPct?: number; vocabIds?: string[] },
    ) => {
      const current = readIeltsProgress(uid);
      const completedSet = new Set(current.completedStages);
      completedSet.add(stageNumber);
      const stages = { ...current.stages };
      const rec = ensureStageRecord(stages, stageNumber);
      const earnedStars = Math.max(rec.stars ?? 0, opts?.stars ?? 3);
      rec.completed = true;
      rec.completedAt = Date.now();
      rec.stars = earnedStars;
      if (typeof opts?.accuracyPct === "number") {
        rec.bestAccuracy = Math.max(rec.bestAccuracy ?? 0, opts.accuracyPct);
      }
      if (typeof opts?.xpEarned === "number") {
        rec.xp = (rec.xp ?? 0) + opts.xpEarned;
      }
      rec.modules = {
        vocab: true,
        listening: true,
        reading: true,
        speaking: true,
        ...rec.modules,
      };
      stages[stageNumber] = rec;

      const nextSessions = { ...current.sessions };
      delete nextSessions[stageNumber];

      const nextMastered = opts?.vocabIds?.length
        ? Array.from(new Set([...current.masteredVocabIds, ...opts.vocabIds]))
        : current.masteredVocabIds;

      writeIeltsProgress(
        {
          ...current,
          completedStages: Array.from(completedSet).sort((a, b) => a - b),
          stages,
          stars: {
            ...current.stars,
            [stageNumber]: Math.max(current.stars[stageNumber] ?? 0, earnedStars),
          },
          totalXp: current.totalXp + (opts?.xpEarned ?? 0),
          sessions: nextSessions,
          masteredVocabIds: nextMastered,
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

  const saveMockResult = useCallback(
    (record: Omit<IeltsMockRecord, "id" | "completedAt">) => {
      const current = readIeltsProgress(uid);
      const nextRec: IeltsMockRecord = {
        ...record,
        id: `mock-${Date.now()}`,
        completedAt: Date.now(),
      };
      const prev = Array.isArray(current.mockHistory) ? current.mockHistory : [];
      writeIeltsProgress(
        {
          ...current,
          mockHistory: [nextRec, ...prev].slice(0, 20),
          totalXp: current.totalXp + 120,
        },
        uid,
      );
    },
    [uid],
  );

  const markWritingTaskDone = useCallback(
    (taskId: string) => {
      const current = readIeltsProgress(uid);
      const prev = Array.isArray(current.writingLabDoneIds) ? current.writingLabDoneIds : [];
      if (prev.includes(taskId)) return;
      writeIeltsProgress(
        {
          ...current,
          writingLabDoneIds: [...prev, taskId],
          totalXp: current.totalXp + 60,
        },
        uid,
      );
    },
    [uid],
  );

  return {
    progress: state,
    completedCount: state.completedStages.length,
    totalStars: getTotalIeltsStars(state),
    totalStages: IELTS_TOTAL_STAGES,
    markVisitedStage,
    saveSession,
    clearSession,
    recordPartialStar,
    toggleVocabMastered,
    markVocabBatchMastered,
    markModuleComplete,
    completeStage,
    logErrors,
    clearErrorLog,
    saveMockResult,
    markWritingTaskDone,
  };
}
