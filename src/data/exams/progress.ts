import { useCallback, useEffect, useState } from "react";
import { getExamById, getExamTierForStage } from "./catalog";
import type {
  ExamCertSpec,
  ExamErrorLogEntry,
  ExamMockResult,
  ExamProgressState,
  ExamSavedSession,
} from "./types";

const STORAGE_PREFIX = "nearfa-exam-mastery-v1";
const CHANGE_EVENT = "nearfa-exam-mastery-change";
const MAX_ERROR_LOG = 220;

const EMPTY_STATE: ExamProgressState = {
  completedStages: [],
  stars: {},
  bestAccuracy: {},
  totalXp: 0,
  sessions: {},
  masteredIds: [],
  errorLog: [],
  mockHistory: [],
  lastVisitedStage: 1,
};

function makeKey(examId: string, uid?: string | null): string {
  return `${STORAGE_PREFIX}:${examId}:${uid || "guest"}`;
}

export function computeExamStars(
  correct: number,
  wrong: number,
  missedCount: number,
  total: number,
): number {
  const attempts = correct + wrong;
  const accuracy = attempts > 0 ? correct / attempts : 0;
  const firstTryRatio = total > 0 ? Math.max(0, total - missedCount) / total : 0;
  if (accuracy >= 0.88 && firstTryRatio >= 0.82) return 3;
  if (accuracy >= 0.65 || firstTryRatio >= 0.6) return 2;
  return 1;
}

export function estimateExamScoreLabel(
  cert: ExamCertSpec,
  accuracyPct: number,
  stageNumber: number,
): { scoreLabel: string; numericScore: number } {
  const tier = getExamTierForStage(cert, stageNumber);
  const ratio = Math.min(1, Math.max(0.4, (accuracyPct / 100) * 0.88 + (tier.index / Math.max(1, cert.tiers.length - 1)) * 0.16));

  if (cert.maxNumericScore === 9) {
    const band = Math.min(9.0, Math.max(5.0, Math.round((5.0 + ratio * 4.0) * 2) / 2));
    return { scoreLabel: `Band ${band.toFixed(1)}`, numericScore: band };
  }
  if (cert.maxNumericScore === 5) {
    const sc = Math.min(5.0, Math.max(2.0, Math.round((2.0 + ratio * 3.0) * 10) / 10));
    return { scoreLabel: `${sc.toFixed(1)} / 5.0`, numericScore: sc };
  }
  if (cert.maxNumericScore === 6) {
    const lvl = Math.min(6, Math.max(1, Math.round(1 + ratio * 5)));
    return { scoreLabel: `Level ${lvl} / 6`, numericScore: lvl };
  }
  if (cert.maxNumericScore === 12) {
    const steps = [2, 4, 7, 10, 12];
    const idx = Math.min(steps.length - 1, Math.floor(ratio * steps.length));
    return { scoreLabel: `${steps[idx]} / 12`, numericScore: steps[idx] };
  }
  if (cert.id === "de-testdaf") {
    const tdn = Math.min(20, Math.max(12, Math.round(12 + ratio * 8)));
    const perPart = tdn >= 19 ? "TDN 5" : tdn >= 16 ? "TDN 4" : "TDN 3";
    return { scoreLabel: `${perPart} (${tdn}/20)`, numericScore: tdn };
  }
  const scaled = Math.min(
    cert.maxNumericScore,
    Math.max(cert.minNumericScore, Math.round(cert.minNumericScore + ratio * (cert.maxNumericScore - cert.minNumericScore))),
  );
  return {
    scoreLabel: `${tier.code} · ${scaled}/${cert.maxNumericScore}`,
    numericScore: scaled,
  };
}

export function readExamProgress(examId: string, uid?: string | null): ExamProgressState {
  if (typeof window === "undefined") return EMPTY_STATE;
  const cert = getExamById(examId);
  const maxStages = cert?.totalStages ?? 300;
  try {
    const raw = localStorage.getItem(makeKey(examId, uid));
    if (!raw) return EMPTY_STATE;
    const parsed = JSON.parse(raw) as Partial<ExamProgressState>;
    const completedStages = Array.isArray(parsed.completedStages)
      ? Array.from(new Set(parsed.completedStages.filter((n) => n >= 1 && n <= maxStages))).sort((a, b) => a - b)
      : [];
    const stars: Record<number, number> =
      parsed.stars && typeof parsed.stars === "object" ? { ...parsed.stars } : {};
    for (const s of completedStages) {
      if (!stars[s] || stars[s] < 1) stars[s] = 3;
    }
    return {
      completedStages,
      stars,
      bestAccuracy: parsed.bestAccuracy && typeof parsed.bestAccuracy === "object" ? parsed.bestAccuracy : {},
      totalXp: typeof parsed.totalXp === "number" && Number.isFinite(parsed.totalXp) ? parsed.totalXp : 0,
      sessions: parsed.sessions && typeof parsed.sessions === "object" ? parsed.sessions : {},
      masteredIds: Array.isArray(parsed.masteredIds) ? Array.from(new Set(parsed.masteredIds)) : [],
      errorLog: Array.isArray(parsed.errorLog) ? parsed.errorLog.slice(0, MAX_ERROR_LOG) : [],
      mockHistory: Array.isArray(parsed.mockHistory) ? parsed.mockHistory.slice(0, 20) : [],
      lastVisitedStage:
        typeof parsed.lastVisitedStage === "number" &&
        parsed.lastVisitedStage >= 1 &&
        parsed.lastVisitedStage <= maxStages
          ? parsed.lastVisitedStage
          : 1,
    };
  } catch {
    return EMPTY_STATE;
  }
}

function writeExamProgress(examId: string, next: ExamProgressState, uid?: string | null): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(makeKey(examId, uid), JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: { examId } }));
}

export function getSavedExamSession(
  examId: string,
  stageNumber: number,
  uid?: string | null,
): ExamSavedSession | null {
  return readExamProgress(examId, uid).sessions[stageNumber] ?? null;
}

export function getAllSavedExamSessions(examId: string, uid?: string | null): ExamSavedSession[] {
  const state = readExamProgress(examId, uid);
  return Object.values(state.sessions)
    .filter((s) => s && Array.isArray(s.queue) && s.pos > 0)
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

export function getTotalExamStars(state: ExamProgressState): number {
  let total = 0;
  for (const val of Object.values(state.stars || {})) {
    total += Number(val) || 0;
  }
  return total;
}

export function useExamProgress(examId: string, uid?: string | null) {
  const [state, setState] = useState<ExamProgressState>(() => readExamProgress(examId, uid));
  const cert = getExamById(examId);
  const totalStages = cert?.totalStages ?? 180;

  useEffect(() => {
    const sync = () => setState(readExamProgress(examId, uid));
    sync();
    window.addEventListener(CHANGE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [examId, uid]);

  const markVisitedStage = useCallback(
    (stageNumber: number) => {
      const cur = readExamProgress(examId, uid);
      if (cur.lastVisitedStage === stageNumber) return;
      writeExamProgress(examId, { ...cur, lastVisitedStage: stageNumber }, uid);
    },
    [examId, uid],
  );

  const saveSession = useCallback(
    (session: Omit<ExamSavedSession, "updatedAt">) => {
      const cur = readExamProgress(examId, uid);
      writeExamProgress(
        examId,
        {
          ...cur,
          sessions: {
            ...cur.sessions,
            [session.stageNumber]: { ...session, updatedAt: Date.now() },
          },
        },
        uid,
      );
    },
    [examId, uid],
  );

  const clearSession = useCallback(
    (stageNumber: number) => {
      const cur = readExamProgress(examId, uid);
      if (!cur.sessions[stageNumber]) return;
      const nextSessions = { ...cur.sessions };
      delete nextSessions[stageNumber];
      writeExamProgress(examId, { ...cur, sessions: nextSessions }, uid);
    },
    [examId, uid],
  );

  const recordPartialStar = useCallback(
    (stageNumber: number, starValue = 1) => {
      const cur = readExamProgress(examId, uid);
      if ((cur.stars[stageNumber] ?? 0) >= starValue) return;
      writeExamProgress(
        examId,
        { ...cur, stars: { ...cur.stars, [stageNumber]: starValue } },
        uid,
      );
    },
    [examId, uid],
  );

  const completeStage = useCallback(
    (
      stageNumber: number,
      opts?: { stars?: number; xpEarned?: number; accuracyPct?: number; vocabIds?: string[] },
    ) => {
      const cur = readExamProgress(examId, uid);
      const completedSet = new Set(cur.completedStages);
      completedSet.add(stageNumber);

      const nextSessions = { ...cur.sessions };
      delete nextSessions[stageNumber];

      const earnedStars = Math.max(cur.stars[stageNumber] ?? 0, opts?.stars ?? 3);
      const prevAcc = cur.bestAccuracy[stageNumber] ?? 0;

      writeExamProgress(
        examId,
        {
          ...cur,
          completedStages: Array.from(completedSet).sort((a, b) => a - b),
          stars: { ...cur.stars, [stageNumber]: earnedStars },
          bestAccuracy: {
            ...cur.bestAccuracy,
            [stageNumber]: Math.max(prevAcc, opts?.accuracyPct ?? 0),
          },
          totalXp: cur.totalXp + (opts?.xpEarned ?? 0),
          sessions: nextSessions,
          masteredIds: opts?.vocabIds?.length
            ? Array.from(new Set([...cur.masteredIds, ...opts.vocabIds]))
            : cur.masteredIds,
          lastVisitedStage: Math.min(totalStages, stageNumber + 1),
        },
        uid,
      );
    },
    [examId, uid, totalStages],
  );

  const logErrors = useCallback(
    (entries: Omit<ExamErrorLogEntry, "id" | "createdAt">[]) => {
      if (!entries.length) return;
      const cur = readExamProgress(examId, uid);
      const now = Date.now();
      const fresh: ExamErrorLogEntry[] = entries.map((e, idx) => ({
        ...e,
        id: `${examId}-${e.stageNumber}-${now}-${idx}`,
        createdAt: now,
      }));
      const seen = new Set(fresh.map((f) => `${f.stageNumber}:${f.module}:${f.prompt}`));
      const retained = cur.errorLog.filter(
        (old) => !seen.has(`${old.stageNumber}:${old.module}:${old.prompt}`),
      );
      writeExamProgress(
        examId,
        { ...cur, errorLog: [...fresh, ...retained].slice(0, MAX_ERROR_LOG) },
        uid,
      );
    },
    [examId, uid],
  );

  const clearErrorLog = useCallback(() => {
    const cur = readExamProgress(examId, uid);
    writeExamProgress(examId, { ...cur, errorLog: [] }, uid);
  }, [examId, uid]);

  const saveMockResult = useCallback(
    (record: Omit<ExamMockResult, "id" | "completedAt">) => {
      const cur = readExamProgress(examId, uid);
      const nextRec: ExamMockResult = {
        ...record,
        id: `${examId}-mock-${Date.now()}`,
        completedAt: Date.now(),
      };
      writeExamProgress(
        examId,
        {
          ...cur,
          mockHistory: [nextRec, ...cur.mockHistory].slice(0, 20),
          totalXp: cur.totalXp + 120,
        },
        uid,
      );
    },
    [examId, uid],
  );

  return {
    progress: state,
    completedCount: state.completedStages.length,
    totalStars: getTotalExamStars(state),
    totalStages,
    markVisitedStage,
    saveSession,
    clearSession,
    recordPartialStar,
    completeStage,
    logErrors,
    clearErrorLog,
    saveMockResult,
  };
}
