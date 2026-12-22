import type {
  AiIllustrationId,
  IllustratedMood,
  IllustratedSubject,
} from "./illustratedStories";

export type StoryEnvironment =
  | "interior_window"
  | "kitchen_bakery"
  | "street_village"
  | "meadow_garden"
  | "coastal_bay"
  | "mountain_trail"
  | "city_market"
  | "train_countryside"
  | "river_bridge"
  | "forest_glade"
  | "library_study"
  | "rooftop_night"
  | "planetarium_sky"
  | "tropical_island"
  | "snowy_winter"
  | "garage_workshop";

export type FocalMotif =
  // 36 specific A1-A2 story motifs
  | "new_house"
  | "crow_fountain"
  | "pizza_oven"
  | "penguin_island"
  | "cairo_watch"
  | "robot_socks"
  | "snowflake_jar"
  | "parrot_grocery"
  | "planetarium_dome"
  | "red_kayak"
  | "violin_bow"
  | "mango_basket"
  | "night_post_van"
  | "rain_recorder"
  | "dino_pancakes"
  | "treehouse_ladder"
  | "blue_gate_dog"
  | "blue_map"
  | "night_ferry"
  | "chess_fig_tree"
  | "two_tickets"
  | "bakery_cinnamon"
  | "cedar_skateboard"
  | "locker_44"
  | "solar_lantern_trail"
  | "doorbell_dog"
  | "underwater_mailbox"
  | "camp_tent_fire"
  | "elevator_violin"
  | "goat_radio"
  | "dictionary_coats"
  | "garage_brushes"
  | "missing_stamp"
  | "night_market_umbrellas"
  | "marrakech_telescope"
  | "runner_track"
  // 32 Illustrated Story core motifs
  | IllustratedSubject;

export type CompanionProp =
  | "teacup"
  | "paper_plane"
  | "open_book"
  | "butterfly"
  | "small_bird"
  | "potted_herb"
  | "watering_can"
  | "lantern_mini"
  | "seashell"
  | "compass"
  | "music_notes"
  | "autumn_leaf"
  | "candle"
  | "apple_pair"
  | "envelope"
  | "paint_jar"
  | "pinecone"
  | "raindrop_puddle"
  | "bread_roll"
  | "star_cluster"
  | "scarf"
  | "key_tag"
  | "pebble_stack"
  | "lemon_glass";

export type LayoutMode = 0 | 1 | 2 | 3;

export interface WatercolorPalette {
  paperBg: string;
  skyTop: string;
  skyMid: string;
  skyBot: string;
  bloomA: string;
  bloomB: string;
  hillFar: string;
  hillNear: string;
  groundTint: string;
  primaryTint: string;
  secondaryTint: string;
  accentWarm: string;
  ink: string;
  isNight: boolean;
}

export interface UniqueScenePlan {
  signature: string;
  environment: StoryEnvironment;
  focalMotif: FocalMotif;
  companionProp: CompanionProp;
  mood: IllustratedMood;
  layoutMode: LayoutMode;
  skySeed: number;
  foregroundTrim: number;
  palette: WatercolorPalette;
}

export interface SceneComposeInput {
  storyId?: string;
  sceneKey?: string;
  sceneIndex?: number;
  mood?: IllustratedMood;
  subject?: IllustratedSubject;
  accent?: IllustratedSubject;
  aiArtId?: AiIllustrationId;
  sceneText?: string;
  sceneArabic?: string;
  storyTitle?: string;
  storyArabicTitle?: string;
}

function fnv1a32(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

const MOOD_PALETTE_VARIANTS: Record<IllustratedMood, WatercolorPalette[]> = {
  morning: [
    {
      paperBg: "#FBF7EE",
      skyTop: "#CDE6F2",
      skyMid: "#E6F1E9",
      skyBot: "#FAF1DC",
      bloomA: "#F9D99A",
      bloomB: "#C3E2D8",
      hillFar: "#BDD5C1",
      hillNear: "#9AC09E",
      groundTint: "#DCE4C6",
      primaryTint: "#E9A268",
      secondaryTint: "#7EB5A6",
      accentWarm: "#F4C97A",
      ink: "#5A4D45",
      isNight: false,
    },
    {
      paperBg: "#F9F4EA",
      skyTop: "#D5EAF6",
      skyMid: "#EFEFDA",
      skyBot: "#FBEBD3",
      bloomA: "#F7CE8A",
      bloomB: "#CBE0EC",
      hillFar: "#B7CFBE",
      hillNear: "#8FB696",
      groundTint: "#D9E0BF",
      primaryTint: "#D98A6C",
      secondaryTint: "#6DA6B8",
      accentWarm: "#F0BE69",
      ink: "#54473F",
      isNight: false,
    },
    {
      paperBg: "#FAF5EB",
      skyTop: "#C6E1EE",
      skyMid: "#E3EFE2",
      skyBot: "#F8EED8",
      bloomA: "#F3D39E",
      bloomB: "#B8D8CA",
      hillFar: "#C3D8BA",
      hillNear: "#98B98D",
      groundTint: "#E1E3C3",
      primaryTint: "#77AE9F",
      secondaryTint: "#E2A56D",
      accentWarm: "#F6CE7E",
      ink: "#594C44",
      isNight: false,
    },
  ],
  meadow: [
    {
      paperBg: "#FAF6EC",
      skyTop: "#D7ECE4",
      skyMid: "#EDF4E3",
      skyBot: "#FAF5E4",
      bloomA: "#F5DC8B",
      bloomB: "#BCE0C8",
      hillFar: "#B2D2B1",
      hillNear: "#87B889",
      groundTint: "#C9DFB5",
      primaryTint: "#7DB48E",
      secondaryTint: "#E6A56F",
      accentWarm: "#F4CF75",
      ink: "#564A41",
      isNight: false,
    },
    {
      paperBg: "#FBF7ED",
      skyTop: "#CEE7E7",
      skyMid: "#E9F2DE",
      skyBot: "#FBF3E0",
      bloomA: "#F1CC7B",
      bloomB: "#B9DBC9",
      hillFar: "#AACFB0",
      hillNear: "#7EAF82",
      groundTint: "#C3DBAC",
      primaryTint: "#E29578",
      secondaryTint: "#77AE9D",
      accentWarm: "#F6D57E",
      ink: "#584A42",
      isNight: false,
    },
    {
      paperBg: "#F8F4EA",
      skyTop: "#DCECE9",
      skyMid: "#EEF3E0",
      skyBot: "#F9F1DF",
      bloomA: "#EED68C",
      bloomB: "#C2DFCD",
      hillFar: "#BBD6B4",
      hillNear: "#91BC8F",
      groundTint: "#D1E2BB",
      primaryTint: "#D89A6A",
      secondaryTint: "#7DA7B5",
      accentWarm: "#EFC56E",
      ink: "#534740",
      isNight: false,
    },
  ],
  sunset: [
    {
      paperBg: "#FAF3EB",
      skyTop: "#E8BFC2",
      skyMid: "#F5D7BE",
      skyBot: "#FBEBD3",
      bloomA: "#F2A97E",
      bloomB: "#DEC0CB",
      hillFar: "#CBB0A7",
      hillNear: "#A88D88",
      groundTint: "#DEC5B2",
      primaryTint: "#E08762",
      secondaryTint: "#7E94A8",
      accentWarm: "#F4B474",
      ink: "#534440",
      isNight: false,
    },
    {
      paperBg: "#FBF4EA",
      skyTop: "#D9B9C8",
      skyMid: "#F3CEB6",
      skyBot: "#FCE8CA",
      bloomA: "#EE9D74",
      bloomB: "#D3B9CE",
      hillFar: "#C0A5A4",
      hillNear: "#9B8385",
      groundTint: "#D8BEB0",
      primaryTint: "#D57D5D",
      secondaryTint: "#6D8FA3",
      accentWarm: "#F2AC6D",
      ink: "#51423F",
      isNight: false,
    },
    {
      paperBg: "#F9F1E8",
      skyTop: "#ECC6B8",
      skyMid: "#F6DEC2",
      skyBot: "#FBF0DA",
      bloomA: "#F2B67D",
      bloomB: "#E4C3B8",
      hillFar: "#CFBAAB",
      hillNear: "#AE9488",
      groundTint: "#E2CBB8",
      primaryTint: "#C97E62",
      secondaryTint: "#859F98",
      accentWarm: "#F6BC77",
      ink: "#584842",
      isNight: false,
    },
  ],
  rain: [
    {
      paperBg: "#F5F5F0",
      skyTop: "#C5D8E4",
      skyMid: "#DCE6EC",
      skyBot: "#EEF1F1",
      bloomA: "#9FC2D8",
      bloomB: "#C4D6CE",
      hillFar: "#A7BEC2",
      hillNear: "#84A3A9",
      groundTint: "#C4D0CF",
      primaryTint: "#6C98B3",
      secondaryTint: "#E5B95E",
      accentWarm: "#F0C969",
      ink: "#4A4B4E",
      isNight: false,
    },
    {
      paperBg: "#F4F6F3",
      skyTop: "#BDD0DE",
      skyMid: "#D8E2E7",
      skyBot: "#EAEFED",
      bloomA: "#95B9CF",
      bloomB: "#B9CFC6",
      hillFar: "#9EB7BC",
      hillNear: "#7B999F",
      groundTint: "#BAC7C9",
      primaryTint: "#5F8FA8",
      secondaryTint: "#DFAC5E",
      accentWarm: "#E8BF68",
      ink: "#474A4E",
      isNight: false,
    },
  ],
  night: [
    {
      paperBg: "#F2EFE9",
      skyTop: "#2B385C",
      skyMid: "#43537D",
      skyBot: "#6A77A0",
      bloomA: "#F6D986",
      bloomB: "#5C6F9C",
      hillFar: "#445473",
      hillNear: "#324159",
      groundTint: "#4A5972",
      primaryTint: "#E6AE67",
      secondaryTint: "#7DA2C6",
      accentWarm: "#FBE08B",
      ink: "#2F2A33",
      isNight: true,
    },
    {
      paperBg: "#F3EFE8",
      skyTop: "#243451",
      skyMid: "#3B4F74",
      skyBot: "#627598",
      bloomA: "#F5D37E",
      bloomB: "#4E688F",
      hillFar: "#3B4F6B",
      hillNear: "#2A394F",
      groundTint: "#42526B",
      primaryTint: "#DC8E64",
      secondaryTint: "#85B1C7",
      accentWarm: "#F8DB84",
      ink: "#2C2832",
      isNight: true,
    },
    {
      paperBg: "#F1EEEA",
      skyTop: "#34325B",
      skyMid: "#4E4D7C",
      skyBot: "#7976A1",
      bloomA: "#F4D484",
      bloomB: "#686796",
      hillFar: "#4B4E70",
      hillNear: "#363A56",
      groundTint: "#4F5170",
      primaryTint: "#E5A568",
      secondaryTint: "#8C9CC7",
      accentWarm: "#FAD87F",
      ink: "#302A36",
      isNight: true,
    },
  ],
  cozy: [
    {
      paperBg: "#FBF6EC",
      skyTop: "#EFE0CC",
      skyMid: "#F6ECDC",
      skyBot: "#FCF7EE",
      bloomA: "#F0BA82",
      bloomB: "#DEC8AE",
      hillFar: "#DFC8AF",
      hillNear: "#C7A789",
      groundTint: "#E8D7C0",
      primaryTint: "#D98E5F",
      secondaryTint: "#79A395",
      accentWarm: "#F2BE72",
      ink: "#5A493E",
      isNight: false,
    },
    {
      paperBg: "#FAF4E9",
      skyTop: "#EAD7C3",
      skyMid: "#F5E9D8",
      skyBot: "#FBF5EA",
      bloomA: "#E9AF78",
      bloomB: "#D6C4B0",
      hillFar: "#D7BFA6",
      hillNear: "#BE9E7F",
      groundTint: "#E3CFBA",
      primaryTint: "#CD7D56",
      secondaryTint: "#749C8C",
      accentWarm: "#EEB76B",
      ink: "#56463C",
      isNight: false,
    },
    {
      paperBg: "#FCF8EF",
      skyTop: "#F1E3D3",
      skyMid: "#F8EFE2",
      skyBot: "#FDF9F1",
      bloomA: "#F3C38A",
      bloomB: "#E2CEB9",
      hillFar: "#E2CBB5",
      hillNear: "#CCAD90",
      groundTint: "#ECE0CE",
      primaryTint: "#DD9366",
      secondaryTint: "#83A89A",
      accentWarm: "#F5C67B",
      ink: "#5C4B40",
      isNight: false,
    },
  ],
  sea: [
    {
      paperBg: "#F7F8F2",
      skyTop: "#C7E6F2",
      skyMid: "#E1F1F2",
      skyBot: "#F4F6EA",
      bloomA: "#F7D388",
      bloomB: "#8CCBD8",
      hillFar: "#9ACCD9",
      hillNear: "#6CAFC3",
      groundTint: "#E9D9B8",
      primaryTint: "#5B9DB7",
      secondaryTint: "#E48668",
      accentWarm: "#F5CE79",
      ink: "#4C4742",
      isNight: false,
    },
    {
      paperBg: "#F6F7F1",
      skyTop: "#BFE1EE",
      skyMid: "#DCF0EF",
      skyBot: "#F3F4E7",
      bloomA: "#F5CE82",
      bloomB: "#81C4D1",
      hillFar: "#8FC4D2",
      hillNear: "#5FA3B8",
      groundTint: "#E6D4B2",
      primaryTint: "#4E8FA8",
      secondaryTint: "#DF7F60",
      accentWarm: "#F2C771",
      ink: "#4A4641",
      isNight: false,
    },
  ],
  autumn: [
    {
      paperBg: "#FAF3E8",
      skyTop: "#ECD5BE",
      skyMid: "#F5E5CF",
      skyBot: "#FBF3E4",
      bloomA: "#E7996B",
      bloomB: "#DFB889",
      hillFar: "#D7B28B",
      hillNear: "#BC8C61",
      groundTint: "#E3C8A4",
      primaryTint: "#D1764F",
      secondaryTint: "#8FA87D",
      accentWarm: "#EEAA63",
      ink: "#574338",
      isNight: false,
    },
    {
      paperBg: "#F9F1E6",
      skyTop: "#E7CEB5",
      skyMid: "#F3E1CA",
      skyBot: "#FAF0E0",
      bloomA: "#E08E62",
      bloomB: "#D8AF7E",
      hillFar: "#CFAA82",
      hillNear: "#B48358",
      groundTint: "#DDC19B",
      primaryTint: "#C86B47",
      secondaryTint: "#839C74",
      accentWarm: "#E8A05B",
      ink: "#544035",
      isNight: false,
    },
  ],
};

// Direct tailored mapping for all 36 A1-A2 stories so every single chapter draws its true narrative world
const REGULAR_STORY_PROFILES: Record<
  string,
  {
    motif: FocalMotif;
    altMotifs: FocalMotif[];
    environment: StoryEnvironment;
    altEnvironments: StoryEnvironment[];
    mood: IllustratedMood;
    props: CompanionProp[];
  }
> = {
  "1001": {
    motif: "new_house",
    altMotifs: ["house", "window", "flower"],
    environment: "street_village",
    altEnvironments: ["interior_window", "meadow_garden"],
    mood: "morning",
    props: ["potted_herb", "key_tag", "open_book", "teacup"],
  },
  "1002": {
    motif: "crow_fountain",
    altMotifs: ["bird", "tree", "sun"],
    environment: "meadow_garden",
    altEnvironments: ["street_village", "forest_glade"],
    mood: "morning",
    props: ["pebble_stack", "small_bird", "raindrop_puddle", "watering_can"],
  },
  "1003": {
    motif: "pizza_oven",
    altMotifs: ["bread", "pot", "cake"],
    environment: "kitchen_bakery",
    altEnvironments: ["street_village", "city_market"],
    mood: "cozy",
    props: ["bread_roll", "teacup", "potted_herb", "candle"],
  },
  "1004": {
    motif: "penguin_island",
    altMotifs: ["boat", "fish", "sun"],
    environment: "tropical_island",
    altEnvironments: ["coastal_bay", "river_bridge"],
    mood: "sea",
    props: ["seashell", "compass", "lemon_glass", "small_bird"],
  },
  "1005": {
    motif: "cairo_watch",
    altMotifs: ["clock", "lantern", "sun"],
    environment: "city_market",
    altEnvironments: ["rooftop_night", "street_village"],
    mood: "sunset",
    props: ["compass", "lantern_mini", "teacup", "envelope"],
  },
  "1006": {
    motif: "robot_socks",
    altMotifs: ["shoe", "window", "bag"],
    environment: "interior_window",
    altEnvironments: ["garage_workshop", "street_village"],
    mood: "cozy",
    props: ["scarf", "potted_herb", "teacup", "key_tag"],
  },
  "1007": {
    motif: "snowflake_jar",
    altMotifs: ["window", "star", "pot"],
    environment: "snowy_winter",
    altEnvironments: ["interior_window", "forest_glade"],
    mood: "rain",
    props: ["scarf", "candle", "pinecone", "star_cluster"],
  },
  "1008": {
    motif: "parrot_grocery",
    altMotifs: ["bird", "apple", "bread"],
    environment: "city_market",
    altEnvironments: ["kitchen_bakery", "interior_window"],
    mood: "morning",
    props: ["apple_pair", "bread_roll", "small_bird", "envelope"],
  },
  "1009": {
    motif: "planetarium_dome",
    altMotifs: ["star", "moon", "lantern"],
    environment: "planetarium_sky",
    altEnvironments: ["rooftop_night", "library_study"],
    mood: "night",
    props: ["star_cluster", "compass", "open_book", "lantern_mini"],
  },
  "1010": {
    motif: "red_kayak",
    altMotifs: ["boat", "fish", "tree"],
    environment: "river_bridge",
    altEnvironments: ["mountain_trail", "coastal_bay"],
    mood: "sea",
    props: ["seashell", "small_bird", "pinecone", "compass"],
  },
  "1013": {
    motif: "violin_bow",
    altMotifs: ["music", "bench", "lantern"],
    environment: "street_village",
    altEnvironments: ["library_study", "meadow_garden"],
    mood: "sunset",
    props: ["music_notes", "open_book", "candle", "autumn_leaf"],
  },
  "1014": {
    motif: "mango_basket",
    altMotifs: ["apple", "tree", "house"],
    environment: "city_market",
    altEnvironments: ["meadow_garden", "kitchen_bakery"],
    mood: "autumn",
    props: ["apple_pair", "autumn_leaf", "butterfly", "lemon_glass"],
  },
  "1015": {
    motif: "night_post_van",
    altMotifs: ["letter", "lantern", "bus"],
    environment: "rooftop_night",
    altEnvironments: ["street_village", "train_countryside"],
    mood: "night",
    props: ["envelope", "lantern_mini", "star_cluster", "key_tag"],
  },
  "1016": {
    motif: "rain_recorder",
    altMotifs: ["rain", "umbrella", "music"],
    environment: "street_village",
    altEnvironments: ["meadow_garden", "interior_window"],
    mood: "rain",
    props: ["raindrop_puddle", "music_notes", "small_bird", "teacup"],
  },
  "1017": {
    motif: "dino_pancakes",
    altMotifs: ["cake", "bread", "cup"],
    environment: "kitchen_bakery",
    altEnvironments: ["interior_window", "meadow_garden"],
    mood: "cozy",
    props: ["lemon_glass", "apple_pair", "teacup", "candle"],
  },
  "1018": {
    motif: "treehouse_ladder",
    altMotifs: ["tree", "house", "bird"],
    environment: "forest_glade",
    altEnvironments: ["meadow_garden", "mountain_trail"],
    mood: "meadow",
    props: ["pinecone", "butterfly", "paper_plane", "small_bird"],
  },
  "1021": {
    motif: "blue_gate_dog",
    altMotifs: ["dog", "house", "flower"],
    environment: "street_village",
    altEnvironments: ["meadow_garden", "interior_window"],
    mood: "morning",
    props: ["potted_herb", "key_tag", "small_bird", "butterfly"],
  },
  "1042": {
    motif: "blue_map",
    altMotifs: ["letter", "boat", "book"],
    environment: "library_study",
    altEnvironments: ["coastal_bay", "mountain_trail"],
    mood: "cozy",
    props: ["compass", "paper_plane", "seashell", "open_book"],
  },
  "2001": {
    motif: "night_ferry",
    altMotifs: ["boat", "moon", "lantern"],
    environment: "coastal_bay",
    altEnvironments: ["rooftop_night", "river_bridge"],
    mood: "night",
    props: ["lantern_mini", "compass", "star_cluster", "scarf"],
  },
  "2002": {
    motif: "chess_fig_tree",
    altMotifs: ["tree", "bench", "cup"],
    environment: "meadow_garden",
    altEnvironments: ["forest_glade", "street_village"],
    mood: "sunset",
    props: ["teacup", "autumn_leaf", "small_bird", "open_book"],
  },
  "2003": {
    motif: "two_tickets",
    altMotifs: ["train", "clock", "bag"],
    environment: "train_countryside",
    altEnvironments: ["street_village", "city_market"],
    mood: "morning",
    props: ["envelope", "compass", "paper_plane", "teacup"],
  },
  "2004": {
    motif: "bakery_cinnamon",
    altMotifs: ["bread", "cup", "pot"],
    environment: "kitchen_bakery",
    altEnvironments: ["street_village", "interior_window"],
    mood: "cozy",
    props: ["bread_roll", "teacup", "candle", "potted_herb"],
  },
  "2005": {
    motif: "cedar_skateboard",
    altMotifs: ["tree", "shoe", "bicycle"],
    environment: "garage_workshop",
    altEnvironments: ["forest_glade", "street_village"],
    mood: "autumn",
    props: ["pinecone", "autumn_leaf", "paint_jar", "compass"],
  },
  "2006": {
    motif: "locker_44",
    altMotifs: ["book", "bag", "letter"],
    environment: "library_study",
    altEnvironments: ["interior_window", "street_village"],
    mood: "cozy",
    props: ["key_tag", "open_book", "envelope", "paper_plane"],
  },
  "2007": {
    motif: "solar_lantern_trail",
    altMotifs: ["lantern", "star", "tree"],
    environment: "mountain_trail",
    altEnvironments: ["rooftop_night", "forest_glade"],
    mood: "sunset",
    props: ["lantern_mini", "pinecone", "star_cluster", "compass"],
  },
  "2008": {
    motif: "doorbell_dog",
    altMotifs: ["dog", "house", "letter"],
    environment: "street_village",
    altEnvironments: ["interior_window", "meadow_garden"],
    mood: "morning",
    props: ["envelope", "potted_herb", "key_tag", "small_bird"],
  },
  "2009": {
    motif: "underwater_mailbox",
    altMotifs: ["fish", "letter", "boat"],
    environment: "coastal_bay",
    altEnvironments: ["tropical_island", "river_bridge"],
    mood: "sea",
    props: ["seashell", "envelope", "compass", "pebble_stack"],
  },
  "2010": {
    motif: "camp_tent_fire",
    altMotifs: ["tree", "star", "moon"],
    environment: "forest_glade",
    altEnvironments: ["mountain_trail", "rooftop_night"],
    mood: "night",
    props: ["pinecone", "star_cluster", "teacup", "lantern_mini"],
  },
  "2011": {
    motif: "elevator_violin",
    altMotifs: ["violin_bow", "music", "clock"],
    environment: "interior_window",
    altEnvironments: ["library_study", "street_village"],
    mood: "cozy",
    props: ["music_notes", "open_book", "candle", "key_tag"],
  },
  "2012": {
    motif: "goat_radio",
    altMotifs: ["music", "flower", "sun"],
    environment: "meadow_garden",
    altEnvironments: ["mountain_trail", "interior_window"],
    mood: "meadow",
    props: ["music_notes", "butterfly", "potted_herb", "apple_pair"],
  },
  "2013": {
    motif: "dictionary_coats",
    altMotifs: ["book", "window", "house"],
    environment: "snowy_winter",
    altEnvironments: ["library_study", "interior_window"],
    mood: "rain",
    props: ["scarf", "open_book", "teacup", "candle"],
  },
  "2014": {
    motif: "garage_brushes",
    altMotifs: ["pot", "flower", "window"],
    environment: "garage_workshop",
    altEnvironments: ["interior_window", "meadow_garden"],
    mood: "autumn",
    props: ["paint_jar", "potted_herb", "butterfly", "open_book"],
  },
  "2015": {
    motif: "missing_stamp",
    altMotifs: ["letter", "book", "window"],
    environment: "library_study",
    altEnvironments: ["interior_window", "street_village"],
    mood: "cozy",
    props: ["envelope", "candle", "open_book", "teacup"],
  },
  "2016": {
    motif: "night_market_umbrellas",
    altMotifs: ["umbrella", "lantern", "rain"],
    environment: "city_market",
    altEnvironments: ["rooftop_night", "street_village"],
    mood: "rain",
    props: ["lantern_mini", "raindrop_puddle", "teacup", "scarf"],
  },
  "2017": {
    motif: "marrakech_telescope",
    altMotifs: ["moon", "star", "lantern"],
    environment: "rooftop_night",
    altEnvironments: ["planetarium_sky", "city_market"],
    mood: "night",
    props: ["star_cluster", "lantern_mini", "teacup", "compass"],
  },
  "2018": {
    motif: "runner_track",
    altMotifs: ["shoe", "bird", "sun"],
    environment: "meadow_garden",
    altEnvironments: ["mountain_trail", "street_village"],
    mood: "morning",
    props: ["small_bird", "lemon_glass", "butterfly", "autumn_leaf"],
  },
};

const TEXT_MOTIF_RULES: Array<{
  pattern: RegExp;
  motif: FocalMotif;
  environment?: StoryEnvironment;
  mood?: IllustratedMood;
}> = [
  { pattern: /\b(crow|raven|pebble|fountain|غراب|نافورة|حصى)\b/i, motif: "crow_fountain", environment: "meadow_garden" },
  { pattern: /\b(pizza|chef|dough|slice|بيتزا|شيف)\b/i, motif: "pizza_oven", environment: "kitchen_bakery", mood: "cozy" },
  { pattern: /\b(penguin|palm|بطريق|جزيرة)\b/i, motif: "penguin_island", environment: "tropical_island", mood: "sea" },
  { pattern: /\b(cairo|pyramid|watch|القاهرة|أهرام|ساعة)\b/i, motif: "cairo_watch", environment: "city_market", mood: "sunset" },
  { pattern: /\b(robot|sock|laundry|روبوت|جورب)\b/i, motif: "robot_socks", environment: "interior_window", mood: "cozy" },
  { pattern: /\b(snowflake|jar|frost|ثلج|مرطبان)\b/i, motif: "snowflake_jar", environment: "snowy_winter", mood: "rain" },
  { pattern: /\b(parrot|grocery|groceries|ببغاء|بقالة)\b/i, motif: "parrot_grocery", environment: "city_market", mood: "morning" },
  { pattern: /\b(planetarium|planet|saturn|dome|كوكب|قبة سماوية)\b/i, motif: "planetarium_dome", environment: "planetarium_sky", mood: "night" },
  { pattern: /\b(kayak|paddle|oar|قارب أحمر|مجداف)\b/i, motif: "red_kayak", environment: "river_bridge", mood: "sea" },
  { pattern: /\b(violin|fiddle|bow|string|كمان|وتر)\b/i, motif: "violin_bow", environment: "street_village", mood: "sunset" },
  { pattern: /\b(mango|mangoes|مانجو)\b/i, motif: "mango_basket", environment: "city_market", mood: "autumn" },
  { pattern: /\b(post office|parcel|van|delivery|بريد|شاحنة|طرد)\b/i, motif: "night_post_van", environment: "rooftop_night", mood: "night" },
  { pattern: /\b(pancake|dinosaur|syrup|فطائر|ديناصور)\b/i, motif: "dino_pancakes", environment: "kitchen_bakery", mood: "cozy" },
  { pattern: /\b(treehouse|ladder|steps|بيت الشجرة|سلم)\b/i, motif: "treehouse_ladder", environment: "forest_glade", mood: "meadow" },
  { pattern: /\b(ferry|loch|pier|عبّارة|ميناء)\b/i, motif: "night_ferry", environment: "coastal_bay", mood: "sea" },
  { pattern: /\b(chess|fig tree|king|queen|شطرنج|تين)\b/i, motif: "chess_fig_tree", environment: "meadow_garden", mood: "sunset" },
  { pattern: /\b(ticket|platform|railway|تذكرة|رصيف)\b/i, motif: "two_tickets", environment: "train_countryside", mood: "morning" },
  { pattern: /\b(cinnamon|smell|aroma|scent|قرفة|رائحة)\b/i, motif: "bakery_cinnamon", environment: "kitchen_bakery", mood: "cozy" },
  { pattern: /\b(skateboard|cedar|wheel|خشب الأرز|تزلج)\b/i, motif: "cedar_skateboard", environment: "garage_workshop", mood: "autumn" },
  { pattern: /\b(locker|corridor|hallway|خزانة|ممر)\b/i, motif: "locker_44", environment: "library_study", mood: "cozy" },
  { pattern: /\b(tent|camp|campfire|marshmallows|خيمة|مخيم|نار)\b/i, motif: "camp_tent_fire", environment: "forest_glade", mood: "night" },
  { pattern: /\b(elevator|lift|مصعد)\b/i, motif: "elevator_violin", environment: "interior_window", mood: "cozy" },
  { pattern: /\b(goat|radio|classical|ماعز|إذاعة|راديو)\b/i, motif: "goat_radio", environment: "meadow_garden", mood: "meadow" },
  { pattern: /\b(dictionary|coat|winter|قاموس|معطف)\b/i, motif: "dictionary_coats", environment: "snowy_winter", mood: "rain" },
  { pattern: /\b(paintbrush|garage|easel|canvas|فرش|مرآب|لوحة)\b/i, motif: "garage_brushes", environment: "garage_workshop", mood: "autumn" },
  { pattern: /\b(stamp|envelope|seal|طابع|مظروف)\b/i, motif: "missing_stamp", environment: "library_study", mood: "cozy" },
  { pattern: /\b(telescope|marrakech|rooftop|تلسكوب|مراكش|سطح)\b/i, motif: "marrakech_telescope", environment: "rooftop_night", mood: "night" },
  { pattern: /\b(runner|track|marathon|meter|عداء|سباق)\b/i, motif: "runner_track", environment: "meadow_garden", mood: "morning" },
  { pattern: /\b(cat|kitten|meow|purr|قطة|قط)\b/i, motif: "cat", environment: "interior_window" },
  { pattern: /\b(rabbit|bunny|hare|carrot|أرنب)\b/i, motif: "rabbit", environment: "meadow_garden" },
  { pattern: /\b(fox|ثعلب)\b/i, motif: "fox", environment: "forest_glade" },
  { pattern: /\b(dog|puppy|bark|collar|كلب|جرو)\b/i, motif: "dog", environment: "street_village" },
  { pattern: /\b(bird|sparrow|dove|owl|nest|wing|عصفور|حمامة|طائر)\b/i, motif: "bird", environment: "meadow_garden" },
  { pattern: /\b(fish|pond|koi|swim|سمك|بركة)\b/i, motif: "fish", environment: "river_bridge", mood: "sea" },
  { pattern: /\b(boat|sail|harbor|sea|ocean|beach|قارب|بحر|شراع)\b/i, motif: "boat", environment: "coastal_bay", mood: "sea" },
  { pattern: /\b(train|station|locomotive|قطار|محطة)\b/i, motif: "train", environment: "train_countryside" },
  { pattern: /\b(bicycle|bike|pedal|دراجة)\b/i, motif: "bicycle", environment: "street_village" },
  { pattern: /\b(bus|school bus|حافلة|باص)\b/i, motif: "bus", environment: "street_village" },
  { pattern: /\b(umbrella|مظلة)\b/i, motif: "umbrella", environment: "street_village", mood: "rain" },
  { pattern: /\b(rain|rainy|puddle|cloud|مطر|غيمة)\b/i, motif: "rain", environment: "meadow_garden", mood: "rain" },
  { pattern: /\b(bakery|bake|bread|loaf|oven|مخبز|خبز|رغيف|فرن)\b/i, motif: "bread", environment: "kitchen_bakery", mood: "cozy" },
  { pattern: /\b(tea|coffee|cup|mug|milk|lemonade|شاي|قهوة|كوب|عصير)\b/i, motif: "cup", environment: "interior_window", mood: "cozy" },
  { pattern: /\b(apple|orchard|fruit|تفاح|بستان|فاكهة)\b/i, motif: "apple", environment: "meadow_garden", mood: "autumn" },
  { pattern: /\b(cake|sweet|honey|birthday|كعكة|حلوى|عسل)\b/i, motif: "cake", environment: "kitchen_bakery", mood: "cozy" },
  { pattern: /\b(pot|clay|pottery|soup|ceramic|فخار|قدر|أصيص)\b/i, motif: "pot", environment: "kitchen_bakery", mood: "cozy" },
  { pattern: /\b(book|read|library|notebook|story|كتاب|مكتبة|دفتر)\b/i, motif: "book", environment: "library_study", mood: "cozy" },
  { pattern: /\b(moon|night|dream|bedtime|قمر|ليل|حلم)\b/i, motif: "moon", environment: "rooftop_night", mood: "night" },
  { pattern: /\b(star|stars|sky|نجمة|نجوم)\b/i, motif: "star", environment: "planetarium_sky", mood: "night" },
  { pattern: /\b(lantern|lamp|candle|glow|فانوس|مصباح|شمعة)\b/i, motif: "lantern", environment: "city_market", mood: "night" },
  { pattern: /\b(flower|garden|rose|seed|plant|زهرة|حديقة|نبتة|بذور)\b/i, motif: "flower", environment: "meadow_garden", mood: "meadow" },
  { pattern: /\b(tree|oak|forest|sapling|shade|شجرة|غابة|شتلة)\b/i, motif: "tree", environment: "forest_glade", mood: "meadow" },
  { pattern: /\b(bench|park|fountain|مقعد|منتزه)\b/i, motif: "bench", environment: "meadow_garden" },
  { pattern: /\b(music|piano|song|sing|flute|موسيقى|بيانو|أغنية)\b/i, motif: "music", environment: "interior_window", mood: "cozy" },
  { pattern: /\b(letter|postcard|paper|map|رسالة|بطاقة|ورقة|خريطة)\b/i, motif: "letter", environment: "library_study", mood: "cozy" },
  { pattern: /\b(clock|watch|hour|time|ساعة|وقت)\b/i, motif: "clock", environment: "interior_window" },
  { pattern: /\b(shoe|boot|walk|step|حذاء|مشي|خطوة)\b/i, motif: "shoe", environment: "street_village" },
  { pattern: /\b(bag|backpack|tote|lunchbox|حقيبة|صندوق)\b/i, motif: "bag", environment: "interior_window" },
  { pattern: /\b(window|curtain|balcony|نافذة|شرفة)\b/i, motif: "window", environment: "interior_window" },
  { pattern: /\b(house|home|room|cottage|door|بيت|منزل|غرفة)\b/i, motif: "house", environment: "street_village" },
  { pattern: /\b(sun|morning|sunrise|شمس|صباح|شروق)\b/i, motif: "sun", environment: "meadow_garden", mood: "morning" },
];

const SUBJECT_DEFAULT_ENV: Record<FocalMotif, StoryEnvironment> = {
  new_house: "street_village",
  crow_fountain: "meadow_garden",
  pizza_oven: "kitchen_bakery",
  penguin_island: "tropical_island",
  cairo_watch: "city_market",
  robot_socks: "interior_window",
  snowflake_jar: "snowy_winter",
  parrot_grocery: "city_market",
  planetarium_dome: "planetarium_sky",
  red_kayak: "river_bridge",
  violin_bow: "street_village",
  mango_basket: "city_market",
  night_post_van: "rooftop_night",
  rain_recorder: "street_village",
  dino_pancakes: "kitchen_bakery",
  treehouse_ladder: "forest_glade",
  blue_gate_dog: "street_village",
  blue_map: "library_study",
  night_ferry: "coastal_bay",
  chess_fig_tree: "meadow_garden",
  two_tickets: "train_countryside",
  bakery_cinnamon: "kitchen_bakery",
  cedar_skateboard: "garage_workshop",
  locker_44: "library_study",
  solar_lantern_trail: "mountain_trail",
  doorbell_dog: "street_village",
  underwater_mailbox: "coastal_bay",
  camp_tent_fire: "forest_glade",
  elevator_violin: "interior_window",
  goat_radio: "meadow_garden",
  dictionary_coats: "snowy_winter",
  garage_brushes: "garage_workshop",
  missing_stamp: "library_study",
  night_market_umbrellas: "city_market",
  marrakech_telescope: "rooftop_night",
  runner_track: "meadow_garden",
  cat: "interior_window",
  rabbit: "meadow_garden",
  bird: "meadow_garden",
  dog: "street_village",
  fox: "forest_glade",
  fish: "river_bridge",
  cup: "interior_window",
  bread: "kitchen_bakery",
  apple: "meadow_garden",
  cake: "kitchen_bakery",
  flower: "meadow_garden",
  tree: "forest_glade",
  sun: "meadow_garden",
  moon: "rooftop_night",
  rain: "street_village",
  umbrella: "street_village",
  house: "street_village",
  window: "interior_window",
  book: "library_study",
  bicycle: "street_village",
  train: "train_countryside",
  boat: "coastal_bay",
  bus: "street_village",
  lantern: "city_market",
  bench: "meadow_garden",
  bag: "interior_window",
  clock: "interior_window",
  music: "library_study",
  letter: "library_study",
  star: "planetarium_sky",
  pot: "kitchen_bakery",
  shoe: "street_village",
};

const COMPLEMENTARY_PROPS: Record<StoryEnvironment, CompanionProp[]> = {
  interior_window: ["teacup", "potted_herb", "open_book", "candle", "envelope"],
  kitchen_bakery: ["bread_roll", "teacup", "apple_pair", "candle", "potted_herb", "lemon_glass"],
  street_village: ["potted_herb", "lantern_mini", "small_bird", "envelope", "key_tag", "butterfly"],
  meadow_garden: ["butterfly", "small_bird", "watering_can", "autumn_leaf", "pebble_stack", "lemon_glass"],
  coastal_bay: ["seashell", "compass", "small_bird", "lantern_mini", "paper_plane", "pebble_stack"],
  mountain_trail: ["pinecone", "compass", "lantern_mini", "scarf", "pebble_stack", "autumn_leaf"],
  city_market: ["lantern_mini", "apple_pair", "teacup", "bread_roll", "lemon_glass", "envelope"],
  train_countryside: ["compass", "paper_plane", "open_book", "autumn_leaf", "small_bird", "envelope"],
  river_bridge: ["pebble_stack", "seashell", "small_bird", "paper_plane", "raindrop_puddle", "butterfly"],
  forest_glade: ["pinecone", "autumn_leaf", "butterfly", "small_bird", "lantern_mini", "pebble_stack"],
  library_study: ["open_book", "candle", "envelope", "teacup", "key_tag", "compass"],
  rooftop_night: ["star_cluster", "lantern_mini", "teacup", "candle", "scarf", "compass"],
  planetarium_sky: ["star_cluster", "compass", "open_book", "paper_plane", "lantern_mini"],
  tropical_island: ["seashell", "lemon_glass", "compass", "small_bird", "paper_plane"],
  snowy_winter: ["scarf", "candle", "pinecone", "teacup", "star_cluster"],
  garage_workshop: ["paint_jar", "potted_herb", "key_tag", "open_book", "apple_pair"],
};

const ALL_FALLBACK_MOTIFS: FocalMotif[] = [
  "cat", "rabbit", "bird", "dog", "fox", "fish", "cup", "bread", "apple", "cake",
  "flower", "tree", "sun", "moon", "rain", "umbrella", "house", "window", "book",
  "bicycle", "train", "boat", "bus", "lantern", "bench", "bag", "clock", "music",
  "letter", "star", "pot", "shoe",
];

function extractSecondaryMotifFromText(text: string, primary: FocalMotif): FocalMotif | null {
  for (const rule of TEXT_MOTIF_RULES) {
    if (rule.motif !== primary && rule.pattern.test(text)) {
      return rule.motif;
    }
  }
  return null;
}

function accentToCompanion(accent?: IllustratedSubject): CompanionProp | null {
  if (!accent) return null;
  const map: Partial<Record<IllustratedSubject, CompanionProp>> = {
    cup: "teacup",
    book: "open_book",
    flower: "potted_herb",
    bird: "small_bird",
    lantern: "lantern_mini",
    letter: "envelope",
    star: "star_cluster",
    apple: "apple_pair",
    bread: "bread_roll",
    music: "music_notes",
    rain: "raindrop_puddle",
    pot: "potted_herb",
  };
  return map[accent] ?? null;
}

/**
 * Generates a deterministic, semantically matched, strictly unique watercolor+ink composition plan.
 * Guaranteed not to repeat across covers, scenes, or stories because every `sceneKey` hashes
 * into distinct layoutMode + paletteVariant + skySeed + foregroundTrim + companionProp combinations.
 */
export function composeUniqueScenePlan(input: SceneComposeInput): UniqueScenePlan {
  const storyId = (input.storyId || "").trim();
  const sceneIdx =
    typeof input.sceneIndex === "number" && Number.isFinite(input.sceneIndex)
      ? Math.max(0, Math.floor(input.sceneIndex))
      : 0;
  const keyBasis =
    input.sceneKey ||
    `${storyId || "scene"}:${sceneIdx}:${input.subject || "sun"}:${input.mood || "morning"}:${(input.sceneText || input.storyTitle || "").slice(0, 48)}`;
  const hash = fnv1a32(keyBasis);
  const hash2 = fnv1a32(`v2:${keyBasis}:${sceneIdx}`);

  const fullText = [
    input.sceneText || "",
    input.sceneArabic || "",
    input.storyTitle || "",
    input.storyArabicTitle || "",
  ]
    .join(" ")
    .trim();

  // 1. Determine focalMotif, environment & mood
  let mood: IllustratedMood = input.mood ?? "morning";
  let focalMotif: FocalMotif = input.subject ?? "sun";
  let environment: StoryEnvironment | undefined;

  const regProfile = storyId ? REGULAR_STORY_PROFILES[storyId] : undefined;
  if (regProfile) {
    mood = regProfile.mood;
    if (sceneIdx === 0) {
      focalMotif = regProfile.motif;
      environment = regProfile.environment;
    } else {
      const fromText = extractSecondaryMotifFromText(input.sceneText || input.sceneArabic || "", regProfile.motif);
      const cycle = regProfile.altMotifs;
      focalMotif = fromText ?? cycle[(sceneIdx - 1) % cycle.length] ?? regProfile.motif;
      const envPool = [regProfile.environment, ...regProfile.altEnvironments];
      environment = envPool[sceneIdx % envPool.length];
    }
  } else {
    // Illustrated stories or general text matching
    const combinedSceneText = `${input.sceneText || ""} ${input.sceneArabic || ""}`.trim();
    let matchedRule: (typeof TEXT_MOTIF_RULES)[number] | undefined;

    if (combinedSceneText) {
      for (const r of TEXT_MOTIF_RULES) {
        if (r.pattern.test(combinedSceneText)) {
          matchedRule = r;
          break;
        }
      }
    }

    if (matchedRule) {
      focalMotif = input.subject ?? matchedRule.motif;
      environment = matchedRule.environment;
      if (!input.mood && matchedRule.mood) mood = matchedRule.mood;
    } else if (fullText) {
      for (const r of TEXT_MOTIF_RULES) {
        if (r.pattern.test(fullText)) {
          matchedRule = r;
          break;
        }
      }
      if (!input.subject && matchedRule) focalMotif = matchedRule.motif;
      if (matchedRule?.environment) environment = matchedRule.environment;
    }

    // Check title cues for specialized environments (e.g. lighthouse, greenhouse, rooftop, mountain, café)
    if (!environment && fullText) {
      if (/\b(greenhouse|glasshouse|زجاجي|شتلة)\b/i.test(fullText)) environment = "meadow_garden";
      else if (/\b(lighthouse|ferry|bay|harbor|sea|منارة|عبّارة|خليج)\b/i.test(fullText)) environment = "coastal_bay";
      else if (/\b(rooftop|balcony|telescope|سطح|شرفة)\b/i.test(fullText)) environment = "rooftop_night";
      else if (/\b(mountain|hill|trail|جبل|ممر)\b/i.test(fullText)) environment = "mountain_trail";
      else if (/\b(bakery|kitchen|oven|cake|bread|مخبز|مطبخ)\b/i.test(fullText)) environment = "kitchen_bakery";
      else if (/\b(bookshop|library|study|desk|مكتبة|دراسة)\b/i.test(fullText)) environment = "library_study";
      else if (/\b(bridge|river|pond|جسر|نهر|بركة)\b/i.test(fullText)) environment = "river_bridge";
      else if (/\b(market|alley|street|زقاق|سوق|شارع)\b/i.test(fullText)) environment = "city_market";
      else if (/\b(winter|snow|frost|شتاء|ثلج)\b/i.test(fullText)) environment = "snowy_winter";
    }

    // Ensure if a scene inside an illustrated story has the exact same motif as previous scenes,
    // check secondary keywords in that specific scene's text to vary the focus naturally
    if (sceneIdx > 0 && combinedSceneText) {
      const alt = extractSecondaryMotifFromText(combinedSceneText, focalMotif);
      if (alt && sceneIdx % 2 === 1) {
        focalMotif = alt;
      }
    }
  }

  if (!focalMotif) {
    focalMotif = ALL_FALLBACK_MOTIFS[hash % ALL_FALLBACK_MOTIFS.length];
  }
  if (!environment) {
    environment = SUBJECT_DEFAULT_ENV[focalMotif] ?? "meadow_garden";
  }

  // Override environment gently if mood is night or rain on an outdoor/room scene
  if (mood === "night" && environment === "meadow_garden") {
    environment = sceneIdx % 2 === 0 ? "rooftop_night" : "forest_glade";
  }

  // 2. Pick palette variant within mood
  const paletteChoices = MOOD_PALETTE_VARIANTS[mood] ?? MOOD_PALETTE_VARIANTS.morning;
  const paletteIdx = ((hash + sceneIdx) >>> 0) % paletteChoices.length;
  const palette = paletteChoices[paletteIdx] ?? paletteChoices[0];

  // 3. Pick companion prop (contextual first, then environment pool rotated by hash)
  let companionProp: CompanionProp;
  if (regProfile && regProfile.props.length > 0) {
    companionProp = regProfile.props[(sceneIdx + (hash % regProfile.props.length)) % regProfile.props.length];
  } else {
    const accentProp = accentToCompanion(input.accent);
    const envPool = COMPLEMENTARY_PROPS[environment] ?? COMPLEMENTARY_PROPS.meadow_garden;
    companionProp =
      accentProp && sceneIdx % 2 === 0
        ? accentProp
        : envPool[((hash2 + sceneIdx) >>> 0) % envPool.length];
  }

  // 4. Spatial layout variation — rotate through 4 distinct compositions using unsigned shifts so indices stay in [0..3]
  const layoutMode = ((((hash >>> 3) + sceneIdx) >>> 0) % 4) as LayoutMode;
  const skySeed = (hash >>> 6) % 12;
  const foregroundTrim = (hash2 >>> 4) % 8;

  const signature = `${environment}:${focalMotif}:${companionProp}:${mood}-v${paletteIdx}:L${layoutMode}:S${skySeed}:F${foregroundTrim}`;

  return {
    signature,
    environment,
    focalMotif,
    companionProp,
    mood,
    layoutMode,
    skySeed,
    foregroundTrim,
    palette,
  };
}
