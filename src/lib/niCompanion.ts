import { useCallback, useEffect, useState } from "react";
import { recordGoalActivity } from "./goals";
import { CEFR_LEVELS, parseNode, type LangProgress } from "./path";
import { loadReviewItems } from "./reviewStore";
import { computeConsecutiveStreak, readActivityDays } from "./studyActivity";

export type NiMood =
  | "idle"
  | "wave"
  | "celebrate"
  | "think"
  | "sad"
  | "sleep"
  | "dance"
  | "happy"
  | "walk"
  | "run"
  | "jump"
  | "fall"
  | "dizzy"
  | "tired"
  | "sit"
  | "dangle"
  | "fixhat"
  | "look"
  | "peek"
  | "stretch"
  | "squabble"
  | "sulk"
  | "comfort"
  | "slip"
  | "catch"
  | "hug"
  | "strike"
  | "bonked"
  | "laugh"
  | "shy"
  | "trip"
  | "highfive"
  | "spin"
  | "shout"
  | "scold"
  | "cheer"
  | "dramatic";

export type NiPersona = "ni" | "na";

export type NiEventType =
  | "correct"
  | "wrong"
  | "word_mastered"
  | "progress_step"
  | "stage_complete"
  | "streak_7";

export type NiAssistantMode = "chat" | "plan" | "correct" | "quiz";

export interface NiEventDetail {
  type: NiEventType;
  label?: string;
  wrongStreak?: number;
  correctStreak?: number;
}

export interface NiPlanStep {
  day: string;
  task: string;
  route?: string;
}

export interface NiExampleItem {
  en: string;
  ar: string;
}

export interface NiStructuredTrack {
  area: string;
  target: string;
  howToStudy: string;
  minutes: number;
  route: string;
}

export interface NiStructuredScheduleRow {
  period: string;
  focus: string;
  tasks: string;
  route?: string;
}

export interface NiStructuredPlan {
  title: string;
  summary: string;
  levelLabel: string;
  scheduleTypeLabel: string;
  dailyTimeLabel: string;
  tracks: NiStructuredTrack[];
  schedule: NiStructuredScheduleRow[];
  proTips: string[];
}

export interface NiChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
  persona?: NiPersona;
  suggestions?: string[];
  plan?: NiPlanStep[];
  examples?: NiExampleItem[];
  mood?: NiMood;
}

const NI_EVENT_NAME = "nearfa-ni-event";
const NI_OPEN_EVENT = "nearfa-ni-open-chat";
const LAST_SEEN_KEY = "nearfa-last-seen-ms";
const HIDDEN_KEY = "nearfa-ni-hidden-v1";
const MUTED_KEY = "nearfa-ni-muted-v1";
const PERSONA_KEY = "nearfa-ni-persona-v1";
const CHAT_HISTORY_KEY = "nearfa-ni-chat-history-v1";
const SAVED_PLAN_KEY = "nearfa-ni-saved-plan-v1";
const STREAK_CELEBRATED_KEY = "nearfa-ni-streak7-date";
const NI_SYNC_EVENT = "nearfa-ni-sync";
const STREAK_DECAY_MS = 3 * 60 * 1000;

let liveWrongStreak = 0;
let liveCorrectStreak = 0;
let lastStreakTickAt = 0;

export function getNiStreakState(): { wrongStreak: number; correctStreak: number } {
  if (lastStreakTickAt && Date.now() - lastStreakTickAt > STREAK_DECAY_MS) {
    liveWrongStreak = 0;
    liveCorrectStreak = 0;
  }
  return { wrongStreak: liveWrongStreak, correctStreak: liveCorrectStreak };
}

export function resetNiWrongStreak(): void {
  liveWrongStreak = 0;
}

export const NI_STARTER_CHIPS = [
  "🔥 شلون يكولوها بالشارع مو بالكتاب؟",
  "😂 حشّشلي وصححلي جملة",
  "📢 اختبرني وصيح عليّ إذا غلطت!",
  "💡 شنو أدرس اليوم؟",
  "📅 جدول دراسة بلا ملل",
];

export function openNiChat(mode?: NiAssistantMode, persona?: NiPersona) {
  if (typeof window === "undefined") return;
  if (persona) writeNiPersona(persona);
  window.dispatchEvent(
    new CustomEvent<{ mode?: NiAssistantMode; persona?: NiPersona }>(NI_OPEN_EVENT, {
      detail: { mode, persona },
    }),
  );
}

export function subscribeNiOpen(
  handler: (mode?: NiAssistantMode, persona?: NiPersona) => void,
): () => void {
  if (typeof window === "undefined") return () => {};
  const listener = (ev: Event) => {
    const custom = ev as CustomEvent<{ mode?: NiAssistantMode; persona?: NiPersona }>;
    handler(custom.detail?.mode, custom.detail?.persona);
  };
  window.addEventListener(NI_OPEN_EVENT, listener);
  return () => window.removeEventListener(NI_OPEN_EVENT, listener);
}

let pendingHomeCelebration: { type: NiEventType; label?: string; ts: number } | null = null;

export function consumePendingHomeCelebration(): { type: NiEventType; label?: string } | null {
  if (!pendingHomeCelebration) return null;
  const ageMs = Date.now() - pendingHomeCelebration.ts;
  const item = pendingHomeCelebration;
  pendingHomeCelebration = null;
  if (ageMs > 12_000) return null;
  return { type: item.type, label: item.label };
}

export function emitNiEvent(type: NiEventType, label?: string) {
  if (typeof window === "undefined") return;
  const now = Date.now();
  if (lastStreakTickAt && now - lastStreakTickAt > STREAK_DECAY_MS) {
    liveWrongStreak = 0;
    liveCorrectStreak = 0;
  }

  if (type === "wrong") {
    liveWrongStreak += 1;
    liveCorrectStreak = 0;
    lastStreakTickAt = now;
  } else if (type === "correct") {
    liveCorrectStreak += 1;
    liveWrongStreak = 0;
    lastStreakTickAt = now;
  } else if (type === "stage_complete" || type === "word_mastered" || type === "streak_7") {
    liveWrongStreak = 0;
    liveCorrectStreak = Math.max(liveCorrectStreak + 1, 1);
    lastStreakTickAt = now;
  }

  if (type === "word_mastered" || type === "stage_complete" || type === "streak_7") {
    pendingHomeCelebration = { type, label, ts: now };
  }
  window.dispatchEvent(
    new CustomEvent<NiEventDetail>(NI_EVENT_NAME, {
      detail: {
        type,
        label,
        wrongStreak: liveWrongStreak,
        correctStreak: liveCorrectStreak,
      },
    }),
  );
}

export function subscribeNiEvents(handler: (detail: NiEventDetail) => void): () => void {
  if (typeof window === "undefined") return () => {};
  const listener = (ev: Event) => {
    const custom = ev as CustomEvent<NiEventDetail>;
    if (custom.detail?.type) handler(custom.detail);
  };
  window.addEventListener(NI_EVENT_NAME, listener);
  return () => window.removeEventListener(NI_EVENT_NAME, listener);
}

const LEARNED_WORDS_EVENT = "nearfa-learned-words-sync";

export interface LearnedItemMeta {
  kind: "word" | "sentence";
  target: string;
  meaning?: string;
  pron?: string;
  level?: number;
}

function learnedStorageKey(lang: string) {
  return `nearfa-learned-items-${lang || "en"}`;
}

function learnedMetaStorageKey(lang: string) {
  return `nearfa-learned-meta-${lang || "en"}`;
}

export function loadLearnedItemKeys(lang: string): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(learnedStorageKey(lang)) ?? "[]");
    return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function loadLearnedItemMetaMap(lang: string): Record<string, LearnedItemMeta> {
  try {
    const raw = JSON.parse(localStorage.getItem(learnedMetaStorageKey(lang)) ?? "{}");
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
    return raw as Record<string, LearnedItemMeta>;
  } catch {
    return {};
  }
}

export function toggleLearnedItemKey(
  lang: string,
  key: string,
  displayLabel?: string,
  meta?: LearnedItemMeta,
): boolean {
  const existing = loadLearnedItemKeys(lang);
  const exists = existing.includes(key);
  const next = exists ? existing.filter((k) => k !== key) : [...existing, key];
  try {
    localStorage.setItem(learnedStorageKey(lang), JSON.stringify(next));
    const metaMap = loadLearnedItemMetaMap(lang);
    if (exists) {
      delete metaMap[key];
    } else if (meta && meta.target.trim()) {
      metaMap[key] = {
        kind: meta.kind,
        target: meta.target.trim(),
        meaning: meta.meaning?.trim() || undefined,
        pron: meta.pron?.trim() || undefined,
        level: typeof meta.level === "number" ? meta.level : undefined,
      };
    }
    localStorage.setItem(learnedMetaStorageKey(lang), JSON.stringify(metaMap));
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(LEARNED_WORDS_EVENT));
    }
  } catch {
    // ignore
  }
  if (!exists) {
    emitNiEvent("word_mastered", displayLabel);
    if (key.startsWith("w:") || key.startsWith("ox:") || key.startsWith("cw:")) {
      recordGoalActivity(lang, { words: 1, xp: 5 }, `learned:${key}`);
    } else if (key.startsWith("s:") || key.startsWith("cs:")) {
      recordGoalActivity(lang, { sentences: 1, xp: 8 }, `learned:${key}`);
    }
  }
  return !exists;
}

export function useLearnedItems(lang: string) {
  const [keys, setKeys] = useState<string[]>(() => loadLearnedItemKeys(lang));
  const [metaMap, setMetaMap] = useState<Record<string, LearnedItemMeta>>(() =>
    loadLearnedItemMetaMap(lang),
  );

  useEffect(() => {
    const sync = () => {
      setKeys(loadLearnedItemKeys(lang));
      setMetaMap(loadLearnedItemMetaMap(lang));
    };
    sync();
    window.addEventListener(LEARNED_WORDS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(LEARNED_WORDS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [lang]);

  const toggle = useCallback(
    (key: string, displayLabel?: string, meta?: LearnedItemMeta) =>
      toggleLearnedItemKey(lang, key, displayLabel, meta),
    [lang],
  );

  return {
    learnedKeys: keys,
    learnedSet: new Set(keys),
    learnedMetaMap: metaMap,
    learnedCount: keys.length,
    toggleLearned: toggle,
  };
}

const NI_VISIBILITY_EVENT = "nearfa-ni-visibility-change";

export function readNiHidden(): boolean {
  try {
    return localStorage.getItem(HIDDEN_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeNiHidden(hidden: boolean) {
  try {
    localStorage.setItem(HIDDEN_KEY, hidden ? "1" : "0");
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(NI_VISIBILITY_EVENT));
    }
  } catch {
    // ignore
  }
}

export function subscribeNiVisibility(handler: (hidden: boolean) => void): () => void {
  if (typeof window === "undefined") return () => {};
  const listener = () => handler(readNiHidden());
  window.addEventListener(NI_VISIBILITY_EVENT, listener);
  return () => window.removeEventListener(NI_VISIBILITY_EVENT, listener);
}

export function readNiMuted(): boolean {
  try {
    return localStorage.getItem(MUTED_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeNiMuted(muted: boolean) {
  try {
    localStorage.setItem(MUTED_KEY, muted ? "1" : "0");
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(NI_SYNC_EVENT));
    }
  } catch {
    // ignore
  }
}

export function readNiPersona(): NiPersona {
  try {
    return localStorage.getItem(PERSONA_KEY) === "na" ? "na" : "ni";
  } catch {
    return "ni";
  }
}

export function writeNiPersona(persona: NiPersona) {
  try {
    localStorage.setItem(PERSONA_KEY, persona);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(NI_SYNC_EVENT));
    }
  } catch {
    // ignore
  }
}

export function readNiChatHistory(): NiChatMessage[] {
  try {
    const raw = JSON.parse(localStorage.getItem(CHAT_HISTORY_KEY) ?? "[]");
    if (!Array.isArray(raw)) return [];
    return raw
      .filter(
        (m): m is NiChatMessage =>
          Boolean(m) &&
          typeof m.id === "string" &&
          (m.role === "user" || m.role === "model") &&
          typeof m.text === "string",
      )
      .slice(-10);
  } catch {
    return [];
  }
}

export function writeNiChatHistory(messages: NiChatMessage[]) {
  try {
    localStorage.setItem(CHAT_HISTORY_KEY, JSON.stringify(messages.slice(-10)));
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(NI_SYNC_EVENT));
    }
  } catch {
    // ignore
  }
}

export function readSavedNiPlan(): NiStructuredPlan | null {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVED_PLAN_KEY) ?? "null");
    if (!raw || typeof raw.title !== "string" || !Array.isArray(raw.tracks)) return null;
    return raw as NiStructuredPlan;
  } catch {
    return null;
  }
}

export function writeSavedNiPlan(plan: NiStructuredPlan | null) {
  try {
    if (!plan) {
      localStorage.removeItem(SAVED_PLAN_KEY);
    } else {
      localStorage.setItem(SAVED_PLAN_KEY, JSON.stringify(plan));
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(NI_SYNC_EVENT));
    }
  } catch {
    // ignore
  }
}

export function checkPresenceOnOpen(lang: string): "away" | "streak7" | "open" {
  const now = Date.now();
  const twoDaysMs = 2 * 24 * 60 * 60 * 1000;
  let result: "away" | "streak7" | "open" = "open";

  try {
    const prevRaw = localStorage.getItem(LAST_SEEN_KEY);
    const prevMs = prevRaw ? Number(prevRaw) : 0;
    if (prevMs > 0 && now - prevMs >= twoDaysMs) {
      result = "away";
    }
    localStorage.setItem(LAST_SEEN_KEY, String(now));
  } catch {
    // ignore
  }

  if (result !== "away") {
    const streak = computeConsecutiveStreak(readActivityDays(lang));
    if (streak >= 7) {
      const todayKey = new Date().toISOString().slice(0, 10);
      try {
        if (localStorage.getItem(STREAK_CELEBRATED_KEY) !== todayKey) {
          localStorage.setItem(STREAK_CELEBRATED_KEY, todayKey);
          result = "streak7";
        }
      } catch {
        result = "streak7";
      }
    }
  }

  return result;
}

export function touchLastSeen() {
  try {
    localStorage.setItem(LAST_SEEN_KEY, String(Date.now()));
  } catch {
    // ignore
  }
}

export function buildNiContext(lang: string, uiLang?: string) {
  let progress: LangProgress = { next: 0, stars: {}, xp: 0 };
  try {
    const raw = JSON.parse(localStorage.getItem("lugha-path") ?? "{}") as Record<
      string,
      LangProgress
    >;
    if (raw && raw[lang]) progress = raw[lang];
  } catch {
    // ignore
  }

  const parsed = parseNode(progress.next ?? 0);
  const cefr = CEFR_LEVELS[parsed.level] ?? CEFR_LEVELS[0];
  const stageLabel =
    parsed.kind === "stage"
      ? `المرحلة ${parsed.number}`
      : `مراجعة المراحل ${(parsed.number - 1) * 5 + 1}–${parsed.number * 5}`;

  const items = loadReviewItems()
    .filter((i) => !i.lang || i.lang === lang)
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

  const recentWords = items.slice(0, 6).map((i) => ({
    target: i.target,
    meaningAr: i.meaningAr,
  }));

  const recentMistakes = items
    .filter((i) => i.mistakeFlag || i.lapses > 0)
    .slice(0, 5)
    .map((i) => ({
      target: i.target,
      meaningAr: i.meaningAr,
    }));

  const streakDays = computeConsecutiveStreak(readActivityDays(lang));

  return {
    lang,
    uiLang: uiLang || "ar",
    stageLabel,
    levelCode: cefr.code,
    levelName: cefr.name,
    xp: progress.xp ?? 0,
    streakDays,
    recentWords,
    recentMistakes,
  };
}
