import { useCallback, useEffect, useState } from "react";
import type {
  ListenAnalyzeErrorEntry,
  ListenAnalyzeProgressState,
  ListenAnalyzeQuestionKind,
  ListenAnalyzeSessionProgress,
} from "./types";

const STORAGE_PREFIX = "nearfa-listen-analyze-v1";
const CHANGE_EVENT = "nearfa-listen-analyze-change";
const MAX_ERROR_LOG = 360;

const EMPTY_STATE: ListenAnalyzeProgressState = {
  sessions: {},
  bookmarks: [],
  errorLog: [],
  totalAnswered: 0,
  totalCorrect: 0,
  totalWrong: 0,
  interviewSessionsDone: 0,
};

export function makeSessionKey(lang: string, sessionId: number): string {
  return `${lang}:${sessionId}`;
}

function getStorageKey(uid?: string | null): string {
  return `${STORAGE_PREFIX}:${uid || "dev"}`;
}

export function readListenAnalyzeProgress(uid?: string | null): ListenAnalyzeProgressState {
  if (typeof window === "undefined") return EMPTY_STATE;
  try {
    const raw = localStorage.getItem(getStorageKey(uid));
    if (!raw) return EMPTY_STATE;
    const parsed = JSON.parse(raw) as Partial<ListenAnalyzeProgressState>;
    return {
      sessions: parsed.sessions && typeof parsed.sessions === "object" ? parsed.sessions : {},
      bookmarks: Array.isArray(parsed.bookmarks) ? Array.from(new Set(parsed.bookmarks)) : [],
      errorLog: Array.isArray(parsed.errorLog) ? parsed.errorLog.slice(0, MAX_ERROR_LOG) : [],
      totalAnswered: typeof parsed.totalAnswered === "number" ? parsed.totalAnswered : 0,
      totalCorrect: typeof parsed.totalCorrect === "number" ? parsed.totalCorrect : 0,
      totalWrong: typeof parsed.totalWrong === "number" ? parsed.totalWrong : 0,
      interviewSessionsDone:
        typeof parsed.interviewSessionsDone === "number" ? parsed.interviewSessionsDone : 0,
    };
  } catch {
    return EMPTY_STATE;
  }
}

function writeListenAnalyzeProgress(next: ListenAnalyzeProgressState, uid?: string | null): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(getStorageKey(uid), JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function getListenAnalyzeAnalytics(state: ListenAnalyzeProgressState, langFilter?: string) {
  let completedSessions = 0;
  let completedSegments = 0;
  let notesCount = 0;
  const savedNotes: Array<{ lang: string; sessionId: number; notes: string; updatedAt: number }> = [];

  for (const [key, rec] of Object.entries(state.sessions)) {
    const [kLang, kIdRaw] = key.split(":");
    if (langFilter && kLang !== langFilter) continue;
    const segCount = rec.completedSegments?.length ?? 0;
    completedSegments += segCount;
    if (segCount >= 10) completedSessions += 1;
    if (rec.notes && rec.notes.trim().length > 0) {
      notesCount += 1;
      savedNotes.push({
        lang: kLang,
        sessionId: Number(kIdRaw) || 1,
        notes: rec.notes,
        updatedAt: rec.updatedAt || 0,
      });
    }
  }
  savedNotes.sort((a, b) => b.updatedAt - a.updatedAt);

  const bookmarkedCount = langFilter
    ? state.bookmarks.filter((b) => b.startsWith(`${langFilter}:`)).length
    : state.bookmarks.length;
  const errorCount = langFilter
    ? state.errorLog.filter((e) => e.lang === langFilter).length
    : state.errorLog.length;
  const accuracyPct =
    state.totalAnswered > 0 ? Math.round((state.totalCorrect / state.totalAnswered) * 100) : 0;

  return {
    completedSessions,
    completedSegments,
    bookmarkedCount,
    errorCount,
    notesCount,
    savedNotes,
    accuracyPct,
    totalAnswered: state.totalAnswered,
    interviewSessionsDone: state.interviewSessionsDone,
  };
}

export function useListenAnalyzeProgress(uid?: string | null) {
  const [state, setState] = useState<ListenAnalyzeProgressState>(() =>
    readListenAnalyzeProgress(uid),
  );

  useEffect(() => {
    const sync = () => setState(readListenAnalyzeProgress(uid));
    sync();
    window.addEventListener(CHANGE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [uid]);

  const toggleBookmark = useCallback(
    (lang: string, sessionId: number) => {
      const current = readListenAnalyzeProgress(uid);
      const key = makeSessionKey(lang, sessionId);
      const set = new Set(current.bookmarks);
      if (set.has(key)) set.delete(key);
      else set.add(key);
      writeListenAnalyzeProgress({ ...current, bookmarks: Array.from(set) }, uid);
    },
    [uid],
  );

  const saveSessionNotes = useCallback(
    (lang: string, sessionId: number, notes: string) => {
      const current = readListenAnalyzeProgress(uid);
      const key = makeSessionKey(lang, sessionId);
      const existing: ListenAnalyzeSessionProgress = current.sessions[key] ?? {
        completedSegments: [],
        segmentScores: {},
        lastSegmentIndex: 0,
        updatedAt: Date.now(),
      };
      writeListenAnalyzeProgress(
        {
          ...current,
          sessions: {
            ...current.sessions,
            [key]: { ...existing, notes, updatedAt: Date.now() },
          },
        },
        uid,
      );
    },
    [uid],
  );

  const recordSegmentCompletion = useCallback(
    (opts: {
      lang: string;
      sessionId: number;
      segmentIndex: number;
      correct: number;
      total: number;
      mode: "practice" | "interview";
      bandLabel: string;
      errors: Array<{
        kind: ListenAnalyzeQuestionKind;
        labelAr: string;
        prompt: string;
        userAnswer: string;
        correctAnswer: string;
        explanation: string;
      }>;
    }) => {
      const current = readListenAnalyzeProgress(uid);
      const key = makeSessionKey(opts.lang, opts.sessionId);
      const existing: ListenAnalyzeSessionProgress = current.sessions[key] ?? {
        completedSegments: [],
        segmentScores: {},
        lastSegmentIndex: opts.segmentIndex,
        updatedAt: Date.now(),
      };
      const segSet = new Set(existing.completedSegments);
      segSet.add(opts.segmentIndex);
      const accuracyPct = opts.total > 0 ? Math.round((opts.correct / opts.total) * 100) : 0;
      const prevScore = existing.segmentScores[opts.segmentIndex];
      const nextScore =
        prevScore && prevScore.accuracyPct > accuracyPct && prevScore.mode === "interview"
          ? prevScore
          : {
              correct: opts.correct,
              total: opts.total,
              accuracyPct,
              mode: opts.mode,
              bandLabel: opts.bandLabel,
              completedAt: Date.now(),
            };

      const updatedSession: ListenAnalyzeSessionProgress = {
        ...existing,
        completedSegments: Array.from(segSet).sort((a, b) => a - b),
        segmentScores: { ...existing.segmentScores, [opts.segmentIndex]: nextScore },
        lastSegmentIndex: Math.min(9, opts.segmentIndex + 1),
        updatedAt: Date.now(),
      };

      const now = Date.now();
      const freshErrors: ListenAnalyzeErrorEntry[] = opts.errors.map((e, i) => ({
        ...e,
        id: `${opts.lang}-${opts.sessionId}-${opts.segmentIndex}-${now}-${i}`,
        lang: opts.lang,
        sessionId: opts.sessionId,
        segmentIndex: opts.segmentIndex,
        createdAt: now,
      }));
      const wrongCount = Math.max(0, opts.total - opts.correct);

      writeListenAnalyzeProgress(
        {
          ...current,
          sessions: { ...current.sessions, [key]: updatedSession },
          errorLog: [...freshErrors, ...current.errorLog].slice(0, MAX_ERROR_LOG),
          totalAnswered: current.totalAnswered + opts.total,
          totalCorrect: current.totalCorrect + opts.correct,
          totalWrong: current.totalWrong + wrongCount,
          interviewSessionsDone:
            current.interviewSessionsDone + (opts.mode === "interview" ? 1 : 0),
        },
        uid,
      );
    },
    [uid],
  );

  const setLastSegmentIndex = useCallback(
    (lang: string, sessionId: number, segmentIndex: number) => {
      const current = readListenAnalyzeProgress(uid);
      const key = makeSessionKey(lang, sessionId);
      const existing: ListenAnalyzeSessionProgress = current.sessions[key] ?? {
        completedSegments: [],
        segmentScores: {},
        lastSegmentIndex: segmentIndex,
        updatedAt: Date.now(),
      };
      if (existing.lastSegmentIndex === segmentIndex) return;
      writeListenAnalyzeProgress(
        {
          ...current,
          sessions: {
            ...current.sessions,
            [key]: { ...existing, lastSegmentIndex: segmentIndex, updatedAt: Date.now() },
          },
        },
        uid,
      );
    },
    [uid],
  );

  const clearErrors = useCallback(
    (langFilter?: string) => {
      const current = readListenAnalyzeProgress(uid);
      const nextLog = langFilter
        ? current.errorLog.filter((e) => e.lang !== langFilter)
        : [];
      writeListenAnalyzeProgress({ ...current, errorLog: nextLog }, uid);
    },
    [uid],
  );

  return {
    progress: state,
    toggleBookmark,
    saveSessionNotes,
    recordSegmentCompletion,
    setLastSegmentIndex,
    clearErrors,
  };
}
