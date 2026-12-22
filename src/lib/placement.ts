import { queryOptions } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { CEFR_LEVELS, clampLevel, type LangProgress } from "./path";
import { scopedStorageKey } from "./prefs";
import { recordStudyActivity } from "./studyActivity";

export type PlacementSkill =
  | "cloze"
  | "listening"
  | "reorder"
  | "typing"
  | "reading"
  | "nuance";

export type PlacementTestMode = "adaptive" | "level" | "full";

export const PLACEMENT_SKILLS_ORDER: PlacementSkill[] = [
  "cloze",
  "listening",
  "reorder",
  "typing",
  "reading",
  "nuance",
];

export const PLACEMENT_SKILL_LABELS: Record<PlacementSkill, string> = {
  cloze: "القواعد والسياق",
  listening: "الاستماع",
  reorder: "تركيب الجمل",
  typing: "الإنتاج والكتابة",
  reading: "فهم المقروء",
  nuance: "دقة المعنى",
};

export interface PlacementQuestion {
  id: string;
  level: number;
  cefrCode: string;
  skill?: PlacementSkill;
  kind: "word" | "sentence";
  instructionAr?: string;
  prompt: string;
  passage?: string;
  passagePron?: string;
  audioText?: string;
  pron: string;
  meaningCue?: string;
  posTag?: string;
  scrambledWords?: string[];
  helperChips?: string[];
  hintText?: string;
  answer: string;
  acceptedAnswers?: string[];
  options: string[];
  explanationAr?: string;
  reviewDraft: {
    target: string;
    meaningAr: string;
    pron: string;
  };
}

export interface PlacementTestResponse {
  lang: string;
  mode?: PlacementTestMode;
  targetLevel?: number;
  seed?: string;
  bankSize?: number;
  questions: PlacementQuestion[];
}

export type PlacementSkillBreakdown = Record<
  PlacementSkill,
  { correct: number; total: number }
>;

export interface PlacementResult {
  lang: string;
  mode?: PlacementTestMode;
  level: number;
  cefrCode: string;
  subBand?: string;
  levelName: string;
  score: number;
  total: number;
  confidence?: number;
  theta?: number;
  auditLevel?: number;
  auditPassed?: boolean;
  perLevelCorrect: number[];
  perLevelTotal?: number[];
  skillStats?: PlacementSkillBreakdown;
  elapsedSec?: number;
  takenAt: number;
  applied: boolean;
}

export interface LevelAuditRecord {
  lang: string;
  level: number;
  cefrCode: string;
  score: number;
  total: number;
  pct: number;
  passed: boolean;
  bestPct: number;
  attempts: number;
  takenAt: number;
}

const STORAGE_KEY = "nearfa-placement-v1";
const LEVEL_AUDITS_KEY = "nearfa-level-audits-v1";
export const PLACEMENT_DRAFTS_KEY = "nearfa-placement-drafts-v1";
const PATH_KEY = "lugha-path";
const PATH_LEVEL_KEY = "lugha-path-level";
const PATH_LEVEL_EVENT = "lugha-path-level-change";
const PREFS_KEY = "lugha-prefs";
const PREFS_EVENT = "lugha-prefs-change";
export const PLACEMENT_EVENT = "nearfa-placement-change";
export const LEVEL_AUDIT_EVENT = "nearfa-level-audit-change";

export const ADAPTIVE_TOTAL_QUESTIONS = 24;
export const FULL_TOTAL_QUESTIONS = 100;
export const DONT_KNOW_VALUE = "__DONT_KNOW__";
export const LEVEL_AUDIT_PASS_RATIO = 0.75;

export interface PlacementDraftSession {
  lang: string;
  mode: PlacementTestMode;
  targetLevel?: number;
  adaptivePool: PlacementQuestion[];
  askedQuestions: PlacementQuestion[];
  stepIdx: number;
  answers: Record<string, string>;
  startedAt: number;
  updatedAt: number;
}

export function readPlacementDraft(lang = "en"): PlacementDraftSession | null {
  try {
    const raw = localStorage.getItem(PLACEMENT_DRAFTS_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, PlacementDraftSession>;
    const draft = map?.[lang];
    if (
      !draft ||
      !Array.isArray(draft.askedQuestions) ||
      draft.askedQuestions.length === 0
    ) {
      return null;
    }
    return draft;
  } catch {
    return null;
  }
}

export function savePlacementDraft(draft: PlacementDraftSession): void {
  try {
    const raw = localStorage.getItem(PLACEMENT_DRAFTS_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, PlacementDraftSession>) : {};
    map[draft.lang] = { ...draft, updatedAt: Date.now() };
    localStorage.setItem(PLACEMENT_DRAFTS_KEY, JSON.stringify(map));
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(PLACEMENT_EVENT));
      window.dispatchEvent(new Event("lugha-sync"));
    }
  } catch {
    // ignore storage errors
  }
}

export function clearPlacementDraft(lang = "en"): void {
  try {
    const raw = localStorage.getItem(PLACEMENT_DRAFTS_KEY);
    if (!raw) return;
    const map = JSON.parse(raw) as Record<string, PlacementDraftSession>;
    if (map && lang in map) {
      delete map[lang];
      localStorage.setItem(PLACEMENT_DRAFTS_KEY, JSON.stringify(map));
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event(PLACEMENT_EVENT));
        window.dispatchEvent(new Event("lugha-sync"));
      }
    }
  } catch {
    // ignore
  }
}

export function createFreshPlacementSeed(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function fetchPlacementTestSession(opts: {
  lang: string;
  mode: PlacementTestMode;
  level?: number;
  seed?: string;
}): Promise<PlacementTestResponse> {
  const params = new URLSearchParams();
  params.set("lang", opts.lang);
  params.set("mode", opts.mode);
  if (opts.mode === "level" && typeof opts.level === "number") {
    params.set("level", String(clampLevel(opts.level)));
  }
  params.set("seed", opts.seed || createFreshPlacementSeed());
  const res = await fetch(`/api/placement-test?${params.toString()}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json() as Promise<PlacementTestResponse>;
}

export const placementTestQuery = (
  lang: string,
  uiLang = "ar",
  mode: PlacementTestMode = "adaptive",
  level?: number,
  seed?: string,
) =>
  queryOptions({
    queryKey: ["placement-test", "v4", lang, uiLang, mode, level ?? -1, seed ?? "init"],
    queryFn: () => fetchPlacementTestSession({ lang, mode, level, seed }),
    staleTime: 1000 * 60 * 10,
  });

function normalizeResult(raw: unknown, fallbackLang = "en"): PlacementResult | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Partial<PlacementResult>;
  const lang = typeof obj.lang === "string" && obj.lang.trim() ? obj.lang.trim() : fallbackLang;
  const level = clampLevel(obj.level ?? 0);
  const levelInfo = CEFR_LEVELS[level] ?? CEFR_LEVELS[0];
  const total = Math.max(1, Math.min(120, Math.floor(Number(obj.total) || 24)));
  const score = Math.max(0, Math.min(total, Math.floor(Number(obj.score) || 0)));
  const perLevelCorrect = Array.isArray(obj.perLevelCorrect)
    ? Array.from({ length: 6 }, (_, i) =>
        Math.max(0, Math.min(30, Math.floor(Number(obj.perLevelCorrect?.[i]) || 0))),
      )
    : [0, 0, 0, 0, 0, 0];
  const perLevelTotal = Array.isArray(obj.perLevelTotal)
    ? Array.from({ length: 6 }, (_, i) =>
        Math.max(0, Math.min(30, Math.floor(Number(obj.perLevelTotal?.[i]) || 0))),
      )
    : undefined;
  const takenAt = Number(obj.takenAt);
  return {
    lang,
    ...(obj.mode === "adaptive" || obj.mode === "level" || obj.mode === "full"
      ? { mode: obj.mode }
      : {}),
    level,
    cefrCode: typeof obj.cefrCode === "string" ? obj.cefrCode : levelInfo.code,
    ...(typeof obj.subBand === "string" ? { subBand: obj.subBand } : {}),
    levelName: typeof obj.levelName === "string" ? obj.levelName : levelInfo.name,
    score,
    total,
    ...(typeof obj.confidence === "number" ? { confidence: obj.confidence } : {}),
    ...(typeof obj.theta === "number" ? { theta: obj.theta } : {}),
    ...(typeof obj.auditLevel === "number" ? { auditLevel: clampLevel(obj.auditLevel) } : {}),
    ...(typeof obj.auditPassed === "boolean" ? { auditPassed: obj.auditPassed } : {}),
    perLevelCorrect,
    ...(perLevelTotal ? { perLevelTotal } : {}),
    ...(obj.skillStats ? { skillStats: obj.skillStats } : {}),
    ...(typeof obj.elapsedSec === "number" ? { elapsedSec: obj.elapsedSec } : {}),
    takenAt: Number.isFinite(takenAt) && takenAt > 0 ? Math.floor(takenAt) : Date.now(),
    applied: Boolean(obj.applied),
  };
}

export function readAllPlacements(): Record<string, PlacementResult> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object") return {};
    const out: Record<string, PlacementResult> = {};
    for (const [k, val] of Object.entries(parsed)) {
      const normalized = normalizeResult(val, k);
      if (normalized) {
        out[normalized.lang] = normalized;
      }
    }
    return out;
  } catch {
    return {};
  }
}

function writeAllPlacements(map: Record<string, PlacementResult>, emit = true) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
  if (emit && typeof window !== "undefined") {
    window.dispatchEvent(new Event(PLACEMENT_EVENT));
  }
}

export function readPlacementResult(lang = "en"): PlacementResult | null {
  return readAllPlacements()[lang] ?? null;
}

export function savePlacementResult(result: PlacementResult) {
  const all = readAllPlacements();
  all[result.lang] = result;
  writeAllPlacements(all, true);
}

export function mergePlacements(
  remoteMap: Record<string, unknown> | undefined | null,
  emit = false,
): Record<string, PlacementResult> {
  const local = readAllPlacements();
  if (!remoteMap || typeof remoteMap !== "object") return local;

  const merged: Record<string, PlacementResult> = { ...local };
  for (const [langKey, rawVal] of Object.entries(remoteMap)) {
    const rem = normalizeResult(rawVal, langKey);
    if (!rem) continue;
    const loc = merged[rem.lang];
    if (!loc) {
      merged[rem.lang] = rem;
    } else {
      const newer = rem.takenAt >= loc.takenAt ? rem : loc;
      merged[rem.lang] = {
        ...newer,
        applied: loc.applied || rem.applied,
      };
    }
  }
  writeAllPlacements(merged, emit);
  return merged;
}

// ======================= Per-Level Audit History =======================

export function readLevelAudits(lang = "en"): Record<number, LevelAuditRecord> {
  try {
    const raw = localStorage.getItem(LEVEL_AUDITS_KEY);
    if (!raw) return {};
    const all = JSON.parse(raw) as Record<string, Record<string, LevelAuditRecord>>;
    const langMap = all?.[lang];
    if (!langMap || typeof langMap !== "object") return {};
    const out: Record<number, LevelAuditRecord> = {};
    for (const [lvlKey, rec] of Object.entries(langMap)) {
      const lvl = Number(lvlKey);
      if (Number.isInteger(lvl) && lvl >= 0 && lvl < 6 && rec && typeof rec === "object") {
        out[lvl] = rec;
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function saveLevelAuditRecord(
  lang: string,
  level: number,
  score: number,
  total: number,
  passed: boolean,
): LevelAuditRecord {
  const clamped = clampLevel(level);
  const pct = Math.round((score / Math.max(1, total)) * 100);
  const existingMap = readLevelAudits(lang);
  const prev = existingMap[clamped];
  const record: LevelAuditRecord = {
    lang,
    level: clamped,
    cefrCode: CEFR_LEVELS[clamped].code,
    score,
    total,
    pct,
    passed: passed || Boolean(prev?.passed),
    bestPct: Math.max(pct, prev?.bestPct ?? 0),
    attempts: (prev?.attempts ?? 0) + 1,
    takenAt: Date.now(),
  };

  try {
    const raw = localStorage.getItem(LEVEL_AUDITS_KEY);
    const all = raw ? (JSON.parse(raw) as Record<string, Record<string, LevelAuditRecord>>) : {};
    if (!all[lang]) all[lang] = {};
    all[lang][String(clamped)] = record;
    localStorage.setItem(LEVEL_AUDITS_KEY, JSON.stringify(all));
  } catch {
    // ignore storage errors
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(LEVEL_AUDIT_EVENT));
  }
  return record;
}

export function useLevelAudits(lang = "en"): Record<number, LevelAuditRecord> {
  const [audits, setAudits] = useState<Record<number, LevelAuditRecord>>(() =>
    readLevelAudits(lang),
  );

  useEffect(() => {
    const sync = () => setAudits(readLevelAudits(lang));
    sync();
    window.addEventListener(LEVEL_AUDIT_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(LEVEL_AUDIT_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [lang]);

  return audits;
}

// ======================= Answer Verification =======================

const NON_SPACED_RE = /[\u3040-\u30ff\u4e00-\u9faf\u0e00-\u0e7f]/;

function normalizeAnswerText(val: string, stripAllSpaces = false): string {
  const collapsed = val
    .trim()
    .replace(/[’‘`]/g, "'")
    .replace(/\s+([.,!?;:؟،])/g, "$1")
    .replace(/\s+/g, " ")
    .toLowerCase();
  const depunct = collapsed.replace(/[.,!?;:"'“”«»()[\]{}؟،。！？]+$/g, "");
  return stripAllSpaces ? depunct.replace(/\s+/g, "") : depunct;
}

export function isPlacementAnswerCorrect(
  q: PlacementQuestion,
  userResponse: string | undefined,
): boolean {
  if (!userResponse || !userResponse.trim() || userResponse === DONT_KNOW_VALUE) return false;
  const skill = q.skill ?? "nuance";

  if (skill === "typing") {
    const normUser = normalizeAnswerText(userResponse, NON_SPACED_RE.test(q.answer));
    const accepted = [q.answer, ...(q.acceptedAnswers ?? [])];
    return accepted.some(
      (cand) => normalizeAnswerText(cand, NON_SPACED_RE.test(cand)) === normUser,
    );
  }

  if (skill === "reorder") {
    const nonSpaced = NON_SPACED_RE.test(q.answer);
    return (
      normalizeAnswerText(userResponse, nonSpaced) ===
      normalizeAnswerText(q.answer, nonSpaced)
    );
  }

  return userResponse.trim() === q.answer.trim();
}

// ======================= 3PL IRT Adaptive Psychometric Engine =======================

function getSkillIrtParams(skill: PlacementSkill | undefined): { a: number; c: number } {
  switch (skill) {
    case "typing":
      return { a: 1.5, c: 0.02 };
    case "reorder":
      return { a: 1.45, c: 0.03 };
    case "reading":
      return { a: 1.3, c: 0.2 };
    case "nuance":
      return { a: 1.25, c: 0.2 };
    case "listening":
      return { a: 1.18, c: 0.22 };
    case "cloze":
    default:
      return { a: 1.15, c: 0.22 };
  }
}

function prob3PL(theta: number, difficulty: number, a: number, c: number): number {
  const z = Math.max(-12, Math.min(12, a * (theta - difficulty)));
  return c + (1 - c) / (1 + Math.exp(-z));
}

export interface AdaptiveEstimate {
  theta: number; // Continuous CEFR ability in [-0.25 .. 5.25]
  standardError: number;
  confidence: number; // 55 .. 99 %
  estimatedLevel: number; // 0 .. 5
}

/**
 * Computes Maximum A Posteriori (MAP) ability theta and Fisher-information standard error
 * using a 3-Parameter Logistic (3PL) IRT model so lucky multiple-choice guesses never
 * falsely inflate placement level.
 */
export function estimateAdaptiveAbility(
  answeredQuestions: PlacementQuestion[],
  answers: Record<string, string>,
): AdaptiveEstimate {
  if (answeredQuestions.length === 0) {
    return { theta: 1.8, standardError: 1.6, confidence: 55, estimatedLevel: 2 };
  }

  const priorMean = 1.9;
  const priorSd = 2.0;

  let bestTheta = 0;
  let bestLogPost = -Infinity;

  // Fine grid search over [-0.3, 5.3] in 0.05 increments
  for (let t = -0.3; t <= 5.301; t += 0.05) {
    let logPost = -0.5 * Math.pow((t - priorMean) / priorSd, 2);
    for (const q of answeredQuestions) {
      const { a, c } = getSkillIrtParams(q.skill);
      const p = prob3PL(t, q.level, a, c);
      const correct = isPlacementAnswerCorrect(q, answers[q.id]);
      logPost += Math.log(Math.max(1e-6, correct ? p : 1 - p));
    }
    if (logPost > bestLogPost) {
      bestLogPost = logPost;
      bestTheta = t;
    }
  }

  // Fisher information at bestTheta for confidence calculation
  let fisherInfo = 1 / (priorSd * priorSd);
  for (const q of answeredQuestions) {
    const { a, c } = getSkillIrtParams(q.skill);
    const p = prob3PL(bestTheta, q.level, a, c);
    const qProb = Math.max(1e-5, 1 - p);
    const pStar = Math.max(1e-5, (p - c) / (1 - c));
    fisherInfo += (a * a * qProb * pStar * pStar) / Math.max(1e-5, p);
  }

  const se = 1 / Math.sqrt(Math.max(0.25, fisherInfo));
  const rawConf = Math.round((1 - Math.min(0.65, se / 1.45)) * 100);
  const coverageBonus = Math.min(8, Math.floor(answeredQuestions.length / 3));
  const confidence = Math.max(58, Math.min(98, rawConf + coverageBonus));

  const estimatedLevel = clampLevel(Math.round(bestTheta));
  return {
    theta: Number(bestTheta.toFixed(2)),
    standardError: Number(se.toFixed(2)),
    confidence,
    estimatedLevel,
  };
}

/**
 * Selects the optimal next unseen question from the randomized 72-item pool.
 * Balances exact Fisher-information targeting near current theta, skill diversity,
 * and boundary verification across the 3 adaptive phases.
 */
export function pickNextAdaptiveQuestion(
  pool: PlacementQuestion[],
  askedQuestions: PlacementQuestion[],
  answers: Record<string, string>,
): PlacementQuestion | null {
  const askedIds = new Set(askedQuestions.map((q) => q.id));
  const remaining = pool.filter((q) => !askedIds.has(q.id));
  if (remaining.length === 0) return null;

  const stepIndex = askedQuestions.length;
  const estimate = estimateAdaptiveAbility(askedQuestions, answers);

  const skillCounts: Record<PlacementSkill, number> = {
    cloze: 0,
    listening: 0,
    reorder: 0,
    typing: 0,
    reading: 0,
    nuance: 0,
  };
  for (const q of askedQuestions) {
    const sk = q.skill ?? "nuance";
    skillCounts[sk] += 1;
  }
  const lastSkill = askedQuestions[askedQuestions.length - 1]?.skill;

  // Determine target difficulty for this step
  let targetDiff = estimate.theta;
  if (stepIndex === 0) {
    // Neutral opening probe at A2/B1 boundary
    targetDiff = 2.0;
  } else if (stepIndex < 6) {
    // Phase 1: Rapid calibration — jump boldly on early correct/incorrect streaks
    const lastQ = askedQuestions[stepIndex - 1];
    const lastOk = isPlacementAnswerCorrect(lastQ, answers[lastQ.id]);
    const stepJump = stepIndex <= 2 ? 1.15 : 0.75;
    targetDiff = Math.max(0, Math.min(5, lastQ.level + (lastOk ? stepJump : -stepJump)));
  } else if (stepIndex >= 16) {
    // Phase 3: Frontier audit — alternate cleanly between floor(theta) and ceil(theta)
    const lower = clampLevel(Math.floor(estimate.theta));
    const upper = clampLevel(Math.ceil(estimate.theta));
    targetDiff = stepIndex % 2 === 0 ? lower : upper;
  }

  let bestCandidate: PlacementQuestion = remaining[0];
  let bestUtility = -Infinity;

  for (const cand of remaining) {
    const sk = cand.skill ?? "nuance";
    const { a, c } = getSkillIrtParams(sk);
    const p = prob3PL(targetDiff, cand.level, a, c);
    const pStar = Math.max(1e-5, (p - c) / (1 - c));
    const info = (a * a * (1 - p) * pStar * pStar) / Math.max(1e-5, p);

    // Distance penalty to target difficulty
    const diffDist = Math.abs(cand.level - targetDiff);

    // Strongly encourage balanced coverage across all 6 skills
    const skillBalanceBonus = Math.max(0, 4 - skillCounts[sk]) * 0.45;
    const repeatSkillPenalty = lastSkill === sk ? -1.4 : 0;

    // In Phase 3 (final audit), boost productive/deep skills (typing, reorder, reading, nuance)
    const productiveAuditBonus =
      stepIndex >= 16 && (sk === "typing" || sk === "reorder" || sk === "reading" || sk === "nuance")
        ? 0.4
        : 0;

    const utility =
      info * 1.8 - diffDist * 0.85 + skillBalanceBonus + repeatSkillPenalty + productiveAuditBonus;

    if (utility > bestUtility) {
      bestUtility = utility;
      bestCandidate = cand;
    }
  }

  return bestCandidate;
}

function emptySkillStats(): PlacementSkillBreakdown {
  return {
    cloze: { correct: 0, total: 0 },
    listening: { correct: 0, total: 0 },
    reorder: { correct: 0, total: 0 },
    typing: { correct: 0, total: 0 },
    reading: { correct: 0, total: 0 },
    nuance: { correct: 0, total: 0 },
  };
}

/**
 * High-precision adaptive placement outcome using 3PL IRT MAP estimation
 * combined with band-mastery guardrails.
 */
export function computeAdaptivePlacementOutcome(
  lang: string,
  askedQuestions: PlacementQuestion[],
  answers: Record<string, string>,
  elapsedSec?: number,
): {
  result: PlacementResult;
  wrongQuestions: PlacementQuestion[];
} {
  const perLevelCorrect = [0, 0, 0, 0, 0, 0];
  const perLevelTotal = [0, 0, 0, 0, 0, 0];
  const skillStats = emptySkillStats();
  const wrongQuestions: PlacementQuestion[] = [];
  let score = 0;

  for (const q of askedQuestions) {
    const lvl = clampLevel(q.level);
    perLevelTotal[lvl] += 1;
    const sk: PlacementSkill = q.skill ?? "nuance";
    skillStats[sk].total += 1;
    if (isPlacementAnswerCorrect(q, answers[q.id])) {
      score += 1;
      perLevelCorrect[lvl] += 1;
      skillStats[sk].correct += 1;
    } else {
      wrongQuestions.push(q);
    }
  }

  const est = estimateAdaptiveAbility(askedQuestions, answers);

  // Convert continuous theta [-0.25 .. 5.25] into calibrated CEFR level & sub-band:
  // A1: theta < 0.70   (A1+ if >= 0.35)
  // A2: 0.70 .. 1.60   (A2+ if >= 1.20)
  // B1: 1.60 .. 2.55   (B1+ if >= 2.10)
  // B2: 2.55 .. 3.50   (B2+ if >= 3.05)
  // C1: 3.50 .. 4.45   (C1+ if >= 4.00)
  // C2: >= 4.45
  let placedLevel = 0;
  let plusBand = false;
  if (est.theta >= 4.45) {
    placedLevel = 5;
  } else if (est.theta >= 3.5) {
    placedLevel = 4;
    plusBand = est.theta >= 4.0;
  } else if (est.theta >= 2.55) {
    placedLevel = 3;
    plusBand = est.theta >= 3.05;
  } else if (est.theta >= 1.6) {
    placedLevel = 2;
    plusBand = est.theta >= 2.1;
  } else if (est.theta >= 0.7) {
    placedLevel = 1;
    plusBand = est.theta >= 1.2;
  } else {
    placedLevel = 0;
    plusBand = est.theta >= 0.35;
  }

  // Guardrail 1: If overall score is very low (< 25%), cap at A1
  const totalRatio = score / Math.max(1, askedQuestions.length);
  if (totalRatio < 0.25) {
    placedLevel = 0;
    plusBand = false;
  }

  // Guardrail 2: To earn C2 (level 5), learner must actually pass tested C2 items (>= 70%)
  if (placedLevel === 5 && perLevelTotal[5] >= 2) {
    if (perLevelCorrect[5] / perLevelTotal[5] < 0.7) {
      placedLevel = 4;
      plusBand = true;
    }
  }

  // Guardrail 3: If learner failed badly (< 40%) on items AT or BELOW placedLevel, step down one band
  if (placedLevel > 0) {
    let atOrBelowCorrect = 0;
    let atOrBelowTotal = 0;
    for (let l = 0; l <= placedLevel; l++) {
      atOrBelowCorrect += perLevelCorrect[l];
      atOrBelowTotal += perLevelTotal[l];
    }
    if (atOrBelowTotal >= 4 && atOrBelowCorrect / atOrBelowTotal < 0.45) {
      placedLevel = Math.max(0, placedLevel - 1);
      plusBand = false;
    }
  }

  const clamped = clampLevel(placedLevel);
  const info = CEFR_LEVELS[clamped];
  const subBand = clamped < 5 && plusBand ? `${info.code}+` : info.code;

  return {
    result: {
      lang,
      mode: "adaptive",
      level: clamped,
      cefrCode: info.code,
      subBand,
      levelName: info.name,
      score,
      total: askedQuestions.length,
      confidence: est.confidence,
      theta: est.theta,
      perLevelCorrect,
      perLevelTotal,
      skillStats,
      ...(typeof elapsedSec === "number" ? { elapsedSec } : {}),
      takenAt: Date.now(),
      applied: false,
    },
    wrongQuestions,
  };
}

/**
 * Dedicated Per-Level Verification/Audit Exam scorer.
 * Tests a learner strictly on their chosen CEFR level (A1..C2) across all 6 skills.
 */
export function computeLevelAuditOutcome(
  lang: string,
  targetLevel: number,
  questions: PlacementQuestion[],
  answers: Record<string, string>,
  elapsedSec?: number,
): {
  result: PlacementResult;
  passed: boolean;
  pct: number;
  recommendedPathLevel: number;
  wrongQuestions: PlacementQuestion[];
} {
  const clampedTarget = clampLevel(targetLevel);
  const perLevelCorrect = [0, 0, 0, 0, 0, 0];
  const perLevelTotal = [0, 0, 0, 0, 0, 0];
  const skillStats = emptySkillStats();
  const wrongQuestions: PlacementQuestion[] = [];
  let score = 0;

  for (const q of questions) {
    const lvl = clampLevel(q.level);
    perLevelTotal[lvl] += 1;
    const sk: PlacementSkill = q.skill ?? "nuance";
    skillStats[sk].total += 1;
    if (isPlacementAnswerCorrect(q, answers[q.id])) {
      score += 1;
      perLevelCorrect[lvl] += 1;
      skillStats[sk].correct += 1;
    } else {
      wrongQuestions.push(q);
    }
  }

  const total = Math.max(1, questions.length);
  const ratio = score / total;
  const pct = Math.round(ratio * 100);
  const passed = ratio >= LEVEL_AUDIT_PASS_RATIO;
  const recommendedPathLevel = passed ? Math.min(5, clampedTarget + 1) : clampedTarget;
  const targetInfo = CEFR_LEVELS[clampedTarget];

  const result: PlacementResult = {
    lang,
    mode: "level",
    level: recommendedPathLevel,
    cefrCode: targetInfo.code,
    subBand: passed ? `${targetInfo.code} ✓` : targetInfo.code,
    levelName: targetInfo.name,
    score,
    total,
    confidence: Math.min(98, 82 + Math.round(Math.abs(ratio - 0.5) * 32)),
    auditLevel: clampedTarget,
    auditPassed: passed,
    perLevelCorrect,
    perLevelTotal,
    skillStats,
    ...(typeof elapsedSec === "number" ? { elapsedSec } : {}),
    takenAt: Date.now(),
    applied: false,
  };

  return {
    result,
    passed,
    pct,
    recommendedPathLevel,
    wrongQuestions,
  };
}

export function computePlacementOutcome(
  lang: string,
  questions: PlacementQuestion[],
  answers: Record<string, string>,
  elapsedSec?: number,
): {
  result: PlacementResult;
  wrongQuestions: PlacementQuestion[];
} {
  return computeAdaptivePlacementOutcome(lang, questions, answers, elapsedSec);
}

/**
 * Safely advances path progress & selects CEFR level without ever downgrading existing progress.
 */
export function applyPlacementToPath(lang: string, level: number): void {
  const clamped = clampLevel(level);
  const targetStartNode = clamped * 156;

  try {
    const pathStore = JSON.parse(localStorage.getItem(PATH_KEY) ?? "{}") as Record<
      string,
      LangProgress
    >;
    const prev: LangProgress = pathStore[lang] ?? { next: 0, stars: {}, xp: 0, done: {} };
    const nextCursor = Math.max(prev.next || 0, targetStartNode);
    const updated: LangProgress = {
      next: nextCursor,
      stars: prev.stars ?? {},
      xp: Number(prev.xp) || 0,
      done: prev.done ?? {},
    };
    localStorage.setItem(PATH_KEY, JSON.stringify({ ...pathStore, [lang]: updated }));
  } catch {
    // ignore storage errors
  }

  try {
    localStorage.setItem(scopedStorageKey(PATH_LEVEL_KEY, lang), String(clamped));
  } catch {
    // ignore
  }

  try {
    const rawPrefs = localStorage.getItem(PREFS_KEY);
    const parsed = rawPrefs ? (JSON.parse(rawPrefs) as Record<string, unknown>) : {};
    parsed.level = CEFR_LEVELS[clamped].name;
    localStorage.setItem(PREFS_KEY, JSON.stringify(parsed));
  } catch {
    // ignore
  }

  const existingPlacement = readPlacementResult(lang);
  if (existingPlacement) {
    savePlacementResult({
      ...existingPlacement,
      level: clamped,
      cefrCode: CEFR_LEVELS[clamped].code,
      levelName: CEFR_LEVELS[clamped].name,
      applied: true,
    });
  }

  recordStudyActivity(lang);

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(PATH_LEVEL_EVENT));
    window.dispatchEvent(new Event(PREFS_EVENT));
    window.dispatchEvent(new Event("lugha-sync"));
  }
}

export function usePlacementResult(lang = "en"): PlacementResult | null {
  const [result, setResult] = useState<PlacementResult | null>(() => readPlacementResult(lang));

  useEffect(() => {
    const sync = () => setResult(readPlacementResult(lang));
    sync();
    window.addEventListener(PLACEMENT_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(PLACEMENT_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [lang]);

  return result;
}
