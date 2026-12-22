import {
  Bath,
  Briefcase,
  Building2,
  Car,
  Coffee,
  Dumbbell,
  Film,
  GraduationCap,
  Home,
  Landmark,
  Laptop,
  MapPin,
  Plane,
  Shirt,
  ShoppingCart,
  Sprout,
  Stethoscope,
  Trees,
  UtensilsCrossed,
  Wrench,
  type LucideIcon,
} from "lucide-react";

export interface PlaceZoneMeta {
  id: string;
  labelAr: string;
  wordCount: number;
  sentenceCount: number;
}

export interface PlaceSummary {
  id: string;
  nameAr: string;
  shortAr: string;
  icon: string;
  wordCount: number;
  sentenceCount: number;
  zones: PlaceZoneMeta[];
}

export interface PlacesIndexPayload {
  totalWords: number;
  totalSentences: number;
  places: PlaceSummary[];
}

export interface PlaceWordItem {
  id: string;
  word: string;
  pron: string;
  meaningAr: string;
  zone: string;
  zoneLabelAr: string;
}

export interface PlaceSentenceItem {
  id: string;
  text: string;
  ar: string;
  pron: string;
  zone: string;
  zoneLabelAr: string;
}

export interface PlaceDetailPayload<T> {
  lang: string;
  tab: "words" | "sentences";
  zone: string;
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  place: PlaceSummary;
  items: T[];
}

export interface PlaceQuizQuestion {
  id: string;
  word: string;
  pron: string;
  correct: string;
  options: string[];
  zone: string;
}

export interface PlaceQuizPayload {
  placeId: string;
  lang: string;
  zone: string;
  questions: PlaceQuizQuestion[];
}

export const PLACE_ICONS: Record<string, LucideIcon> = {
  Home,
  UtensilsCrossed,
  Bath,
  ShoppingCart,
  Coffee,
  Stethoscope,
  GraduationCap,
  Briefcase,
  Plane,
  Building2,
  Car,
  Shirt,
  Dumbbell,
  Trees,
  Landmark,
  Laptop,
  Wrench,
  MapPin,
  Film,
  Sprout,
};

export function getPlaceIcon(iconName: string): LucideIcon {
  return PLACE_ICONS[iconName] || MapPin;
}

const PROGRESS_KEY = "nearfa-places-progress-v1";

export interface PlaceProgressEntry {
  masteredWords: string[];
  masteredSentences: string[];
  savedIds: string[];
  lastTab?: "words" | "sentences";
  lastZone?: string;
  lastPage?: number;
}

type ProgressMap = Record<string, PlaceProgressEntry>;

function readProgressMap(): ProgressMap {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as ProgressMap;
  } catch {
    return {};
  }
}

function writeProgressMap(map: ProgressMap): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(map));
    window.dispatchEvent(new Event("lugha-sync"));
  } catch {
    // ignore storage errors
  }
}

export function getPlaceProgressKey(lang: string, placeId: string): string {
  return `${lang}:${placeId}`;
}

export function loadPlaceProgress(lang: string, placeId: string): PlaceProgressEntry {
  const map = readProgressMap();
  const hit = map[getPlaceProgressKey(lang, placeId)];
  return {
    masteredWords: Array.isArray(hit?.masteredWords) ? hit.masteredWords : [],
    masteredSentences: Array.isArray(hit?.masteredSentences) ? hit.masteredSentences : [],
    savedIds: Array.isArray(hit?.savedIds) ? hit.savedIds : [],
    lastTab: hit?.lastTab,
    lastZone: hit?.lastZone,
    lastPage: typeof hit?.lastPage === "number" ? hit.lastPage : 0,
  };
}

export function savePlaceProgress(
  lang: string,
  placeId: string,
  entry: PlaceProgressEntry,
): void {
  const map = readProgressMap();
  map[getPlaceProgressKey(lang, placeId)] = entry;
  writeProgressMap(map);
}

export function loadAllPlaceProgressForLang(
  lang: string,
): Record<string, { words: number; sentences: number }> {
  const map = readProgressMap();
  const prefix = `${lang}:`;
  const out: Record<string, { words: number; sentences: number }> = {};
  for (const [k, v] of Object.entries(map)) {
    if (!k.startsWith(prefix)) continue;
    const pid = k.slice(prefix.length);
    out[pid] = {
      words: Array.isArray(v?.masteredWords) ? v.masteredWords.length : 0,
      sentences: Array.isArray(v?.masteredSentences) ? v.masteredSentences.length : 0,
    };
  }
  return out;
}
