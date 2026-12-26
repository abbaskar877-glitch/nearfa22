import { useEffect, useMemo, useState } from "react";
import { incrementDailyReviewCount } from "./dailyRoutine";
import { recordGoalActivity } from "./goals";
import { recordStudyActivity } from "./studyActivity";

export type ReviewSourceType =
  | "school_mistake"
  | "school_vocab"
  | "school_example"
  | "school_qa"
  | "dictionary"
  | "sentence"
  | "path"
  | "level_zero"
  | "specialty"
  | "story"
  | "podcast";

export type ReviewItemKind = "word" | "sentence" | "school_question";

export type SRSGrade = "again" | "hard" | "good" | "easy";

export interface ReviewItem {
  id: string;
  kind: ReviewItemKind;
  target: string;
  meaningAr: string;
  answerEn?: string;
  pron?: string;
  exampleEn?: string;
  exampleAr?: string;
  noteAr?: string;
  lang: string;
  sourceType: ReviewSourceType;
  sourceLabelAr?: string;
  sourceUrl?: string;
  manualFlag: boolean;
  mistakeFlag: boolean;
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  lapses: number;
  dueAt: number;
  lastReviewedAt?: number;
  createdAt: number;
  updatedAt: number;
}

export interface ReviewItemDraft {
  id?: string;
  kind: ReviewItemKind;
  target: string;
  meaningAr: string;
  answerEn?: string;
  pron?: string;
  exampleEn?: string;
  exampleAr?: string;
  noteAr?: string;
  lang?: string;
  sourceType: ReviewSourceType;
  sourceLabelAr?: string;
  sourceUrl?: string;
}

const STORAGE_KEY = "lugha-srs-review-v1";
const SYNC_EVENT = "lugha-review-sync";
const DAY_MS = 24 * 60 * 60 * 1000;
const TEN_MIN_MS = 10 * 60 * 1000;

export function normalizeReviewTarget(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, " ");
}

export function makeReviewKey(draft: Pick<ReviewItemDraft, "id" | "kind" | "target" | "lang">): string {
  if (draft.id) return draft.id;
  const lang = draft.lang || "en";
  const prefix = draft.kind === "word" ? "w" : draft.kind === "sentence" ? "s" : "sq";
  return `${prefix}:${lang}:${normalizeReviewTarget(draft.target).slice(0, 140)}`;
}

export function loadReviewItems(): ReviewItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ReviewItem =>
        Boolean(item) &&
        typeof item.id === "string" &&
        typeof item.target === "string" &&
        typeof item.dueAt === "number",
    );
  } catch {
    return [];
  }
}

function saveReviewItems(items: ReviewItem[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(new Event(SYNC_EVENT));
  } catch {
    // ignore storage quota errors
  }
}

export function isItemMarkedDifficult(
  items: ReviewItem[],
  draft: Pick<ReviewItemDraft, "id" | "kind" | "target" | "lang">,
): boolean {
  const key = makeReviewKey(draft);
  return items.some((item) => item.id === key);
}

export function addOrUpdateReviewItem(
  draft: ReviewItemDraft,
  options?: { asMistake?: boolean; asManual?: boolean; bumpDueNow?: boolean },
): ReviewItem {
  const now = Date.now();
  const id = makeReviewKey(draft);
  const lang = draft.lang || "en";
  const items = loadReviewItems();
  const existingIdx = items.findIndex((i) => i.id === id);

  if (existingIdx >= 0) {
    const prev = items[existingIdx];
    const updated: ReviewItem = {
      ...prev,
      target: draft.target || prev.target,
      meaningAr: draft.meaningAr || prev.meaningAr,
      answerEn: draft.answerEn ?? prev.answerEn,
      pron: draft.pron ?? prev.pron,
      exampleEn: draft.exampleEn ?? prev.exampleEn,
      exampleAr: draft.exampleAr ?? prev.exampleAr,
      noteAr: draft.noteAr ?? prev.noteAr,
      sourceType: options?.asMistake ? "school_mistake" : prev.sourceType,
      sourceLabelAr: draft.sourceLabelAr ?? prev.sourceLabelAr,
      sourceUrl: draft.sourceUrl ?? prev.sourceUrl,
      manualFlag: options?.asManual ? true : prev.manualFlag,
      mistakeFlag: options?.asMistake ? true : prev.mistakeFlag,
      lapses: options?.asMistake ? prev.lapses + 1 : prev.lapses,
      repetitions: options?.asMistake ? 0 : prev.repetitions,
      intervalDays: options?.asMistake ? 0 : prev.intervalDays,
      dueAt: options?.asMistake || options?.bumpDueNow ? now : prev.dueAt,
      updatedAt: now,
    };
    const next = [...items];
    next[existingIdx] = updated;
    saveReviewItems(next);
    return updated;
  }

  const created: ReviewItem = {
    id,
    kind: draft.kind,
    target: draft.target.trim(),
    meaningAr: draft.meaningAr.trim(),
    answerEn: draft.answerEn,
    pron: draft.pron,
    exampleEn: draft.exampleEn,
    exampleAr: draft.exampleAr,
    noteAr: draft.noteAr,
    lang,
    sourceType: draft.sourceType,
    sourceLabelAr: draft.sourceLabelAr,
    sourceUrl: draft.sourceUrl,
    manualFlag: options?.asManual ?? true,
    mistakeFlag: options?.asMistake ?? false,
    repetitions: 0,
    intervalDays: 0,
    easeFactor: 2.5,
    lapses: options?.asMistake ? 1 : 0,
    dueAt: now,
    createdAt: now,
    updatedAt: now,
  };
  saveReviewItems([created, ...items]);
  return created;
}

export function toggleDifficultItem(draft: ReviewItemDraft): { added: boolean; item?: ReviewItem } {
  const id = makeReviewKey(draft);
  const items = loadReviewItems();
  const exists = items.some((i) => i.id === id);

  if (exists) {
    saveReviewItems(items.filter((i) => i.id !== id));
    return { added: false };
  }

  const created = addOrUpdateReviewItem(draft, { asManual: true, bumpDueNow: true });
  return { added: true, item: created };
}

export function removeReviewItem(id: string) {
  const items = loadReviewItems();
  saveReviewItems(items.filter((i) => i.id !== id));
}

export function clearAllReviewItems(lang?: string) {
  if (!lang) {
    saveReviewItems([]);
    return;
  }
  const items = loadReviewItems();
  saveReviewItems(items.filter((i) => (i.lang || "en") !== lang));
}

export function resetItemDueNow(id: string) {
  const now = Date.now();
  const items = loadReviewItems();
  saveReviewItems(
    items.map((item) =>
      item.id === id
        ? {
            ...item,
            dueAt: now,
            updatedAt: now,
          }
        : item,
    ),
  );
}

/**
 * SM-2 Spaced Repetition interval calculation
 */
export function computeNextSRS(
  item: Pick<ReviewItem, "repetitions" | "intervalDays" | "easeFactor" | "lapses">,
  grade: SRSGrade,
  now = Date.now(),
): {
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  lapses: number;
  dueAt: number;
} {
  let { repetitions, intervalDays, easeFactor, lapses } = item;

  if (grade === "again") {
    return {
      repetitions: 0,
      intervalDays: 0,
      easeFactor: Math.max(1.3, Number((easeFactor - 0.2).toFixed(2))),
      lapses: lapses + 1,
      dueAt: now + TEN_MIN_MS,
    };
  }

  if (grade === "hard") {
    if (repetitions === 0) {
      intervalDays = 1;
      repetitions = 1;
    } else if (repetitions === 1) {
      intervalDays = 2;
      repetitions = 2;
    } else {
      intervalDays = Math.max(intervalDays + 1, Math.round(intervalDays * 1.2));
      repetitions += 1;
    }
    easeFactor = Math.max(1.3, Number((easeFactor - 0.15).toFixed(2)));
    return {
      repetitions,
      intervalDays,
      easeFactor,
      lapses,
      dueAt: now + intervalDays * DAY_MS,
    };
  }

  if (grade === "good") {
    if (repetitions === 0) {
      intervalDays = 1;
    } else if (repetitions === 1) {
      intervalDays = 3;
    } else if (repetitions === 2) {
      intervalDays = 7;
    } else {
      intervalDays = Math.max(intervalDays + 1, Math.round(intervalDays * easeFactor));
    }
    repetitions += 1;
    return {
      repetitions,
      intervalDays,
      easeFactor,
      lapses,
      dueAt: now + intervalDays * DAY_MS,
    };
  }

  // easy
  if (repetitions === 0) {
    intervalDays = 4;
  } else if (repetitions === 1) {
    intervalDays = 7;
  } else {
    intervalDays = Math.max(intervalDays + 2, Math.round(intervalDays * easeFactor * 1.3));
  }
  repetitions += 1;
  easeFactor = Math.min(3.0, Number((easeFactor + 0.15).toFixed(2)));
  return {
    repetitions,
    intervalDays,
    easeFactor,
    lapses,
    dueAt: now + intervalDays * DAY_MS,
  };
}

export function reviewItemWithSRS(id: string, grade: SRSGrade) {
  const now = Date.now();
  const items = loadReviewItems();
  let reviewedLang = "en";
  const next = items.map((item) => {
    if (item.id !== id) return item;
    reviewedLang = item.lang || "en";
    const srs = computeNextSRS(item, grade, now);
    return {
      ...item,
      ...srs,
      lastReviewedAt: now,
      updatedAt: now,
    };
  });
  saveReviewItems(next);
  recordStudyActivity(reviewedLang);
  incrementDailyReviewCount(reviewedLang, 1);
  recordGoalActivity(reviewedLang, { reviews: 1, xp: 5 });
}

export function formatDaysArabic(days: number): string {
  if (days <= 0) return "10 دقائق";
  if (days === 1) return "يوم واحد";
  if (days === 2) return "يومان";
  if (days <= 10) return `${days} أيام`;
  if (days >= 28 && days <= 32) return "شهر واحد";
  return `${days} يوماً`;
}

export function formatDueRelativeAr(dueAt: number, now = Date.now()): string {
  const diff = dueAt - now;
  if (diff <= 0) return "مستحقة الآن";
  const mins = Math.ceil(diff / (60 * 1000));
  if (mins < 60) return `بعد ${mins} دقيقة`;
  const hours = Math.ceil(diff / (60 * 60 * 1000));
  if (hours < 24) return hours === 1 ? "بعد ساعة" : `بعد ${hours} ساعات`;
  const days = Math.round(diff / DAY_MS);
  return `بعد ${formatDaysArabic(Math.max(1, days))}`;
}

export function previewIntervalLabelAr(item: ReviewItem, grade: SRSGrade): string {
  const res = computeNextSRS(item, grade, 0);
  return formatDaysArabic(res.intervalDays);
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function textContainsPhrase(haystack: string, needle: string): boolean {
  const cleanNeedle = needle.trim();
  if (!cleanNeedle || cleanNeedle.length < 2) return false;
  const pattern = new RegExp(`(^|[^A-Za-z])${escapeRegExp(cleanNeedle)}([^A-Za-z]|$)`, "i");
  return pattern.test(haystack);
}

export interface SchoolVocabEntry {
  en: string;
  ar: string;
  note?: string;
}

export interface SchoolWrongQuestionInput {
  question: string;
  answer: string | boolean;
  explanation: string;
}

/**
 * Automatically extracts words/vocab (or whole grammar/passage questions)
 * from wrong answers in a School Lesson quiz and schedules them into SRS review.
 */
export function recordSchoolQuizMistakes(params: {
  lessonId: string;
  lessonTitleAr: string;
  gradeNameAr?: string;
  vocab: SchoolVocabEntry[];
  wrongQuestions: SchoolWrongQuestionInput[];
  lang?: string;
}): { addedWords: number; addedQuestions: number; totalCaptured: number } {
  const { lessonId, lessonTitleAr, gradeNameAr, vocab, wrongQuestions } = params;
  const lang = params.lang || "en";
  if (wrongQuestions.length === 0) {
    return { addedWords: 0, addedQuestions: 0, totalCaptured: 0 };
  }

  const sourceLabelAr = gradeNameAr ? `${gradeNameAr} · ${lessonTitleAr}` : lessonTitleAr;
  const sourceUrl = `/school/lesson/${lessonId}`;

  let addedWords = 0;
  let addedQuestions = 0;
  const capturedIds = new Set<string>();

  for (const wq of wrongQuestions) {
    const answerStr = String(wq.answer);
    const searchBlob = `${wq.question} ${answerStr} ${wq.explanation}`;

    const matchedVocab = vocab.filter((v) => textContainsPhrase(searchBlob, v.en));

    if (matchedVocab.length > 0) {
      for (const v of matchedVocab) {
        const cleanEn = v.en.trim();
        const isSentence = cleanEn.split(/\s+/).length >= 5;
        const item = addOrUpdateReviewItem(
          {
            kind: isSentence ? "sentence" : "word",
            target: cleanEn,
            meaningAr: v.ar,
            exampleEn: wq.question,
            noteAr: `${v.note ? `${v.note} · ` : ""}من سؤال: الإجابة الصحيحة (${answerStr})`,
            lang,
            sourceType: "school_mistake",
            sourceLabelAr,
            sourceUrl,
          },
          { asMistake: true },
        );
        if (!capturedIds.has(item.id)) {
          capturedIds.add(item.id);
          addedWords++;
        }
      }
    } else {
      // Grammar, passage, or comprehension question that doesn't directly name a vocab item
      const qId = `sq:${lang}:${lessonId}:${normalizeReviewTarget(wq.question).slice(0, 120)}`;
      const item = addOrUpdateReviewItem(
        {
          id: qId,
          kind: "school_question",
          target: wq.question,
          answerEn: answerStr,
          meaningAr: wq.explanation || `الإجابة الصحيحة: ${answerStr}`,
          noteAr: wq.explanation ? `الإجابة الصحيحة: ${answerStr}` : undefined,
          lang,
          sourceType: "school_mistake",
          sourceLabelAr,
          sourceUrl,
        },
        { asMistake: true },
      );
      if (!capturedIds.has(item.id)) {
        capturedIds.add(item.id);
        addedQuestions++;
      }
    }
  }

  return {
    addedWords,
    addedQuestions,
    totalCaptured: addedWords + addedQuestions,
  };
}

export function useReviewStore(lang?: string) {
  const [rawItems, setRawItems] = useState<ReviewItem[]>(() => loadReviewItems());
  const [now, setNow] = useState<number>(() => Date.now());

  useEffect(() => {
    const sync = () => {
      setRawItems(loadReviewItems());
      setNow(Date.now());
    };
    window.addEventListener(SYNC_EVENT, sync);
    window.addEventListener("storage", sync);
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => {
      window.removeEventListener(SYNC_EVENT, sync);
      window.removeEventListener("storage", sync);
      window.clearInterval(timer);
    };
  }, []);

  const items = useMemo(() => {
    if (!lang) return rawItems;
    return rawItems.filter((item) => (item.lang || "en") === lang);
  }, [rawItems, lang]);

  const derived = useMemo(() => {
    const sorted = [...items].sort((a, b) => a.dueAt - b.dueAt || b.updatedAt - a.updatedAt);
    const dueItems = sorted.filter((i) => i.dueAt <= now);
    const schoolItems = sorted.filter(
      (i) =>
        i.mistakeFlag ||
        i.sourceType === "school_mistake" ||
        i.sourceType === "school_vocab" ||
        i.sourceType === "school_example" ||
        i.sourceType === "school_qa",
    );
    const schoolMistakeItems = sorted.filter(
      (i) => i.mistakeFlag || i.sourceType === "school_mistake",
    );
    const manualItems = sorted.filter((i) => i.manualFlag);
    const masteredItems = sorted.filter((i) => i.repetitions >= 3 && i.intervalDays >= 7);

    return {
      sorted,
      dueItems,
      schoolItems,
      schoolMistakeItems,
      manualItems,
      masteredItems,
    };
  }, [items, now]);

  return {
    items: derived.sorted,
    dueItems: derived.dueItems,
    schoolItems: derived.schoolItems,
    schoolMistakeItems: derived.schoolMistakeItems,
    manualItems: derived.manualItems,
    masteredItems: derived.masteredItems,
    dueCount: derived.dueItems.length,
    totalCount: items.length,
    now,
    isMarked: (draft: Pick<ReviewItemDraft, "id" | "kind" | "target" | "lang">) =>
      isItemMarkedDifficult(items, draft),
  };
}

// ---------- Daily Studied Items ("مراجعة اليوم") ----------

export interface TodayStudiedItem {
  id: string;
  dateKey: string;
  kind: "word" | "sentence";
  target: string;
  meaningAr: string;
  pron?: string;
  lang: string;
  sourceType: ReviewSourceType;
  sourceLabelAr?: string;
  sourceUrl?: string;
  studiedAt: number;
  reviewedToday: boolean;
}

export interface TodayStudiedDraft {
  kind: "word" | "sentence";
  target: string;
  meaningAr: string;
  pron?: string;
  lang?: string;
  sourceType: ReviewSourceType;
  sourceLabelAr?: string;
  sourceUrl?: string;
}

const TODAY_STORAGE_KEY = "lugha-today-studied-v1";
const TODAY_SYNC_EVENT = "lugha-today-studied-sync";

export function getLocalDateKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function loadTodayStudiedItems(dateKey = getLocalDateKey()): TodayStudiedItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(TODAY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is TodayStudiedItem =>
        Boolean(item) &&
        typeof item.id === "string" &&
        item.dateKey === dateKey &&
        typeof item.target === "string",
    );
  } catch {
    return [];
  }
}

function saveTodayStudiedItems(items: TodayStudiedItem[]) {
  if (typeof window === "undefined") return;
  try {
    const todayKey = getLocalDateKey();
    const cleaned = items.filter((i) => i.dateKey === todayKey).slice(0, 220);
    window.localStorage.setItem(TODAY_STORAGE_KEY, JSON.stringify(cleaned));
    window.dispatchEvent(new Event(TODAY_SYNC_EVENT));
  } catch {
    // ignore quota errors
  }
}

export function recordTodayStudiedBatch(
  drafts: TodayStudiedDraft[],
  fallbackLang = "en",
): number {
  if (!drafts.length) return 0;
  const dateKey = getLocalDateKey();
  const now = Date.now();
  const existing = loadTodayStudiedItems(dateKey);
  const byId = new Map(existing.map((i) => [i.id, i]));
  let added = 0;

  for (const d of drafts) {
    const target = d.target.trim();
    const meaningAr = d.meaningAr.trim();
    if (!target || !meaningAr) continue;
    const lang = d.lang || fallbackLang || "en";
    const prefix = d.kind === "sentence" ? "ts" : "tw";
    const id = `${dateKey}:${prefix}:${lang}:${normalizeReviewTarget(target).slice(0, 120)}`;
    if (!byId.has(id)) {
      added++;
      byId.set(id, {
        id,
        dateKey,
        kind: d.kind,
        target,
        meaningAr,
        pron: d.pron?.trim() || undefined,
        lang,
        sourceType: d.sourceType,
        sourceLabelAr: d.sourceLabelAr,
        sourceUrl: d.sourceUrl,
        studiedAt: now,
        reviewedToday: false,
      });
    } else {
      const prev = byId.get(id)!;
      byId.set(id, {
        ...prev,
        meaningAr: meaningAr || prev.meaningAr,
        pron: d.pron?.trim() || prev.pron,
        sourceLabelAr: d.sourceLabelAr ?? prev.sourceLabelAr,
        sourceUrl: d.sourceUrl ?? prev.sourceUrl,
        studiedAt: now,
      });
    }
  }

  saveTodayStudiedItems([...byId.values()].sort((a, b) => b.studiedAt - a.studiedAt));
  return added;
}

export function markTodayStudiedItemReviewed(id: string, needsSrsPractice = false) {
  const dateKey = getLocalDateKey();
  const items = loadTodayStudiedItems(dateKey);
  let targetItem: TodayStudiedItem | undefined;
  let wasAlreadyReviewed = false;
  const next = items.map((item) => {
    if (item.id !== id) return item;
    targetItem = item;
    wasAlreadyReviewed = Boolean(item.reviewedToday);
    return { ...item, reviewedToday: true };
  });
  saveTodayStudiedItems(next);
  if (targetItem) {
    recordStudyActivity(targetItem.lang);
    incrementDailyReviewCount(targetItem.lang, 1);
    if (!wasAlreadyReviewed) {
      recordGoalActivity(targetItem.lang, { reviews: 1, xp: 5 }, `today-rev:${targetItem.id}`);
    }
    if (needsSrsPractice) {
      addOrUpdateReviewItem(
        {
          kind: targetItem.kind,
          target: targetItem.target,
          meaningAr: targetItem.meaningAr,
          pron: targetItem.pron,
          lang: targetItem.lang,
          sourceType: targetItem.sourceType,
          sourceLabelAr: targetItem.sourceLabelAr,
          sourceUrl: targetItem.sourceUrl,
        },
        { asManual: true, bumpDueNow: true },
      );
    }
  }
}

export function resetTodayStudiedReviewProgress(lang?: string) {
  const dateKey = getLocalDateKey();
  const items = loadTodayStudiedItems(dateKey);
  saveTodayStudiedItems(
    items.map((item) =>
      !lang || (item.lang || "en") === lang ? { ...item, reviewedToday: false } : item,
    ),
  );
}

export function useTodayStudiedStore(lang?: string) {
  const [rawItems, setRawItems] = useState<TodayStudiedItem[]>(() => loadTodayStudiedItems());

  useEffect(() => {
    const sync = () => setRawItems(loadTodayStudiedItems());
    window.addEventListener(TODAY_SYNC_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(TODAY_SYNC_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const items = useMemo(() => {
    if (!lang) return rawItems;
    return rawItems.filter((item) => (item.lang || "en") === lang);
  }, [rawItems, lang]);

  const unreviewed = useMemo(() => items.filter((i) => !i.reviewedToday), [items]);
  const reviewed = useMemo(() => items.filter((i) => i.reviewedToday), [items]);

  return {
    todayItems: items,
    todayUnreviewed: unreviewed,
    todayReviewed: reviewed,
    todayTotalCount: items.length,
    todayUnreviewedCount: unreviewed.length,
  };
}

