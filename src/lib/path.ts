import { useCallback, useEffect, useState } from "react";
import { markDailyRoutineStep } from "./dailyRoutine";
import { recordGoalActivity } from "./goals";
import { scopedStorageKey } from "./prefs";
import { recordStudyActivity } from "./studyActivity";
import { hasPromo18Unlock, PROMO_OPEN_STAGES_COUNT } from "./pathPromo";

export interface CefrLevelInfo {
  code: string;
  name: string;
  tag: string;
}

export const CEFR_LEVELS: CefrLevelInfo[] = [
  { code: "A1", name: "مبتدئ", tag: "أول الطريق" },
  { code: "A2", name: "أساسي", tag: "تثبيت الأساس" },
  { code: "B1", name: "متوسط", tag: "تكلّم بثقة" },
  { code: "B2", name: "فوق المتوسط", tag: "طلاقة يومية" },
  { code: "C1", name: "متقدّم", tag: "لغة غنية" },
  { code: "C2", name: "محترف", tag: "مثل أهل اللغة" },
];

const CEFR_LEVELS_BY_UI: Record<string, CefrLevelInfo[]> = {
  en: [
    { code: "A1", name: "Beginner", tag: "First Steps" },
    { code: "A2", name: "Elementary", tag: "Core Foundation" },
    { code: "B1", name: "Intermediate", tag: "Speak with Confidence" },
    { code: "B2", name: "Upper Intermediate", tag: "Daily Fluency" },
    { code: "C1", name: "Advanced", tag: "Rich Expression" },
    { code: "C2", name: "Mastery", tag: "Like a Native" },
  ],
  de: [
    { code: "A1", name: "Anfänger", tag: "Erste Schritte" },
    { code: "A2", name: "Grundlagen", tag: "Basis festigen" },
    { code: "B1", name: "Mittelstufe", tag: "Sicher sprechen" },
    { code: "B2", name: "Gute Mittelstufe", tag: "Flüssig im Alltag" },
    { code: "C1", name: "Fortgeschritten", tag: "Reiche Sprache" },
    { code: "C2", name: "Meister", tag: "Wie ein Muttersprachler" },
  ],
  ja: [
    { code: "A1", name: "入門", tag: "最初のステップ" },
    { code: "A2", name: "初級", tag: "基礎の定着" },
    { code: "B1", name: "中級", tag: "自信を持って話す" },
    { code: "B2", name: "中上級", tag: "日常の流暢さ" },
    { code: "C1", name: "上級", tag: "豊かな表現" },
    { code: "C2", name: "熟達", tag: "ネイティブ級" },
  ],
  ko: [
    { code: "A1", name: "입문", tag: "첫걸음" },
    { code: "A2", name: "초급", tag: "기초 다지기" },
    { code: "B1", name: "중급", tag: "자신 있게 말하기" },
    { code: "B2", name: "중상급", tag: "일상 유창함" },
    { code: "C1", name: "고급", tag: "풍부한 표현" },
    { code: "C2", name: "숙달", tag: "원어민 수준" },
  ],
  fr: [
    { code: "A1", name: "Débutant", tag: "Premiers pas" },
    { code: "A2", name: "Élémentaire", tag: "Bases solides" },
    { code: "B1", name: "Intermédiaire", tag: "Parler avec confiance" },
    { code: "B2", name: "Avancé", tag: "Aisance quotidienne" },
    { code: "C1", name: "Autonome", tag: "Langue riche" },
    { code: "C2", name: "Maîtrise", tag: "Niveau natif" },
  ],
  es: [
    { code: "A1", name: "Principiante", tag: "Primeros pasos" },
    { code: "A2", name: "Elemental", tag: "Base sólida" },
    { code: "B1", name: "Intermedio", tag: "Habla con confianza" },
    { code: "B2", name: "Intermedio alto", tag: "Fluidez diaria" },
    { code: "C1", name: "Avanzado", tag: "Lenguaje rico" },
    { code: "C2", name: "Maestría", tag: "Como un nativo" },
  ],
  zh: [
    { code: "A1", name: "入门", tag: "第一步" },
    { code: "A2", name: "初级", tag: "巩固基础" },
    { code: "B1", name: "中级", tag: "自信表达" },
    { code: "B2", name: "中高级", tag: "日常流利" },
    { code: "C1", name: "高级", tag: "丰富表达" },
    { code: "C2", name: "精通", tag: "母语水平" },
  ],
  tr: [
    { code: "A1", name: "Başlangıç", tag: "İlk Adımlar" },
    { code: "A2", name: "Temel", tag: "Temeli Sağlamlaştır" },
    { code: "B1", name: "Orta", tag: "Güvenle Konuş" },
    { code: "B2", name: "Orta Üstü", tag: "Günlük Akıcılık" },
    { code: "C1", name: "İleri", tag: "Zengin Dil" },
    { code: "C2", name: "Uzman", tag: "Ana Dil Gibi" },
  ],
  ru: [
    { code: "A1", name: "Начальный", tag: "Первые шаги" },
    { code: "A2", name: "Базовый", tag: "Закрепление основ" },
    { code: "B1", name: "Средний", tag: "Уверенная речь" },
    { code: "B2", name: "Выше среднего", tag: "Свободное общение" },
    { code: "C1", name: "Продвинутый", tag: "Богатый язык" },
    { code: "C2", name: "В совершенстве", tag: "Как носитель" },
  ],
  fa: [
    { code: "A1", name: "مبتدی", tag: "گام نخست" },
    { code: "A2", name: "پایه", tag: "تقویت بنیان" },
    { code: "B1", name: "متوسط", tag: "گفتگو با اعتمادبه‌نفس" },
    { code: "B2", name: "فوق متوسط", tag: "تسلط روزمره" },
    { code: "C1", name: "پیشرفته", tag: "زبان غنی" },
    { code: "C2", name: "حرفه‌ای", tag: "مانند بومی‌زبان" },
  ],
};

export function getLocalizedCefrLevel(levelIdx: number, uiLang = "ar"): CefrLevelInfo {
  const safe = clampLevel(levelIdx);
  const clean = (uiLang || "ar").trim().toLowerCase();
  if (clean === "ar") return CEFR_LEVELS[safe];
  const base = clean.split("-")[0];
  const list = CEFR_LEVELS_BY_UI[base] ?? CEFR_LEVELS_BY_UI.en;
  return list[safe] ?? CEFR_LEVELS[safe];
}

export type PathNode =
  | { node: number; level: number; kind: "stage"; stage: number; number: number }
  | { node: number; level: number; kind: "review"; stages: number[]; number: number };

export function parseNode(node: number): PathNode {
  const level = Math.floor(node / 156);
  const inLevel = node % 156;
  const unitIdx = Math.floor(inLevel / 6);
  if (inLevel % 6 === 5) {
    const firstStage = level * 130 + unitIdx * 5;
    return {
      node,
      level,
      kind: "review",
      stages: Array.from({ length: 5 }, (_, i) => firstStage + i),
      number: unitIdx + 1,
    };
  }
  const stageInLevel = unitIdx * 5 + (inLevel % 6);
  return {
    node,
    level,
    kind: "stage",
    stage: level * 130 + stageInLevel,
    number: stageInLevel + 1,
  };
}

export function stageToNode(stage: number): number {
  const level = Math.floor(stage / 130);
  const inLevel = stage % 130;
  return level * 156 + Math.floor(inLevel / 5) * 6 + (inLevel % 5);
}

export function getNodeTitle(info: PathNode): string {
  return info.kind === "stage"
    ? `المرحلة ${info.number}`
    : `مراجعة المراحل ${(info.number - 1) * 5 + 1}–${info.number * 5}`;
}

export function clampLevel(val: unknown): number {
  const n = Math.floor(Number(val));
  return Number.isFinite(n) ? Math.min(5, Math.max(0, n)) : 0;
}

const PATH_LEVEL_KEY = "lugha-path-level";
const PATH_LEVEL_EVENT = "lugha-path-level-change";

export function useSelectedPathLevel(lang = "en"): [number | null, (lvl: number) => void] {
  const [level, setLevelState] = useState<number | null>(null);
  const key = scopedStorageKey(PATH_LEVEL_KEY, lang);

  useEffect(() => {
    const sync = () => {
      try {
        const raw = localStorage.getItem(key);
        setLevelState(raw === null ? null : clampLevel(raw));
      } catch {
        setLevelState(null);
      }
    };
    sync();
    window.addEventListener(PATH_LEVEL_EVENT, sync);
    return () => window.removeEventListener(PATH_LEVEL_EVENT, sync);
  }, [key]);

  const setLevel = useCallback(
    (lvl: number) => {
      const clamped = clampLevel(lvl);
      try {
        localStorage.setItem(key, String(clamped));
      } catch {
        // ignore
      }
      setLevelState(clamped);
      window.dispatchEvent(new Event(PATH_LEVEL_EVENT));
    },
    [key],
  );

  return [level, setLevel];
}

export const OPEN_INITIAL_STAGES = 18;
export const OPEN_INITIAL_NODES = 21; // Stages 0..17 (nodes 0..20) + first 3 unit reviews

export function isLevelFirstNode(node: number): boolean {
  return node >= 156 && node < 936 && node % 156 === 0;
}

export function isNodeUnlocked(
  node: number,
  progressOrNext: number | Pick<LangProgress, "next" | "stars" | "done">,
  unlockedNodes: readonly number[] = [],
  userId?: string | null,
): boolean {
  if (node <= 0) return true;

  const progress =
    typeof progressOrNext === "number"
      ? { next: progressOrNext, stars: {}, done: undefined }
      : progressOrNext;

  // Completed or reached stages ALWAYS stay permanently open forever
  if (node <= progress.next) return true;
  if (isNodeDone(node, progress)) return true;
  if (unlockedNodes.includes(node)) return true;

  // Sequential unlock: finishing previous node immediately opens the next node
  if (isNodeDone(node - 1, progress)) return true;

  // 48-hour launch promo (permanent grant for users who entered during the window)
  if (hasPromo18Unlock(userId)) {
    const parsed = parseNode(node);
    if (parsed.kind === "stage" && parsed.stage < PROMO_OPEN_STAGES_COUNT) {
      return true;
    }
    if (
      parsed.kind === "review" &&
      parsed.stages.every((s) => s < PROMO_OPEN_STAGES_COUNT)
    ) {
      return true;
    }
  }

  return false;
}

export function isNodeDone(
  node: number,
  progress: { next: number; stars: Record<number, number>; done?: Record<number, boolean> },
): boolean {
  return node < progress.next || Boolean(progress.done?.[node]) || Boolean(progress.stars[node]);
}

export function getCompletedStages(
  progressOrNext:
    | number
    | { next: number; stars: Record<number, number>; done?: Record<number, boolean> },
): number[] {
  const progress =
    typeof progressOrNext === "number"
      ? { next: progressOrNext, stars: {}, done: undefined }
      : progressOrNext;
  const stages: number[] = [];
  for (let i = 0; i < 936; i++) {
    if (!isNodeDone(i, progress)) continue;
    const parsed = parseNode(i);
    if (parsed.kind === "stage") stages.push(parsed.stage);
  }
  return stages;
}

export interface LangProgress {
  next: number;
  stars: Record<number, number>;
  partialStars?: Record<number, number>;
  xp: number;
  done?: Record<number, boolean>;
  storyDone?: Record<number, boolean>;
}

/**
 * Computes earned stage stars (1..3) strictly from accuracy and mistake count:
 * - 3 stars: completed with very few mistakes (>= 92% accuracy and tiny error count)
 * - 2 stars: completed with moderate mistakes (>= 72% accuracy)
 * - 1 star: completed with many mistakes
 */
export function computeStageStars(
  correct: number,
  wrong: number,
  missedCount: number,
  totalQuestions: number,
): number {
  const acc = correct / Math.max(1, correct + wrong);
  const maxFewMistakes = Math.max(1, Math.floor(Math.max(1, totalQuestions) * 0.08));
  if (acc >= 0.92 && wrong <= maxFewMistakes && missedCount <= maxFewMistakes) {
    return 3;
  }
  if (acc >= 0.72) {
    return 2;
  }
  return 1;
}

export function getDisplayNodeStars(
  progress: Pick<LangProgress, "stars" | "partialStars">,
  node: number,
): number {
  const raw = Math.max(progress.stars?.[node] ?? 0, progress.partialStars?.[node] ?? 0);
  return Math.max(0, Math.min(3, Math.floor(raw)));
}

export function getTotalPathStars(
  progress: Pick<LangProgress, "stars" | "partialStars">,
): number {
  const seen = new Set<number>([
    ...Object.keys(progress.stars ?? {}).map(Number),
    ...Object.keys(progress.partialStars ?? {}).map(Number),
  ]);
  let total = 0;
  for (const n of seen) {
    if (Number.isFinite(n)) {
      total += getDisplayNodeStars(progress, n);
    }
  }
  return total;
}

export function getPerfectPathStagesCount(
  progress: Pick<LangProgress, "stars">,
): number {
  return Object.values(progress.stars ?? {}).filter((s) => Number(s) >= 3).length;
}

export function getUnitId(level: number, unitInLevel: number): number {
  return level * 26 + unitInLevel;
}

export function getUnitIdFromNode(node: number): number {
  const safe = Math.max(0, Math.min(935, Math.floor(node)));
  const level = Math.floor(safe / 156);
  const inLevel = safe % 156;
  const unitIdx = Math.floor(inLevel / 6);
  return level * 26 + unitIdx;
}

export function isUnitStoryDone(
  unitId: number,
  progress: Pick<LangProgress, "storyDone">,
): boolean {
  return Boolean(progress.storyDone?.[unitId]);
}

const PATH_KEY = "lugha-path";
const EMPTY_PROGRESS: LangProgress = { next: 0, stars: {}, xp: 0, done: {}, storyDone: {} };

function readPathStore(): Record<string, LangProgress> {
  try {
    return JSON.parse(localStorage.getItem(PATH_KEY) ?? "{}");
  } catch {
    return {};
  }
}

export function usePathProgress(lang: string) {
  const [store, setStore] = useState<Record<string, LangProgress>>({});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setStore(readPathStore());
    setReady(true);
    const sync = () => setStore(readPathStore());
    window.addEventListener("lugha-sync", sync);
    return () => window.removeEventListener("lugha-sync", sync);
  }, []);

  const complete = useCallback(
    (node: number, starsEarned: number, xpEarned: number, passed: boolean) => {
      const currentAll = readPathStore();
      const prev = currentAll[lang] ?? EMPTY_PROGRESS;
      const alreadyDone = Boolean(prev.done?.[node] || prev.stars?.[node]);
      const calibratedXp = passed
        ? alreadyDone
          ? Math.max(30, Math.min(45, xpEarned))
          : Math.max(120, xpEarned)
        : Math.max(15, Math.min(35, xpEarned));

      let updated: LangProgress;
      if (passed) {
        const nextDone = { ...(prev.done ?? {}), [node]: true };
        let nextCursor = prev.next;
        if (node <= nextCursor) {
          nextCursor = Math.max(nextCursor, Math.min(node + 1, 936));
          while (nextCursor < 936 && (nextDone[nextCursor] || prev.stars[nextCursor])) {
            nextCursor++;
          }
        }
        updated = {
          next: nextCursor,
          stars: {
            ...prev.stars,
            [node]: Math.max(prev.stars[node] ?? 0, starsEarned),
          },
          ...(prev.partialStars ? { partialStars: prev.partialStars } : {}),
          xp: prev.xp + calibratedXp,
          done: nextDone,
          ...(prev.storyDone ? { storyDone: prev.storyDone } : {}),
        };
      } else {
        updated = {
          ...prev,
          xp: prev.xp + calibratedXp,
        };
      }
      const merged = { ...currentAll, [lang]: updated };
      try {
        localStorage.setItem(PATH_KEY, JSON.stringify(merged));
      } catch {
        // ignore
      }
      setStore(merged);
      recordStudyActivity(lang);
      recordGoalActivity(
        lang,
        passed ? { xp: calibratedXp, stages: 1 } : { xp: calibratedXp },
        passed ? `path-node:${node}` : undefined,
      );
      if (passed) {
        markDailyRoutineStep("lesson", lang);
      }
      window.dispatchEvent(new Event("lugha-sync"));
      if (passed) {
        window.dispatchEvent(
          new CustomEvent("nearfa-milestone-completed", { detail: { kind: "path-stage", lang, node } }),
        );
      }
    },
    [lang],
  );

  const completeUnitStory = useCallback(
    (unitId: number, xpEarned = 75) => {
      const safeUnitId = Math.max(0, Math.min(155, Math.floor(unitId)));
      const currentAll = readPathStore();
      const prev = currentAll[lang] ?? EMPTY_PROGRESS;
      const alreadyDone = Boolean(prev.storyDone?.[safeUnitId]);
      const finalXp = alreadyDone ? 20 : Math.max(75, xpEarned);
      const updated: LangProgress = {
        ...prev,
        xp: prev.xp + finalXp,
        storyDone: {
          ...(prev.storyDone ?? {}),
          [safeUnitId]: true,
        },
      };
      const merged = { ...currentAll, [lang]: updated };
      try {
        localStorage.setItem(PATH_KEY, JSON.stringify(merged));
      } catch {
        // ignore
      }
      setStore(merged);
      recordStudyActivity(lang);
      recordGoalActivity(
        lang,
        { xp: finalXp, stories: 1 },
        `path-story:${safeUnitId}`,
      );
      markDailyRoutineStep("immersion", lang);
      window.dispatchEvent(new Event("lugha-sync"));
      window.dispatchEvent(
        new CustomEvent("nearfa-milestone-completed", {
          detail: { kind: "unit-story", lang, unitId: safeUnitId },
        }),
      );
    },
    [lang],
  );

  const recordPartialStar = useCallback(
    (node: number, starValue = 1) => {
      const clampedStar = Math.max(0, Math.min(1, Math.floor(starValue)));
      if (clampedStar <= 0) return;
      const currentAll = readPathStore();
      const prev = currentAll[lang] ?? EMPTY_PROGRESS;
      if ((prev.stars?.[node] ?? 0) >= clampedStar || (prev.partialStars?.[node] ?? 0) >= clampedStar) {
        return;
      }
      const updated: LangProgress = {
        ...prev,
        partialStars: {
          ...(prev.partialStars ?? {}),
          [node]: clampedStar,
        },
      };
      const merged = { ...currentAll, [lang]: updated };
      try {
        localStorage.setItem(PATH_KEY, JSON.stringify(merged));
      } catch {
        // ignore
      }
      setStore(merged);
      window.dispatchEvent(new Event("lugha-sync"));
    },
    [lang],
  );

  return {
    progress: store[lang] ?? EMPTY_PROGRESS,
    ready,
    complete,
    recordPartialStar,
    completeUnitStory,
  };
}

export interface LessonSession {
  lang: string;
  node: number;
  queue: number[];
  pos: number;
  correct: number;
  wrong: number;
  xp: number;
  combo: number;
  best: number;
  missed: number[];
  updatedAt?: number;
}

const SESSION_KEY = "lugha-session";
const SESSIONS_MAP_KEY = "lugha-sessions-v2";

function readSessionsMap(lang: string): Record<string, LessonSession> {
  try {
    const raw = JSON.parse(localStorage.getItem(scopedStorageKey(SESSIONS_MAP_KEY, lang)) ?? "{}");
    return raw && typeof raw === "object" ? (raw as Record<string, LessonSession>) : {};
  } catch {
    return {};
  }
}

export function getAllSavedSessions(lang: string): LessonSession[] {
  const map = readSessionsMap(lang);
  return Object.values(map)
    .filter((s) => s && s.lang === lang && Number.isInteger(s.node) && Array.isArray(s.queue) && s.pos > 0)
    .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
}

export function getSavedSession(lang: string, node: number): LessonSession | null {
  try {
    const map = readSessionsMap(lang);
    const hit = map[String(node)];
    if (hit && hit.lang === lang && hit.node === node) {
      return hit;
    }
    const legacy = JSON.parse(localStorage.getItem(scopedStorageKey(SESSION_KEY, lang)) ?? "null");
    return legacy && legacy.lang === lang && legacy.node === node ? legacy : null;
  } catch {
    return null;
  }
}

export function saveSession(session: LessonSession) {
  try {
    const stamped: LessonSession = { ...session, updatedAt: Date.now() };
    const map = readSessionsMap(session.lang);
    map[String(session.node)] = stamped;
    localStorage.setItem(scopedStorageKey(SESSIONS_MAP_KEY, session.lang), JSON.stringify(map));
    localStorage.setItem(scopedStorageKey(SESSION_KEY, session.lang), JSON.stringify(stamped));
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("lugha-sync"));
    }
  } catch {
    // ignore
  }
}

export function clearSession(lang = "en", node?: number) {
  try {
    if (typeof node === "number") {
      const map = readSessionsMap(lang);
      delete map[String(node)];
      localStorage.setItem(scopedStorageKey(SESSIONS_MAP_KEY, lang), JSON.stringify(map));
      const legacy = JSON.parse(localStorage.getItem(scopedStorageKey(SESSION_KEY, lang)) ?? "null");
      if (legacy && legacy.node === node) {
        localStorage.removeItem(scopedStorageKey(SESSION_KEY, lang));
      }
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("lugha-sync"));
      }
      return;
    }
    localStorage.removeItem(scopedStorageKey(SESSIONS_MAP_KEY, lang));
    localStorage.removeItem(scopedStorageKey(SESSION_KEY, lang));
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("lugha-sync"));
    }
  } catch {
    // ignore
  }
}

/**
 * Resets either a single CEFR level (156 nodes) or the entire learning path for a language,
 * clearing associated mid-lesson checkpoints safely without touching other languages.
 */
export function resetPathProgress(
  lang: string,
  scope: "level" | "all",
  targetLevel = 0,
): void {
  try {
    const all = readPathStore();
    if (scope === "all") {
      all[lang] = { next: 0, stars: {}, xp: 0, done: {}, storyDone: {} };
      localStorage.setItem(PATH_KEY, JSON.stringify(all));
      localStorage.setItem(scopedStorageKey(PATH_LEVEL_KEY, lang), "0");
      clearSession(lang);
    } else {
      const clamped = clampLevel(targetLevel);
      const startNode = clamped * 156;
      const endNode = startNode + 156;
      const prev = all[lang] ?? EMPTY_PROGRESS;
      const nextStars: Record<number, number> = { ...prev.stars };
      const nextDone: Record<number, boolean> = { ...(prev.done ?? {}) };
      const nextStoryDone: Record<number, boolean> = { ...(prev.storyDone ?? {}) };

      for (let n = startNode; n < endNode; n++) {
        delete nextStars[n];
        delete nextDone[n];
        clearSession(lang, n);
      }
      for (let u = clamped * 26; u < (clamped + 1) * 26; u++) {
        delete nextStoryDone[u];
      }

      const nextCursor = prev.next > startNode ? startNode : prev.next;
      all[lang] = {
        ...prev,
        next: nextCursor,
        stars: nextStars,
        done: nextDone,
        storyDone: nextStoryDone,
      };
      localStorage.setItem(PATH_KEY, JSON.stringify(all));
      localStorage.setItem(scopedStorageKey(PATH_LEVEL_KEY, lang), String(clamped));
    }

    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(PATH_LEVEL_EVENT));
      window.dispatchEvent(new Event("lugha-sync"));
    }
  } catch {
    // ignore
  }
}

export const PASS_RATIO = 0.8;
export const getRequiredCorrect = (total: number) => Math.ceil(total * PASS_RATIO);
export const isPassed = (firstTryCorrect: number, total: number) =>
  firstTryCorrect >= getRequiredCorrect(total);
