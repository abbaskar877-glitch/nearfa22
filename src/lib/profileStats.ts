import { readMedProgress } from "./activeSpecialty";
import { readLevelZeroProgress } from "./levelZero";
import { readOxfordProgress } from "./oxfordData";
import {
  clampLevel,
  getCompletedStages,
  getLocalizedCefrLevel,
  type LangProgress,
} from "./path";
import { readPlacementResult } from "./placement";
import { getLangInfo, getLocalizedLangName, isLangAvailable } from "./prefs";
import { computeConsecutiveStreak, readActivityDays, toLocalDateKey } from "./studyActivity";
import { readSchoolProgress } from "./schoolProgress";

const PATH_KEY = "lugha-path";

export interface LanguageMasterySummary {
  code: string;
  name: string;
  native: string;
  flag: string;
  isActive: boolean;
  cefrCode: string;
  cefrName: string;
  levelIndex: number;
  levelPct: number;
  overallPct: number;
  completedStages: number;
  totalStars: number;
  xp: number;
  streakDays: number;
  activeDaysCount: number;
  oxfordUnits: number;
  specialtyStages: number;
  levelZeroDone: number;
  schoolMastered: number;
  pathStoriesDone: number;
  oxfordStoriesDone: number;
  placementCefr?: string;
}

export interface ActivityHeatmapCell {
  dateKey: string;
  label: string;
  activeLangHit: boolean;
  anyLangHit: boolean;
  langsCount: number;
  intensity: 0 | 1 | 2 | 3;
  isToday: boolean;
}

export interface ActivityHeatmapSummary {
  weeks: ActivityHeatmapCell[][];
  totalDaysAllLangs: number;
  activeLangDaysCount: number;
  bestStreakAllLangs: number;
  currentStreakAllLangs: number;
}

function readAllPathProgress(): Record<string, LangProgress> {
  try {
    const raw = JSON.parse(localStorage.getItem(PATH_KEY) ?? "{}") as Record<
      string,
      Partial<LangProgress>
    >;
    if (!raw || typeof raw !== "object") return {};
    const out: Record<string, LangProgress> = {};
    for (const [k, v] of Object.entries(raw)) {
      if (!v || typeof v !== "object") continue;
      out[k] = {
        next: Math.max(0, Math.min(936, Math.floor(Number(v.next) || 0))),
        stars: v.stars && typeof v.stars === "object" ? v.stars : {},
        xp: Math.max(0, Math.floor(Number(v.xp) || 0)),
        done: v.done && typeof v.done === "object" ? v.done : {},
        storyDone: v.storyDone && typeof v.storyDone === "object" ? v.storyDone : {},
      };
    }
    return out;
  } catch {
    return {};
  }
}

export function collectAllLanguagesMastery(
  learningLangs: string[],
  activeLang: string,
  uiLang = "ar",
): LanguageMasterySummary[] {
  const pathStore = readAllPathProgress();
  const codeSet = new Set<string>();
  if (isLangAvailable(activeLang)) codeSet.add(activeLang);
  for (const code of learningLangs) {
    if (isLangAvailable(code)) codeSet.add(code);
  }
  for (const code of Object.keys(pathStore)) {
    if (isLangAvailable(code)) codeSet.add(code);
  }

  const summaries: LanguageMasterySummary[] = [];

  for (const code of codeSet) {
    const langInfo = getLangInfo(code);
    const progress = pathStore[code] ?? { next: 0, stars: {}, xp: 0, done: {}, storyDone: {} };
    const completedStagesList = getCompletedStages(progress);
    const completedStages = completedStagesList.length;
    const totalStars = Object.values(progress.stars ?? {}).reduce(
      (sum, val) => sum + (Number.isFinite(val) ? Number(val) : 0),
      0,
    );
    const nextNode = Math.max(0, Math.min(935, progress.next || 0));
    const levelIndex = clampLevel(Math.floor(nextNode / 156));
    const levelInfo = getLocalizedCefrLevel(levelIndex, uiLang);
    const nodeInLevel = nextNode % 156;
    const levelPct = progress.next >= 936 ? 100 : Math.round((nodeInLevel / 156) * 100);
    const overallPct = Math.min(100, Math.round((completedStages / 780) * 100));

    const days = readActivityDays(code);
    const streakDays = computeConsecutiveStreak(days);
    const oxford = readOxfordProgress(code);
    const med = readMedProgress(code);
    const specialtyStages = Object.values(med).filter((v) => Number(v) > 0).length;
    const lz = readLevelZeroProgress(code);
    const school = readSchoolProgress(code);
    const placement = readPlacementResult(code);

    const pathStoriesDone = Object.values(progress.storyDone ?? {}).filter(Boolean).length;
    const oxfordStoriesDone = Object.keys(oxford.completedStories ?? {}).length;

    summaries.push({
      code,
      name: getLocalizedLangName(code, uiLang),
      native: langInfo.native,
      flag: langInfo.flag,
      isActive: code === activeLang,
      cefrCode: levelInfo.code,
      cefrName: levelInfo.name,
      levelIndex,
      levelPct,
      overallPct,
      completedStages,
      totalStars,
      xp: Number(progress.xp) || 0,
      streakDays,
      activeDaysCount: days.length,
      oxfordUnits: Object.keys(oxford.completedUnits).length,
      specialtyStages,
      levelZeroDone: lz.completedIds.length,
      schoolMastered: school.masteredIds.length + school.understoodIds.length,
      pathStoriesDone,
      oxfordStoriesDone,
      placementCefr: placement?.cefrCode,
    });
  }

  return summaries.sort((a, b) => {
    if (a.isActive !== b.isActive) return a.isActive ? -1 : 1;
    const scoreA = a.xp + a.completedStages * 40 + a.oxfordUnits * 20 + a.activeDaysCount * 10;
    const scoreB = b.xp + b.completedStages * 40 + b.oxfordUnits * 20 + b.activeDaysCount * 10;
    if (scoreA !== scoreB) return scoreB - scoreA;
    return a.name.localeCompare(b.name, "ar");
  });
}

function computeBestStreak(sortedDateKeys: string[]): number {
  if (!sortedDateKeys.length) return 0;
  let best = 1;
  let run = 1;
  for (let i = 1; i < sortedDateKeys.length; i++) {
    const prev = new Date(`${sortedDateKeys[i - 1]}T00:00:00`);
    const cur = new Date(`${sortedDateKeys[i]}T00:00:00`);
    const diffDays = Math.round((cur.getTime() - prev.getTime()) / 86_400_000);
    if (diffDays === 1) {
      run += 1;
      if (run > best) best = run;
    } else if (diffDays > 1) {
      run = 1;
    }
  }
  return best;
}

export function buildActivityHeatmap(
  activeLang: string,
  langCodes: string[],
  weeksCount = 12,
): ActivityHeatmapSummary {
  const uniqueLangs = Array.from(new Set([activeLang, ...langCodes].filter(Boolean)));
  const activeDaysSet = new Set(readActivityDays(activeLang));
  const dateLangCount = new Map<string, number>();

  for (const code of uniqueLangs) {
    const days = readActivityDays(code);
    for (const d of days) {
      dateLangCount.set(d, (dateLangCount.get(d) ?? 0) + 1);
    }
  }

  const allDatesSorted = Array.from(dateLangCount.keys()).sort();
  const totalDaysAllLangs = allDatesSorted.length;
  const bestStreakAllLangs = computeBestStreak(allDatesSorted);
  const currentStreakAllLangs = computeConsecutiveStreak(allDatesSorted);

  const today = new Date();
  const todayKey = toLocalDateKey(today);
  const totalCells = weeksCount * 7;
  const startDate = new Date(today);
  startDate.setDate(today.getDate() - (totalCells - 1));

  const weeks: ActivityHeatmapCell[][] = [];
  for (let w = 0; w < weeksCount; w++) {
    const col: ActivityHeatmapCell[] = [];
    for (let d = 0; d < 7; d++) {
      const offset = w * 7 + d;
      const cellDate = new Date(startDate);
      cellDate.setDate(startDate.getDate() + offset);
      const dateKey = toLocalDateKey(cellDate);
      const langsCount = dateLangCount.get(dateKey) ?? 0;
      const activeLangHit = activeDaysSet.has(dateKey);
      const anyLangHit = langsCount > 0;
      let intensity: 0 | 1 | 2 | 3 = 0;
      if (langsCount >= 2 || (activeLangHit && langsCount >= 1 && offset > 0 && activeDaysSet.has(col[d - 1]?.dateKey ?? ""))) {
        intensity = 3;
      } else if (activeLangHit) {
        intensity = 2;
      } else if (anyLangHit) {
        intensity = 1;
      }

      const label = cellDate.toLocaleDateString("ar-IQ", {
        month: "short",
        day: "numeric",
      });

      col.push({
        dateKey,
        label,
        activeLangHit,
        anyLangHit,
        langsCount,
        intensity,
        isToday: dateKey === todayKey,
      });
    }
    weeks.push(col);
  }

  return {
    weeks,
    totalDaysAllLangs,
    activeLangDaysCount: activeDaysSet.size,
    bestStreakAllLangs,
    currentStreakAllLangs,
  };
}

export function collectReadNovelStoryIds(lang: string): Record<string, number> {
  const map: Record<string, number> = {};
  try {
    const suffix = `-${lang}`;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;
      if (
        key.startsWith("lugha-story-") &&
        key !== "lugha-story-speed" &&
        key !== "lugha-story-view-mode" &&
        key.endsWith(suffix)
      ) {
        const storyId = key.slice("lugha-story-".length, key.length - suffix.length);
        const line = Number(localStorage.getItem(key));
        if (storyId && Number.isFinite(line) && line >= 0) {
          map[storyId] = Math.max(map[storyId] ?? 0, Math.floor(line) + 1);
        }
      } else if (key.startsWith("story-pos-")) {
        const storyId = key.slice("story-pos-".length);
        const line = Number(localStorage.getItem(key));
        if (storyId && Number.isFinite(line) && line >= 0 && !(storyId in map)) {
          map[storyId] = Math.floor(line) + 1;
        }
      }
    }
  } catch {
    // ignore storage errors
  }
  return map;
}

export function formatStudyDurationAr(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  if (safe < 60) return `${safe} ث`;
  const mins = Math.floor(safe / 60);
  if (mins < 60) return `${mins} د`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return remMins > 0 ? `${hrs} س ${remMins} د` : `${hrs} س`;
}
