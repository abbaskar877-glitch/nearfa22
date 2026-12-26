import { useCallback, useEffect, useState } from "react";
import { getTodayDateKey } from "../analytics";
import { markDailyRoutineStep } from "../dailyRoutine";
import { recordGoalActivity } from "../goals";
import { recordStudyActivity } from "../studyActivity";

export type GrammarLevelCode = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";

export const GRAMMAR_LEVELS: Array<{
  code: GrammarLevelCode;
  nameAr: string;
  subtitleAr: string;
}> = [
  { code: "A1", nameAr: "مبتدئ", subtitleAr: "الأساسيات وبناء الجملة الأولى" },
  { code: "A2", nameAr: "أساسي", subtitleAr: "الأزمنة اليومية والربط البسيط" },
  { code: "B1", nameAr: "متوسط", subtitleAr: "التعبير الواثق والتراكيب المركبة" },
  { code: "B2", nameAr: "فوق المتوسط", subtitleAr: "الطلاقة والدقة وتراكيب الشرط" },
  { code: "C1", nameAr: "متقدّم", subtitleAr: "الأسلوب الأكاديمي والربط الرفيع" },
  { code: "C2", nameAr: "محترف", subtitleAr: "الإتقان البلاغي ودقائق أهل اللغة" },
];

export interface GrammarFormulaRow {
  labelAr: string;
  pattern: string;
}

export interface GrammarTable {
  titleAr: string;
  headers: string[];
  rows: string[][];
}

export interface GrammarExample {
  target: string;
  phonetic?: string;
  ar: string;
  noteAr?: string;
}

export interface GrammarMistake {
  wrong: string;
  right: string;
  whyAr: string;
}

export interface GrammarQuizItem {
  promptAr: string;
  promptTarget?: string;
  options: string[];
  answerIndex: number;
  explanationAr: string;
}

export interface GrammarRule {
  id: string;
  level: GrammarLevelCode;
  titleAr: string;
  titleTarget: string;
  summaryAr: string;
  formulas: GrammarFormulaRow[];
  explanationAr: string[];
  table?: GrammarTable;
  examples: GrammarExample[];
  mistakes: GrammarMistake[];
  quiz: GrammarQuizItem[];
}

export interface LanguageGrammarCurriculum {
  lang: string;
  nameAr: string;
  nativeName: string;
  flag: string;
  dir: "ltr" | "rtl";
  overviewAr: string;
  rules: GrammarRule[];
}

const STORAGE_KEY = "lugha-grammar-progress-v1";
const GRAMMAR_PROGRESS_EVENT = "lugha-grammar-progress-change";

export interface GrammarProgressStore {
  masteredByLang: Record<string, string[]>;
  quizScoresByLang: Record<string, Record<string, number>>;
}

function readGrammarStore(): GrammarProgressStore {
  if (typeof window === "undefined") {
    return { masteredByLang: {}, quizScoresByLang: {} };
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { masteredByLang: {}, quizScoresByLang: {} };
    const parsed = JSON.parse(raw) as Partial<GrammarProgressStore>;
    return {
      masteredByLang:
        parsed.masteredByLang && typeof parsed.masteredByLang === "object"
          ? parsed.masteredByLang
          : {},
      quizScoresByLang:
        parsed.quizScoresByLang && typeof parsed.quizScoresByLang === "object"
          ? parsed.quizScoresByLang
          : {},
    };
  } catch {
    return { masteredByLang: {}, quizScoresByLang: {} };
  }
}

function writeGrammarStore(store: GrammarProgressStore) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    window.dispatchEvent(new Event(GRAMMAR_PROGRESS_EVENT));
  } catch {
    // ignore storage errors
  }
}

export function useGrammarProgress(lang: string) {
  const [store, setStore] = useState<GrammarProgressStore>(() => readGrammarStore());

  useEffect(() => {
    const onUpdate = () => setStore(readGrammarStore());
    window.addEventListener(GRAMMAR_PROGRESS_EVENT, onUpdate);
    window.addEventListener("storage", onUpdate);
    return () => {
      window.removeEventListener(GRAMMAR_PROGRESS_EVENT, onUpdate);
      window.removeEventListener("storage", onUpdate);
    };
  }, []);

  const masteredIds = store.masteredByLang[lang] ?? [];
  const quizScores = store.quizScoresByLang[lang] ?? {};

  const toggleMastered = useCallback(
    (ruleId: string) => {
      const current = readGrammarStore();
      const prev = new Set(current.masteredByLang[lang] ?? []);
      const added = !prev.has(ruleId);
      if (!added) {
        prev.delete(ruleId);
      } else {
        prev.add(ruleId);
      }
      writeGrammarStore({
        ...current,
        masteredByLang: {
          ...current.masteredByLang,
          [lang]: Array.from(prev),
        },
      });
      if (added) {
        recordStudyActivity(lang);
        markDailyRoutineStep("lesson", lang);
        recordGoalActivity(lang, { stages: 1, xp: 20 }, `grammar-m:${ruleId}`);
      }
    },
    [lang],
  );

  const saveQuizScore = useCallback(
    (ruleId: string, pct: number, autoMaster = false) => {
      const current = readGrammarStore();
      const prevMastered = new Set(current.masteredByLang[lang] ?? []);
      if (autoMaster && pct >= 66) {
        prevMastered.add(ruleId);
      }
      const prevScores = current.quizScoresByLang[lang] ?? {};
      writeGrammarStore({
        masteredByLang: {
          ...current.masteredByLang,
          [lang]: Array.from(prevMastered),
        },
        quizScoresByLang: {
          ...current.quizScoresByLang,
          [lang]: {
            ...prevScores,
            [ruleId]: Math.max(prevScores[ruleId] ?? 0, pct),
          },
        },
      });
      if (pct >= 60) {
        recordStudyActivity(lang);
        markDailyRoutineStep("lesson", lang);
        recordGoalActivity(lang, { stages: 1, xp: 25 }, `grammar-q:${ruleId}:${getTodayDateKey()}`);
      }
    },
    [lang],
  );

  return {
    masteredIds,
    quizScores,
    toggleMastered,
    saveQuizScore,
  };
}
