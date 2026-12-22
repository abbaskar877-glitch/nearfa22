export interface CoachHistoryMistake {
  word: string;
  ipa?: string;
  phoneticArabic?: string;
  tip?: string;
}

export interface CoachHistoryEntry {
  id: string;
  kind: "reading" | "chat";
  lang?: string;
  createdAt: number;
  storyId?: string;
  storyTitleAr?: string;
  storyTitleEn?: string;
  lineIndex?: number;
  targetLine: string;
  arabicLine?: string;
  userSaid: string;
  aiReply: string;
  accuracyPct?: number;
  wrongWords?: CoachHistoryMistake[];
}

const HISTORY_STORAGE_KEY = "lugha-ai-coach-history-v1";
const MAX_HISTORY_ITEMS = 60;

function readAllCoachHistory(): CoachHistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CoachHistoryEntry =>
        Boolean(item && typeof item === "object" && typeof item.id === "string" && typeof item.targetLine === "string"),
    );
  } catch {
    return [];
  }
}

export function readCoachHistory(lang = "en"): CoachHistoryEntry[] {
  return readAllCoachHistory().filter((item) => (item.lang ?? "en") === lang);
}

function writeCoachHistory(items: CoachHistoryEntry[]): CoachHistoryEntry[] {
  const trimmed = items.slice(0, MAX_HISTORY_ITEMS);
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // ignore storage quota errors
  }
  return trimmed;
}

export function appendCoachHistory(
  entry: Omit<CoachHistoryEntry, "id" | "createdAt">,
): CoachHistoryEntry[] {
  const lang = entry.lang ?? "en";
  const all = readAllCoachHistory();
  const newEntry: CoachHistoryEntry = {
    ...entry,
    lang,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: Date.now(),
  };
  const nextAll = writeCoachHistory([newEntry, ...all]);
  return nextAll.filter((item) => (item.lang ?? "en") === lang);
}

export function removeCoachHistoryItem(id: string, lang = "en"): CoachHistoryEntry[] {
  const nextAll = writeCoachHistory(readAllCoachHistory().filter((item) => item.id !== id));
  return nextAll.filter((item) => (item.lang ?? "en") === lang);
}

export function clearCoachHistory(lang = "en"): CoachHistoryEntry[] {
  const nextAll = writeCoachHistory(
    readAllCoachHistory().filter((item) => (item.lang ?? "en") !== lang),
  );
  return nextAll.filter((item) => (item.lang ?? "en") === lang);
}

export function formatRelativeArabicTime(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return "الآن";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `منذ ${diffMin} د`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `منذ ${diffHr} س`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return "أمس";
  if (diffDay < 7) return `منذ ${diffDay} أيام`;
  return new Date(ts).toLocaleDateString("ar-IQ", {
    month: "short",
    day: "numeric",
  });
}
