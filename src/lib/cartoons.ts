import { scopedStorageKey } from "./prefs";

export type CartoonSceneId =
  | "kitchen-chase"
  | "underwater-pineapple"
  | "savannah-rock"
  | "ice-palace"
  | "toy-room"
  | "coral-reef"
  | "bamboo-dojo"
  | "magic-bazaar"
  | "swamp-castle"
  | "enchanted-library"
  | "clubhouse"
  | "royal-clock"
  | "woodshop"
  | "honey-woods"
  | "desert-canyon"
  | "mystery-mansion"
  | "mushroom-village"
  | "racetrack"
  | "balloon-sky"
  | "paris-bistro"
  | "lantern-plaza"
  | "island-boat"
  | "mind-hq"
  | "minion-lab"
  | "candy-kingdom"
  | "pine-shack"
  | "elmore-school"
  | "desert-highway"
  | "pokemon-arena"
  | "muddy-hill"
  | "dragon-cliffs"
  | "hero-rooftop"
  | "scare-floor"
  | "starship"
  | "lantern-tower"
  | "olympus"
  | "blossom-camp"
  | "jungle-falls"
  | "map-trail"
  | "detective-express";

export type CartoonCharacterKind =
  | "cat"
  | "mouse"
  | "sponge"
  | "star"
  | "lion"
  | "cub"
  | "princess"
  | "snowman"
  | "cowboy"
  | "astronaut"
  | "fish"
  | "panda"
  | "ogre"
  | "donkey"
  | "rabbit"
  | "duck"
  | "dog"
  | "smurf"
  | "car"
  | "chef"
  | "minion"
  | "robot"
  | "dragon"
  | "detective"
  | "bear"
  | "pig"
  | "hero"
  | "human";

export type CartoonAccessory =
  | "crown"
  | "hat"
  | "tie"
  | "visor"
  | "glasses"
  | "cape"
  | "bandana"
  | "chefhat"
  | "goggles"
  | "bow"
  | "none";

export type CartoonAction =
  | "wave"
  | "talk"
  | "point"
  | "drink"
  | "type"
  | "examine"
  | "happy"
  | "think";

export interface CartoonCharacter {
  nameEn: string;
  nameAr: string;
  shirt: string;
  hair: string;
  skin: string;
  pitch: number;
  kind?: CartoonCharacterKind;
  accessory?: CartoonAccessory;
}

export interface CartoonLine {
  startSec: number;
  endSec: number;
  speaker: "a" | "b";
  action: CartoonAction;
  en: string;
  pron: string;
  ar: string;
}

export interface CartoonFranchiseMeta {
  id: string;
  nameAr: string;
  nameEn: string;
  taglineAr: string;
  scene: CartoonSceneId;
  palette: [string, string, string];
  characters: {
    a: CartoonCharacter;
    b: CartoonCharacter;
  };
}

export interface CartoonVideoPart {
  partNumber: number;
  partTitleAr: string;
  partTitleEn: string;
  durationSec: number;
  lines: CartoonLine[];
}

export interface CartoonEpisodeSummary {
  id: string;
  index: number;
  franchiseId: string;
  franchiseAr: string;
  franchiseEn: string;
  level: 0 | 1 | 2 | 3;
  title: string;
  arabicTitle: string;
  descriptionAr: string;
  scene: CartoonSceneId;
  palette: [string, string, string];
  characters: {
    a: CartoonCharacter;
    b: CartoonCharacter;
  };
  partCount: number;
  totalDurationSec: number;
}

export interface CartoonEpisodeFull extends CartoonEpisodeSummary {
  parts: CartoonVideoPart[];
}

export interface CartoonsListResponse {
  items: CartoonEpisodeSummary[];
  total: number;
  totalEpisodes: number;
  totalVideos: number;
  page: number;
  pageSize: number;
  franchises: CartoonFranchiseMeta[];
  levelCounts?: [number, number, number, number];
}

export const CARTOON_LEVEL_CODES = ["A1", "A2", "B1", "B2"] as const;

export function formatDurationClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export interface CartoonWordToken {
  text: string;
  clean?: string;
  gloss: string;
  pron?: string;
  wordOrder: number | null;
  isPhrase?: boolean;
}

export interface RealCartoonCue {
  startSec: number;
  endSec: number;
  en: string;
  pron: string;
  ar: string;
  speaker?: "a" | "b";
  action?: CartoonAction;
  tokens?: CartoonWordToken[];
}

export interface RealCartoonClipPart {
  partNumber: number;
  partTitleAr: string;
  partTitleEn: string;
  startSec: number;
  endSec: number;
  durationSec: number;
  hasSynthesizedLines?: boolean;
  lines: RealCartoonCue[];
}

export interface RealCartoonSeriesMeta {
  id: string;
  nameAr: string;
  nameEn: string;
  taglineAr: string;
  episodeCount: number;
  scene?: CartoonSceneId;
  palette?: [string, string, string];
}

export interface RealCartoonEpisodeSummary {
  id: string;
  index: number;
  seriesId: string;
  seriesAr: string;
  seriesEn: string;
  level: 0 | 1 | 2 | 3;
  title: string;
  arabicTitle: string;
  descriptionAr: string;
  videoUrl: string;
  posterUrl: string;
  totalClipDurationSec: number;
  fullEpisodeDurationSec: number;
  partCount: number;
  mode?: "video" | "animated";
  scene?: CartoonSceneId;
  palette?: [string, string, string];
  characters?: {
    a: CartoonCharacter;
    b: CartoonCharacter;
  };
}

export interface RealCartoonEpisodeFull extends RealCartoonEpisodeSummary {
  prevId?: string | null;
  nextId?: string | null;
  nativeAudioMatchesLang?: boolean;
  parts: RealCartoonClipPart[];
}

export interface RealCartoonsListResponse {
  items: RealCartoonEpisodeSummary[];
  total: number;
  totalEpisodes: number;
  totalClips: number;
  page: number;
  pageSize: number;
  series: RealCartoonSeriesMeta[];
  levelCounts?: [number, number, number, number];
}

export interface RealCartoonLanguageStat {
  lang: string;
  videos: number;
  scenes: number;
  seriesCount: number;
}

export interface CartoonSeekRequest {
  timeSec: number;
  autoPlay: boolean;
  nonce: number;
}

export interface CartoonVideoPlayerState {
  activeLineIndex: number;
  activeWordIndex: number;
  isPlaying: boolean;
  currentTimeSec?: number;
}

export interface CartoonVideoSegment {
  segIdx: number;
  origStartSec: number;
  origEndSec: number;
  virtualStart: number;
  virtualEnd: number;
  duration: number;
}

export interface UnifiedCartoonCue extends RealCartoonCue {
  rawStartSec: number;
  rawEndSec: number;
  virtualStartSec: number;
  virtualEndSec: number;
  segIdx: number;
}

export interface UnifiedEpisodeTimeline {
  segments: CartoonVideoSegment[];
  lines: UnifiedCartoonCue[];
  totalDurationSec: number;
  allSynthesized: boolean;
}

export function buildUnifiedEpisodeTimeline(
  episode: RealCartoonEpisodeFull,
): UnifiedEpisodeTimeline {
  const parts = Array.isArray(episode.parts) ? episode.parts : [];
  if (parts.length === 0) {
    return {
      segments: [{ segIdx: 0, origStartSec: 0, origEndSec: 30, virtualStart: 0, virtualEnd: 30, duration: 30 }],
      lines: [],
      totalDurationSec: Math.max(1, episode.totalClipDurationSec || 30),
      allSynthesized: episode.nativeAudioMatchesLang === false,
    };
  }

  // Group consecutive parts with gaps <= 12s into continuous physical video segments
  interface RawGroup {
    origStart: number;
    origEnd: number;
    rawLines: RealCartoonCue[];
  }
  const groups: RawGroup[] = [];

  for (const part of parts) {
    const pStart = Math.max(0, Number(part.startSec) || 0);
    const pEnd = Math.max(pStart + 0.5, Number(part.endSec) || pStart + Math.max(1, part.durationSec || 5));
    const last = groups[groups.length - 1];
    if (last && pStart - last.origEnd <= 12 && pStart >= last.origStart) {
      last.origEnd = Math.max(last.origEnd, pEnd);
      if (Array.isArray(part.lines)) {
        last.rawLines.push(...part.lines);
      }
    } else {
      groups.push({
        origStart: pStart,
        origEnd: pEnd,
        rawLines: Array.isArray(part.lines) ? [...part.lines] : [],
      });
    }
  }

  const segments: CartoonVideoSegment[] = [];
  const unifiedLines: UnifiedCartoonCue[] = [];
  let vCursor = 0;

  groups.forEach((g, segIdx) => {
    const dur = Math.max(0.5, g.origEnd - g.origStart);
    const seg: CartoonVideoSegment = {
      segIdx,
      origStartSec: g.origStart,
      origEndSec: g.origEnd,
      virtualStart: vCursor,
      virtualEnd: vCursor + dur,
      duration: dur,
    };
    segments.push(seg);

    const sortedRaw = [...g.rawLines].sort((a, b) => a.startSec - b.startSec);
    for (let i = 0; i < sortedRaw.length; i++) {
      const cue = sortedRaw[i];
      const rawStart = Math.max(g.origStart, Math.min(g.origEnd - 0.15, Number(cue.startSec) || g.origStart));
      const rawEnd = Math.max(
        rawStart + 0.25,
        Math.min(g.origEnd, Number(cue.endSec) || rawStart + 2),
      );
      const vStart = seg.virtualStart + (rawStart - g.origStart);
      const vEnd = seg.virtualStart + (rawEnd - g.origStart);
      unifiedLines.push({
        ...cue,
        startSec: vStart,
        endSec: vEnd,
        rawStartSec: rawStart,
        rawEndSec: rawEnd,
        virtualStartSec: vStart,
        virtualEndSec: vEnd,
        segIdx,
      });
    }

    vCursor += dur;
  });

  const allSynthesized =
    episode.nativeAudioMatchesLang === false ||
    (parts.length > 0 && parts.every((p) => Boolean(p.hasSynthesizedLines)));

  return {
    segments,
    lines: unifiedLines,
    totalDurationSec: Math.max(1, vCursor),
    allSynthesized,
  };
}

export const CARTOONS_STAGE_SIZE = 10;
const RESUME_STORAGE_KEY = "lugha-cartoons-resume-v1";
const MUSIC_ISOLATION_KEY = "lugha-cartoon-music-isolation-v2";

export interface CartoonResumeState {
  level: number;
  stageByLevel: Record<string, number>;
  lastEpisodeId?: string;
  lastEpisodeIndex?: number;
}

export function loadCartoonResume(lang = "en"): CartoonResumeState {
  try {
    const raw = localStorage.getItem(scopedStorageKey(RESUME_STORAGE_KEY, lang));
    if (!raw) return { level: -1, stageByLevel: {} };
    const parsed = JSON.parse(raw) as Partial<CartoonResumeState>;
    const level =
      typeof parsed.level === "number" && parsed.level >= -1 && parsed.level <= 3
        ? parsed.level
        : -1;
    const stageByLevel: Record<string, number> = {};
    if (parsed.stageByLevel && typeof parsed.stageByLevel === "object") {
      for (const [k, v] of Object.entries(parsed.stageByLevel)) {
        if (typeof v === "number" && Number.isFinite(v) && v >= 0) {
          stageByLevel[k] = Math.floor(v);
        }
      }
    }
    return {
      level,
      stageByLevel,
      lastEpisodeId: typeof parsed.lastEpisodeId === "string" ? parsed.lastEpisodeId : undefined,
      lastEpisodeIndex:
        typeof parsed.lastEpisodeIndex === "number" ? parsed.lastEpisodeIndex : undefined,
    };
  } catch {
    return { level: -1, stageByLevel: {} };
  }
}

export function saveCartoonResume(
  patch: {
    level?: number;
    stageIdx?: number;
    stageLevelKey?: string;
    lastEpisodeId?: string;
    lastEpisodeIndex?: number;
  },
  lang = "en",
): void {
  try {
    const cur = loadCartoonResume(lang);
    const nextLevel = patch.level !== undefined ? patch.level : cur.level;
    const nextStageByLevel = { ...cur.stageByLevel };
    if (typeof patch.stageIdx === "number" && Number.isFinite(patch.stageIdx)) {
      const key = patch.stageLevelKey ?? String(nextLevel);
      nextStageByLevel[key] = Math.max(0, Math.floor(patch.stageIdx));
    }
    localStorage.setItem(
      scopedStorageKey(RESUME_STORAGE_KEY, lang),
      JSON.stringify({
        level: nextLevel,
        stageByLevel: nextStageByLevel,
        lastEpisodeId: patch.lastEpisodeId ?? cur.lastEpisodeId,
        lastEpisodeIndex: patch.lastEpisodeIndex ?? cur.lastEpisodeIndex,
      }),
    );
  } catch {
    // ignore storage errors
  }
}

export function loadMusicIsolationPref(): boolean {
  try {
    return localStorage.getItem(MUSIC_ISOLATION_KEY) === "1";
  } catch {
    return false;
  }
}

export function saveMusicIsolationPref(enabled: boolean): void {
  try {
    localStorage.setItem(MUSIC_ISOLATION_KEY, enabled ? "1" : "0");
  } catch {
    // ignore
  }
}



