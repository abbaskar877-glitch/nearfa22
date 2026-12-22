import { useCallback, useEffect, useState } from "react";
import type {
  GrammarLevelCode,
  GrammarRule,
  LanguageGrammarCurriculum,
} from "../grammar/types";
import type { SoundCardItem } from "../pronunciation/types";

export const SPEAKING_LEVELS: Array<{
  code: GrammarLevelCode;
  nameAr: string;
  subtitleAr: string;
}> = [
  { code: "A1", nameAr: "مبتدئ", subtitleAr: "التحية والتعارف والطلب والشكر والاعتذار" },
  { code: "A2", nameAr: "أساسي", subtitleAr: "طلب التوضيح والاقتراح والقبول والرفض اللبق" },
  { code: "B1", nameAr: "متوسط", subtitleAr: "حشو الكلام وإدارة الدور والموافقة والاختلاف" },
  { code: "B2", nameAr: "فوق المتوسط", subtitleAr: "الكلام الرسمي مقابل الشارع والتفاعل السمعي" },
  { code: "C1", nameAr: "متقدّم", subtitleAr: "التحوط الدبلوماسي والمقاطعة اللطيفة والإقناع" },
  { code: "C2", nameAr: "محترف", subtitleAr: "التورية والأمثال اليومية والذوق الصوتي لأهل اللغة" },
];

export interface SpeakingRule extends GrammarRule {
  categoryTagAr?: string;
  soundCards?: SoundCardItem[];
}

export interface LanguageSpeakingCurriculum
  extends Omit<LanguageGrammarCurriculum, "rules"> {
  rules: SpeakingRule[];
}

const STORAGE_KEY = "lugha-speaking-progress-v1";
const SPEAKING_PROGRESS_EVENT = "lugha-speaking-progress-change";

export interface SpeakingProgressStore {
  masteredByLang: Record<string, string[]>;
  quizScoresByLang: Record<string, Record<string, number>>;
}

function readSpeakingStore(): SpeakingProgressStore {
  if (typeof window === "undefined") {
    return { masteredByLang: {}, quizScoresByLang: {} };
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { masteredByLang: {}, quizScoresByLang: {} };
    const parsed = JSON.parse(raw) as Partial<SpeakingProgressStore>;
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

function writeSpeakingStore(store: SpeakingProgressStore) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    window.dispatchEvent(new Event(SPEAKING_PROGRESS_EVENT));
  } catch {
    // ignore storage errors
  }
}

export function useSpeakingProgress(lang: string) {
  const [store, setStore] = useState<SpeakingProgressStore>(() => readSpeakingStore());

  useEffect(() => {
    const onUpdate = () => setStore(readSpeakingStore());
    window.addEventListener(SPEAKING_PROGRESS_EVENT, onUpdate);
    window.addEventListener("storage", onUpdate);
    return () => {
      window.removeEventListener(SPEAKING_PROGRESS_EVENT, onUpdate);
      window.removeEventListener("storage", onUpdate);
    };
  }, []);

  const masteredIds = store.masteredByLang[lang] ?? [];
  const quizScores = store.quizScoresByLang[lang] ?? {};

  const toggleMastered = useCallback(
    (ruleId: string) => {
      const current = readSpeakingStore();
      const prev = new Set(current.masteredByLang[lang] ?? []);
      if (prev.has(ruleId)) {
        prev.delete(ruleId);
      } else {
        prev.add(ruleId);
      }
      writeSpeakingStore({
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
      const current = readSpeakingStore();
      const prevMastered = new Set(current.masteredByLang[lang] ?? []);
      if (autoMaster && pct >= 66) {
        prevMastered.add(ruleId);
      }
      const prevScores = current.quizScoresByLang[lang] ?? {};
      writeSpeakingStore({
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
