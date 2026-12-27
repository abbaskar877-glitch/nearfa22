import { useEffect, useState } from "react";

export type CheckpointQuestionType = "mcq" | "tf" | "blank" | "complete";

export interface CheckpointQuestion {
  id: string;
  type: CheckpointQuestionType;
  prompt: string;
  /** For mcq: 2-4 options. For tf: ["صح", "خطأ"]. */
  options?: string[];
  /** Index of correct option for mcq / tf */
  correctIndex?: number;
  /** Expected text answer for blank / complete (comma-separated accepted variants supported) */
  expectedAnswer?: string;
  /** Optional sentence suffix shown after the blank for "complete" / "blank" */
  sentenceAfter?: string;
  explanation?: string;
}

export interface LessonCheckpoint {
  id: string;
  courseId: string;
  lessonId: string;
  title: string;
  /** Video timestamp in seconds where this checkpoint pops up */
  triggerSec: number;
  questions: CheckpointQuestion[];
  createdAtMs: number;
}

export interface CheckpointPassRecord {
  score: number;
  total: number;
  passedAtMs: number;
}

export interface LessonCheckpointsState {
  checkpoints: LessonCheckpoint[];
  passed: Record<string, CheckpointPassRecord>;
  maxWatchedSec: Record<string, number>; // key: `${courseId}::${lessonId}`
}

const STORAGE_KEY = "nearfa-lesson-checkpoints-v1";
const UPDATED_EVENT = "nearfa-lesson-checkpoints-updated-v1";

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function normalizeArabicOrLatin(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[إأآا]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[ًٌٍَُِّْ]/g, "")
    .replace(/[.,!?؟،؛:"'()]/g, "")
    .replace(/\s+/g, " ");
}

export function checkQuestionAnswer(
  q: CheckpointQuestion,
  answer: { optionIndex?: number; text?: string },
): boolean {
  if (q.type === "mcq" || q.type === "tf") {
    return typeof answer.optionIndex === "number" && answer.optionIndex === q.correctIndex;
  }
  const userNorm = normalizeArabicOrLatin(answer.text ?? "");
  if (!userNorm) return false;
  const variants = (q.expectedAnswer ?? "")
    .split(/[,،|]/)
    .map((v) => normalizeArabicOrLatin(v))
    .filter(Boolean);
  if (variants.length === 0) return false;
  return variants.some((v) => userNorm === v || (v.length >= 4 && userNorm.includes(v)));
}

export function requiredPassCount(totalQuestions: number): number {
  if (totalQuestions <= 0) return 0;
  return Math.max(1, Math.ceil(totalQuestions / 2));
}

function buildSeedState(): LessonCheckpointsState {
  const now = Date.now();
  return {
    checkpoints: [
      {
        id: "cp-seed-1",
        courseId: "course-demo-speaking-mastery",
        lessonId: "les-demo-1",
        title: "توقّف سريع: قياس الفهم الأولي",
        triggerSec: 8,
        createdAtMs: now - 3600_000,
        questions: [
          {
            id: "cpq-1",
            type: "mcq",
            prompt: "ما هدف التفكير المباشر باللغة الإنجليزية؟",
            options: [
              "تقليل التردد والاعتماد على الترجمة الذهنية",
              "حفظ القواعد فقط بدون التحدث",
              "الكتابة بسرعة دون استماع",
            ],
            correctIndex: 0,
            explanation: "التفكير المباشر يربط المعنى بالصورة والموقف فوراً دون وسيط.",
          },
          {
            id: "cpq-2",
            type: "tf",
            prompt: "التوقف والترجمة الحرفية لكل كلمة يبطئ سرعة الرد في المحادثة.",
            options: ["صح", "خطأ"],
            correctIndex: 0,
            explanation: "نعم، الترجمة الحرفية تجعل المتحدث يتردد ويفقد انسيابية الحوار.",
          },
          {
            id: "cpq-3",
            type: "blank",
            prompt: "أكمل الفراغ بالعبارة الإنجليزية المناسبة: Hi, nice to",
            sentenceAfter: "you!",
            expectedAnswer: "meet, see",
            explanation: "العبارة الطبيعية للقاء شخص لأول مرة هي: Nice to meet you.",
          },
          {
            id: "cpq-4",
            type: "complete",
            prompt: "أكمل الجملة لتعبّر عن خطة واضحة: I'm going to",
            sentenceAfter: "English every day.",
            expectedAnswer: "practice, speak, study, learn",
            explanation: "يمكنك استخدام practice / speak / study بعد going to للتعبير عن نيتك اليومية.",
          },
        ],
      },
    ],
    passed: {},
    maxWatchedSec: {},
  };
}

function readState(): LessonCheckpointsState {
  if (typeof window === "undefined") return buildSeedState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = buildSeedState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as Partial<LessonCheckpointsState>;
    return {
      checkpoints: Array.isArray(parsed.checkpoints) ? parsed.checkpoints : [],
      passed: parsed.passed && typeof parsed.passed === "object" ? parsed.passed : {},
      maxWatchedSec:
        parsed.maxWatchedSec && typeof parsed.maxWatchedSec === "object"
          ? parsed.maxWatchedSec
          : {},
    };
  } catch {
    return buildSeedState();
  }
}

function writeState(next: LessonCheckpointsState) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(UPDATED_EVENT));
  } catch {
    // ignore storage errors
  }
}

function mutate(updater: (prev: LessonCheckpointsState) => LessonCheckpointsState) {
  const next = updater(readState());
  writeState(next);
  return next;
}

export function useLessonCheckpoints() {
  const [state, setState] = useState<LessonCheckpointsState>(() => readState());

  useEffect(() => {
    const sync = () => setState(readState());
    window.addEventListener(UPDATED_EVENT, sync);
    return () => window.removeEventListener(UPDATED_EVENT, sync);
  }, []);

  return state;
}

export function createLessonCheckpoint(payload: {
  courseId: string;
  lessonId: string;
  title: string;
  triggerSec: number;
}): LessonCheckpoint {
  const created: LessonCheckpoint = {
    id: uid("cp"),
    courseId: payload.courseId,
    lessonId: payload.lessonId,
    title: payload.title.trim() || "اختبار سريع داخل المحاضرة",
    triggerSec: Math.max(1, Math.round(payload.triggerSec)),
    questions: [],
    createdAtMs: Date.now(),
  };
  mutate((prev) => ({
    ...prev,
    checkpoints: [...prev.checkpoints, created].sort((a, b) => a.triggerSec - b.triggerSec),
  }));
  return created;
}

export function deleteLessonCheckpoint(checkpointId: string) {
  mutate((prev) => {
    const nextPassed = { ...prev.passed };
    delete nextPassed[checkpointId];
    return {
      ...prev,
      checkpoints: prev.checkpoints.filter((c) => c.id !== checkpointId),
      passed: nextPassed,
    };
  });
}

export function addCheckpointQuestion(
  checkpointId: string,
  question: Omit<CheckpointQuestion, "id">,
) {
  mutate((prev) => ({
    ...prev,
    checkpoints: prev.checkpoints.map((cp) =>
      cp.id === checkpointId
        ? { ...cp, questions: [...cp.questions, { ...question, id: uid("cpq") }] }
        : cp,
    ),
  }));
}

export function deleteCheckpointQuestion(checkpointId: string, questionId: string) {
  mutate((prev) => ({
    ...prev,
    checkpoints: prev.checkpoints.map((cp) =>
      cp.id === checkpointId
        ? { ...cp, questions: cp.questions.filter((q) => q.id !== questionId) }
        : cp,
    ),
  }));
}

export function recordCheckpointPassed(
  checkpointId: string,
  score: number,
  total: number,
) {
  mutate((prev) => ({
    ...prev,
    passed: {
      ...prev.passed,
      [checkpointId]: { score, total, passedAtMs: Date.now() },
    },
  }));
}

export function updateLessonMaxWatched(
  courseId: string,
  lessonId: string,
  positionSec: number,
) {
  if (!Number.isFinite(positionSec) || positionSec <= 0) return;
  const key = `${courseId}::${lessonId}`;
  const current = readState();
  const prevMax = current.maxWatchedSec[key] ?? 0;
  if (positionSec <= prevMax + 0.5) return;
  mutate((prev) => ({
    ...prev,
    maxWatchedSec: {
      ...prev.maxWatchedSec,
      [key]: Math.max(prev.maxWatchedSec[key] ?? 0, positionSec),
    },
  }));
}

export function resetLessonCheckpointProgress(courseId: string, lessonId: string) {
  const key = `${courseId}::${lessonId}`;
  mutate((prev) => {
    const nextPassed = { ...prev.passed };
    prev.checkpoints
      .filter((c) => c.courseId === courseId && c.lessonId === lessonId)
      .forEach((c) => delete nextPassed[c.id]);
    const nextMax = { ...prev.maxWatchedSec };
    delete nextMax[key];
    return { ...prev, passed: nextPassed, maxWatchedSec: nextMax };
  });
}
