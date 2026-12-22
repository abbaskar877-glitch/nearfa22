export type IllustratedLevelCode = "0" | "A1" | "A2";

export type IllustratedMood =
  | "morning"
  | "meadow"
  | "sunset"
  | "rain"
  | "night"
  | "cozy"
  | "sea"
  | "autumn";

export type IllustratedSubject =
  | "cat"
  | "rabbit"
  | "bird"
  | "dog"
  | "fox"
  | "fish"
  | "cup"
  | "bread"
  | "apple"
  | "cake"
  | "flower"
  | "tree"
  | "sun"
  | "moon"
  | "rain"
  | "umbrella"
  | "house"
  | "window"
  | "book"
  | "bicycle"
  | "train"
  | "boat"
  | "bus"
  | "lantern"
  | "bench"
  | "bag"
  | "clock"
  | "music"
  | "letter"
  | "star"
  | "pot"
  | "shoe";

export type AiIllustrationId =
  | "zero_morning_cat"
  | "zero_garden_rabbit"
  | "a1_bakery_bicycle"
  | "a1_rainy_umbrella"
  | "a2_seaside_train"
  | "a2_lantern_fox"
  | "cozy_tea_book"
  | "calm_sailboat_sea"
  | "park_bench_bird"
  | "warm_kitchen_bread"
  | "autumn_apple_basket"
  | "night_moon_window"
  | "sunny_dog_meadow"
  | "yellow_bus_road"
  | "calm_fish_pond"
  | "birthday_cake_table"
  | "blooming_flower_pot"
  | "quiet_music_piano"
  | "handwritten_letter_desk"
  | "morning_sun_cottage"
  | "hallway_bag_shoes"
  | "starry_lantern_street"
  | "sunny_green_tree"
  | "soft_rain_puddle"
  | "open_book_window"
  | "evening_sunset_hill";

export interface IllustratedSceneRaw {
  en: string;
  ar: string;
  mood: IllustratedMood;
  subject: IllustratedSubject;
  accent?: IllustratedSubject;
  aiArtId?: AiIllustrationId;
}

export interface IllustratedVocabItem {
  word: string;
  ar: string;
  pron?: string;
}

export interface IllustratedStoryRaw {
  id: string;
  number: number;
  level: IllustratedLevelCode;
  titleEn: string;
  titleAr: string;
  themeAr: string;
  coverMood: IllustratedMood;
  coverSubject: IllustratedSubject;
  aiArtId?: AiIllustrationId;
  vocab: IllustratedVocabItem[];
  scenes: IllustratedSceneRaw[];
}

export interface IllustratedStorySummary {
  id: string;
  number: number;
  level: IllustratedLevelCode;
  title: string;
  arabicTitle: string;
  themeAr: string;
  wordCount: number;
  scenesCount: number;
  coverMood: IllustratedMood;
  coverSubject: IllustratedSubject;
  aiArtId: AiIllustrationId;
}

export interface IllustratedSceneDetail {
  index: number;
  text: string;
  arabic: string;
  pron: string;
  mood: IllustratedMood;
  subject: IllustratedSubject;
  accent?: IllustratedSubject;
  aiArtId: AiIllustrationId;
}

export interface IllustratedStoryFull {
  id: string;
  number: number;
  level: IllustratedLevelCode;
  title: string;
  arabicTitle: string;
  themeAr: string;
  wordCount: number;
  coverMood: IllustratedMood;
  coverSubject: IllustratedSubject;
  aiArtId: AiIllustrationId;
  vocab: IllustratedVocabItem[];
  scenes: IllustratedSceneDetail[];
}
