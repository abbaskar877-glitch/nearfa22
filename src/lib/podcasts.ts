export type PodcastCefrCode = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
export type PodcastHostId = "a" | "b";
export type PodcastVoicePresetId = "pair1" | "pair2";

export interface PodcastVocabHighlight {
  term: string;
  pron: string;
  translation: string;
}

export interface PodcastChapter {
  index: number;
  titleEn: string;
  titleAr: string;
  startSec: number;
  endSec: number;
}

export interface PodcastLine {
  id: string;
  index: number;
  chapterIdx: number;
  speaker: PodcastHostId;
  speakerName: string;
  voiceSlot: "m1" | "m2" | "f1" | "f2";
  startSec: number;
  endSec: number;
  text: string;
  pron: string;
  translation: string;
}

export interface PodcastEpisodeSummary {
  id: string;
  episodeNumber: number;
  globalIndex: number;
  level: 0 | 1 | 2 | 3 | 4 | 5;
  cefrCode: PodcastCefrCode;
  title: string;
  arabicTitle: string;
  descriptionAr: string;
  topicTagAr: string;
  coverImage: string;
  durationSec: number;
  wordCount: number;
  lineCount: number;
  hosts: {
    a: { name: string; roleAr: string; voiceSlot: "m1" | "m2" };
    b: { name: string; roleAr: string; voiceSlot: "f1" | "f2" };
  };
}

export interface PodcastEpisodeFull extends PodcastEpisodeSummary {
  chapters: PodcastChapter[];
  lines: PodcastLine[];
  vocabHighlights: PodcastVocabHighlight[];
  prevId: string | null;
  nextId: string | null;
}

export interface PodcastsListResponse {
  items: PodcastEpisodeSummary[];
  total: number;
  totalEpisodes: number;
  levelCounts: Record<number, number>;
  page: number;
  pageSize: number;
}

export const PODCAST_PAGE_SIZE = 15;

export const PODCAST_LEVEL_META: Array<{
  level: 0 | 1 | 2 | 3 | 4 | 5;
  code: PodcastCefrCode;
  nameAr: string;
  toneAr: string;
}> = [
  { level: 0, code: "A1", nameAr: "مبتدئ", toneAr: "بسيط وواضح" },
  { level: 1, code: "A2", nameAr: "أساسي", toneAr: "حوارات يومية" },
  { level: 2, code: "B1", nameAr: "متوسط", toneAr: "مواقف وقصص" },
  { level: 3, code: "B2", nameAr: "فوق المتوسط", toneAr: "نقاشات معمّقة" },
  { level: 4, code: "C1", nameAr: "متقدم", toneAr: "تحليل وأفكار" },
  { level: 5, code: "C2", nameAr: "إتقان", toneAr: "طلاقة احترافية" },
];

export function formatPodcastTime(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
