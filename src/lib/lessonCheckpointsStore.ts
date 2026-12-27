import { useEffect, useState } from "react";
import {
  COURSE_TEXT_LIMITS,
  assertCoursesAdminAccess,
  assertCoursesLearnerAccess,
  isPlainObject,
  sanitizeFiniteNumber,
  sanitizeId,
  sanitizeInt,
  sanitizeText,
} from "./coursesSecurity";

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

function sanitizeCheckpoint(raw: unknown): LessonCheckpoint | null {
  if (!isPlainObject(raw)) return null;
  const id = sanitizeId(raw.id);
  const courseId = sanitizeId(raw.courseId);
  const lessonId = sanitizeId(raw.lessonId);
  if (!id || !courseId || !lessonId) return null;

  const rawQuestions = Array.isArray(raw.questions) ? raw.questions : [];
  const questions: CheckpointQuestion[] = [];
  for (const rq of rawQuestions) {
    if (questions.length >= 25 || !isPlainObject(rq)) continue;
    const qId = sanitizeId(rq.id);
    const prompt = sanitizeText(rq.prompt, COURSE_TEXT_LIMITS.QA_TITLE);
    if (!qId || !prompt) continue;
    const type: CheckpointQuestionType =
      rq.type === "tf" || rq.type === "blank" || rq.type === "complete" ? rq.type : "mcq";
    const options = Array.isArray(rq.options)
      ? rq.options
          .slice(0, 6)
          .map((o) => sanitizeText(o, 200))
          .filter(Boolean)
      : undefined;
    questions.push({
      id: qId,
      type,
      prompt,
      ...(options ? { options } : {}),
      ...(Number.isFinite(Number(rq.correctIndex))
        ? { correctIndex: sanitizeInt(rq.correctIndex, 0, Math.max(0, (options?.length ?? 1) - 1), 0) }
        : {}),
      ...(typeof rq.expectedAnswer === "string"
        ? { expectedAnswer: sanitizeText(rq.expectedAnswer, 200) }
        : {}),
      ...(typeof rq.sentenceAfter === "string"
        ? { sentenceAfter: sanitizeText(rq.sentenceAfter, 240) }
        : {}),
      ...(typeof rq.explanation === "string"
        ? { explanation: sanitizeText(rq.explanation, 500) }
        : {}),
    });
  }

  return {
    id,
    courseId,
    lessonId,
    title: sanitizeText(raw.title, COURSE_TEXT_LIMITS.TITLE, "اختبار سريع داخل المحاضرة"),
    triggerSec: sanitizeInt(raw.triggerSec, 1, 86_400, 30),
    questions,
    createdAtMs: sanitizeFiniteNumber(raw.createdAtMs, 0, Date.now() + 86_400_000, Date.now()),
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
    const parsed = JSON.parse(raw) as unknown;
    if (!isPlainObject(parsed)) return buildSeedState();

    const checkpoints: LessonCheckpoint[] = Array.isArray(parsed.checkpoints)
      ? parsed.checkpoints
          .slice(0, 200)
          .map(sanitizeCheckpoint)
          .filter((cp): cp is LessonCheckpoint => cp !== null)
      : [];

    const passed: Record<string, CheckpointPassRecord> = {};
    if (isPlainObject(parsed.passed)) {
      for (const [key, val] of Object.entries(parsed.passed)) {
        const cleanKey = sanitizeId(key);
        if (!cleanKey || !isPlainObject(val)) continue;
        const total = sanitizeInt(val.total, 0, 100, 0);
        const score = sanitizeInt(val.score, 0, total || 100, 0);
        passed[cleanKey] = {
          score,
          total,
          passedAtMs: sanitizeFiniteNumber(val.passedAtMs, 0, Date.now() + 86_400_000, Date.now()),
        };
      }
    }

    const maxWatchedSec: Record<string, number> = {};
    if (isPlainObject(parsed.maxWatchedSec)) {
      for (const [key, val] of Object.entries(parsed.maxWatchedSec)) {
        const parts = key.split("::");
        if (parts.length !== 2) continue;
        const cid = sanitizeId(parts[0]);
        const lid = sanitizeId(parts[1]);
        if (!cid || !lid) continue;
        maxWatchedSec[`${cid}::${lid}`] = sanitizeFiniteNumber(val, 0, 86_400 * 2, 0);
      }
    }

    return { checkpoints, passed, maxWatchedSec };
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
}): LessonCheckpoint | null {
  if (!assertCoursesAdminAccess()) return null;
  const courseId = sanitizeId(payload.courseId);
  const lessonId = sanitizeId(payload.lessonId);
  if (!courseId || !lessonId) return null;
  const created: LessonCheckpoint = {
    id: uid("cp"),
    courseId,
    lessonId,
    title: sanitizeText(payload.title, COURSE_TEXT_LIMITS.TITLE, "اختبار سريع داخل المحاضرة"),
    triggerSec: sanitizeInt(payload.triggerSec, 1, 86_400, 30),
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
  if (!assertCoursesAdminAccess()) return;
  const cleanId = sanitizeId(checkpointId);
  if (!cleanId) return;
  mutate((prev) => {
    const nextPassed = { ...prev.passed };
    delete nextPassed[cleanId];
    return {
      ...prev,
      checkpoints: prev.checkpoints.filter((c) => c.id !== cleanId),
      passed: nextPassed,
    };
  });
}

export function addCheckpointQuestion(
  checkpointId: string,
  question: Omit<CheckpointQuestion, "id">,
) {
  if (!assertCoursesAdminAccess()) return;
  const cleanId = sanitizeId(checkpointId);
  const prompt = sanitizeText(question.prompt, COURSE_TEXT_LIMITS.QA_TITLE);
  if (!cleanId || !prompt) return;
  const options = Array.isArray(question.options)
    ? question.options.slice(0, 6).map((o) => sanitizeText(o, 200)).filter(Boolean)
    : undefined;
  const cleanQuestion: CheckpointQuestion = {
    id: uid("cpq"),
    type:
      question.type === "tf" || question.type === "blank" || question.type === "complete"
        ? question.type
        : "mcq",
    prompt,
    ...(options ? { options } : {}),
    ...(question.correctIndex !== undefined
      ? { correctIndex: sanitizeInt(question.correctIndex, 0, Math.max(0, (options?.length ?? 1) - 1), 0) }
      : {}),
    ...(question.expectedAnswer !== undefined
      ? { expectedAnswer: sanitizeText(question.expectedAnswer, 200) }
      : {}),
    ...(question.sentenceAfter !== undefined
      ? { sentenceAfter: sanitizeText(question.sentenceAfter, 240) }
      : {}),
    ...(question.explanation !== undefined
      ? { explanation: sanitizeText(question.explanation, 500) }
      : {}),
  };
  mutate((prev) => ({
    ...prev,
    checkpoints: prev.checkpoints.map((cp) =>
      cp.id === cleanId
        ? { ...cp, questions: [...cp.questions, cleanQuestion].slice(0, 25) }
        : cp,
    ),
  }));
}

export function deleteCheckpointQuestion(checkpointId: string, questionId: string) {
  if (!assertCoursesAdminAccess()) return;
  const cleanCpId = sanitizeId(checkpointId);
  const cleanQId = sanitizeId(questionId);
  if (!cleanCpId || !cleanQId) return;
  mutate((prev) => ({
    ...prev,
    checkpoints: prev.checkpoints.map((cp) =>
      cp.id === cleanCpId
        ? { ...cp, questions: cp.questions.filter((q) => q.id !== cleanQId) }
        : cp,
    ),
  }));
}

export function recordCheckpointPassed(
  checkpointId: string,
  score: number,
  total: number,
) {
  if (!assertCoursesLearnerAccess()) return;
  const cleanId = sanitizeId(checkpointId);
  if (!cleanId) return;
  const cleanTotal = sanitizeInt(total, 0, 100, 0);
  const cleanScore = sanitizeInt(score, 0, cleanTotal || 100, 0);
  mutate((prev) => ({
    ...prev,
    passed: {
      ...prev.passed,
      [cleanId]: { score: cleanScore, total: cleanTotal, passedAtMs: Date.now() },
    },
  }));
}

export function updateLessonMaxWatched(
  courseId: string,
  lessonId: string,
  positionSec: number,
) {
  if (!assertCoursesLearnerAccess()) return;
  const cleanCourseId = sanitizeId(courseId);
  const cleanLessonId = sanitizeId(lessonId);
  if (!cleanCourseId || !cleanLessonId || !Number.isFinite(positionSec) || positionSec <= 0) return;
  const clampedPos = sanitizeFiniteNumber(positionSec, 0, 86_400 * 2, 0);
  const key = `${cleanCourseId}::${cleanLessonId}`;
  const current = readState();
  const prevMax = current.maxWatchedSec[key] ?? 0;
  if (clampedPos <= prevMax + 0.5) return;
  mutate((prev) => ({
    ...prev,
    maxWatchedSec: {
      ...prev.maxWatchedSec,
      [key]: Math.max(prev.maxWatchedSec[key] ?? 0, clampedPos),
    },
  }));
}

export function resetLessonCheckpointProgress(courseId: string, lessonId: string) {
  if (!assertCoursesLearnerAccess()) return;
  const cleanCourseId = sanitizeId(courseId);
  const cleanLessonId = sanitizeId(lessonId);
  if (!cleanCourseId || !cleanLessonId) return;
  const key = `${cleanCourseId}::${cleanLessonId}`;
  mutate((prev) => {
    const nextPassed = { ...prev.passed };
    prev.checkpoints
      .filter((c) => c.courseId === cleanCourseId && c.lessonId === cleanLessonId)
      .forEach((c) => delete nextPassed[c.id]);
    const nextMax = { ...prev.maxWatchedSec };
    delete nextMax[key];
    return { ...prev, passed: nextPassed, maxWatchedSec: nextMax };
  });
}
