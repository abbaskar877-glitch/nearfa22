import React from "react";

export type BookPaletteKey =
  | "terracotta"
  | "indigo"
  | "olive"
  | "teal"
  | "mustard"
  | "umber";

export type BookFrameStyle =
  | "none"
  | "hairline"
  | "double"
  | "geometric"
  | "arch"
  | "oval";

export type BookAccentStyle =
  | "clean"
  | "stars"
  | "lines"
  | "dots"
  | "waves"
  | "sprigs";

export type StoryMotifId =
  | "house"
  | "crow"
  | "pizza"
  | "penguin"
  | "watch"
  | "robot"
  | "jar"
  | "parrot"
  | "dome"
  | "kayak"
  | "violin"
  | "mango"
  | "bicycle"
  | "rain"
  | "dino"
  | "treehouse"
  | "dog"
  | "map"
  | "ferry"
  | "chess"
  | "tickets"
  | "bread"
  | "skateboard"
  | "locker"
  | "lantern"
  | "postbox"
  | "tent"
  | "elevator"
  | "goat"
  | "books"
  | "brushes"
  | "envelope"
  | "umbrella"
  | "telescope"
  | "track"
  | "acacia"
  | "gears"
  | "radio"
  | "pot"
  | "bridge"
  | "piano"
  | "camel"
  | "cat"
  | "hourglass"
  | "greenhouse"
  | "camera"
  | "clockback"
  | "skates"
  | "olive"
  | "radish"
  | "coral"
  | "bird"
  | "flame"
  | "whale"
  | "scale"
  | "dam"
  | "film"
  | "mountain"
  | "qalam"
  | "lighthouse"
  | "seal"
  | "traffic"
  | "zellige"
  | "baton"
  | "hive"
  | "train"
  | "driftwood"
  | "pencil"
  | "wind"
  | "palm"
  | "whisper"
  | "loom"
  | "caravan"
  | "plane"
  | "oud"
  | "icecore"
  | "island"
  | "inkwell"
  | "crater"
  | "portrait"
  | "stave"
  | "charcoal"
  | "aqueduct"
  | "typeblock"
  | "mirror"
  | "oculus"
  | "furrows"
  | "poppy"
  | "table"
  | "sundial"
  | "pier"
  | "blueprint"
  | "moon"
  | "castle"
  | "ship"
  | "tree";

export interface BookPalette {
  key: BookPaletteKey;
  cloth: string;
  clothDeep: string;
  ink: string;
  accentInk: string;
  frameInk: string;
  ribbon: string;
  ribbonDark: string;
  border: string;
}

export const STORY_BOOK_PALETTES: Record<BookPaletteKey, BookPalette> = {
  terracotta: {
    key: "terracotta",
    cloth: "#9B4E38",
    clothDeep: "#803D2B",
    ink: "#F3E6D1",
    accentInk: "#E6CBA8",
    frameInk: "rgba(243, 230, 209, 0.55)",
    ribbon: "#7A3928",
    ribbonDark: "#5A271A",
    border: "rgba(243, 230, 209, 0.22)",
  },
  indigo: {
    key: "indigo",
    cloth: "#364060",
    clothDeep: "#28314B",
    ink: "#F1E5CC",
    accentInk: "#DBAF6A",
    frameInk: "rgba(219, 175, 106, 0.52)",
    ribbon: "#242C45",
    ribbonDark: "#181E30",
    border: "rgba(241, 229, 204, 0.18)",
  },
  olive: {
    key: "olive",
    cloth: "#5C6648",
    clothDeep: "#485137",
    ink: "#ECE2C6",
    accentInk: "#C9C398",
    frameInk: "rgba(236, 226, 198, 0.55)",
    ribbon: "#414932",
    ribbonDark: "#2F3623",
    border: "rgba(236, 226, 198, 0.2)",
  },
  teal: {
    key: "teal",
    cloth: "#568394",
    clothDeep: "#416877",
    ink: "#EEF2EA",
    accentInk: "#214250",
    frameInk: "rgba(238, 242, 234, 0.55)",
    ribbon: "#395F6E",
    ribbonDark: "#27434E",
    border: "rgba(238, 242, 234, 0.22)",
  },
  mustard: {
    key: "mustard",
    cloth: "#B07331",
    clothDeep: "#935C22",
    ink: "#F5EDD8",
    accentInk: "#3B2615",
    frameInk: "rgba(59, 38, 21, 0.45)",
    ribbon: "#86541F",
    ribbonDark: "#633D14",
    border: "rgba(59, 38, 21, 0.24)",
  },
  umber: {
    key: "umber",
    cloth: "#5E4535",
    clothDeep: "#493426",
    ink: "#EFE3CE",
    accentInk: "#C9A57C",
    frameInk: "rgba(201, 165, 124, 0.55)",
    ribbon: "#402E22",
    ribbonDark: "#2B1E16",
    border: "rgba(239, 227, 206, 0.2)",
  },
};

export const PALETTE_ORDER: BookPaletteKey[] = [
  "terracotta",
  "indigo",
  "olive",
  "teal",
  "mustard",
  "umber",
];

const FRAME_ORDER: BookFrameStyle[] = [
  "none",
  "hairline",
  "geometric",
  "double",
  "arch",
  "oval",
];

const ACCENT_ORDER: BookAccentStyle[] = [
  "clean",
  "stars",
  "lines",
  "dots",
  "waves",
  "sprigs",
];

export interface StoryBookDesign {
  palette: BookPaletteKey;
  motif: StoryMotifId;
  frame: BookFrameStyle;
  accent: BookAccentStyle;
  mono: string;
}

/**
 * Curated bespoke printmaker design for every single one of the 111 stories in the app.
 * No two stories share the same illustration + frame + ornament combination.
 */
const STORY_DESIGN_BY_ID: Record<string, StoryBookDesign> = {
  // === A1 (18 stories) ===
  "1001": { palette: "terracotta", motif: "house", frame: "hairline", accent: "sprigs", mono: "ب" },
  "1002": { palette: "indigo", motif: "crow", frame: "oval", accent: "stars", mono: "غ" },
  "1003": { palette: "mustard", motif: "pizza", frame: "double", accent: "dots", mono: "م" },
  "1004": { palette: "teal", motif: "penguin", frame: "none", accent: "waves", mono: "ط" },
  "1005": { palette: "olive", motif: "watch", frame: "arch", accent: "lines", mono: "س" },
  "1006": { palette: "umber", motif: "robot", frame: "geometric", accent: "clean", mono: "ج" },
  "1007": { palette: "indigo", motif: "jar", frame: "oval", accent: "stars", mono: "ن" },
  "1008": { palette: "terracotta", motif: "parrot", frame: "none", accent: "sprigs", mono: "ب" },
  "1009": { palette: "indigo", motif: "dome", frame: "double", accent: "stars", mono: "ق" },
  "1010": { palette: "teal", motif: "kayak", frame: "hairline", accent: "waves", mono: "ق" },
  "1013": { palette: "umber", motif: "violin", frame: "arch", accent: "lines", mono: "د" },
  "1014": { palette: "mustard", motif: "mango", frame: "geometric", accent: "dots", mono: "م" },
  "1015": { palette: "olive", motif: "bicycle", frame: "hairline", accent: "stars", mono: "ب" },
  "1016": { palette: "teal", motif: "rain", frame: "none", accent: "lines", mono: "م" },
  "1017": { palette: "terracotta", motif: "dino", frame: "double", accent: "dots", mono: "ف" },
  "1018": { palette: "olive", motif: "treehouse", frame: "arch", accent: "sprigs", mono: "ش" },
  "1021": { palette: "umber", motif: "dog", frame: "hairline", accent: "clean", mono: "ك" },
  "1042": { palette: "mustard", motif: "map", frame: "geometric", accent: "waves", mono: "خ" },

  // === A2 (18 stories) ===
  "2001": { palette: "indigo", motif: "ferry", frame: "hairline", accent: "waves", mono: "ع" },
  "2002": { palette: "olive", motif: "chess", frame: "geometric", accent: "sprigs", mono: "ش" },
  "2003": { palette: "terracotta", motif: "tickets", frame: "none", accent: "dots", mono: "ت" },
  "2004": { palette: "mustard", motif: "bread", frame: "arch", accent: "lines", mono: "خ" },
  "2005": { palette: "umber", motif: "skateboard", frame: "double", accent: "sprigs", mono: "أ" },
  "2006": { palette: "teal", motif: "locker", frame: "hairline", accent: "clean", mono: "خ" },
  "2007": { palette: "indigo", motif: "lantern", frame: "none", accent: "stars", mono: "ف" },
  "2008": { palette: "terracotta", motif: "dog", frame: "oval", accent: "dots", mono: "ج" },
  "2009": { palette: "teal", motif: "postbox", frame: "arch", accent: "waves", mono: "ب" },
  "2010": { palette: "olive", motif: "tent", frame: "double", accent: "stars", mono: "م" },
  "2011": { palette: "umber", motif: "elevator", frame: "geometric", accent: "lines", mono: "ك" },
  "2012": { palette: "mustard", motif: "goat", frame: "none", accent: "dots", mono: "إ" },
  "2013": { palette: "terracotta", motif: "books", frame: "hairline", accent: "clean", mono: "ق" },
  "2014": { palette: "olive", motif: "brushes", frame: "oval", accent: "sprigs", mono: "ف" },
  "2015": { palette: "teal", motif: "envelope", frame: "none", accent: "lines", mono: "ط" },
  "2016": { palette: "indigo", motif: "umbrella", frame: "oval", accent: "dots", mono: "م" },
  "2017": { palette: "terracotta", motif: "telescope", frame: "geometric", accent: "stars", mono: "ت" },
  "2018": { palette: "mustard", motif: "track", frame: "none", accent: "lines", mono: "ع" },

  // === B1 (19 stories) ===
  "0052": { palette: "umber", motif: "acacia", frame: "geometric", accent: "sprigs", mono: "س" },
  "3001": { palette: "indigo", motif: "gears", frame: "double", accent: "dots", mono: "س" },
  "3002": { palette: "teal", motif: "radio", frame: "none", accent: "waves", mono: "ر" },
  "3003": { palette: "olive", motif: "pot", frame: "oval", accent: "lines", mono: "ط" },
  "3004": { palette: "umber", motif: "bridge", frame: "hairline", accent: "lines", mono: "ج" },
  "3005": { palette: "terracotta", motif: "piano", frame: "double", accent: "clean", mono: "خ" },
  "3006": { palette: "mustard", motif: "camel", frame: "geometric", accent: "stars", mono: "ج" },
  "3007": { palette: "indigo", motif: "cat", frame: "arch", accent: "clean", mono: "ق" },
  "3008": { palette: "terracotta", motif: "hourglass", frame: "hairline", accent: "dots", mono: "ت" },
  "3009": { palette: "olive", motif: "greenhouse", frame: "arch", accent: "sprigs", mono: "د" },
  "3010": { palette: "teal", motif: "ship", frame: "none", accent: "waves", mono: "ق" },
  "3011": { palette: "umber", motif: "camera", frame: "hairline", accent: "clean", mono: "ص" },
  "3012": { palette: "mustard", motif: "clockback", frame: "geometric", accent: "dots", mono: "س" },
  "3013": { palette: "indigo", motif: "skates", frame: "hairline", accent: "stars", mono: "ت" },
  "3014": { palette: "olive", motif: "olive", frame: "oval", accent: "sprigs", mono: "ز" },
  "3015": { palette: "teal", motif: "radish", frame: "oval", accent: "stars", mono: "ف" },
  "3016": { palette: "terracotta", motif: "chess", frame: "double", accent: "lines", mono: "ن" },
  "3017": { palette: "teal", motif: "coral", frame: "none", accent: "waves", mono: "م" },
  "3018": { palette: "umber", motif: "envelope", frame: "double", accent: "lines", mono: "ر" },

  // === B2 (20 stories) ===
  "0072": { palette: "mustard", motif: "bird", frame: "geometric", accent: "dots", mono: "ن" },
  "0262": { palette: "terracotta", motif: "flame", frame: "hairline", accent: "clean", mono: "م" },
  "4001": { palette: "umber", motif: "violin", frame: "double", accent: "clean", mono: "ك" },
  "4002": { palette: "indigo", motif: "whale", frame: "none", accent: "waves", mono: "ح" },
  "4003": { palette: "mustard", motif: "scale", frame: "geometric", accent: "sprigs", mono: "ز" },
  "4004": { palette: "teal", motif: "dam", frame: "hairline", accent: "lines", mono: "س" },
  "4005": { palette: "umber", motif: "film", frame: "double", accent: "dots", mono: "ف" },
  "4006": { palette: "indigo", motif: "mountain", frame: "hairline", accent: "stars", mono: "ج" },
  "4007": { palette: "olive", motif: "qalam", frame: "geometric", accent: "clean", mono: "خ" },
  "4008": { palette: "teal", motif: "lighthouse", frame: "arch", accent: "waves", mono: "م" },
  "4009": { palette: "terracotta", motif: "seal", frame: "double", accent: "clean", mono: "ع" },
  "4010": { palette: "indigo", motif: "traffic", frame: "none", accent: "dots", mono: "م" },
  "4011": { palette: "teal", motif: "zellige", frame: "geometric", accent: "clean", mono: "ف" },
  "4012": { palette: "umber", motif: "baton", frame: "none", accent: "lines", mono: "ع" },
  "4013": { palette: "mustard", motif: "hive", frame: "oval", accent: "dots", mono: "ن" },
  "4014": { palette: "olive", motif: "train", frame: "hairline", accent: "lines", mono: "ق" },
  "4015": { palette: "teal", motif: "rain", frame: "double", accent: "waves", mono: "ق" },
  "4016": { palette: "umber", motif: "driftwood", frame: "none", accent: "sprigs", mono: "ن" },
  "4017": { palette: "terracotta", motif: "pencil", frame: "hairline", accent: "lines", mono: "ط" },
  "4018": { palette: "olive", motif: "wind", frame: "none", accent: "lines", mono: "ر" },

  // === C1 (18 stories) ===
  "5001": { palette: "umber", motif: "books", frame: "arch", accent: "lines", mono: "ر" },
  "5002": { palette: "indigo", motif: "radio", frame: "oval", accent: "dots", mono: "ص" },
  "5003": { palette: "indigo", motif: "moon", frame: "geometric", accent: "stars", mono: "ف" },
  "5004": { palette: "olive", motif: "tree", frame: "double", accent: "sprigs", mono: "ن" },
  "5005": { palette: "terracotta", motif: "palm", frame: "hairline", accent: "waves", mono: "و" },
  "5006": { palette: "teal", motif: "icecore", frame: "hairline", accent: "dots", mono: "ب" },
  "5007": { palette: "umber", motif: "qalam", frame: "double", accent: "clean", mono: "ر" },
  "5008": { palette: "mustard", motif: "whisper", frame: "oval", accent: "lines", mono: "هـ" },
  "5009": { palette: "terracotta", motif: "loom", frame: "geometric", accent: "dots", mono: "س" },
  "5010": { palette: "indigo", motif: "chess", frame: "none", accent: "clean", mono: "ش" },
  "5011": { palette: "teal", motif: "coral", frame: "oval", accent: "waves", mono: "أ" },
  "5012": { palette: "umber", motif: "blueprint", frame: "hairline", accent: "clean", mono: "م" },
  "5013": { palette: "mustard", motif: "caravan", frame: "none", accent: "stars", mono: "ق" },
  "5014": { palette: "olive", motif: "bridge", frame: "double", accent: "clean", mono: "ت" },
  "5015": { palette: "terracotta", motif: "plane", frame: "none", accent: "lines", mono: "ر" },
  "5016": { palette: "umber", motif: "oud", frame: "oval", accent: "clean", mono: "ع" },
  "5017": { palette: "teal", motif: "icecore", frame: "double", accent: "lines", mono: "ج" },
  "5018": { palette: "mustard", motif: "hourglass", frame: "geometric", accent: "clean", mono: "ز" },

  // === C2 (18 stories) ===
  "6001": { palette: "umber", motif: "island", frame: "geometric", accent: "waves", mono: "خ" },
  "6002": { palette: "indigo", motif: "inkwell", frame: "none", accent: "clean", mono: "م" },
  "6003": { palette: "olive", motif: "scale", frame: "hairline", accent: "clean", mono: "م" },
  "6004": { palette: "terracotta", motif: "crater", frame: "oval", accent: "stars", mono: "م" },
  "6005": { palette: "mustard", motif: "portrait", frame: "double", accent: "clean", mono: "م" },
  "6006": { palette: "indigo", motif: "stave", frame: "none", accent: "clean", mono: "ص" },
  "6007": { palette: "umber", motif: "charcoal", frame: "hairline", accent: "dots", mono: "هـ" },
  "6008": { palette: "teal", motif: "lighthouse", frame: "geometric", accent: "waves", mono: "م" },
  "6009": { palette: "olive", motif: "aqueduct", frame: "arch", accent: "waves", mono: "م" },
  "6010": { palette: "terracotta", motif: "violin", frame: "none", accent: "lines", mono: "و" },
  "6011": { palette: "umber", motif: "typeblock", frame: "double", accent: "clean", mono: "ط" },
  "6012": { palette: "indigo", motif: "mirror", frame: "hairline", accent: "clean", mono: "ش" },
  "6013": { palette: "mustard", motif: "oculus", frame: "arch", accent: "sprigs", mono: "ق" },
  "6014": { palette: "olive", motif: "furrows", frame: "geometric", accent: "lines", mono: "خ" },
  "6015": { palette: "teal", motif: "poppy", frame: "oval", accent: "sprigs", mono: "ر" },
  "6016": { palette: "terracotta", motif: "table", frame: "hairline", accent: "clean", mono: "ص" },
  "6017": { palette: "mustard", motif: "sundial", frame: "oval", accent: "lines", mono: "ز" },
  "6018": { palette: "teal", motif: "pier", frame: "none", accent: "waves", mono: "ذ" },
};

const KEYWORD_MOTIFS: Array<[RegExp, StoryMotifId]> = [
  [/بيتزا|pizza/i, "pizza"],
  [/بطريق|penguin/i, "penguin"],
  [/روبوت|robot/i, "robot"],
  [/ببغاء|parrot/i, "parrot"],
  [/غراب|crow|bird|طائر|عصفور/i, "crow"],
  [/ديناصور|dino|pancake|فطائر/i, "dino"],
  [/قارب|kayak|boat|بحر|sea|ocean|ship|محيط|ميناء/i, "ship"],
  [/كمان|violin/i, "violin"],
  [/عود|oud|guitar/i, "oud"],
  [/بيانو|piano/i, "piano"],
  [/شطرنج|chess/i, "chess"],
  [/مظل|umbrella/i, "umbrella"],
  [/خريطة|map|atlas|compass/i, "map"],
  [/منارة|lighthouse/i, "lighthouse"],
  [/قطار|train|station|محطة/i, "train"],
  [/جسر|bridge/i, "bridge"],
  [/ساعة|watch|clock|time|زمن/i, "watch"],
  [/مطر|rain|سحاب|cloud/i, "rain"],
  [/ثلج|snow|ice|جليد|winter/i, "icecore"],
  [/نجم|star|moon|قمر|ليل|night|فلك|astron/i, "moon"],
  [/شجرة|forest|غابة|حديقة|garden|tree/i, "tree"],
  [/نخلة|palm|oasis|واحة/i, "palm"],
  [/جمل|camel|desert|صحراء|رمال|sand|dune/i, "camel"],
  [/قلعة|castle|fort|قصر/i, "castle"],
  [/كلب|dog/i, "dog"],
  [/قط|cat/i, "cat"],
  [/رسالة|letter|envelope|بريد|mail|post/i, "envelope"],
  [/كتاب|مكتبة|book|library|dictionary|قاموس|رواي/i, "books"],
  [/خبز|baker|bread|مخبز|فرن/i, "bread"],
  [/قهوة|شاي|tea|coffee|kitchen|مطبخ|طاه/i, "pot"],
  [/قبة|dome|planetarium|مرصد/i, "dome"],
  [/فانوس|lantern|ضوء|light|مصبح/i, "lantern"],
  [/جبل|mountain|hill|تل/i, "mountain"],
  [/حيتان|حوت|whale/i, "whale"],
  [/مرجان|coral|reef/i, "coral"],
  [/نحل|bee|hive|عسل|honey/i, "hive"],
  [/راديو|radio|إذاعة|signal/i, "radio"],
  [/بيت|منزل|home|house|غرفة|room/i, "house"],
  [/زيتون|olive/i, "olive"],
  [/تذكرة|ticket/i, "tickets"],
  [/خيمة|tent|camp|مخيم/i, "tent"],
  [/دراجة|bicycle/i, "bicycle"],
  [/قلم|pencil|خط|callig|ink|حبر/i, "qalam"],
  [/عداء|runner|track/i, "track"],
  [/تلسكوب|telescope/i, "telescope"],
  [/كاميرا|photo|مصور|فيلم|film/i, "camera"],
  [/خزف|ceramic|زليج/i, "zellige"],
  [/عدالة|court|scale|ميزان/i, "scale"],
  [/سفينة|ferry|عبّارة/i, "ferry"],
];

function hashSeed(seed: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

function extractArabicMono(text: string): string {
  const clean = text
    .replace(/[^\p{L}\s]/gu, " ")
    .replace(/\bال/gu, "")
    .trim();
  const first = clean.split(/\s+/)[0] || "ق";
  const chars = Array.from(first);
  return chars[0] || "ق";
}

export function resolveStoryBookDesign(
  id: string,
  title: string,
  alt: string,
): StoryBookDesign {
  const direct = STORY_DESIGN_BY_ID[String(id)];
  if (direct) {
    // Normalize any accidental accent token
    const safeAccent: BookAccentStyle = ACCENT_ORDER.includes(direct.accent)
      ? direct.accent
      : "clean";
    return { ...direct, accent: safeAccent };
  }

  const h = hashSeed(`${id}:${title}:${alt}`);
  const combined = `${title} ${alt}`;
  let motif: StoryMotifId | null = null;
  for (const [re, m] of KEYWORD_MOTIFS) {
    if (re.test(combined)) {
      motif = m;
      break;
    }
  }
  if (!motif) {
    const fallbackPool: StoryMotifId[] = [
      "tree",
      "moon",
      "ship",
      "castle",
      "camel",
      "books",
      "lantern",
      "watch",
      "map",
      "bird",
      "qalam",
      "lighthouse",
    ];
    motif = fallbackPool[h % fallbackPool.length];
  }

  return {
    palette: PALETTE_ORDER[h % PALETTE_ORDER.length],
    motif,
    frame: FRAME_ORDER[(h >>> 3) % FRAME_ORDER.length],
    accent: ACCENT_ORDER[(h >>> 6) % ACCENT_ORDER.length],
    mono: extractArabicMono(alt || title),
  };
}

/* === Subtle Classical Bookplate Frame Layer === */
export function StoryBookFrame({
  style,
  stroke,
}: {
  style: BookFrameStyle;
  stroke: string;
}) {
  if (style === "none") return null;

  if (style === "hairline") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 120 160"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 size-full"
      >
        <rect
          x="6"
          y="6"
          width="108"
          height="148"
          rx="1.5"
          fill="none"
          stroke={stroke}
          strokeWidth="0.9"
        />
      </svg>
    );
  }

  if (style === "double") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 120 160"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 size-full"
      >
        <rect x="5" y="5" width="110" height="150" rx="1" fill="none" stroke={stroke} strokeWidth="0.9" />
        <rect x="8.5" y="8.5" width="103" height="143" rx="0.5" fill="none" stroke={stroke} strokeWidth="0.55" opacity="0.7" />
        <circle cx="8.5" cy="8.5" r="1.4" fill={stroke} />
        <circle cx="111.5" cy="8.5" r="1.4" fill={stroke} />
        <circle cx="8.5" cy="151.5" r="1.4" fill={stroke} />
        <circle cx="111.5" cy="151.5" r="1.4" fill={stroke} />
      </svg>
    );
  }

  if (style === "geometric") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 120 160"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 size-full"
      >
        <rect x="5" y="5" width="110" height="150" fill="none" stroke={stroke} strokeWidth="0.9" />
        <rect x="9.5" y="9.5" width="101" height="141" fill="none" stroke={stroke} strokeWidth="0.8" strokeDasharray="3 2.2" />
        {/* Tiny corner stamped asterisks */}
        <path d="M5 5 L9.5 9.5 M115 5 L110.5 9.5 M5 155 L9.5 150.5 M115 155 L110.5 150.5" stroke={stroke} strokeWidth="0.8" />
        <rect x="6" y="6" width="2.4" height="2.4" fill={stroke} />
        <rect x="111.6" y="6" width="2.4" height="2.4" fill={stroke} />
        <rect x="6" y="151.6" width="2.4" height="2.4" fill={stroke} />
        <rect x="111.6" y="151.6" width="2.4" height="2.4" fill={stroke} />
      </svg>
    );
  }

  if (style === "arch") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 120 160"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 size-full"
      >
        <path
          d="M9 152 L9 54 C9 20 32 7 60 7 C88 7 111 20 111 54 L111 152 Z"
          fill="none"
          stroke={stroke}
          strokeWidth="1"
        />
        <line x1="9" y1="149" x2="111" y2="149" stroke={stroke} strokeWidth="0.55" opacity="0.7" />
      </svg>
    );
  }

  // oval
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 120 160"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 size-full"
    >
      <rect x="6" y="6" width="108" height="148" fill="none" stroke={stroke} strokeWidth="0.55" opacity="0.48" />
      <ellipse
        cx="60"
        cy="103"
        rx="44"
        ry="37"
        fill="none"
        stroke={stroke}
        strokeWidth="0.95"
        strokeDasharray="2 1.8"
      />
    </svg>
  );
}

/* === Minimal Woodcut Ornament Scatter Behind Central Illustration === */
function AccentMarks({
  accent,
  ink,
  secondary,
}: {
  accent: BookAccentStyle;
  ink: string;
  secondary: string;
}) {
  if (accent === "clean") return null;
  if (accent === "stars") {
    return (
      <g fill={secondary} opacity="0.78">
        <path d="M18 16 L19.2 19 L22.2 20 L19.2 21 L18 24 L16.8 21 L13.8 20 L16.8 19 Z" />
        <path d="M98 12 L99 14.5 L101.5 15.3 L99 16.2 L98 18.7 L97 16.2 L94.5 15.3 L97 14.5 Z" />
        <circle cx="34" cy="10" r="1.2" />
        <circle cx="84" cy="22" r="1.1" />
        <circle cx="104" cy="36" r="1" />
        <circle cx="14" cy="39" r="1" />
      </g>
    );
  }
  if (accent === "lines") {
    return (
      <g stroke={ink} strokeWidth="0.85" strokeLinecap="round" opacity="0.28">
        <line x1="8" y1="14" x2="28" y2="14" />
        <line x1="90" y1="18" x2="112" y2="18" />
        <line x1="12" y1="74" x2="108" y2="74" />
      </g>
    );
  }
  if (accent === "dots") {
    return (
      <g fill={ink} opacity="0.34">
        <circle cx="14" cy="18" r="1.2" />
        <circle cx="22" cy="12" r="0.9" />
        <circle cx="102" cy="18" r="1.2" />
        <circle cx="96" cy="26" r="0.9" />
        <circle cx="16" cy="60" r="1" />
        <circle cx="104" cy="58" r="1" />
      </g>
    );
  }
  if (accent === "waves") {
    return (
      <g fill="none" stroke={ink} strokeWidth="1" strokeLinecap="round" opacity="0.32">
        <path d="M6 70 Q18 65 30 70 T54 70 T78 70 T102 70 T116 68" />
        <path d="M8 75 Q20 71 32 75 T56 75 T80 75 T104 75 T114 74" />
      </g>
    );
  }
  // sprigs
  return (
    <g fill="none" stroke={secondary} strokeWidth="1" strokeLinecap="round" opacity="0.58">
      <path d="M12 64 Q18 52 24 44" />
      <path d="M16 56 L11 52 M20 50 L24 52" />
      <path d="M108 64 Q102 52 96 44" />
      <path d="M104 56 L109 52 M100 50 L96 52" />
    </g>
  );
}

/* === Hand-Carved Linocut / Woodcut Central Illustrations (viewBox 0 0 120 82) === */
function MotifIllustration({
  motif,
  ink,
  secondary,
  cloth,
}: {
  motif: StoryMotifId;
  ink: string;
  secondary: string;
  cloth: string;
}) {
  switch (motif) {
    case "house":
      return (
        <g>
          <path d="M10 68 Q40 60 60 66 T110 65" stroke={ink} strokeWidth="1.6" fill="none" />
          <path d="M36 66 L36 38 L60 20 L84 38 L84 66 Z" fill={ink} />
          <path d="M30 40 L60 15 L90 40" stroke={secondary} strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <path d="M53 66 L53 49 C53 44 67 44 67 49 L67 66 Z" fill={cloth} />
          <circle cx="63" cy="57" r="1.4" fill={ink} />
          <rect x="42" y="42" width="7" height="7" fill={cloth} />
          <rect x="71" y="42" width="7" height="7" fill={cloth} />
          <path d="M74 28 L74 18 L80 18 L80 33" fill={secondary} />
          <path d="M57 66 Q54 74 44 78" stroke={ink} strokeWidth="2.6" fill="none" strokeLinecap="round" />
        </g>
      );

    case "crow":
      return (
        <g>
          <ellipse cx="60" cy="64" rx="34" ry="8" fill="none" stroke={ink} strokeWidth="1.6" />
          <ellipse cx="60" cy="64" rx="22" ry="4.5" fill="none" stroke={secondary} strokeWidth="1.2" />
          <path d="M40 50 C42 36 52 28 62 28 C67 22 76 22 80 28 L88 29 L81 33 C80 42 73 50 60 54 L46 58 L33 62 L38 52 Z" fill={ink} />
          <circle cx="74" cy="27.5" r="1.6" fill={cloth} />
          <circle cx="60" cy="58" r="2.6" fill={secondary} />
          <path d="M52 64 L52 69 M68 64 L68 69" stroke={ink} strokeWidth="1.2" />
        </g>
      );

    case "pizza":
      return (
        <g>
          <path d="M60 12 L94 64 Q60 76 26 64 Z" fill={ink} />
          <path d="M29 61 Q60 71 91 61" stroke={secondary} strokeWidth="5" fill="none" strokeLinecap="round" />
          <circle cx="52" cy="48" r="5" fill={cloth} />
          <circle cx="69" cy="46" r="4.5" fill={cloth} />
          <circle cx="60" cy="31" r="3.6" fill={cloth} />
          <path d="M48 61 Q54 55 58 59" stroke={secondary} strokeWidth="1.5" fill="none" />
          <path d="M22 18 L44 26" stroke={secondary} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M98 20 L80 28" stroke={secondary} strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );

    case "penguin":
      return (
        <g>
          <path d="M10 68 Q60 62 110 68" stroke={ink} strokeWidth="1.8" fill="none" />
          {/* Curved palm */}
          <path d="M84 67 Q78 40 68 22" stroke={ink} strokeWidth="4.2" fill="none" strokeLinecap="round" />
          <path d="M68 22 Q54 18 48 28 M68 22 Q68 10 82 14 M68 22 Q86 18 92 29 M68 22 Q78 30 88 34" stroke={ink} strokeWidth="2.8" fill="none" strokeLinecap="round" />
          {/* Penguin */}
          <ellipse cx="38" cy="52" rx="10" ry="15" fill={ink} />
          <ellipse cx="40" cy="54" rx="5.5" ry="10.5" fill={cloth} />
          <circle cx="38" cy="35" r="7.5" fill={ink} />
          <path d="M44 34 L52 36 L44 38.5 Z" fill={secondary} />
          <circle cx="40.5" cy="34" r="1.2" fill={cloth} />
        </g>
      );

    case "watch":
    case "clockback":
      return (
        <g>
          <path d="M53 13 L67 13 M60 13 L60 19" stroke={ink} strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="60" cy="46" r="26" fill={ink} />
          <circle cx="60" cy="46" r="21" fill={cloth} />
          <circle cx="60" cy="46" r="18.5" fill="none" stroke={ink} strokeWidth="1" strokeDasharray="2 3" />
          {motif === "clockback" ? (
            <>
              <path d="M60 46 L48 38 M60 46 L68 32" stroke={ink} strokeWidth="2.6" strokeLinecap="round" />
              <path d="M40 30 A24 24 0 0 0 40 62" fill="none" stroke={secondary} strokeWidth="1.4" strokeDasharray="3 2" />
            </>
          ) : (
            <path d="M60 46 L60 31 M60 46 L72 52" stroke={ink} strokeWidth="2.6" strokeLinecap="round" />
          )}
          <circle cx="60" cy="46" r="2.8" fill={secondary} />
        </g>
      );

    case "robot":
      return (
        <g>
          <line x1="60" y1="12" x2="60" y2="21" stroke={ink} strokeWidth="2.2" />
          <circle cx="60" cy="11" r="2.8" fill={secondary} />
          <rect x="44" y="21" width="32" height="22" rx="3" fill={ink} />
          <circle cx="53" cy="31" r="3" fill={cloth} />
          <circle cx="67" cy="31" r="3" fill={cloth} />
          <line x1="52" y1="38" x2="68" y2="38" stroke={cloth} strokeWidth="1.8" />
          <rect x="40" y="45" width="40" height="23" rx="2" fill={ink} />
          <rect x="48" y="51" width="24" height="10" fill={cloth} />
          {/* Two little socks */}
          <path d="M24 44 L24 62 L32 62 L32 66 L20 66 L20 44 Z" fill={secondary} />
          <path d="M96 44 L96 62 L88 62 L88 66 L100 66 L100 44 Z" fill={secondary} />
        </g>
      );

    case "jar":
      return (
        <g>
          <rect x="46" y="13" width="28" height="7" rx="1.5" fill={secondary} />
          <path d="M44 22 L76 22 L82 32 L82 64 C82 68 78 70 74 70 L46 70 C42 70 38 68 38 64 L38 32 Z" fill="none" stroke={ink} strokeWidth="2.4" />
          <path d="M60 36 L60 56 M50 46 L70 46 M53 39 L67 53 M67 39 L53 53" stroke={ink} strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="48" cy="34" r="2" fill={secondary} />
          <circle cx="72" cy="58" r="2.2" fill={secondary} />
          <circle cx="47" cy="58" r="1.5" fill={ink} />
        </g>
      );

    case "parrot":
      return (
        <g>
          <path d="M22 65 Q60 69 98 65" stroke={secondary} strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <path d="M52 66 C48 48 52 28 65 20 C74 16 80 22 76 30 C71 39 68 50 64 66 Z" fill={ink} />
          <path d="M74 22 C83 22 84 29 77 32 Z" fill={secondary} />
          <circle cx="69" cy="24.5" r="1.6" fill={cloth} />
          <path d="M56 38 Q64 46 58 60" stroke={cloth} strokeWidth="1.8" fill="none" />
          <circle cx="34" cy="59" r="5" fill={secondary} />
          <circle cx="42" cy="60" r="4" fill={ink} />
        </g>
      );

    case "dome":
    case "oculus":
      return (
        <g>
          <path d="M18 66 L18 48 C18 24 38 14 60 14 C82 14 102 24 102 48 L102 66 Z" fill="none" stroke={ink} strokeWidth="2.2" />
          <line x1="14" y1="66" x2="106" y2="66" stroke={ink} strokeWidth="2.6" />
          <ellipse cx="60" cy="18" rx="9" ry="4" fill={secondary} />
          {motif === "oculus" ? (
            <path d="M60 22 L42 66 M60 22 L72 66" stroke={secondary} strokeWidth="1.4" strokeDasharray="3 2" />
          ) : (
            <g fill={ink}>
              <circle cx="40" cy="40" r="1.8" />
              <circle cx="60" cy="34" r="2.2" />
              <circle cx="80" cy="42" r="1.7" />
              <path d="M40 40 L60 34 L80 42 L68 54" fill="none" stroke={secondary} strokeWidth="1" />
            </g>
          )}
        </g>
      );

    case "kayak":
    case "ship":
      return (
        <g>
          <path d="M8 62 Q22 54 36 62 T64 62 T92 62 T114 60" stroke={ink} strokeWidth="2" fill="none" />
          <path d="M14 69 Q30 62 46 69 T78 69 T108 67" stroke={secondary} strokeWidth="1.6" fill="none" />
          {motif === "kayak" ? (
            <g>
              <path d="M18 52 Q60 64 102 48 L92 58 Q60 67 28 59 Z" fill={ink} />
              <line x1="40" y1="40" x2="80" y2="54" stroke={secondary} strokeWidth="2.2" strokeLinecap="round" />
            </g>
          ) : (
            <g>
              <path d="M32 48 Q60 58 88 46 L80 56 Q60 63 40 56 Z" fill={ink} />
              <path d="M60 48 L60 15 L84 42 Z" fill={ink} />
              <path d="M56 48 L56 22 L38 44 Z" fill={secondary} />
            </g>
          )}
        </g>
      );

    case "violin":
      return (
        <g>
          <path d="M60 11 L60 28" stroke={ink} strokeWidth="3.4" strokeLinecap="round" />
          <circle cx="60" cy="11" r="3" fill={secondary} />
          <path d="M60 27 C46 27 42 36 47 42 C51 46 47 50 43 54 C38 61 44 71 60 71 C76 71 82 61 77 54 C73 50 69 46 73 42 C78 36 74 27 60 27 Z" fill={ink} />
          <path d="M53 49 Q51 55 54 60 M67 49 Q69 55 66 60" stroke={cloth} strokeWidth="1.7" fill="none" strokeLinecap="round" />
          <line x1="59" y1="16" x2="59" y2="66" stroke={cloth} strokeWidth="0.9" />
          <line x1="61" y1="16" x2="61" y2="66" stroke={cloth} strokeWidth="0.9" />
        </g>
      );

    case "mango":
      return (
        <g>
          <path d="M66 20 C44 16 32 34 38 54 C42 66 58 70 72 60 C84 51 86 24 66 20 Z" fill={ink} />
          <path d="M64 20 Q68 12 78 14 Q74 20 66 22" fill={secondary} />
          <circle cx="80" cy="52" r="10" fill="none" stroke={cloth} strokeWidth="3" />
          <circle cx="80" cy="52" r="10" fill="none" stroke={secondary} strokeWidth="1.8" />
          <line x1="87" y1="59" x2="96" y2="68" stroke={secondary} strokeWidth="2.6" strokeLinecap="round" />
        </g>
      );

    case "bicycle":
      return (
        <g>
          <circle cx="34" cy="54" r="14" fill="none" stroke={ink} strokeWidth="2.4" />
          <circle cx="86" cy="54" r="14" fill="none" stroke={ink} strokeWidth="2.4" />
          <path d="M34 54 L54 34 L76 34 L86 54 M54 34 L62 54 L86 54 M50 34 L58 34 M74 30 L80 30 L76 34" stroke={ink} strokeWidth="2.1" fill="none" strokeLinecap="round" />
          <rect x="26" y="25" width="22" height="14" fill={secondary} />
          <path d="M26 25 L37 33 L48 25" fill="none" stroke={cloth} strokeWidth="1.4" />
        </g>
      );

    case "rain":
      return (
        <g>
          <path d="M30 30 C26 20 38 12 49 18 C56 9 74 11 78 21 C90 21 94 34 84 36 L34 36 Z" fill={ink} />
          <g stroke={secondary} strokeWidth="1.8" strokeLinecap="round">
            <line x1="36" y1="43" x2="30" y2="58" />
            <line x1="50" y1="45" x2="44" y2="62" />
            <line x1="64" y1="43" x2="58" y2="60" />
            <line x1="78" y1="45" x2="72" y2="62" />
          </g>
          <ellipse cx="52" cy="68" rx="34" ry="5" fill="none" stroke={ink} strokeWidth="1.3" />
        </g>
      );

    case "dino":
      return (
        <g>
          <ellipse cx="60" cy="60" rx="38" ry="10" fill={ink} />
          <ellipse cx="60" cy="58" rx="30" ry="6.5" fill={cloth} />
          <path d="M40 56 C40 44 48 38 56 38 C64 38 66 26 74 22 C80 20 84 26 78 30 C74 32 72 42 74 56 Z" fill={secondary} />
          <circle cx="75" cy="25" r="1.2" fill={cloth} />
        </g>
      );

    case "treehouse":
    case "tree":
      return (
        <g>
          <path d="M60 70 L60 38 M60 52 L44 38 M60 48 L76 34" stroke={ink} strokeWidth="3.6" strokeLinecap="round" fill="none" />
          <path d="M60 12 C42 12 28 24 32 38 C24 44 30 56 44 52 C52 58 70 58 78 52 C92 56 96 42 88 36 C92 22 76 12 60 12 Z" fill={ink} opacity="0.92" />
          {motif === "treehouse" ? (
            <g>
              <rect x="48" y="30" width="24" height="16" fill={cloth} />
              <path d="M44 30 L60 20 L76 30 Z" fill={secondary} />
              <line x1="56" y1="46" x2="56" y2="70" stroke={secondary} strokeWidth="1.6" />
              <line x1="64" y1="46" x2="64" y2="70" stroke={secondary} strokeWidth="1.6" />
              <path d="M56 52 L64 52 M56 58 L64 58 M56 64 L64 64" stroke={secondary} strokeWidth="1.3" />
            </g>
          ) : (
            <path d="M60 70 Q56 76 36 78" stroke={secondary} strokeWidth="2.8" fill="none" strokeLinecap="round" />
          )}
        </g>
      );

    case "dog":
      return (
        <g>
          <path d="M22 68 L22 30 C22 18 42 14 60 14 C78 14 98 18 98 30 L98 68" fill="none" stroke={secondary} strokeWidth="2" />
          <path d="M44 68 L44 50 C44 42 50 38 56 38 C56 32 60 26 68 28 C72 28 74 32 78 33 L78 39 L70 41 L70 54 L76 68 Z" fill={ink} />
          <circle cx="67" cy="33" r="1.4" fill={cloth} />
          <path d="M44 60 Q32 54 34 44" stroke={ink} strokeWidth="2.4" fill="none" strokeLinecap="round" />
        </g>
      );

    case "map":
    case "island":
      return (
        <g>
          <path d="M18 22 L46 16 L74 22 L102 16 L102 64 L74 70 L46 64 L18 70 Z" fill={ink} />
          <path d="M46 16 L46 64 M74 22 L74 70" stroke={cloth} strokeWidth="1.5" />
          {motif === "island" ? (
            <ellipse cx="60" cy="43" rx="14" ry="11" fill={cloth} />
          ) : (
            <g>
              <circle cx="60" cy="43" r="12" fill="none" stroke={cloth} strokeWidth="1.6" />
              <path d="M60 29 L63 43 L60 57 L57 43 Z" fill={secondary} />
              <path d="M46 43 L60 40 L74 43 L60 46 Z" fill={cloth} />
            </g>
          )}
        </g>
      );

    case "ferry":
      return (
        <g>
          <path d="M8 38 Q30 22 52 34 T112 30" stroke={secondary} strokeWidth="1.6" fill="none" />
          <path d="M24 54 L96 54 L88 64 L32 64 Z" fill={ink} />
          <rect x="34" y="40" width="48" height="14" fill={ink} />
          <rect x="44" y="30" width="22" height="10" fill={secondary} />
          <rect x="40" y="44" width="6" height="5" fill={cloth} />
          <rect x="52" y="44" width="6" height="5" fill={cloth} />
          <rect x="64" y="44" width="6" height="5" fill={cloth} />
          <path d="M12 70 Q60 64 108 70" stroke={ink} strokeWidth="1.6" fill="none" />
        </g>
      );

    case "chess":
      return (
        <g>
          <rect x="26" y="48" width="68" height="18" fill={ink} />
          <path d="M26 57 L94 57 M43 48 L43 66 M60 48 L60 66 M77 48 L77 66" stroke={cloth} strokeWidth="1.8" />
          {/* Sculpted chess king / rook */}
          <path d="M52 48 L54 34 L49 26 L53 20 L60 22 L67 20 L71 26 L66 34 L68 48 Z" fill={secondary} />
          <path d="M60 12 L60 21 M56 15 L64 15" stroke={secondary} strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );

    case "tickets":
      return (
        <g>
          <g transform="rotate(-10 54 44)">
            <rect x="24" y="28" width="58" height="28" rx="2" fill={secondary} />
            <circle cx="24" cy="42" r="4" fill={cloth} />
            <circle cx="82" cy="42" r="4" fill={cloth} />
            <line x1="36" y1="42" x2="70" y2="42" stroke={cloth} strokeWidth="1.4" strokeDasharray="3 2" />
          </g>
          <g transform="rotate(8 66 48)">
            <rect x="38" y="34" width="58" height="28" rx="2" fill={ink} />
            <circle cx="38" cy="48" r="4" fill={cloth} />
            <circle cx="96" cy="48" r="4" fill={cloth} />
            <line x1="50" y1="48" x2="84" y2="48" stroke={cloth} strokeWidth="1.6" />
          </g>
        </g>
      );

    case "bread":
      return (
        <g>
          <ellipse cx="60" cy="52" rx="36" ry="18" fill={ink} />
          <path d="M40 44 Q48 52 46 60 M58 38 Q64 48 62 60 M76 42 Q80 50 78 58" stroke={cloth} strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d="M22 24 Q42 18 60 28" stroke={secondary} strokeWidth="2" fill="none" />
          <ellipse cx="32" cy="20" rx="4" ry="2" transform="rotate(-20 32 20)" fill={secondary} />
          <ellipse cx="44" cy="20" rx="4" ry="2" transform="rotate(-10 44 20)" fill={secondary} />
        </g>
      );

    case "skateboard":
      return (
        <g>
          <rect x="44" y="12" width="32" height="58" rx="16" fill={ink} />
          <path d="M52 22 C56 36 52 50 56 62 M68 20 C64 34 68 48 64 60" stroke={cloth} strokeWidth="1.4" fill="none" />
          <rect x="48" y="25" width="24" height="3" fill={secondary} />
          <rect x="48" y="54" width="24" height="3" fill={secondary} />
        </g>
      );

    case "locker":
      return (
        <g>
          <rect x="38" y="12" width="44" height="58" rx="2" fill="none" stroke={ink} strokeWidth="2.4" />
          <line x1="46" y1="22" x2="74" y2="22" stroke={ink} strokeWidth="2" />
          <line x1="46" y1="27" x2="74" y2="27" stroke={ink} strokeWidth="2" />
          <line x1="46" y1="32" x2="74" y2="32" stroke={ink} strokeWidth="2" />
          <path d="M62 46 C62 40 70 40 70 46" fill="none" stroke={secondary} strokeWidth="2" />
          <rect x="60" y="46" width="12" height="11" rx="1.5" fill={secondary} />
        </g>
      );

    case "lantern":
      return (
        <g>
          <path d="M60 10 L60 18" stroke={secondary} strokeWidth="2" />
          <path d="M46 24 L74 24 L70 18 L50 18 Z" fill={ink} />
          <path d="M44 26 L76 26 L72 56 L48 56 Z" fill={ink} />
          <path d="M52 30 L68 30 L65 52 L55 52 Z" fill={cloth} />
          <path d="M60 36 C64 41 64 47 60 49 C56 47 56 41 60 36 Z" fill={secondary} />
          <path d="M42 56 L78 56 L74 62 L46 62 Z" fill={ink} />
          <path d="M18 70 Q60 64 102 72" stroke={secondary} strokeWidth="1.5" fill="none" />
        </g>
      );

    case "postbox":
      return (
        <g>
          <rect x="42" y="24" width="36" height="34" rx="4" fill={ink} />
          <line x1="60" y1="58" x2="60" y2="72" stroke={ink} strokeWidth="4" />
          <rect x="48" y="34" width="24" height="5" fill={cloth} />
          <path d="M24 70 Q18 52 26 36 M96 70 Q102 52 94 34" stroke={secondary} strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <circle cx="32" cy="24" r="2.2" fill={ink} />
          <circle cx="88" cy="18" r="2.8" fill={ink} />
        </g>
      );

    case "tent":
      return (
        <g>
          <path d="M28 66 L60 22 L92 66 Z" fill={ink} />
          <path d="M60 22 L60 66 L44 66 Z" fill={secondary} />
          <path d="M60 66 L60 46 L72 66 Z" fill={cloth} />
          <path d="M18 66 L18 46 M12 58 L18 48 L24 58 M13 64 L18 54 L23 64" stroke={secondary} strokeWidth="1.8" fill="none" />
          <path d="M102 66 L102 46 M96 58 L102 48 L108 58 M97 64 L102 54 L107 64" stroke={secondary} strokeWidth="1.8" fill="none" />
        </g>
      );

    case "elevator":
      return (
        <g>
          <rect x="34" y="14" width="52" height="56" fill="none" stroke={ink} strokeWidth="2.6" />
          <line x1="48" y1="14" x2="48" y2="70" stroke={ink} strokeWidth="1.4" />
          <line x1="60" y1="14" x2="60" y2="70" stroke={ink} strokeWidth="1.4" />
          <line x1="72" y1="14" x2="72" y2="70" stroke={ink} strokeWidth="1.4" />
          <path d="M60 24 C50 24 46 34 51 42 C54 48 48 56 60 58 C72 56 66 48 69 42 C74 34 70 24 60 24 Z" fill={secondary} />
        </g>
      );

    case "goat":
      return (
        <g>
          <rect x="66" y="38" width="32" height="24" rx="2" fill={ink} />
          <circle cx="76" cy="50" r="6" fill={cloth} />
          <line x1="88" y1="45" x2="92" y2="45" stroke={cloth} strokeWidth="2" />
          <line x1="88" y1="53" x2="92" y2="53" stroke={cloth} strokeWidth="2" />
          <path d="M22 62 L22 46 L42 46 L46 34 L54 34 L56 40 L48 42 L48 62 M28 62 L28 54 L42 54 L42 62" fill={secondary} />
          <path d="M46 34 Q42 26 36 28" stroke={ink} strokeWidth="2" fill="none" />
          <path d="M74 32 Q80 24 88 26" stroke={secondary} strokeWidth="1.6" fill="none" />
        </g>
      );

    case "books":
      return (
        <g>
          <rect x="28" y="54" width="64" height="14" rx="1.5" fill={ink} />
          <rect x="34" y="38" width="56" height="14" rx="1.5" fill={secondary} />
          <rect x="26" y="22" width="62" height="14" rx="1.5" fill={ink} />
          <line x1="36" y1="29" x2="76" y2="29" stroke={cloth} strokeWidth="1.6" />
          <line x1="42" y1="45" x2="80" y2="45" stroke={cloth} strokeWidth="1.6" />
          <line x1="38" y1="61" x2="82" y2="61" stroke={cloth} strokeWidth="1.6" />
        </g>
      );

    case "brushes":
      return (
        <g>
          <rect x="42" y="42" width="36" height="28" rx="2" fill={ink} />
          <path d="M48 42 L40 18 M60 42 L60 12 M72 42 L80 20" stroke={secondary} strokeWidth="2.8" strokeLinecap="round" />
          <path d="M36 14 L42 20 M57 10 L63 14 M78 16 L84 22" stroke={ink} strokeWidth="3.5" strokeLinecap="round" />
        </g>
      );

    case "envelope":
    case "plane":
      return (
        <g>
          {motif === "plane" ? (
            <path d="M18 46 L98 20 L74 64 L58 48 Z" fill={ink} />
          ) : (
            <g>
              <rect x="20" y="24" width="80" height="44" rx="2" fill="none" stroke={ink} strokeWidth="2.4" />
              <path d="M20 24 L60 50 L100 24" fill="none" stroke={ink} strokeWidth="2.2" />
              <rect x="78" y="30" width="14" height="16" fill={secondary} stroke={cloth} strokeWidth="1.4" strokeDasharray="2 1.5" />
            </g>
          )}
        </g>
      );

    case "umbrella":
      return (
        <g>
          <path d="M20 44 C20 22 40 14 60 14 C80 14 100 22 100 44 Q86 38 72 44 Q60 38 48 44 Q34 38 20 44 Z" fill={ink} />
          <path d="M60 14 L60 64 C60 70 50 70 50 64" fill="none" stroke={secondary} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M40 42 Q48 24 60 14 M80 42 Q72 24 60 14" stroke={cloth} strokeWidth="1.2" fill="none" />
        </g>
      );

    case "telescope":
      return (
        <g>
          <line x1="60" y1="42" x2="40" y2="68" stroke={ink} strokeWidth="2.8" />
          <line x1="60" y1="42" x2="80" y2="68" stroke={ink} strokeWidth="2.8" />
          <line x1="60" y1="42" x2="60" y2="68" stroke={secondary} strokeWidth="2" />
          <path d="M28 46 L86 22 L92 32 L34 52 Z" fill={ink} />
          <path d="M18 68 L102 68" stroke={secondary} strokeWidth="2" />
        </g>
      );

    case "track":
      return (
        <g fill="none" stroke={ink} strokeWidth="2" strokeLinecap="round">
          <path d="M16 68 Q40 20 104 20" />
          <path d="M32 68 Q52 32 104 32" stroke={secondary} />
          <path d="M50 68 Q64 44 104 44" />
          <path d="M68 68 Q76 56 104 56" stroke={secondary} />
          <line x1="20" y1="30" x2="96" y2="62" stroke={ink} strokeDasharray="3 3" strokeWidth="1.6" />
        </g>
      );

    case "acacia":
      return (
        <g>
          <path d="M60 66 L60 36 M60 46 L42 32 M60 44 L80 30" stroke={ink} strokeWidth="3.2" strokeLinecap="round" fill="none" />
          <path d="M22 30 Q60 12 98 30 Q60 36 22 30 Z" fill={ink} />
          <path d="M32 68 L44 68 L42 60 L34 60 Z M76 68 L88 68 L86 60 L78 60 Z" fill={secondary} />
        </g>
      );

    case "gears":
      return (
        <g>
          <circle cx="52" cy="44" r="18" fill="none" stroke={ink} strokeWidth="4.5" strokeDasharray="6 4" />
          <circle cx="52" cy="44" r="8" fill={ink} />
          <circle cx="52" cy="44" r="3" fill={cloth} />
          <circle cx="80" cy="30" r="12" fill="none" stroke={secondary} strokeWidth="3.8" strokeDasharray="4.5 3.5" />
          <circle cx="80" cy="30" r="4" fill={secondary} />
        </g>
      );

    case "radio":
      return (
        <g>
          <path d="M46 68 L60 18 L74 68 M51 52 L69 52 M55 36 L65 36" stroke={ink} strokeWidth="2.2" fill="none" />
          <circle cx="60" cy="18" r="3.2" fill={secondary} />
          <path d="M42 20 A22 22 0 0 1 78 20" fill="none" stroke={secondary} strokeWidth="1.5" />
          <path d="M32 24 A32 32 0 0 1 88 24" fill="none" stroke={ink} strokeWidth="1.2" strokeDasharray="3 3" />
          <line x1="12" y1="68" x2="108" y2="68" stroke={ink} strokeWidth="1.8" />
        </g>
      );

    case "pot":
      return (
        <g>
          <path d="M36 42 C32 60 44 68 60 68 C76 68 88 60 84 42 Z" fill={ink} />
          <ellipse cx="60" cy="42" rx="24" ry="6" fill={secondary} />
          <path d="M30 44 Q24 44 26 52 M90 44 Q96 44 94 52" stroke={ink} strokeWidth="2.4" fill="none" />
          <path d="M52 20 L52 30 M60 14 L60 28 M68 22 L68 32" stroke={secondary} strokeWidth="2" strokeLinecap="round" />
        </g>
      );

    case "bridge":
      return (
        <g>
          <line x1="8" y1="54" x2="112" y2="54" stroke={ink} strokeWidth="2.8" />
          <line x1="34" y1="16" x2="34" y2="68" stroke={ink} strokeWidth="3.2" />
          <line x1="86" y1="16" x2="86" y2="68" stroke={ink} strokeWidth="3.2" />
          <path d="M8 50 Q22 44 34 18 Q60 56 86 18 Q98 44 112 50" fill="none" stroke={secondary} strokeWidth="2.2" />
          <path d="M46 42 L46 54 M60 46 L60 54 M74 42 L74 54" stroke={ink} strokeWidth="1.1" />
        </g>
      );

    case "piano":
      return (
        <g>
          <rect x="20" y="26" width="80" height="40" fill="none" stroke={ink} strokeWidth="2.4" />
          {[32, 44, 56, 68, 80, 92].map((x) => (
            <line key={x} x1={x} y1="26" x2={x} y2="66" stroke={ink} strokeWidth="1.2" />
          ))}
          <rect x="28" y="26" width="7" height="23" fill={secondary} />
          <rect x="40" y="26" width="7" height="23" fill={secondary} />
          <rect x="64" y="26" width="7" height="23" fill={secondary} />
          <rect x="76" y="26" width="7" height="23" fill={secondary} />
        </g>
      );

    case "camel":
    case "caravan":
      return (
        <g>
          <path d="M8 66 Q40 54 68 64 T112 62" stroke={secondary} strokeWidth="1.8" fill="none" />
          <path d="M36 62 L36 46 C36 40 46 38 50 42 C54 32 68 32 70 42 C74 42 78 36 80 30 L88 30 L88 34 L82 36 L80 48 L78 62 M44 62 L44 50 L68 50 L68 62" fill={ink} />
          <rect x="52" y="26" width="18" height="10" fill={secondary} />
          <line x1="58" y1="26" x2="58" y2="36" stroke={cloth} strokeWidth="1" />
          <line x1="64" y1="26" x2="64" y2="36" stroke={cloth} strokeWidth="1" />
        </g>
      );

    case "cat":
      return (
        <g>
          <rect x="28" y="56" width="64" height="12" fill={secondary} />
          <path d="M44 56 C42 42 46 30 56 26 L54 16 L63 22 C67 22 71 22 74 22 L82 16 L80 28 C84 36 82 50 76 56 Z" fill={ink} />
          <circle cx="62" cy="34" r="2" fill={cloth} />
          <circle cx="72" cy="34" r="2" fill={cloth} />
          <path d="M76 54 Q94 52 92 38" fill="none" stroke={ink} strokeWidth="3.2" strokeLinecap="round" />
        </g>
      );

    case "hourglass":
      return (
        <g>
          <line x1="40" y1="14" x2="80" y2="14" stroke={ink} strokeWidth="3.4" strokeLinecap="round" />
          <line x1="40" y1="68" x2="80" y2="68" stroke={ink} strokeWidth="3.4" strokeLinecap="round" />
          <path d="M44 16 C44 34 56 38 60 41 C64 38 76 34 76 16 Z" fill={secondary} />
          <path d="M44 66 C44 48 56 44 60 41 C64 44 76 48 76 66 Z" fill="none" stroke={ink} strokeWidth="2.2" />
          <path d="M48 66 L60 54 L72 66 Z" fill={ink} />
        </g>
      );

    case "greenhouse":
      return (
        <g>
          <path d="M24 66 L24 38 L60 16 L96 38 L96 66 Z" fill="none" stroke={ink} strokeWidth="2.2" />
          <line x1="42" y1="27" x2="42" y2="66" stroke={ink} strokeWidth="1.2" />
          <line x1="60" y1="16" x2="60" y2="66" stroke={ink} strokeWidth="1.2" />
          <line x1="78" y1="27" x2="78" y2="66" stroke={ink} strokeWidth="1.2" />
          <path d="M52 66 Q46 50 56 42 M68 66 Q74 50 64 42 M60 66 L60 36" stroke={secondary} strokeWidth="2.2" fill="none" strokeLinecap="round" />
        </g>
      );

    case "camera":
    case "film":
      return (
        <g>
          <rect x="18" y="24" width="84" height="36" fill="none" stroke={ink} strokeWidth="2.4" />
          {[24, 38, 52, 66, 80, 94].map((x) => (
            <React.Fragment key={x}>
              <rect x={x} y="27" width="4" height="4" fill={ink} />
              <rect x={x} y="53" width="4" height="4" fill={ink} />
            </React.Fragment>
          ))}
          <rect x="26" y="34" width="22" height="16" fill={secondary} />
          <rect x="52" y="34" width="20" height="16" fill={ink} />
          <rect x="76" y="34" width="18" height="16" fill="none" stroke={ink} strokeWidth="1.5" strokeDasharray="3 2" />
        </g>
      );

    case "skates":
      return (
        <g>
          <path d="M36 22 L52 22 L52 46 L76 48 L76 58 L36 58 Z" fill={ink} />
          <path d="M28 66 L86 66 C92 66 94 60 88 58" fill="none" stroke={secondary} strokeWidth="2.8" strokeLinecap="round" />
          <line x1="44" y1="58" x2="44" y2="66" stroke={secondary} strokeWidth="2.4" />
          <line x1="68" y1="58" x2="68" y2="66" stroke={secondary} strokeWidth="2.4" />
        </g>
      );

    case "olive":
      return (
        <g>
          <circle cx="60" cy="42" r="24" fill={ink} />
          <circle cx="60" cy="42" r="9" fill={cloth} />
          <circle cx="60" cy="42" r="17" fill="none" stroke={cloth} strokeWidth="1.3" strokeDasharray="3 3" />
          <path d="M26 64 Q44 58 60 66 T94 62" stroke={secondary} strokeWidth="2.2" fill="none" />
          <ellipse cx="38" cy="60" rx="5" ry="2.8" fill={secondary} />
          <ellipse cx="82" cy="62" rx="5" ry="2.8" fill={secondary} />
        </g>
      );

    case "radish":
    case "crater":
      return (
        <g>
          <circle cx="60" cy="42" r="26" fill="none" stroke={ink} strokeWidth="2.6" />
          <circle cx="60" cy="42" r="21" fill="none" stroke={secondary} strokeWidth="1" strokeDasharray="2 3" />
          {motif === "crater" ? (
            <g>
              <ellipse cx="60" cy="48" rx="14" ry="7" fill={ink} />
              <ellipse cx="60" cy="47" rx="9" ry="4" fill={cloth} />
              <circle cx="60" cy="28" r="2.6" fill={secondary} />
            </g>
          ) : (
            <g>
              <ellipse cx="60" cy="48" rx="9" ry="11" fill={secondary} />
              <path d="M60 37 Q52 24 46 28 M60 37 Q60 20 66 22 M60 37 Q70 24 76 28" stroke={ink} strokeWidth="2.4" fill="none" strokeLinecap="round" />
            </g>
          )}
        </g>
      );

    case "coral":
      return (
        <g fill="none" strokeLinecap="round">
          <path d="M60 68 L60 44 M60 54 L42 36 M42 36 L34 26 M42 36 L48 22 M60 48 L78 32 M78 32 L74 18 M78 32 L88 26 M60 44 L56 26" stroke={ink} strokeWidth="4" />
          <path d="M36 68 Q60 62 84 68" stroke={secondary} strokeWidth="2" />
        </g>
      );

    case "bird":
      return (
        <g>
          <path d="M22 44 C32 32 48 30 62 36 L86 24 L74 42 C72 52 58 60 42 58 L24 64 Z" fill={ink} />
          <circle cx="38" cy="40" r="1.8" fill={cloth} />
          <path d="M74 58 L84 52 L94 58 L94 68 L84 74 L74 68 Z" fill={secondary} />
          <path d="M84 52 L84 74 M74 58 L94 68" stroke={cloth} strokeWidth="1" />
        </g>
      );

    case "flame":
      return (
        <g>
          <path d="M24 66 L96 66" stroke={secondary} strokeWidth="3.5" strokeLinecap="round" />
          <path d="M60 16 C76 32 78 52 60 62 C42 52 44 32 60 16 Z" fill={ink} />
          <path d="M60 32 C68 42 68 54 60 59 C52 54 52 42 60 32 Z" fill={cloth} />
          <circle cx="60" cy="48" r="3" fill={secondary} />
        </g>
      );

    case "whale":
      return (
        <g>
          <path d="M10 38 L110 38" stroke={secondary} strokeWidth="2" strokeDasharray="8 3" />
          <path d="M32 38 L44 22 L82 22 L92 38 Z" fill={ink} />
          <path d="M36 58 Q60 44 82 58 Q68 68 60 56 Q52 68 36 58 Z" fill={ink} />
          <path d="M18 68 Q60 60 102 68" stroke={secondary} strokeWidth="1.4" fill="none" />
        </g>
      );

    case "scale":
      return (
        <g>
          <line x1="60" y1="16" x2="60" y2="66" stroke={ink} strokeWidth="2.8" />
          <line x1="42" y1="66" x2="78" y2="66" stroke={ink} strokeWidth="3" strokeLinecap="round" />
          <line x1="28" y1="26" x2="92" y2="30" stroke={secondary} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M28 26 L20 44 Q28 52 36 44 Z" fill={ink} />
          <path d="M92 30 L84 48 Q92 56 100 48 Z" fill={ink} />
        </g>
      );

    case "dam":
      return (
        <g>
          <path d="M16 18 L46 18 L66 68 L16 68 Z" fill={ink} />
          <path d="M46 24 L98 24 M52 34 L102 34 M58 44 L106 44 M64 54 L108 54" stroke={secondary} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M72 64 Q88 58 106 64" stroke={ink} strokeWidth="1.6" fill="none" />
        </g>
      );

    case "mountain":
      return (
        <g>
          <path d="M12 66 L44 20 L66 48 L80 28 L108 66 Z" fill={ink} />
          <path d="M44 20 L53 33 L44 30 L35 34 Z" fill={cloth} />
          <path d="M80 28 L87 38 L80 35 L73 39 Z" fill={secondary} />
        </g>
      );

    case "qalam":
    case "inkwell":
      return (
        <g>
          <path d="M80 14 L42 54 L34 66 L46 58 L88 22 Z" fill={ink} />
          <line x1="34" y1="66" x2="48" y2="52" stroke={cloth} strokeWidth="1.4" />
          <path d="M20 68 Q40 60 66 64 T102 58" stroke={secondary} strokeWidth="2.2" fill="none" strokeLinecap="round" />
        </g>
      );

    case "lighthouse":
      return (
        <g>
          <path d="M50 68 L54 24 L66 24 L70 68 Z" fill={ink} />
          <rect x="52" y="34" width="16" height="8" fill={cloth} />
          <rect x="51" y="50" width="18" height="8" fill={cloth} />
          <path d="M52 24 L60 12 L68 24 Z" fill={secondary} />
          <path d="M72 20 L108 14 M72 22 L108 26" stroke={secondary} strokeWidth="1.6" strokeDasharray="3 2" />
          <path d="M14 68 Q60 62 106 68" stroke={ink} strokeWidth="2" fill="none" />
        </g>
      );

    case "seal":
      return (
        <g>
          <path d="M50 48 L44 72 L56 64 L64 72 L70 48 Z" fill={secondary} />
          <circle cx="60" cy="38" r="21" fill={ink} />
          <circle cx="60" cy="38" r="15" fill="none" stroke={cloth} strokeWidth="1.8" strokeDasharray="3 2" />
          <circle cx="60" cy="38" r="5" fill={cloth} />
        </g>
      );

    case "traffic":
      return (
        <g>
          <rect x="46" y="12" width="28" height="48" rx="6" fill={ink} />
          <line x1="60" y1="60" x2="60" y2="72" stroke={ink} strokeWidth="4" />
          <circle cx="60" cy="24" r="6" fill={cloth} />
          <circle cx="60" cy="36" r="6" fill={secondary} />
          <circle cx="60" cy="48" r="6" fill={cloth} />
        </g>
      );

    case "zellige":
      return (
        <g>
          <rect x="34" y="16" width="52" height="52" fill="none" stroke={ink} strokeWidth="2" transform="rotate(45 60 42)" />
          <rect x="34" y="16" width="52" height="52" fill="none" stroke={secondary} strokeWidth="2" />
          <path d="M52 54 L52 40 C52 34 68 34 68 40 L68 54 Z" fill={ink} />
        </g>
      );

    case "baton":
    case "stave":
      return (
        <g>
          {motif === "stave" ? (
            <g stroke={ink} strokeWidth="1.4">
              <line x1="12" y1="26" x2="108" y2="26" />
              <line x1="12" y1="34" x2="108" y2="34" />
              <line x1="12" y1="42" x2="108" y2="42" />
              <line x1="12" y1="50" x2="108" y2="50" />
              <line x1="12" y1="58" x2="108" y2="58" />
              <rect x="52" y="34" width="16" height="8" fill={secondary} stroke="none" />
            </g>
          ) : (
            <g>
              <line x1="28" y1="62" x2="90" y2="20" stroke={ink} strokeWidth="3" strokeLinecap="round" />
              <path d="M40 26 Q60 12 80 26" stroke={secondary} strokeWidth="1.5" fill="none" />
              <path d="M36 46 Q60 66 84 46" stroke={secondary} strokeWidth="1.5" fill="none" />
            </g>
          )}
        </g>
      );

    case "hive":
      return (
        <g>
          <rect x="34" y="20" width="52" height="12" rx="1" fill={ink} />
          <rect x="30" y="34" width="60" height="14" rx="1" fill={secondary} />
          <rect x="34" y="50" width="52" height="14" rx="1" fill={ink} />
          <rect x="52" y="58" width="16" height="6" fill={cloth} />
          <circle cx="96" cy="18" r="2.2" fill={secondary} />
          <circle cx="24" cy="28" r="2" fill={ink} />
        </g>
      );

    case "train":
      return (
        <g>
          <path d="M18 70 L52 34 M102 70 L68 34" stroke={ink} strokeWidth="2.8" />
          {[40, 48, 56, 64].map((y, i) => (
            <line key={y} x1={48 - i * 8} y1={y} x2={72 + i * 8} y2={y} stroke={secondary} strokeWidth="1.6" />
          ))}
          <circle cx="60" cy="20" r="9" fill={ink} />
          <path d="M60 20 L60 14 M60 20 L65 22" stroke={cloth} strokeWidth="1.6" strokeLinecap="round" />
        </g>
      );

    case "driftwood":
      return (
        <g>
          <path d="M18 54 C36 32 58 58 76 34 C86 22 98 28 102 22" fill="none" stroke={ink} strokeWidth="7" strokeLinecap="round" />
          <path d="M36 44 L52 24" stroke={ink} strokeWidth="3.5" strokeLinecap="round" />
          <path d="M74 52 L92 66" stroke={secondary} strokeWidth="4" strokeLinecap="round" />
        </g>
      );

    case "pencil":
      return (
        <g>
          <path d="M26 58 L78 14 L92 28 L40 70 L22 72 Z" fill={ink} />
          <path d="M22 72 L28 60 L38 68 Z" fill={secondary} />
          <path d="M16 42 Q32 22 48 42" fill="none" stroke={secondary} strokeWidth="1.8" />
        </g>
      );

    case "wind":
      return (
        <g fill="none" strokeLinecap="round">
          <path d="M14 26 Q42 12 72 26 T108 22" stroke={ink} strokeWidth="2.4" />
          <path d="M10 42 Q38 30 68 42 T110 38" stroke={secondary} strokeWidth="2.2" />
          <path d="M18 58 Q48 48 76 58 T106 54" stroke={ink} strokeWidth="1.8" />
        </g>
      );

    case "palm":
      return (
        <g>
          <path d="M60 54 L60 18" stroke={ink} strokeWidth="4.2" strokeLinecap="round" />
          <path d="M60 22 Q40 12 30 26 M60 22 Q44 30 34 38 M60 22 Q80 12 90 26 M60 22 Q76 30 86 38 M60 18 Q58 6 70 8" stroke={ink} strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <path d="M10 56 Q60 48 110 56 M10 64 Q60 58 110 64" stroke={secondary} strokeWidth="1.8" fill="none" />
        </g>
      );

    case "whisper":
      return (
        <g>
          <path d="M18 68 L18 46 C18 22 36 12 60 12 C84 12 102 22 102 46 L102 68" fill="none" stroke={ink} strokeWidth="2.6" />
          <path d="M30 58 C34 26 86 26 90 58" fill="none" stroke={secondary} strokeWidth="1.6" strokeDasharray="3 3" />
          <path d="M42 54 C46 36 74 36 78 54" fill="none" stroke={ink} strokeWidth="1.4" strokeDasharray="2 2" />
        </g>
      );

    case "loom":
      return (
        <g>
          <circle cx="60" cy="42" r="24" fill="none" stroke={ink} strokeWidth="2.4" />
          <path d="M60 18 L60 42 L84 42" stroke={secondary} strokeWidth="2.8" fill="none" />
          <path d="M38 48 L56 48 M42 54 L58 54 M62 28 L76 28 M62 34 L80 34" stroke={ink} strokeWidth="1.2" />
        </g>
      );

    case "oud":
      return (
        <g>
          <path d="M60 12 L60 28" stroke={ink} strokeWidth="3.5" strokeLinecap="round" />
          <path d="M60 26 C42 28 38 46 44 58 C50 68 70 68 76 58 C82 46 78 28 60 26 Z" fill={ink} />
          <circle cx="60" cy="45" r="8" fill={cloth} />
          <circle cx="60" cy="45" r="4" fill="none" stroke={secondary} strokeWidth="1.2" />
          <line x1="59" y1="14" x2="59" y2="62" stroke={secondary} strokeWidth="1" />
          <line x1="61" y1="14" x2="61" y2="62" stroke={secondary} strokeWidth="1" />
        </g>
      );

    case "icecore":
      return (
        <g>
          <rect x="44" y="14" width="32" height="54" rx="8" fill="none" stroke={ink} strokeWidth="2.4" />
          <line x1="44" y1="26" x2="76" y2="26" stroke={secondary} strokeWidth="1.4" />
          <line x1="44" y1="38" x2="76" y2="38" stroke={ink} strokeWidth="1.2" strokeDasharray="3 2" />
          <line x1="44" y1="50" x2="76" y2="50" stroke={secondary} strokeWidth="1.8" />
          <circle cx="56" cy="32" r="2" fill={ink} />
          <circle cx="66" cy="44" r="1.6" fill={ink} />
        </g>
      );

    case "portrait":
      return (
        <g>
          <rect x="34" y="14" width="52" height="56" fill="none" stroke={ink} strokeWidth="3.2" />
          <path d="M40 20 L80 20 L80 64 L56 64 L40 48 Z" fill={ink} />
          <path d="M40 48 L56 48 L56 64 Z" fill={secondary} />
          <circle cx="60" cy="34" r="7" fill={cloth} />
          <path d="M48 54 C52 44 68 44 72 54" stroke={cloth} strokeWidth="2" fill="none" />
        </g>
      );

    case "charcoal":
      return (
        <g>
          <rect x="26" y="18" width="68" height="48" fill="none" stroke={ink} strokeWidth="2" />
          <path d="M34 30 L58 30 M34 38 L78 38 M34 46 L50 46" stroke={ink} strokeWidth="2.2" strokeLinecap="round" />
          <rect x="66" y="48" width="20" height="8" rx="2" transform="rotate(-18 76 52)" fill={secondary} />
        </g>
      );

    case "aqueduct":
      return (
        <g>
          <line x1="10" y1="24" x2="110" y2="24" stroke={ink} strokeWidth="3.4" />
          <path d="M16 66 L16 28 M16 42 C16 32 42 32 42 42 L42 66 M42 42 C42 32 68 32 68 42 L68 66 M68 42 C68 32 94 32 94 42 L94 66 M94 42 C94 32 108 32 108 42" fill="none" stroke={ink} strokeWidth="2.6" />
          <path d="M14 20 Q60 14 106 20" stroke={secondary} strokeWidth="1.6" fill="none" />
        </g>
      );

    case "typeblock":
      return (
        <g>
          <path d="M36 28 L60 16 L84 28 L84 58 L60 70 L36 58 Z" fill={ink} />
          <path d="M36 28 L60 40 L84 28 M60 40 L60 70" stroke={cloth} strokeWidth="2" fill="none" />
          <path d="M52 26 L68 26 L60 32 Z" fill={secondary} />
        </g>
      );

    case "mirror":
      return (
        <g>
          <ellipse cx="60" cy="40" rx="22" ry="28" fill="none" stroke={ink} strokeWidth="3.2" />
          <path d="M50 18 L60 40 L74 26 L62 46 L52 64" stroke={secondary} strokeWidth="1.6" fill="none" />
        </g>
      );

    case "furrows":
      return (
        <g>
          <path d="M14 68 L42 22 M32 68 L54 22 M56 68 L62 22 M80 68 L70 22 M104 68 L78 22" stroke={ink} strokeWidth="2.2" />
          <rect x="26" y="28" width="68" height="22" fill="none" stroke={secondary} strokeWidth="2" strokeDasharray="4 3" />
        </g>
      );

    case "poppy":
      return (
        <g>
          <path d="M60 68 Q56 44 60 28" stroke={ink} strokeWidth="2.4" fill="none" />
          <circle cx="52" cy="24" r="9" fill={ink} />
          <circle cx="68" cy="24" r="9" fill={ink} />
          <circle cx="60" cy="18" r="9" fill={secondary} />
          <circle cx="60" cy="26" r="4" fill={cloth} />
          <path d="M12 66 Q44 58 108 66" stroke={secondary} strokeWidth="1.4" fill="none" />
        </g>
      );

    case "table":
      return (
        <g>
          <rect x="28" y="34" width="64" height="18" rx="9" fill={ink} />
          {[36, 60, 84].map((x) => (
            <React.Fragment key={x}>
              <circle cx={x} cy="24" r="4" fill={secondary} />
              <circle cx={x} cy="62" r="4" fill={secondary} />
            </React.Fragment>
          ))}
        </g>
      );

    case "sundial":
      return (
        <g>
          <ellipse cx="60" cy="54" rx="34" ry="12" fill="none" stroke={ink} strokeWidth="2.2" />
          <path d="M60 54 L60 18 L86 50 Z" fill={secondary} />
          <line x1="60" y1="54" x2="32" y2="58" stroke={ink} strokeWidth="2.6" strokeLinecap="round" />
        </g>
      );

    case "pier":
      return (
        <g>
          {[28, 46, 64, 82].map((x, i) => (
            <rect key={x} x={x} y={24 + (i % 2) * 8} width="6" height={42 - (i % 2) * 8} fill={ink} />
          ))}
          <path d="M10 56 Q60 50 110 56 M10 64 Q60 60 110 64" stroke={secondary} strokeWidth="1.8" fill="none" />
        </g>
      );

    case "blueprint":
      return (
        <g>
          <rect x="24" y="18" width="72" height="48" fill="none" stroke={ink} strokeWidth="2" />
          <path d="M24 42 L68 42 M68 18 L68 66 M46 42 L46 66" stroke={ink} strokeWidth="1.6" />
          <path d="M16 58 Q60 22 104 42" stroke={secondary} strokeWidth="2.2" fill="none" strokeLinecap="round" />
        </g>
      );

    case "moon":
      return (
        <g>
          <path d="M58 14 A22 22 0 1 0 78 46 A16 16 0 1 1 58 14 Z" fill={ink} />
          <path d="M10 68 Q40 52 70 64 T110 60" stroke={secondary} strokeWidth="2.4" fill="none" />
          <path d="M24 72 Q60 60 100 72" stroke={ink} strokeWidth="1.2" fill="none" opacity="0.6" />
        </g>
      );

    case "castle":
    default:
      return (
        <g>
          <path d="M22 60 L22 28 L30 28 L30 34 L38 34 L38 28 L46 28 L46 38 L74 38 L74 28 L82 28 L82 34 L90 34 L90 28 L98 28 L98 60 Z" fill={ink} />
          <path d="M52 60 L52 46 C52 40 68 40 68 46 L68 60 Z" fill={cloth} />
          {/* Tiny vintage key in foreground */}
          <circle cx="48" cy="69" r="3.4" fill="none" stroke={secondary} strokeWidth="1.8" />
          <line x1="51.4" y1="69" x2="72" y2="69" stroke={secondary} strokeWidth="1.8" strokeLinecap="round" />
          <line x1="66" y1="69" x2="66" y2="73" stroke={secondary} strokeWidth="1.8" />
        </g>
      );
  }
}

export function StoryLinocutArt({
  design,
  palette,
  className,
}: {
  design: StoryBookDesign;
  palette: BookPalette;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 120 82"
      preserveAspectRatio="xMidYMax meet"
      className={className}
    >
      <AccentMarks
        accent={design.accent}
        ink={palette.ink}
        secondary={palette.accentInk}
      />
      <MotifIllustration
        motif={design.motif}
        ink={palette.ink}
        secondary={palette.accentInk}
        cloth={palette.cloth}
      />
    </svg>
  );
}
