export type KidsWorldId =
  | "animals"
  | "food"
  | "family"
  | "nature"
  | "vehicles"
  | "colors";

export type KidsQuestionKind =
  | "learn_card"
  | "listen_pick_pic"
  | "pic_pick_word"
  | "count_pics"
  | "match_pair"
  | "shadow_match"
  | "odd_one_out"
  | "big_small"
  | "pattern_next"
  | "missing_letter"
  | "memory_flash";

export type KidsThemeMotif =
  | "dots"
  | "waves"
  | "confetti"
  | "clouds"
  | "stars"
  | "hearts"
  | "grid"
  | "arcs"
  | "bubbles"
  | "stripes"
  | "diamonds"
  | "leaves";

export interface KidsStageTheme {
  id: string;
  nameAr: string;
  bgGradient: string;
  surfaceBg: string;
  borderHex: string;
  accentHex: string;
  accentSoftHex: string;
  buttonGradient: string;
  buttonBorderHex: string;
  buttonTextHex: string;
  badgeBgHex: string;
  badgeTextHex: string;
  tileBgHex: string;
  motif: KidsThemeMotif;
  motifColor: string;
}

export interface KidsWorldSpec {
  id: KidsWorldId;
  index: number; // 0..5
  titleAr: string;
  subtitleAr: string;
  imageSrc: string;
  startStage: number;
  endStage: number;
  bgTint: string;
  accentHex: string;
}

export interface KidsItemCard {
  artId: string;
  world: KidsWorldId;
  labelAr: string;
  word: string; // Target language word
  accentHex: string;
}

export interface KidsOption {
  id: string;
  artId: string;
  word: string;
  labelAr: string;
  accentHex: string;
  scale?: number; // for big_small comparisons
}

export interface KidsQuestion {
  id: string;
  number: number; // 1..25
  kind: KidsQuestionKind;
  promptAr: string;
  target: KidsItemCard;
  options: KidsOption[];
  countTarget?: number; // 1..8 for count_pics
  patternItems?: KidsItemCard[]; // sequence for pattern_next
  maskedWord?: string; // for missing_letter
  missingIndex?: number; // for missing_letter
  comparisonMode?: "bigger" | "smaller"; // for big_small
  oddCategoryLabelAr?: string; // for odd_one_out hint
  correctId: string;
}

export interface KidsStageSummary {
  stageNumber: number; // 1..300
  worldId: KidsWorldId;
  worldIndex: number;
  titleAr: string;
  missionLabelAr: string;
  heroArtId: string;
  heroWordAr: string;
  secondaryArtId: string;
  themeId: string;
}

export interface KidsStageBundle extends KidsStageSummary {
  lang: string;
  ttsLang: string;
  world: KidsWorldSpec;
  theme: KidsStageTheme;
  questions: KidsQuestion[];
}

export interface KidsPathProgressState {
  completedStages: number[];
  stars: Record<number, number>;
  totalStars: number;
  lastStage: number;
  soundMuted: boolean;
}
