import { useCallback, useEffect, useState } from "react";
import type {
  GrammarLevelCode,
  GrammarRule,
  LanguageGrammarCurriculum,
} from "../grammar/types";

export const PRONUNCIATION_LEVELS: Array<{
  code: GrammarLevelCode;
  nameAr: string;
  subtitleAr: string;
}> = [
  { code: "A1", nameAr: "مبتدئ", subtitleAr: "الأصوات الأساسية والحروف المركبة الأولى" },
  { code: "A2", nameAr: "أساسي", subtitleAr: "الحروف الصامتة وتغيّر نطق الحرف" },
  { code: "B1", nameAr: "متوسط", subtitleAr: "النبر المقطعي وتخفيف الصوائت" },
  { code: "B2", nameAr: "فوق المتوسط", subtitleAr: "الوصل الصوتي والتنغيم الطبيعي" },
  { code: "C1", nameAr: "متقدّم", subtitleAr: "الفروق الدقيقة والمتجانسات اللفظية" },
  { code: "C2", nameAr: "محترف", subtitleAr: "إيقاع أهل اللغة وتجنّب أخطاء النطق الدقيقة" },
];

export interface SoundCardItem {
  grapheme: string;
  ipa: string;
  arabicApprox: string;
  sampleWord: string;
  sampleMeaningAr: string;
  contrastWord?: string;
  contrastMeaningAr?: string;
  noteAr?: string;
}

export interface PronunciationRule extends GrammarRule {
  categoryTagAr?: string;
  soundCards?: SoundCardItem[];
}

export interface LanguagePronunciationCurriculum
  extends Omit<LanguageGrammarCurriculum, "rules"> {
  rules: PronunciationRule[];
}

const STORAGE_KEY = "lugha-pronunciation-progress-v1";
const PRONUNCIATION_PROGRESS_EVENT = "lugha-pronunciation-progress-change";

export interface PronunciationProgressStore {
  masteredByLang: Record<string, string[]>;
  quizScoresByLang: Record<string, Record<string, number>>;
}

function readPronunciationStore(): PronunciationProgressStore {
  if (typeof window === "undefined") {
    return { masteredByLang: {}, quizScoresByLang: {} };
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { masteredByLang: {}, quizScoresByLang: {} };
    const parsed = JSON.parse(raw) as Partial<PronunciationProgressStore>;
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

function writePronunciationStore(store: PronunciationProgressStore) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    window.dispatchEvent(new Event(PRONUNCIATION_PROGRESS_EVENT));
  } catch {
    // ignore storage errors
  }
}

export function usePronunciationProgress(lang: string) {
  const [store, setStore] = useState<PronunciationProgressStore>(() =>
    readPronunciationStore(),
  );

  useEffect(() => {
    const onUpdate = () => setStore(readPronunciationStore());
    window.addEventListener(PRONUNCIATION_PROGRESS_EVENT, onUpdate);
    window.addEventListener("storage", onUpdate);
    return () => {
      window.removeEventListener(PRONUNCIATION_PROGRESS_EVENT, onUpdate);
      window.removeEventListener("storage", onUpdate);
    };
  }, []);

  const masteredIds = store.masteredByLang[lang] ?? [];
  const quizScores = store.quizScoresByLang[lang] ?? {};

  const toggleMastered = useCallback(
    (ruleId: string) => {
      const current = readPronunciationStore();
      const prev = new Set(current.masteredByLang[lang] ?? []);
      if (prev.has(ruleId)) {
        prev.delete(ruleId);
      } else {
        prev.add(ruleId);
      }
      writePronunciationStore({
        ...current,
        masteredByLang: {
          ...current.masteredByLang,
          [lang]: Array.from(prev),
        },
      });
    },
    [lang],
  );

  const saveQuizScore = useCallback(
    (ruleId: string, pct: number, autoMaster = false) => {
      const current = readPronunciationStore();
      const prevMastered = new Set(current.masteredByLang[lang] ?? []);
      if (autoMaster && pct >= 66) {
        prevMastered.add(ruleId);
      }
      const prevScores = current.quizScoresByLang[lang] ?? {};
      writePronunciationStore({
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
