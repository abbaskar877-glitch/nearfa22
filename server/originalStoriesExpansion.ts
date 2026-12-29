import path from "node:path";
import { fileURLToPath } from "node:url";
import { readJsonCompressed } from "./compressedFs.ts";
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

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ADVANCED_STORIES_PATH = path.join(
  __dirname,
  "..",
  "curriculum-data",
  "advanced-stories-l4-l5.json",
);

interface AdvancedLongStoryRecord {
  id: string;
  level: 4 | 5;
  title: string;
  arabicTitle: string;
  author: string;
  synopsisArabic?: string;
  lines: string[];
  arabicLines: string[];
  wordCount: number;
}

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

  // Load permanent full-length C1/C2 literary narratives (>= 1,500 difficult words each)
  const advancedMap = readJsonCompressed<Record<string, AdvancedLongStoryRecord>>(ADVANCED_STORIES_PATH);
  const hasAdvancedPack = Boolean(advancedMap && Object.keys(advancedMap).length > 0);

  if (hasAdvancedPack && advancedMap) {
    const advItems = Object.values(advancedMap)
      .filter((s) => s && Array.isArray(s.lines) && s.lines.length >= 4 && s.wordCount >= 1500)
      .sort((a, b) => a.level - b.level || a.id.localeCompare(b.id));

    for (const adv of advItems) {
      if (seen.has(adv.id)) continue;
      seen.add(adv.id);
      const enLines = adv.lines.map((l) => l.trim()).filter(Boolean);
      const arLines = adv.arabicLines.map((l) => l.trim()).filter(Boolean);
      const wordCount = countWords(enLines);

      list.push({
        id: adv.id,
        level: adv.level,
        title: adv.title,
        arabicTitle: adv.arabicTitle,
        wordCount,
        parts: enLines.length,
      });

      stories.push({
        id: adv.id,
        level: adv.level,
        version: {
          title: adv.title,
          lines: enLines,
          pron: [],
          wordCount,
          author: adv.author || "Nearfa Originals",
          source: "nearfa-advanced-literary-v3",
        },
        arabic: {
          title: adv.arabicTitle,
          lines: arLines,
          source: "nearfa-advanced-literary-v3",
        },
      });
    }
  }

  for (const def of ALL_ORIGINAL_DEFS) {
    if (seen.has(def.id)) continue;
    // When full-length C1/C2 pack is present, exclude short (< 1,500w) stubs from L4 & L5
    // so every single advanced story is genuinely challenging and >= 1,500 words.
    if (hasAdvancedPack && (def.level === 4 || def.level === 5)) continue;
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
