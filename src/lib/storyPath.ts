import { useCallback, useEffect, useState } from "react";
import { spendNormalKeys, type StageKeysStoreState } from "./stageKeys";

export const STORY_PATH_KEY_COST = 3;
export const MAX_UNCOMPLETED_STORIES = 2;

const UNLOCKED_KEY = "nearfa-story-path-unlocked-v1";
const PROGRESS_KEY = "nearfa-story-path-progress-v1";
const STORY_PATH_EVENT = "nearfa-story-path-change";

export interface StoryQuizRecord {
  bestScore: number;
  total: number;
  stars: number; // 1..3
  wordCount: number;
  completedAt: number;
}

type UnlockedMap = Record<string, string[]>;
type ProgressMap = Record<string, Record<string, StoryQuizRecord>>;

function emitStoryPathChange() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(STORY_PATH_EVENT));
  }
}

function readUnlockedMap(): UnlockedMap {
  try {
    const raw = localStorage.getItem(UNLOCKED_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === "object" ? (parsed as UnlockedMap) : {};
  } catch {
    return {};
  }
}

function writeUnlockedMap(map: UnlockedMap) {
  try {
    localStorage.setItem(UNLOCKED_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

function readProgressMap(): ProgressMap {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === "object" ? (parsed as ProgressMap) : {};
  } catch {
    return {};
  }
}

function writeProgressMap(map: ProgressMap) {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function getUncompletedUnlockedStoryIds(lang: string): string[] {
  const cleanLang = (lang || "en").trim().toLowerCase();
  const unlocked = readUnlockedMap()[cleanLang] ?? [];
  const progress = readProgressMap()[cleanLang] ?? {};
  return unlocked.filter((id) => !progress[id]);
}

export function isStoryPathUnlocked(storyId: string, lang: string): boolean {
  const cleanLang = (lang || "en").trim().toLowerCase();
  const map = readUnlockedMap();
  return Array.isArray(map[cleanLang]) && map[cleanLang].includes(storyId);
}

export function unlockStoryInPath(
  storyId: string,
  lang: string,
):
  | { ok: true; alreadyUnlocked: boolean; state?: StageKeysStoreState }
  | { ok: false; reason: "insufficient_keys"; keys: number }
  | { ok: false; reason: "max_uncompleted_reached"; uncompletedCount: number } {
  const cleanLang = (lang || "en").trim().toLowerCase();
  const map = readUnlockedMap();
  const currentList = Array.isArray(map[cleanLang]) ? map[cleanLang] : [];
  if (currentList.includes(storyId)) {
    return { ok: true, alreadyUnlocked: true };
  }

  const progress = readProgressMap()[cleanLang] ?? {};
  const uncompleted = currentList.filter((id) => !progress[id]);
  if (uncompleted.length >= MAX_UNCOMPLETED_STORIES) {
    return {
      ok: false,
      reason: "max_uncompleted_reached",
      uncompletedCount: uncompleted.length,
    };
  }

  const spend = spendNormalKeys(STORY_PATH_KEY_COST);
  if (!spend.ok) {
    return { ok: false, reason: "insufficient_keys", keys: spend.state.keys };
  }

  map[cleanLang] = [...currentList, storyId];
  writeUnlockedMap(map);
  emitStoryPathChange();
  return { ok: true, alreadyUnlocked: false, state: spend.state };
}

export function saveStoryPathQuizResult(
  storyId: string,
  lang: string,
  score: number,
  total: number,
  wordCount: number,
): StoryQuizRecord {
  const cleanLang = (lang || "en").trim().toLowerCase();
  const safeTotal = Math.max(1, total);
  const pct = score / safeTotal;
  const stars = pct >= 0.9 ? 3 : pct >= 0.65 ? 2 : 1;

  const map = readProgressMap();
  const langMap = map[cleanLang] ?? {};
  const prev = langMap[storyId];
  const next: StoryQuizRecord = {
    bestScore: prev ? Math.max(prev.bestScore, score) : score,
    total: safeTotal,
    stars: prev ? Math.max(prev.stars, stars) : stars,
    wordCount,
    completedAt: Date.now(),
  };
  langMap[storyId] = next;
  map[cleanLang] = langMap;
  writeProgressMap(map);
  emitStoryPathChange();
  return next;
}

export function useStoryPathState(lang: string) {
  const cleanLang = (lang || "en").trim().toLowerCase();
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const sync = () => setTick((t) => t + 1);
    window.addEventListener(STORY_PATH_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(STORY_PATH_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const unlockedList = readUnlockedMap()[cleanLang] ?? [];
  const unlockedSet = new Set<string>(unlockedList);
  const progressByStory: Record<string, StoryQuizRecord> = readProgressMap()[cleanLang] ?? {};
  const uncompletedUnlockedIds = unlockedList.filter((id) => !progressByStory[id]);
  const canUnlockMore = uncompletedUnlockedIds.length < MAX_UNCOMPLETED_STORIES;

  const unlock = useCallback(
    (storyId: string) => unlockStoryInPath(storyId, cleanLang),
    [cleanLang],
  );

  // tick dependency ensures re-render on external updates
  void tick;

  return {
    unlockedSet,
    progressByStory,
    uncompletedUnlockedIds,
    canUnlockMore,
    unlock,
  };
}

export function recommendWordCountForStory(totalWords: number): 10 | 20 | 30 {
  if (totalWords >= 550) return 30;
  if (totalWords >= 240) return 20;
  return 10;
}

const STOPWORDS_MULTI = new Set([
  // English
  "the", "and", "for", "that", "this", "with", "from", "your", "have", "has", "had",
  "are", "was", "were", "will", "would", "could", "should", "can", "not", "but", "you",
  "she", "him", "her", "his", "its", "our", "they", "them", "their", "then", "than",
  "when", "where", "what", "who", "how", "why", "all", "one", "two", "out", "into",
  "over", "about", "after", "before", "very", "just", "also", "more", "some", "any",
  "there", "here", "been", "being", "did", "does", "done", "got", "get", "said", "says",
  // French
  "les", "des", "une", "est", "dans", "pour", "sur", "pas", "plus", "avec", "tout",
  "fait", "mais", "qui", "que", "par", "son", "ses", "leur", "aux", "nous", "vous", "ils",
  // Spanish / Portuguese / Italian
  "los", "las", "una", "uno", "con", "por", "para", "del", "que", "como", "pero", "más",
  "mas", "sin", "sobre", "sus", "nos", "dos", "com", "não", "nao", "uma", "dos", "das",
  "gli", "che", "non", "per", "con", "una", "sono", "alla", "dello", "della",
  // German
  "der", "die", "das", "und", "ist", "ein", "eine", "für", "fur", "mit", "von", "den",
  "dem", "des", "nicht", "auch", "sich", "auf", "aus", "bei", "nach", "wie", "aber", "als",
  // Turkish
  "bir", "ile", "için", "icin", "gibi", "daha", "çok", "cok", "ama", "var", "yok", "bu", "ve",
  // Arabic
  "في", "من", "على", "إلى", "الى", "عن", "مع", "هذا", "هذه", "ذلك", "تلك", "التي", "الذي",
  "كان", "كانت", "أن", "ان", "إن", "لا", "ما", "هو", "هي", "هم", "ثم", "أو", "او", "قد",
  "كل", "بين", "عند", "بعد", "قبل", "حتى", "إذا", "اذا", "لكن", "بل", "لم", "لن",
]);

export interface StoryWordCandidate {
  word: string;
  context: string;
  count: number;
}

export function extractStoryKeyWordCandidates(
  lines: string[],
  lang: string,
  maxCount = 30,
): StoryWordCandidate[] {
  const norm = (lang || "en").trim().toLowerCase().split("-")[0];
  const isCjkOrThai = norm === "ja" || norm === "zh" || norm === "yue" || norm === "th";
  const freq = new Map<string, { word: string; context: string; count: number; score: number }>();

  const registerToken = (rawToken: string, contextLine: string) => {
    const cleaned = rawToken
      .replace(/^[\s"'“”‘’«»()[\]{}.,!?;:…؟。！？،؛、]+|[\s"'“”‘’«»()[\]{}.,!?;:…؟。！？،؛、]+$/g, "")
      .trim();
    if (!cleaned) return;
    if (/^\d+$/.test(cleaned)) return;

    const minLen = isCjkOrThai ? 2 : 3;
    if (Array.from(cleaned).length < minLen) return;

    const key = cleaned.toLowerCase();
    if (STOPWORDS_MULTI.has(key)) return;
    if (norm !== "ar" && /^[\u0600-\u06FF]+$/.test(cleaned)) return;

    const existing = freq.get(key);
    if (existing) {
      existing.count += 1;
      existing.score += 1;
    } else {
      const lenBonus = Math.min(3, Math.max(0, (Array.from(cleaned).length - 4) * 0.35));
      freq.set(key, {
        word: cleaned,
        context: contextLine.slice(0, 220),
        count: 1,
        score: 2 + lenBonus,
      });
    }
  };

  for (const line of lines) {
    const cleanLine = (line || "").trim();
    if (!cleanLine) continue;

    if (isCjkOrThai && typeof Intl !== "undefined" && "Segmenter" in Intl) {
      const Seg = Intl.Segmenter as unknown as new (
        locale: string,
        opts: { granularity: string },
      ) => { segment(s: string): Iterable<{ segment: string; isWordLike?: boolean }> };
      const segLocale = norm === "zh" || norm === "yue" ? "zh-CN" : norm === "th" ? "th" : "ja";
      for (const seg of new Seg(segLocale, { granularity: "word" }).segment(cleanLine)) {
        if (seg.isWordLike) registerToken(seg.segment, cleanLine);
      }
    } else {
      const parts = cleanLine.split(/[\s/]+/);
      for (const p of parts) {
        registerToken(p, cleanLine);
      }
    }
  }

  return Array.from(freq.values())
    .sort((a, b) => b.score - a.score || b.count - a.count)
    .slice(0, maxCount)
    .map(({ word, context, count }) => ({ word, context, count }));
}

export function normalizeStoryQuizInput(raw: string): string {
  return raw
    .normalize("NFKC")
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[’‘`]/g, "'")
    .replace(/[.,!?;:…؟。！？،؛、"“”()[\]{}]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}
