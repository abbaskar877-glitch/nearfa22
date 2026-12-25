import { assetUrl } from "./assetUrl";
import { useEffect, useState } from "react";
import { queryOptions } from "@tanstack/react-query";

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

export const AI_STORY_IMAGES: Record<AiIllustrationId, { src: string; altAr: string }> = {
  zero_morning_cat: {
    src: assetUrl("/src/assets/images/story_zero_morning_cat_1796713969601.jpg"),
    altAr: "قطة برتقالية ناعمة تجلس قرب نافذة مشمسة مع كوب حليب ونبتة خضراء",
  },
  zero_garden_rabbit: {
    src: assetUrl("/src/assets/images/story_zero_garden_rabbit_1796713969140.webp"),
    altAr: "أرنب صغير لطيف وعصفور أصفر في مرج أخضر هادئ تحت شجرة",
  },
  a1_bakery_bicycle: {
    src: assetUrl("/src/assets/images/story_a1_bakery_bicycle_1796713969214.jpg"),
    altAr: "مخبز هادئ ودراجة نعناعية صغيرة في شارع صباحي لطيف",
  },
  a1_rainy_umbrella: {
    src: assetUrl("/src/assets/images/story_a1_rainy_umbrella_1796713969626.jpg"),
    altAr: "طفل بمظلة صفراء وجرو بني صغير ينظران إلى قوس قزح في بركة ماء",
  },
  a2_seaside_train: {
    src: assetUrl("/src/assets/images/story_a2_seaside_train_1796713969726.jpg"),
    altAr: "قطار لطيف يسير بهدوء على تلال خضراء مطلة على خليج بحري هادئ",
  },
  a2_lantern_fox: {
    src: assetUrl("/src/assets/images/story_a2_lantern_fox_1796713969843.jpg"),
    altAr: "ثعلب أحمر لطيف يشاهد فانوساً ورقياً دافئاً تحت سماء الليل والهلال",
  },
  cozy_tea_book: {
    src: assetUrl("/src/assets/images/story_cozy_tea_book_1796720318163.jpg"),
    altAr: "كوب شاي دافئ بجانب كتاب قصص مفتوح على طاولة خشبية قرب نافذة مشمسة",
  },
  calm_sailboat_sea: {
    src: assetUrl("/src/assets/images/story_calm_sailboat_sea_1796720318875.webp"),
    altAr: "قارب شراعي أبيض صغير يبحر بهدوء على ماء فيروزي لطيف تحت غيمتين",
  },
  park_bench_bird: {
    src: assetUrl("/src/assets/images/story_park_bench_bird_1796720318682.jpg"),
    altAr: "مقعد خشبي هادئ في المنتزه تحت شجرة خضراء وعصفور أصفر صغير",
  },
  warm_kitchen_bread: {
    src: assetUrl("/src/assets/images/story_warm_kitchen_bread_1796720319768.jpg"),
    altAr: "رغيف خبز ذهبي مستدير وإناء فخاري صغير في مطبخ مشمس هادئ",
  },
  autumn_apple_basket: {
    src: assetUrl("/src/assets/images/story_autumn_apple_basket_1796720319176.jpg"),
    altAr: "سلة قش فيها ثلاث تفاحات حمراء على العشب مع ورقتي خريف",
  },
  night_moon_window: {
    src: assetUrl("/src/assets/images/story_night_moon_window_1796720320313.webp"),
    altAr: "نافذة غرفة هادئة تطل على هلالٍ مضيء وثلاث نجوم في سماء الليل",
  },
  sunny_dog_meadow: {
    src: assetUrl("/src/assets/images/story_sunny_dog_meadow_1796880355353.jpg"),
    altAr: "كلب بني لطيف يجلس في مرجٍ أخضر مزهر تحت شمس الصباح الدافئة",
  },
  yellow_bus_road: {
    src: assetUrl("/src/assets/images/story_yellow_bus_road_1796880355400.jpg"),
    altAr: "حافلة صفراء لطيفة تسير بهدوء على طريقٍ ريفي بين الأشجار الخضراء",
  },
  calm_fish_pond: {
    src: assetUrl("/src/assets/images/story_calm_fish_pond_1796880356343.jpg"),
    altAr: "سمكتان ذهبيتان تسبحان بهدوء في بركة فيروزية صافية بين أوراق اللوتس",
  },
  birthday_cake_table: {
    src: assetUrl("/src/assets/images/story_birthday_cake_table_1796880356015.jpg"),
    altAr: "كعكة فواكه صغيرة بشمعة مضيئة وكوبان للشاي على طاولة خشبية قرب النافذة",
  },
  blooming_flower_pot: {
    src: assetUrl("/src/assets/images/story_blooming_flower_pot_1796880359008.jpg"),
    altAr: "ثلاثة أصص فخارية فيها زهور متفتحة ومرشّ ماءٍ نعناعي على شرفة مشمسة",
  },
  quiet_music_piano: {
    src: assetUrl("/src/assets/images/story_quiet_music_piano_1796880369700.jpg"),
    altAr: "بيانو خشبي دافئ قرب نافذة الحديقة المفتوحة وعصفور صغير على الحافة",
  },
  handwritten_letter_desk: {
    src: assetUrl("/src/assets/images/story_handwritten_letter_desk_1796880370535.jpg"),
    altAr: "مكتب خشبي هادئ مع ظرف رسالة وقلم ومصباح دافئ بجانب نافذة ممطرة",
  },
  morning_sun_cottage: {
    src: assetUrl("/src/assets/images/story_morning_sun_cottage_1796880371404.jpg"),
    altAr: "بيت ريفي دافئ بسقفٍ قرميدي وشجرة زيتون خضراء تحت شروق الشمس",
  },
  hallway_bag_shoes: {
    src: assetUrl("/src/assets/images/story_hallway_bag_shoes_1796880371015.jpg"),
    altAr: "حقيبة زرقاء وحذاء أصفر وساعة خشبية في ممرٍ منزلي مشمس وهادئ",
  },
  starry_lantern_street: {
    src: assetUrl("/src/assets/images/story_starry_lantern_street_1796880371684.jpg"),
    altAr: "زقاق قرية مسائي هادئ تضيئه الفوانيس الورقية تحت النجوم والهلال",
  },
  sunny_green_tree: {
    src: assetUrl("/src/assets/images/story_sunny_green_tree_1796880383736.jpg"),
    altAr: "شجرة بلوط خضراء كبيرة على تلٍ مشمس هادئ مع فراشات لطيفة",
  },
  soft_rain_puddle: {
    src: assetUrl("/src/assets/images/story_soft_rain_puddle_1796880386052.jpg"),
    altAr: "ممر حديقة حجري هادئ في المطر اللطيف مع برك ماء صافية ومقعد خشبي",
  },
  open_book_window: {
    src: assetUrl("/src/assets/images/story_open_book_window_1796880384594.jpg"),
    altAr: "كرسي قراءة مريح وكتاب مفتوح بجانب نافذة واسعة تطل على تلال خضراء",
  },
  evening_sunset_hill: {
    src: assetUrl("/src/assets/images/story_evening_sunset_hill_1796880386488.jpg"),
    altAr: "تلال خضراء هادئة عند الغروب الذهبي مع بيت بعيد وطيور عائدة",
  },
};

const SUBJECT_TO_ART_CANDIDATES: Record<IllustratedSubject, AiIllustrationId[]> = {
  cat: ["zero_morning_cat", "cozy_tea_book", "morning_sun_cottage"],
  rabbit: ["zero_garden_rabbit", "sunny_green_tree", "blooming_flower_pot"],
  bird: ["park_bench_bird", "zero_garden_rabbit", "quiet_music_piano"],
  dog: ["sunny_dog_meadow", "a1_rainy_umbrella", "park_bench_bird"],
  fox: ["a2_lantern_fox", "starry_lantern_street", "evening_sunset_hill"],
  fish: ["calm_fish_pond", "calm_sailboat_sea", "soft_rain_puddle"],
  cup: ["cozy_tea_book", "birthday_cake_table", "zero_morning_cat"],
  bread: ["warm_kitchen_bread", "a1_bakery_bicycle", "morning_sun_cottage"],
  apple: ["autumn_apple_basket", "sunny_green_tree", "warm_kitchen_bread"],
  cake: ["birthday_cake_table", "cozy_tea_book", "warm_kitchen_bread"],
  flower: ["blooming_flower_pot", "zero_garden_rabbit", "sunny_dog_meadow"],
  tree: ["sunny_green_tree", "park_bench_bird", "morning_sun_cottage"],
  sun: ["morning_sun_cottage", "sunny_dog_meadow", "evening_sunset_hill"],
  moon: ["night_moon_window", "starry_lantern_street", "a2_lantern_fox"],
  rain: ["soft_rain_puddle", "a1_rainy_umbrella", "handwritten_letter_desk"],
  umbrella: ["a1_rainy_umbrella", "soft_rain_puddle", "hallway_bag_shoes"],
  house: ["morning_sun_cottage", "a1_bakery_bicycle", "starry_lantern_street"],
  window: ["open_book_window", "zero_morning_cat", "night_moon_window"],
  book: ["open_book_window", "cozy_tea_book", "handwritten_letter_desk"],
  bicycle: ["a1_bakery_bicycle", "sunny_green_tree", "morning_sun_cottage"],
  train: ["a2_seaside_train", "evening_sunset_hill", "yellow_bus_road"],
  boat: ["calm_sailboat_sea", "a2_seaside_train", "calm_fish_pond"],
  bus: ["yellow_bus_road", "a2_seaside_train", "sunny_green_tree"],
  lantern: ["starry_lantern_street", "a2_lantern_fox", "night_moon_window"],
  bench: ["park_bench_bird", "soft_rain_puddle", "hallway_bag_shoes"],
  bag: ["hallway_bag_shoes", "a1_bakery_bicycle", "autumn_apple_basket"],
  clock: ["hallway_bag_shoes", "open_book_window", "night_moon_window"],
  music: ["quiet_music_piano", "park_bench_bird", "evening_sunset_hill"],
  letter: ["handwritten_letter_desk", "open_book_window", "cozy_tea_book"],
  star: ["night_moon_window", "starry_lantern_street", "a2_lantern_fox"],
  pot: ["blooming_flower_pot", "warm_kitchen_bread", "zero_morning_cat"],
  shoe: ["hallway_bag_shoes", "a1_rainy_umbrella", "soft_rain_puddle"],
};

const MOOD_FALLBACK_ART: Record<IllustratedMood, AiIllustrationId[]> = {
  morning: ["morning_sun_cottage", "zero_morning_cat", "sunny_green_tree"],
  meadow: ["sunny_green_tree", "zero_garden_rabbit", "sunny_dog_meadow"],
  sunset: ["evening_sunset_hill", "a2_seaside_train", "quiet_music_piano"],
  rain: ["soft_rain_puddle", "a1_rainy_umbrella", "handwritten_letter_desk"],
  night: ["night_moon_window", "starry_lantern_street", "a2_lantern_fox"],
  cozy: ["cozy_tea_book", "open_book_window", "warm_kitchen_bread"],
  sea: ["calm_sailboat_sea", "calm_fish_pond", "a2_seaside_train"],
  autumn: ["autumn_apple_basket", "evening_sunset_hill", "sunny_green_tree"],
};

export function resolveWatercolorArtId(opts: {
  aiArtId?: AiIllustrationId;
  subject: IllustratedSubject;
  accent?: IllustratedSubject;
  mood: IllustratedMood;
  avoid?: AiIllustrationId;
  variantSeed?: number;
}): AiIllustrationId {
  if (opts.aiArtId && AI_STORY_IMAGES[opts.aiArtId] && opts.aiArtId !== opts.avoid) {
    return opts.aiArtId;
  }
  const pool: AiIllustrationId[] = [];
  for (const id of SUBJECT_TO_ART_CANDIDATES[opts.subject] ?? []) {
    if (!pool.includes(id)) pool.push(id);
  }
  if (opts.accent) {
    for (const id of SUBJECT_TO_ART_CANDIDATES[opts.accent] ?? []) {
      if (!pool.includes(id)) pool.push(id);
    }
  }
  for (const id of MOOD_FALLBACK_ART[opts.mood] ?? []) {
    if (!pool.includes(id)) pool.push(id);
  }

  const filtered = opts.avoid ? pool.filter((id) => id !== opts.avoid) : pool;
  const finalPool = filtered.length > 0 ? filtered : pool;
  const idx = opts.variantSeed && opts.variantSeed > 0 ? opts.variantSeed % finalPool.length : 0;
  return finalPool[idx] ?? "morning_sun_cottage";
}

export function preloadAiStoryImage(_aiArtId?: AiIllustrationId): void {
  // All story scenes render natively in crisp bespoke watercolor-and-ink SVG
}

export interface IllustratedVocabItem {
  word: string;
  ar: string;
  pron?: string;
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

export interface IllustratedStoriesListResponse {
  stories: IllustratedStorySummary[];
  counts: { all: number; "0": number; A1: number; A2: number };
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

export const ILLUSTRATED_LEVEL_META: Record<
  IllustratedLevelCode,
  {
    code: IllustratedLevelCode;
    labelAr: string;
    shortAr: string;
    descAr: string;
    wordRangeAr: string;
    heroArtId: AiIllustrationId;
    secondaryArtId: AiIllustrationId;
  }
> = {
  "0": {
    code: "0",
    labelAr: "المستوى صفر",
    shortAr: "صفر · مبتدئ تماماً",
    descAr: "٦٠ قصة مصوّرة بجمل سهلة ومترابطة وكلمات أساسية واضحة (٥ مشاهد في كل قصة)",
    wordRangeAr: "١٦٥ – ٢١٠ كلمة",
    heroArtId: "zero_morning_cat",
    secondaryArtId: "zero_garden_rabbit",
  },
  A1: {
    code: "A1",
    labelAr: "المستوى A1",
    shortAr: "A1 · تأسيسي",
    descAr: "٦٠ قصة غنية بمواقف الحياة اليومية وحوارات لطيفة (٥ مشاهد في كل قصة)",
    wordRangeAr: "١٦٠ – ٢٢٠ كلمة",
    heroArtId: "a1_bakery_bicycle",
    secondaryArtId: "a1_rainy_umbrella",
  },
  A2: {
    code: "A2",
    labelAr: "المستوى A2",
    shortAr: "A2 · ما قبل المتوسط",
    descAr: "٦٠ حكاية ممتعة بفقرات مترابطة وتفاصيل قصصية دافئة (٦ مشاهد في كل قصة)",
    wordRangeAr: "٢٢٥ – ٣٣٥ كلمة",
    heroArtId: "a2_seaside_train",
    secondaryArtId: "a2_lantern_fox",
  },
};

const PARAGRAPH_SCENE_RULES: Array<{
  pattern: RegExp;
  subject: IllustratedSubject;
  mood: IllustratedMood;
  accent?: IllustratedSubject;
  aiArtId?: AiIllustrationId;
}> = [
  { pattern: /\b(cat|kitten|meow|قطة|قط)\b/i, subject: "cat", mood: "cozy", accent: "window", aiArtId: "zero_morning_cat" },
  { pattern: /\b(rabbit|bunny|hare|أرنب)\b/i, subject: "rabbit", mood: "meadow", accent: "flower", aiArtId: "zero_garden_rabbit" },
  { pattern: /\b(fox|ثعلب)\b/i, subject: "fox", mood: "sunset", accent: "lantern", aiArtId: "a2_lantern_fox" },
  { pattern: /\b(dog|puppy|bark|كلب|جرو)\b/i, subject: "dog", mood: "meadow", accent: "tree", aiArtId: "sunny_dog_meadow" },
  { pattern: /\b(bird|sparrow|dove|owl|wing|nest|عصفور|طائر|حمامة)\b/i, subject: "bird", mood: "morning", accent: "tree", aiArtId: "park_bench_bird" },
  { pattern: /\b(fish|pond|lake|swim|سمك|بركة|بحيرة)\b/i, subject: "fish", mood: "sea", accent: "flower", aiArtId: "calm_fish_pond" },
  { pattern: /\b(boat|ship|sail|harbor|sea|ocean|beach|قارب|شراع|بحر)\b/i, subject: "boat", mood: "sea", accent: "sun", aiArtId: "calm_sailboat_sea" },
  { pattern: /\b(train|station|railway|ticket|قطار|محطة)\b/i, subject: "train", mood: "morning", accent: "tree", aiArtId: "a2_seaside_train" },
  { pattern: /\b(bike|bicycle|pedal|helmet|دراجة)\b/i, subject: "bicycle", mood: "morning", accent: "house", aiArtId: "a1_bakery_bicycle" },
  { pattern: /\b(bus|school bus|driver|stop|حافلة)\b/i, subject: "bus", mood: "morning", accent: "sun", aiArtId: "yellow_bus_road" },
  { pattern: /\b(umbrella|rain|rainy|cloud|storm|wet|puddle|مطر|مظلة)\b/i, subject: "umbrella", mood: "rain", accent: "rain", aiArtId: "a1_rainy_umbrella" },
  { pattern: /\b(bread|bake|bakery|oven|loaf|flour|خبز|مخبز)\b/i, subject: "bread", mood: "cozy", accent: "pot", aiArtId: "warm_kitchen_bread" },
  { pattern: /\b(tea|coffee|cup|drink|milk|lemonade|شاي|قهوة|كوب|حليب)\b/i, subject: "cup", mood: "cozy", accent: "book", aiArtId: "cozy_tea_book" },
  { pattern: /\b(apple|fruit|orchard|basket|harvest|تفاح|سلة|فاكهة)\b/i, subject: "apple", mood: "autumn", accent: "tree", aiArtId: "autumn_apple_basket" },
  { pattern: /\b(cake|sweet|honey|pancake|birthday|كعكة|عسل)\b/i, subject: "cake", mood: "cozy", accent: "cup", aiArtId: "birthday_cake_table" },
  { pattern: /\b(soup|cook|kitchen|pot|dinner|lunch|شوربة|قدر|مطبخ)\b/i, subject: "pot", mood: "cozy", accent: "bread", aiArtId: "warm_kitchen_bread" },
  { pattern: /\b(book|read|library|story|page|notebook|study|كتاب|مكتبة|قصة)\b/i, subject: "book", mood: "cozy", accent: "cup", aiArtId: "open_book_window" },
  { pattern: /\b(moon|night|sleep|bed|dream|dark|قمر|ليل|نوم)\b/i, subject: "moon", mood: "night", accent: "star", aiArtId: "night_moon_window" },
  { pattern: /\b(star|sky|shine|نجمة|نجوم)\b/i, subject: "star", mood: "night", accent: "moon", aiArtId: "starry_lantern_street" },
  { pattern: /\b(lantern|lamp|candle|glow|فانوس|ضوء)\b/i, subject: "lantern", mood: "night", accent: "house", aiArtId: "starry_lantern_street" },
  { pattern: /\b(flower|garden|plant|seed|leaf|rose|زهرة|حديقة|نبتة)\b/i, subject: "flower", mood: "meadow", accent: "sun", aiArtId: "blooming_flower_pot" },
  { pattern: /\b(tree|forest|park|wood|shade|شجرة|غابة|منتزه)\b/i, subject: "tree", mood: "meadow", accent: "bench", aiArtId: "sunny_green_tree" },
  { pattern: /\b(bench|sit|park|rest|مقعد)\b/i, subject: "bench", mood: "meadow", accent: "bird", aiArtId: "park_bench_bird" },
  { pattern: /\b(music|song|sing|piano|violin|flute|موسيقى|أغنية)\b/i, subject: "music", mood: "sunset", accent: "bird", aiArtId: "quiet_music_piano" },
  { pattern: /\b(letter|mail|postcard|write|paper|رسالة|ورقة)\b/i, subject: "letter", mood: "cozy", accent: "book", aiArtId: "handwritten_letter_desk" },
  { pattern: /\b(clock|time|hour|morning|wake|ساعة|وقت)\b/i, subject: "clock", mood: "morning", accent: "sun", aiArtId: "hallway_bag_shoes" },
  { pattern: /\b(shoe|walk|step|run|boot|حذاء|يمشي)\b/i, subject: "shoe", mood: "morning", accent: "flower", aiArtId: "hallway_bag_shoes" },
  { pattern: /\b(bag|pack|school|carry|حقيبة)\b/i, subject: "bag", mood: "morning", accent: "book", aiArtId: "hallway_bag_shoes" },
  { pattern: /\b(window|curtain|look outside|نافذة)\b/i, subject: "window", mood: "morning", accent: "pot", aiArtId: "open_book_window" },
  { pattern: /\b(house|home|room|door|village|بيت|منزل|غرفة)\b/i, subject: "house", mood: "cozy", accent: "tree", aiArtId: "morning_sun_cottage" },
];

const FALLBACK_SCENE_CYCLE: Array<{
  mood: IllustratedMood;
  subject: IllustratedSubject;
  accent?: IllustratedSubject;
  aiArtId: AiIllustrationId;
}> = [
  { mood: "morning", subject: "sun", accent: "tree", aiArtId: "morning_sun_cottage" },
  { mood: "cozy", subject: "book", accent: "cup", aiArtId: "cozy_tea_book" },
  { mood: "meadow", subject: "flower", accent: "bird", aiArtId: "blooming_flower_pot" },
  { mood: "sunset", subject: "house", accent: "lantern", aiArtId: "evening_sunset_hill" },
  { mood: "sea", subject: "boat", accent: "sun", aiArtId: "calm_sailboat_sea" },
  { mood: "night", subject: "moon", accent: "star", aiArtId: "night_moon_window" },
];

export function inferSceneForParagraph(
  text: string,
  sectionIndex: number,
  usedAiIds?: Set<AiIllustrationId>,
): {
  mood: IllustratedMood;
  subject: IllustratedSubject;
  accent?: IllustratedSubject;
  aiArtId: AiIllustrationId;
} {
  for (const rule of PARAGRAPH_SCENE_RULES) {
    if (rule.pattern.test(text)) {
      let aiArtId = rule.aiArtId;
      if (!aiArtId || usedAiIds?.has(aiArtId)) {
        aiArtId = resolveWatercolorArtId({
          subject: rule.subject,
          accent: rule.accent,
          mood: rule.mood,
          variantSeed: sectionIndex + (usedAiIds?.size ?? 0),
        });
      }
      usedAiIds?.add(aiArtId);
      return {
        mood: rule.mood,
        subject: rule.subject,
        accent: rule.accent,
        aiArtId,
      };
    }
  }
  const fallback = FALLBACK_SCENE_CYCLE[sectionIndex % FALLBACK_SCENE_CYCLE.length];
  usedAiIds?.add(fallback.aiArtId);
  return { ...fallback };
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json() as Promise<T>;
}

export const illustratedStoriesQuery = (
  lang: string,
  uiLang: string,
  level: "all" | IllustratedLevelCode = "all",
  search = "",
) =>
  queryOptions({
    queryKey: ["illustrated-stories", lang, uiLang, level, search],
    queryFn: () => {
      const qs = new URLSearchParams({ lang, uiLang, level, search });
      return fetchJson<IllustratedStoriesListResponse>(
        `/api/illustrated-stories?${qs.toString()}`,
      );
    },
    staleTime: Infinity,
    gcTime: 3600_000,
  });

export const illustratedStoryQuery = (lang: string, uiLang: string, id: string) =>
  queryOptions({
    queryKey: ["illustrated-story", lang, uiLang, id],
    queryFn: () =>
      fetchJson<IllustratedStoryFull>(
        `/api/illustrated-stories/${encodeURIComponent(id)}?lang=${encodeURIComponent(lang)}&uiLang=${encodeURIComponent(uiLang)}`,
      ),
    staleTime: Infinity,
    gcTime: 3600_000,
    enabled: Boolean(id),
  });

const PROGRESS_STORAGE_PREFIX = "lugha-illustrated-done-v1";

function readDoneSet(lang: string): Set<string> {
  try {
    const raw = localStorage.getItem(`${PROGRESS_STORAGE_PREFIX}:${lang}`);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((x) => typeof x === "string")) : new Set();
  } catch {
    return new Set();
  }
}

export function markIllustratedStoryDone(lang: string, storyId: string): void {
  try {
    const set = readDoneSet(lang);
    set.add(storyId);
    localStorage.setItem(`${PROGRESS_STORAGE_PREFIX}:${lang}`, JSON.stringify([...set]));
    window.dispatchEvent(new Event("lugha-sync"));
  } catch {
    // ignore storage errors
  }
}

export function useIllustratedStoryProgress(lang: string): Set<string> {
  const [doneSet, setDoneSet] = useState<Set<string>>(() => readDoneSet(lang));

  useEffect(() => {
    setDoneSet(readDoneSet(lang));
    const refresh = () => setDoneSet(readDoneSet(lang));
    window.addEventListener("lugha-sync", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("lugha-sync", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [lang]);

  return doneSet;
}
