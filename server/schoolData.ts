import path from "node:path";
import { fileURLToPath } from "node:url";
import { readJsonCompressed } from "./compressedFs.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CURRICULUM_PATH = path.join(__dirname, "..", "data", "school-curriculum.json");
const RESOURCES_DIR = path.join(__dirname, "..", "data", "school-resources");

export interface SchoolQuestion {
  type: "mcq" | "truefalse";
  question: string;
  options?: string[];
  answer: string | boolean;
  explanation: string;
}

export interface SchoolVocab {
  en: string;
  ar: string;
  pron: string;
}

export interface SchoolExample {
  en: string;
  ar: string;
  note?: string;
}

export interface SchoolLesson {
  id: string;
  titleAr: string;
  titleEn?: string;
  grammar: string;
  examples?: SchoolExample[];
  tips?: string[];
  vocab: SchoolVocab[];
  questions: SchoolQuestion[];
}

export interface SchoolUnit {
  unitNumber: number;
  titleEn: string;
  titleAr: string;
  summary: string;
  lessons: SchoolLesson[];
}

export type SchoolStage = "primary" | "intermediate" | "preparatory" | "comprehensive";

export interface SchoolGrade {
  id: string;
  stage?: SchoolStage;
  nameAr: string;
  nameEn: string;
  taglineAr: string;
  units: SchoolUnit[];
}

export interface SchoolGradeSummary {
  id: string;
  stage: SchoolStage;
  nameAr: string;
  nameEn: string;
  taglineAr: string;
  unitCount: number;
  lessonCount: number;
  questionCount: number;
  lessonIds: string[];
}

export interface SchoolCurriculum {
  grades: SchoolGrade[];
}

export interface BilingualParagraph {
  en: string;
  ar: string;
}

export interface SchoolEssay {
  id: string;
  unitNumber: number;
  lessonId?: string;
  titleAr: string;
  titleEn: string;
  teacherCredit: string;
  paragraphs: BilingualParagraph[];
  tipsAr?: string[];
}

export interface BookletQA {
  qEn: string;
  qAr: string;
  aEn: string;
  aAr: string;
  noteAr?: string;
}

export interface SchoolPassageStory {
  id: string;
  kind: "passage" | "story" | "literature";
  unitNumber: number;
  lessonId?: string;
  titleAr: string;
  titleEn: string;
  teacherCredit: string;
  paragraphs: BilingualParagraph[];
  bookletQAs: BookletQA[];
}

export interface ActivityExerciseItem {
  promptEn: string;
  answerEn: string;
  ar: string;
}

export interface ActivityExercise {
  id: string;
  lessonRef: string;
  pageRef: string;
  titleEn: string;
  titleAr: string;
  items: ActivityExerciseItem[];
}

export interface SchoolActivityUnit {
  id: string;
  unitNumber: number;
  titleAr: string;
  titleEn: string;
  exercises: ActivityExercise[];
}

export interface SchoolGradeResources {
  gradeId: string;
  essays: SchoolEssay[];
  passagesAndStories: SchoolPassageStory[];
  activityUnits: SchoolActivityUnit[];
}

export interface SchoolGradeResourceSummary {
  gradeId: string;
  essayCount: number;
  passageStoryCount: number;
  totalBookletQAs: number;
  activityUnitCount: number;
  totalActivityItems: number;
  essayIds: string[];
  passageStoryIds: string[];
  activityUnitIds: string[];
}

let cachedCurriculum: SchoolCurriculum | null = null;
const cachedResources = new Map<string, SchoolGradeResources>();
let cachedResourceSummary: Record<string, SchoolGradeResourceSummary> | null = null;

export function getSchoolCurriculum(): SchoolCurriculum {
  if (cachedCurriculum) return cachedCurriculum;
  const parsed = readJsonCompressed<SchoolCurriculum>(CURRICULUM_PATH);
  if (!parsed) {
    return { grades: [] };
  }
  cachedCurriculum = parsed;
  return cachedCurriculum;
}

export function getSchoolGradeResources(gradeId: string): SchoolGradeResources | null {
  if (!/^[a-z0-9-]+$/i.test(gradeId)) return null;
  const cached = cachedResources.get(gradeId);
  if (cached) return cached;
  const filePath = path.join(RESOURCES_DIR, `${gradeId}.json`);
  const parsed = readJsonCompressed<SchoolGradeResources>(filePath);
  if (!parsed) return null;
  cachedResources.set(gradeId, parsed);
  return parsed;
}

export function getSchoolResourcesSummary(): Record<string, SchoolGradeResourceSummary> {
  if (cachedResourceSummary) return cachedResourceSummary;
  const sumPath = path.join(RESOURCES_DIR, "summary.json");
  const parsed = readJsonCompressed<Record<string, SchoolGradeResourceSummary>>(sumPath);
  if (!parsed) return {};
  cachedResourceSummary = parsed;
  return cachedResourceSummary;
}

export function getSchoolGradesSummary(): SchoolGradeSummary[] {
  const curr = getSchoolCurriculum();
  return curr.grades.map((g) => {
    const lessonIds: string[] = [];
    let questionCount = 0;
    for (const u of g.units) {
      for (const l of u.lessons) {
        lessonIds.push(l.id);
        questionCount += l.questions.length;
      }
    }
    return {
      id: g.id,
      stage: g.stage ?? "intermediate",
      nameAr: g.nameAr,
      nameEn: g.nameEn,
      taglineAr: g.taglineAr,
      unitCount: g.units.length,
      lessonCount: lessonIds.length,
      questionCount,
      lessonIds,
    };
  });
}

export function getSchoolGradeById(gradeId: string): SchoolGrade | null {
  const curr = getSchoolCurriculum();
  return curr.grades.find((g) => g.id === gradeId) ?? null;
}

export function getSchoolLessonById(lessonId: string): {
  grade: SchoolGrade;
  unit: SchoolUnit;
  lesson: SchoolLesson;
  prevLessonId: string | null;
  nextLessonId: string | null;
  essays: SchoolEssay[];
  passagesAndStories: SchoolPassageStory[];
  activityUnit: SchoolActivityUnit | null;
} | null {
  const curr = getSchoolCurriculum();
  for (const grade of curr.grades) {
    const flatLessons: { unit: SchoolUnit; lesson: SchoolLesson }[] = [];
    for (const unit of grade.units) {
      for (const lesson of unit.lessons) {
        flatLessons.push({ unit, lesson });
      }
    }
    const idx = flatLessons.findIndex((item) => item.lesson.id === lessonId);
    if (idx !== -1) {
      const resources = getSchoolGradeResources(grade.id);
      const unitNumber = flatLessons[idx].unit.unitNumber;
      const essays = resources
        ? resources.essays.filter((e) => e.lessonId === lessonId)
        : [];
      const passagesAndStories = resources
        ? resources.passagesAndStories.filter((p) => p.lessonId === lessonId)
        : [];
      const activityUnit = resources
        ? resources.activityUnits.find((a) => a.unitNumber === unitNumber) ?? null
        : null;

      return {
        grade,
        unit: flatLessons[idx].unit,
        lesson: flatLessons[idx].lesson,
        prevLessonId: idx > 0 ? flatLessons[idx - 1].lesson.id : null,
        nextLessonId: idx < flatLessons.length - 1 ? flatLessons[idx + 1].lesson.id : null,
        essays,
        passagesAndStories,
        activityUnit,
      };
    }
  }
  return null;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function renderActivityBookletHtml(
  gradeId: string,
  overrideGrade?: SchoolGrade | null,
  overrideResources?: SchoolGradeResources | null,
  lang = "en",
): string | null {
  const grade = overrideGrade ?? getSchoolGradeById(gradeId);
  const resources = overrideResources ?? getSchoolGradeResources(gradeId);
  if (!grade || !resources || resources.activityUnits.length === 0) return null;
  const targetDir = lang === "fa" || lang === "ur" || lang === "ps" || lang === "ar" ? "rtl" : "ltr";

  const unitsHtml = resources.activityUnits
    .map(
      (unit) => `
    <section class="unit">
      <div class="unit-head">
        <span class="unit-num">Unit ${unit.unitNumber}</span>
        <div>
          <h2>${escapeHtml(unit.titleAr)}</h2>
          <p class="en-sub" dir="${targetDir}">${escapeHtml(unit.titleEn)}</p>
        </div>
      </div>
      ${unit.exercises
        .map(
          (ex) => `
        <article class="exercise">
          <div class="ex-head">
            <div>
              <h3>${escapeHtml(ex.titleAr)}</h3>
              <p class="en-sub" dir="${targetDir}">${escapeHtml(ex.titleEn)}</p>
            </div>
            <div class="ex-meta" dir="ltr">
              <span>${escapeHtml(ex.lessonRef)}</span>
              <span>${escapeHtml(ex.pageRef)}</span>
            </div>
          </div>
          <ol class="items">
            ${ex.items
              .map(
                (item) => `
              <li>
                <div class="prompt" dir="${targetDir}">${escapeHtml(item.promptEn)}</div>
                <div class="answer" dir="${targetDir}"><strong>الإجابة:</strong> ${escapeHtml(item.answerEn)}</div>
                <div class="ar-note">${escapeHtml(item.ar)}</div>
              </li>
            `,
              )
              .join("")}
          </ol>
        </article>
      `,
        )
        .join("")}
    </section>
  `,
    )
    .join("");

  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>النشاطات المحلولة — ${escapeHtml(grade.nameAr)}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;600;700&family=Space+Grotesk:wght@500;700&display=swap');
    body { font-family: "IBM Plex Sans Arabic", system-ui, sans-serif; color: #1c1917; background: #faf8f5; margin: 0; padding: 24px; line-height: 1.6; }
    .container { max-width: 860px; margin: 0 auto; background: #fff; border: 1px solid #e7e5e4; border-radius: 16px; padding: 28px; }
    .topbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; border-bottom: 2px solid #e7e5e4; padding-bottom: 16px; margin-bottom: 24px; }
    h1 { margin: 0; font-size: 22px; }
    .en-sub { font-family: "Space Grotesk", sans-serif; font-size: 12px; color: #57534e; margin: 2px 0 0; }
    .print-btn { background: #6b4423; color: #fff; border: 0; border-radius: 10px; padding: 10px 18px; font-weight: 700; cursor: pointer; font-family: inherit; }
    .unit { margin-bottom: 28px; }
    .unit-head { display: flex; align-items: center; gap: 12px; background: #f5efe8; border: 1px solid #e6d8c8; border-radius: 12px; padding: 12px 16px; margin-bottom: 12px; }
    .unit-num { font-family: "Space Grotesk", sans-serif; background: #6b4423; color: #fff; font-weight: 700; font-size: 12px; padding: 4px 10px; border-radius: 8px; }
    .unit-head h2 { margin: 0; font-size: 17px; }
    .exercise { border: 1px solid #e7e5e4; border-radius: 12px; padding: 14px 16px; margin-bottom: 12px; break-inside: avoid; }
    .ex-head { display: flex; justify-content: space-between; gap: 10px; border-bottom: 1px solid #f0eeec; padding-bottom: 8px; margin-bottom: 10px; }
    .ex-head h3 { margin: 0; font-size: 15px; }
    .ex-meta { font-family: "Space Grotesk", sans-serif; font-size: 11px; color: #6b4423; text-align: left; display: flex; flex-direction: column; font-weight: 600; }
    .items { margin: 0; padding-inline-start: 20px; }
    .items li { margin-bottom: 10px; break-inside: avoid; }
    .prompt { font-family: "Space Grotesk", sans-serif; font-size: 13.5px; font-weight: 600; text-align: left; }
    .answer { font-family: "Space Grotesk", sans-serif; font-size: 13.5px; color: #166534; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 4px 10px; margin-top: 4px; text-align: left; }
    .ar-note { font-size: 12px; color: #57534e; margin-top: 3px; }
    @media print {
      body { background: #fff; padding: 0; }
      .container { border: 0; padding: 0; }
      .no-print { display: none !important; }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="topbar">
      <div>
        <h1>النشاطات المحلولة — ${escapeHtml(grade.nameAr)}</h1>
        <p class="en-sub" dir="ltr">${escapeHtml(grade.nameEn)} — Complete Solved Activity Book (Units 1–8)</p>
      </div>
      <button class="print-btn no-print" onclick="window.print()">طباعة / حفظ بصيغة PDF</button>
    </div>
    ${unitsHtml}
  </div>
</body>
</html>`;
}
