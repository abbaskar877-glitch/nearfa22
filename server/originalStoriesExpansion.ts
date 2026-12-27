import type {
  ExpandedStoryFull,
  ExpandedStorySummary,
  OriginalStoryDef,
} from "./originalStoriesTypes.ts";
import { ORIGINAL_STORIES_L0 } from "./originalStoriesL0.ts";
import { ORIGINAL_STORIES_L1 } from "./originalStoriesL1.ts";
import { ORIGINAL_STORIES_L2 } from "./originalStoriesL2.ts";
import { ORIGINAL_STORIES_L3 } from "./originalStoriesL3.ts";
import { ORIGINAL_STORIES_L4 } from "./originalStoriesL4.ts";
import { ORIGINAL_STORIES_L5 } from "./originalStoriesL5.ts";
import { ORIGINAL_STORIES_L0B } from "./originalStoriesL0b.ts";
import { ORIGINAL_STORIES_L1B } from "./originalStoriesL1b.ts";
import { ORIGINAL_STORIES_L2B } from "./originalStoriesL2b.ts";
import { ORIGINAL_STORIES_L3B } from "./originalStoriesL3b.ts";
import { ORIGINAL_STORIES_L4B } from "./originalStoriesL4b.ts";
import { ORIGINAL_STORIES_L5B } from "./originalStoriesL5b.ts";
import { ORIGINAL_STORIES_WAVE3A } from "./originalStoriesWave3a.ts";
import { ORIGINAL_STORIES_WAVE3B } from "./originalStoriesWave3b.ts";
import { LONG_STORIES_L0 } from "./longStoriesL0.ts";
import { LONG_STORIES_L1 } from "./longStoriesL1.ts";
import { LONG_STORIES_L2 } from "./longStoriesL2.ts";
import { LONG_STORIES_L3 } from "./longStoriesL3.ts";
import { LONG_STORIES_L4 } from "./longStoriesL4.ts";
import { LONG_STORIES_L5 } from "./longStoriesL5.ts";
import { LONG_STORIES_WAVE2A } from "./longStoriesWave2A.ts";
import { LONG_STORIES_WAVE2B } from "./longStoriesWave2B.ts";
import { LONG_STORIES_W3_L0 } from "./longStoriesW3L0.ts";
import { LONG_STORIES_W3_L1 } from "./longStoriesW3L1.ts";
import { LONG_STORIES_W3_L2 } from "./longStoriesW3L2.ts";
import { LONG_STORIES_W3_L3 } from "./longStoriesW3L3.ts";
import { LONG_STORIES_W3_L4 } from "./longStoriesW3L4.ts";
import { LONG_STORIES_W3_L5 } from "./longStoriesW3L5.ts";

const ALL_ORIGINAL_DEFS: OriginalStoryDef[] = [
  ...LONG_STORIES_L0,
  ...LONG_STORIES_L1,
  ...LONG_STORIES_L2,
  ...LONG_STORIES_L3,
  ...LONG_STORIES_L4,
  ...LONG_STORIES_L5,
  ...LONG_STORIES_WAVE2A,
  ...LONG_STORIES_WAVE2B,
  ...LONG_STORIES_W3_L0,
  ...LONG_STORIES_W3_L1,
  ...LONG_STORIES_W3_L2,
  ...LONG_STORIES_W3_L3,
  ...LONG_STORIES_W3_L4,
  ...LONG_STORIES_W3_L5,
  ...ORIGINAL_STORIES_L0,
  ...ORIGINAL_STORIES_L1,
  ...ORIGINAL_STORIES_L2,
  ...ORIGINAL_STORIES_L3,
  ...ORIGINAL_STORIES_L4,
  ...ORIGINAL_STORIES_L5,
  ...ORIGINAL_STORIES_L0B,
  ...ORIGINAL_STORIES_L1B,
  ...ORIGINAL_STORIES_L2B,
  ...ORIGINAL_STORIES_L3B,
  ...ORIGINAL_STORIES_L4B,
  ...ORIGINAL_STORIES_L5B,
  ...ORIGINAL_STORIES_WAVE3A,
  ...ORIGINAL_STORIES_WAVE3B,
];

function countWords(lines: string[]): number {
  let total = 0;
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    total += trimmed.split(/\s+/).length;
  }
  return total;
}

export function buildOriginalStoriesExpansion(): {
  list: ExpandedStorySummary[];
  stories: ExpandedStoryFull[];
} {
  const list: ExpandedStorySummary[] = [];
  const stories: ExpandedStoryFull[] = [];
  const seen = new Set<string>();

  for (const def of ALL_ORIGINAL_DEFS) {
    if (seen.has(def.id)) continue;
    seen.add(def.id);

    const enLines = def.beats.map(([en]) => en.trim()).filter(Boolean);
    const arLines = def.beats.map(([, ar]) => ar.trim()).filter(Boolean);
    const wordCount = countWords(enLines);

    list.push({
      id: def.id,
      level: def.level,
      title: def.titleEn,
      arabicTitle: def.titleAr,
      wordCount,
      parts: enLines.length,
    });

    stories.push({
      id: def.id,
      level: def.level,
      version: {
        title: def.titleEn,
        lines: enLines,
        pron: [],
        wordCount,
        author: def.author,
        source: "nearfa-original-library-v2",
      },
      arabic: {
        title: def.titleAr,
        lines: arLines,
        source: "nearfa-original-library-v2",
      },
    });
  }

  return { list, stories };
}

export const ORIGINAL_STORIES_EXPANSION = buildOriginalStoriesExpansion();
