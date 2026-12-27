export type OriginalStoryBeat = readonly [en: string, ar: string];

export interface OriginalStoryDef {
  id: string;
  level: number;
  titleEn: string;
  titleAr: string;
  author: string;
  beats: readonly OriginalStoryBeat[];
}

export interface ExpandedStorySummary {
  id: string;
  level: number;
  title: string;
  arabicTitle: string;
  wordCount: number;
  parts: number;
}

export interface ExpandedStoryFull {
  id: string;
  level: number;
  version: {
    title: string;
    lines: string[];
    pron: string[];
    wordCount: number;
    author?: string;
    illustrator?: string;
    translator?: string;
    source?: string;
  };
  arabic: {
    title: string;
    lines: string[];
    translator?: string;
    source?: string;
  };
}
