import { useEffect, useState } from "react";

export type PresetThemeId =
  | "blobs-ink"
  | "royal-midnight"
  | "white"
  | "obsidian"
  | "sage-linen"
  | "almond-brown"
  | "antique-wood"
  | "bone-garnet"
  | "royal-pine"
  | "deep-amethyst"
  | "caramel"
  | "sky"
  | "coffee"
  | "night"
  | "emerald"
  | "ocean"
  | "lavender"
  | "rose"
  | "midnight"
  | "forest"
  | "gray"
  | "sky-cream"
  | "slate-cream"
  | "sage-cream"
  | "rose-cream"
  | "lavender-cream"
  | "teal-cream";

export type ThemeId = PresetThemeId | "custom";

export interface ThemeOption {
  id: PresetThemeId;
  name: string;
  subtitle?: string;
  mode: "فاتح" | "داكن";
  isNew?: boolean;
  /** [topDark/Accent block, bottomCanvas/Light block] matching two-tone editorial swatches */
  pair: [string, string];
  swatch: [string, string, string, string];
}

export interface CustomThemeConfig {
  bg: string;
  accent: string;
}

export const THEMES: ThemeOption[] = [
  {
    id: "blobs-ink",
    name: "Blobs · الحبر والخوخ (الأساسي)",
    subtitle: "كحلي حبري #1D1C2B · أبيض نقي · خوخي دافئ #F7B986",
    mode: "فاتح",
    isNew: true,
    pair: ["#1D1C2B", "#F7B986"],
    swatch: ["#FFFFFF", "#1D1C2B", "#F7B986", "#FCEBD8"],
  },
  {
    id: "sky-cream",
    name: "أزرق فاتح وكريمي",
    subtitle: "سماوي هادئ #2C6E91 · كريمي دافئ #FBF7EE",
    mode: "فاتح",
    isNew: true,
    pair: ["#2C6E91", "#FBF7EE"],
    swatch: ["#FBF7EE", "#2C6E91", "#78B7D0", "#EAE3D2"],
  },
  {
    id: "slate-cream",
    name: "رمادي وكريمي",
    subtitle: "رمادي متزن #4A5562 · كريمي ناعم #FAF6EE",
    mode: "فاتح",
    isNew: true,
    pair: ["#4A5562", "#FAF6EE"],
    swatch: ["#FAF6EE", "#4A5562", "#9AA5B1", "#ECE5D6"],
  },
  {
    id: "sage-cream",
    name: "مريمي وكريمي",
    subtitle: "أخضر مريمي #4A6652 · كريمي دافئ #FAF6EC",
    mode: "فاتح",
    isNew: true,
    pair: ["#4A6652", "#FAF6EC"],
    swatch: ["#FAF6EC", "#4A6652", "#8FB096", "#EAE4D3"],
  },
  {
    id: "rose-cream",
    name: "وردي هادئ وكريمي",
    subtitle: "وردي ترابي #8C4A56 · كريمي فاتح #FCF6F0",
    mode: "فاتح",
    isNew: true,
    pair: ["#8C4A56", "#FCF6F0"],
    swatch: ["#FCF6F0", "#8C4A56", "#CFA0A8", "#EFE4DC"],
  },
  {
    id: "lavender-cream",
    name: "خزامى وكريمي",
    subtitle: "بنفسجي هادئ #5D4B82 · كريمي ناعم #FAF6F3",
    mode: "فاتح",
    isNew: true,
    pair: ["#5D4B82", "#FAF6F3"],
    swatch: ["#FAF6F3", "#5D4B82", "#A697C4", "#EDE6EC"],
  },
  {
    id: "teal-cream",
    name: "تركواز وكريمي",
    subtitle: "تركواز مريح #266A68 · كريمي دافئ #F8F6EE",
    mode: "فاتح",
    isNew: true,
    pair: ["#266A68", "#F8F6EE"],
    swatch: ["#F8F6EE", "#266A68", "#6DB2AE", "#E9E3D4"],
  },
  {
    id: "royal-midnight",
    name: "ليلي ملكي",
    subtitle: "كحلي ليلي مخملي · عاجي نقي · فيروزي هادئ",
    mode: "داكن",
    isNew: true,
    pair: ["#0B1122", "#2DD4BF"],
    swatch: ["#0B1122", "#141F3D", "#2DD4BF", "#F5F8FF"],
  },
  {
    id: "white",
    name: "أبيض نقي",
    subtitle: "خلفية بيضاء نظيفة · حبر أسود",
    mode: "فاتح",
    isNew: true,
    pair: ["#111111", "#FFFFFF"],
    swatch: ["#FFFFFF", "#F4F4F5", "#111111", "#6B7280"],
  },
  {
    id: "obsidian",
    name: "داكن فحمي",
    subtitle: "أسود هادئ · عاجي دافئ",
    mode: "داكن",
    isNew: true,
    pair: ["#181918", "#F3EFE4"],
    swatch: ["#111211", "#181918", "#F3EFE4", "#9B9C96"],
  },
  {
    id: "sage-linen",
    name: "مريمية وكتان",
    subtitle: "مريمية جافة · كتان ناعم",
    mode: "فاتح",
    isNew: true,
    pair: ["#8B897E", "#F8F2DA"],
    swatch: ["#F8F2DA", "#8B897E", "#4D4B41", "#EAE3C6"],
  },
  {
    id: "almond-brown",
    name: "بيج لوزي وبني",
    subtitle: "بيج لوزي ناعم · بني داكن غني",
    mode: "فاتح",
    isNew: true,
    pair: ["#3A291D", "#DCD1C1"],
    swatch: ["#DCD1C1", "#3A291D", "#594130", "#EFE8DD"],
  },
  {
    id: "antique-wood",
    name: "خشب عتيق وكريمي",
    subtitle: "خشب عتيق · كريمي ناعم",
    mode: "داكن",
    isNew: true,
    pair: ["#39191A", "#FFFBD6"],
    swatch: ["#2B1213", "#39191A", "#FFFBD6", "#E5DFB6"],
  },
  {
    id: "bone-garnet",
    name: "أبيض عظمي وعقيق",
    subtitle: "أبيض عظمي · عقيق داكن",
    mode: "فاتح",
    isNew: true,
    pair: ["#791C2E", "#F8F6EF"],
    swatch: ["#F8F6EF", "#791C2E", "#9E3348", "#EFEAE0"],
  },
  {
    id: "royal-pine",
    name: "صنوبر ملكي وعاج",
    subtitle: "صنوبر ملكي · عاج دافئ",
    mode: "فاتح",
    isNew: true,
    pair: ["#0E4027", "#F7F1E5"],
    swatch: ["#F7F1E5", "#0E4027", "#1C583A", "#EBE2D0"],
  },
  {
    id: "deep-amethyst",
    name: "بنفسجي مخملي ولافندر",
    subtitle: "بنفسجي مخملي · لافندر فاتح",
    mode: "داكن",
    isNew: true,
    pair: ["#3E1848", "#E7E6F5"],
    swatch: ["#2C1034", "#3E1848", "#E7E6F5", "#C8C4E3"],
  },
  {
    id: "caramel",
    name: "كراميل",
    mode: "فاتح",
    pair: ["#543B2C", "#F6EEDF"],
    swatch: ["#F6EEDF", "#543B2C", "#2E1F16", "#D9AC6C"],
  },
  {
    id: "sky",
    name: "سماوي",
    mode: "فاتح",
    pair: ["#18629B", "#EFF7FC"],
    swatch: ["#EFF7FC", "#DCEDF8", "#18629B", "#23394D"],
  },
  {
    id: "coffee",
    name: "قهوة",
    mode: "فاتح",
    pair: ["#332018", "#F4EBDB"],
    swatch: ["#F4EBDB", "#332018", "#241610", "#CEA065"],
  },
  {
    id: "emerald",
    name: "زمردي",
    mode: "فاتح",
    pair: ["#1F4435", "#F2F8F4"],
    swatch: ["#F2F8F4", "#1F4435", "#145D44", "#5CC298"],
  },
  {
    id: "ocean",
    name: "محيطي",
    mode: "فاتح",
    pair: ["#1C354D", "#F1F6FA"],
    swatch: ["#F1F6FA", "#1C354D", "#124E82", "#62B5E5"],
  },
  {
    id: "lavender",
    name: "خزامي",
    mode: "فاتح",
    pair: ["#3B2854", "#F7F3FB"],
    swatch: ["#F7F3FB", "#3B2854", "#5B2D90", "#C19BEE"],
  },
  {
    id: "rose",
    name: "وردي دافئ",
    mode: "فاتح",
    pair: ["#4D232E", "#FCF4F5"],
    swatch: ["#FCF4F5", "#4D232E", "#8E2944", "#E68BA0"],
  },
  {
    id: "gray",
    name: "رمادي",
    mode: "فاتح",
    pair: ["#374151", "#ECEEEF"],
    swatch: ["#ECEEEF", "#DDE2E6", "#374151", "#6B7280"],
  },
  {
    id: "night",
    name: "ليلي",
    mode: "داكن",
    pair: ["#1E1E1E", "#FAFAFA"],
    swatch: ["#0D0D0D", "#1E1E1E", "#FAFAFA", "#8F8F8F"],
  },
  {
    id: "midnight",
    name: "أزرق ليلي",
    mode: "داكن",
    pair: ["#0F172A", "#5EEAD4"],
    swatch: ["#0F172A", "#1E293B", "#5EEAD4", "#94A3B8"],
  },
  {
    id: "forest",
    name: "غابة ليلية",
    mode: "داكن",
    pair: ["#0D1812", "#6EE7B7"],
    swatch: ["#0D1812", "#162A1F", "#6EE7B7", "#8BB89E"],
  },
];

export const DEFAULT_THEME: ThemeId = "blobs-ink";
export const DEFAULT_CUSTOM_COLORS: CustomThemeConfig = {
  bg: "#FAF6EE",
  accent: "#4A3222",
};

const THEME_KEY = "lugha-theme";
const THEME_V3_KEY = "lugha-theme-v4";
const CUSTOM_THEME_KEY = "lugha-custom-theme";
const THEME_EVENT = "lugha-theme-change";

const CUSTOM_CSS_VAR_KEYS = [
  "--background",
  "--foreground",
  "--card",
  "--card-foreground",
  "--popover",
  "--popover-foreground",
  "--primary",
  "--primary-foreground",
  "--secondary",
  "--secondary-foreground",
  "--muted",
  "--muted-foreground",
  "--accent",
  "--accent-foreground",
  "--border",
  "--input",
  "--ring",
  "--bar",
  "--s-bg",
  "--s-fg",
  "--s-muted-fg",
  "--s-muted",
  "--s-secondary",
  "--s-border",
  "--s-primary",
  "--s-primary-fg",
  "--h-bg",
  "--h-fg",
  "--h-muted-fg",
  "--h-muted",
  "--h-border",
  "--h-primary",
  "--h-primary-fg",
  "--h-bar",
  "--h-shadow",
  "--n-bg",
  "--n-fg",
  "--n-muted-fg",
  "--n-primary",
  "--n-primary-fg",
  "--n-border",
  "--reading-bg",
  "--reading-fg",
  "--reading-ring",
  "--color-background",
  "--color-foreground",
  "--color-card",
  "--color-card-foreground",
  "--color-popover",
  "--color-popover-foreground",
  "--color-primary",
  "--color-primary-foreground",
  "--color-secondary",
  "--color-secondary-foreground",
  "--color-muted",
  "--color-muted-foreground",
  "--color-border",
  "--color-input",
] as const;

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return [248, 242, 218];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function toHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    "#" +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
  );
}

function mixHex(hexA: string, hexB: string, weightB: number): string {
  const [r1, g1, b1] = parseHex(hexA);
  const [r2, g2, b2] = parseHex(hexB);
  return toHex(
    r1 + (r2 - r1) * weightB,
    g1 + (g2 - g1) * weightB,
    b1 + (b2 - b1) * weightB,
  );
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHex(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function bestInkOn(bgHex: string): string {
  return relativeLuminance(bgHex) > 0.34 ? "#1E1B18" : "#F9F7F2";
}

export interface AppColorPalette {
  id: string;
  name: string;
  swatchColor: string;
  creamBg: string;
  creamAccent: string;
  flippedBg: string;
  flippedAccent: string;
  isOled?: boolean;
}

export const APP_COLOR_PALETTES: AppColorPalette[] = [
  {
    id: "brown-cream",
    name: "بني وكريمي",
    swatchColor: "#5C3A24",
    creamBg: "#FAF6EE",
    creamAccent: "#4A3222",
    flippedBg: "#24160E",
    flippedAccent: "#E8C99B",
  },
  {
    id: "oled-black",
    name: "أسود ليلي",
    swatchColor: "#141417",
    creamBg: "#FAF6EE",
    creamAccent: "#18181C",
    flippedBg: "#000000",
    flippedAccent: "#DFB582",
    isOled: true,
  },
  {
    id: "slate-gray",
    name: "رمادي",
    swatchColor: "#46515E",
    creamBg: "#FAF7F2",
    creamAccent: "#3E4854",
    flippedBg: "#232830",
    flippedAccent: "#D8E0E8",
  },
  {
    id: "lavender-purple",
    name: "بنفسجي",
    swatchColor: "#634294",
    creamBg: "#FAF6FA",
    creamAccent: "#52357E",
    flippedBg: "#231538",
    flippedAccent: "#D5C4F7",
  },
  {
    id: "sky-blue",
    name: "أزرق سماوي",
    swatchColor: "#216188",
    creamBg: "#F8F7F2",
    creamAccent: "#1C5375",
    flippedBg: "#102334",
    flippedAccent: "#9CD2F2",
  },
  {
    id: "sage-green",
    name: "أخضر مريمي",
    swatchColor: "#2F6144",
    creamBg: "#FAF7F0",
    creamAccent: "#2A573D",
    flippedBg: "#13291C",
    flippedAccent: "#A6DFB8",
  },
  {
    id: "dusty-rose",
    name: "وردي هادئ",
    swatchColor: "#86384B",
    creamBg: "#FCF6F3",
    creamAccent: "#773041",
    flippedBg: "#2E131B",
    flippedAccent: "#F0B4C2",
  },
  {
    id: "calm-teal",
    name: "تركواز",
    swatchColor: "#1B6361",
    creamBg: "#F7F6F0",
    creamAccent: "#175755",
    flippedBg: "#0E2727",
    flippedAccent: "#8EDAD7",
  },
  {
    id: "garnet-red",
    name: "عنابي",
    swatchColor: "#781C2E",
    creamBg: "#FAF5EE",
    creamAccent: "#6E182A",
    flippedBg: "#2D0F16",
    flippedAccent: "#F2ADB9",
  },
  {
    id: "warm-caramel",
    name: "كراميل",
    swatchColor: "#8B5420",
    creamBg: "#FAF5E9",
    creamAccent: "#784619",
    flippedBg: "#29180A",
    flippedAccent: "#F0C58A",
  },
];

export const PALETTE_ID_KEY = "nearfa-palette-id-v1";
export const PALETTE_FLIPPED_KEY = "nearfa-palette-flipped-v1";

export function getSavedPaletteState(): { paletteId: string; flipped: boolean } {
  try {
    const savedId = localStorage.getItem(PALETTE_ID_KEY);
    const savedFlipped = localStorage.getItem(PALETTE_FLIPPED_KEY) === "1";
    const valid = APP_COLOR_PALETTES.some((p) => p.id === savedId);
    if (valid && savedId) {
      return { paletteId: savedId, flipped: savedFlipped };
    }
    if (isOledDarkMode()) {
      return { paletteId: "oled-black", flipped: true };
    }
    return { paletteId: "brown-cream", flipped: false };
  } catch {
    return { paletteId: "brown-cream", flipped: false };
  }
}

/** Regular users only have access to White/Light & Black/OLED appearances; colored themes stay dev-locked. */
export function isUserPaletteSelectionAllowed(paletteId: string, flipped: boolean): boolean {
  if (paletteId === "oled-black") return true;
  if (paletteId === "brown-cream" && !flipped) return true;
  return false;
}

function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function ensureReadableAccent(bgHex: string, rawAccent: string): string {
  const bgLum = relativeLuminance(bgHex);
  if (contrastRatio(bgHex, rawAccent) >= 4.0) return rawAccent;
  return bgLum < 0.35 ? mixHex(rawAccent, "#FFFFFF", 0.58) : mixHex(rawAccent, "#141210", 0.45);
}

function applyCustomVars(cfg: CustomThemeConfig) {
  const el = document.documentElement;
  const bgLum = relativeLuminance(cfg.bg);
  const isBgDark = bgLum < 0.25;
  const isAccentDark = relativeLuminance(cfg.accent) < 0.35;

  // In flipped/colored-bg mode: PURE WHITE ink so nothing EVER disappears on purple/green/gray/dark!
  // In cream-bg mode: dark ink on the cream canvas, PURE WHITE ink inside every colored card/button!
  const fg = isBgDark ? "#FFFFFF" : "#1F1914";
  const mutedFg = isBgDark ? "rgba(255, 255, 255, 0.82)" : "#5C4E42";
  const safeAccent = ensureReadableAccent(cfg.bg, cfg.accent);
  const safeAccentFg = isBgDark
    ? bestInkOn(safeAccent)
    : isAccentDark
      ? "#FFFFFF"
      : "#1A1410";

  const fillBg = isBgDark ? mixHex(cfg.bg, "#FFFFFF", 0.095) : cfg.accent;
  const fillElevated = isBgDark
    ? mixHex(cfg.bg, "#FFFFFF", 0.155)
    : mixHex(cfg.accent, "#FFFFFF", 0.14);
  const fillDeep = isBgDark
    ? mixHex(cfg.bg, "#000000", 0.18)
    : mixHex(cfg.accent, "#000000", 0.18);
  const onFill = bestInkOn(fillBg) === "#1E1B18" ? "#1A1410" : "#FFFFFF";
  const onFillMuted =
    onFill === "#FFFFFF" ? "rgba(255, 255, 255, 0.84)" : "rgba(26, 20, 16, 0.78)";
  const fillBorder =
    onFill === "#FFFFFF" ? "rgba(255, 255, 255, 0.22)" : "rgba(26, 20, 16, 0.18)";

  const card = isBgDark ? fillBg : fillBg;
  const popover = isBgDark ? mixHex(cfg.bg, "#FFFFFF", 0.13) : fillBg;
  const secondary = isBgDark ? fillElevated : fillElevated;
  const muted = isBgDark ? mixHex(cfg.bg, "#FFFFFF", 0.12) : mixHex(cfg.accent, "#FFFFFF", 0.12);
  const border = isBgDark ? "rgba(255, 255, 255, 0.18)" : fillBorder;

  const navBg = isBgDark ? mixHex(cfg.bg, "#000000", 0.22) : fillBg;
  const navFg = isBgDark ? "#FFFFFF" : onFill;
  const navMutedFg =
    navFg === "#FFFFFF" ? "rgba(255, 255, 255, 0.78)" : "rgba(26, 20, 16, 0.75)";

  const vars: Record<string, string> = {
    "--background": cfg.bg,
    "--foreground": fg,
    "--card": card,
    "--card-foreground": onFill,
    "--popover": popover,
    "--popover-foreground": onFill,
    "--primary": isBgDark ? safeAccent : fillBg,
    "--primary-foreground": isBgDark ? safeAccentFg : onFill,
    "--secondary": secondary,
    "--secondary-foreground": onFill,
    "--muted": muted,
    "--muted-foreground": isBgDark ? mutedFg : onFillMuted,
    "--accent": secondary,
    "--accent-foreground": onFill,
    "--border": border,
    "--input": border,
    "--ring": safeAccent,
    "--bar": safeAccent,

    "--palette-fill": fillBg,
    "--palette-fill-elevated": fillElevated,
    "--palette-fill-deep": fillDeep,
    "--palette-fill-border": fillBorder,
    "--palette-on-fill": onFill,
    "--palette-on-fill-muted": onFillMuted,
    "--palette-cream-ink": "#1F1914",

    "--s-bg": card,
    "--s-card": card,
    "--s-fg": onFill,
    "--s-muted-fg": onFillMuted,
    "--s-muted": fillElevated,
    "--s-secondary": fillElevated,
    "--s-border": fillBorder,
    "--s-primary": isBgDark ? safeAccent : "#FAF6EE",
    "--s-primary-fg": isBgDark ? safeAccentFg : fillBg,
    "--s-success": "#4ADE80",

    "--h-bg": `linear-gradient(155deg, ${mixHex(fillBg, "#FFFFFF", 0.08)} 0%, ${fillDeep} 100%)`,
    "--h-fg": onFill,
    "--h-muted-fg": onFillMuted,
    "--h-muted": fillElevated,
    "--h-border": fillBorder,
    "--h-primary": isBgDark ? safeAccent : "#FAF6EE",
    "--h-primary-fg": isBgDark ? safeAccentFg : fillBg,
    "--h-bar": isBgDark ? safeAccent : "#FAF6EE",
    "--h-shadow": "0 18px 34px -20px rgba(0, 0, 0, 0.36)",

    "--n-bg": navBg,
    "--n-fg": navFg,
    "--n-muted-fg": navMutedFg,
    "--n-primary": isBgDark ? safeAccent : "#FAF6EE",
    "--n-primary-fg": isBgDark ? safeAccentFg : fillBg,
    "--n-border": fillBorder,

    "--reading-bg": isBgDark ? mixHex(cfg.bg, "#FFFFFF", 0.05) : "#FFFFFF",
    "--reading-fg": isBgDark ? "#FFFFFF" : "#1B1917",
    "--reading-ring": safeAccent,

    "--seg-track": fillElevated,
    "--seg-active-bg": isBgDark ? safeAccent : "#FAF6EE",
    "--seg-active-fg": isBgDark ? safeAccentFg : fillBg,
    "--seg-muted-fg": onFillMuted,
    "--list-divider": fillBorder,

    "--color-background": cfg.bg,
    "--color-foreground": fg,
    "--color-card": card,
    "--color-card-foreground": onFill,
    "--color-popover": popover,
    "--color-popover-foreground": onFill,
    "--color-primary": isBgDark ? safeAccent : fillBg,
    "--color-primary-foreground": isBgDark ? safeAccentFg : onFill,
    "--color-secondary": secondary,
    "--color-secondary-foreground": onFill,
    "--color-muted": muted,
    "--color-muted-foreground": isBgDark ? mutedFg : onFillMuted,
    "--color-border": border,
    "--color-input": border,
  };

  el.style.colorScheme = isBgDark ? "dark" : "light";
  el.dataset.paletteAccent = "true";
  el.dataset.paletteMode = isBgDark ? "colored-bg" : "filled-on-cream";
  for (const [k, v] of Object.entries(vars)) {
    el.style.setProperty(k, v);
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", isBgDark ? cfg.bg : fillBg);
}

export function getFlippedThemePair(
  currentTheme: ThemeId,
  currentCustom: CustomThemeConfig,
  clickedOpt?: ThemeOption,
): CustomThemeConfig {
  if (clickedOpt) {
    // Flip clicked preset: dark/accent becomes background, light/canvas becomes accent
    return { bg: clickedOpt.pair[0], accent: clickedOpt.pair[1] };
  }
  if (currentTheme === "custom") {
    return { bg: currentCustom.accent, accent: currentCustom.bg };
  }
  const activeOpt = THEMES.find((t) => t.id === currentTheme);
  if (activeOpt) {
    return { bg: activeOpt.pair[0], accent: activeOpt.pair[1] };
  }
  return { bg: currentCustom.accent, accent: currentCustom.bg };
}

function clearCustomVars() {
  const el = document.documentElement;
  el.style.removeProperty("color-scheme");
  delete el.dataset.paletteAccent;
  delete el.dataset.paletteMode;
  for (const k of [
    ...CUSTOM_CSS_VAR_KEYS,
    "--s-card",
    "--s-success",
    "--seg-track",
    "--seg-active-bg",
    "--seg-active-fg",
    "--seg-muted-fg",
    "--list-divider",
    "--palette-fill",
    "--palette-fill-elevated",
    "--palette-fill-deep",
    "--palette-fill-border",
    "--palette-on-fill",
    "--palette-on-fill-muted",
    "--palette-cream-ink",
  ]) {
    el.style.removeProperty(k);
  }
}

function isValidTheme(val: string | null): val is ThemeId {
  return val === "custom" || THEMES.some((t) => t.id === val);
}

export function getSavedTheme(): ThemeId {
  try {
    if (!localStorage.getItem(THEME_V3_KEY)) {
      return DEFAULT_THEME;
    }
    const val = localStorage.getItem(THEME_KEY);
    return isValidTheme(val) ? val : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

export function getSavedCustomTheme(): CustomThemeConfig {
  try {
    const raw = localStorage.getItem(CUSTOM_THEME_KEY);
    if (!raw) return DEFAULT_CUSTOM_COLORS;
    const parsed = JSON.parse(raw) as Partial<CustomThemeConfig>;
    return {
      bg: typeof parsed.bg === "string" && /^#[0-9a-fA-F]{6}$/.test(parsed.bg)
        ? parsed.bg
        : DEFAULT_CUSTOM_COLORS.bg,
      accent: typeof parsed.accent === "string" && /^#[0-9a-fA-F]{6}$/.test(parsed.accent)
        ? parsed.accent
        : DEFAULT_CUSTOM_COLORS.accent,
    };
  } catch {
    return DEFAULT_CUSTOM_COLORS;
  }
}

const DARK_THEMES = new Set<string>([
  "royal-midnight",
  "obsidian",
  "antique-wood",
  "deep-amethyst",
  "night",
  "midnight",
  "forest",
]);

const DARK_STUDIO_DESIGNS = new Set<string>(["raycast", "linear", "spotify"]);

export const OLED_DARK_STORAGE_KEY = "nearfa-oled-dark-v1";
export const OLED_DARK_EVENT = "nearfa-oled-dark-change";

export function isOledDarkMode(): boolean {
  try {
    return localStorage.getItem(OLED_DARK_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function applyOledDarkMode(enabled: boolean) {
  if (typeof document === "undefined") return;
  const el = document.documentElement;
  if (enabled) {
    el.dataset.oledDark = "true";
    el.dataset.colorMode = "dark";
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", "#000000");
  } else {
    delete el.dataset.oledDark;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", "#FAF6EE");
  }
}

export function setOledDarkMode(enabled: boolean) {
  try {
    if (enabled) {
      localStorage.setItem(OLED_DARK_STORAGE_KEY, "1");
    } else {
      localStorage.removeItem(OLED_DARK_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
  applyOledDarkMode(enabled);
  syncColorModeAttr();
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(OLED_DARK_EVENT));
  }
}

export function useOledDarkMode(): [boolean, (next: boolean) => void] {
  const [enabled, setEnabled] = useState<boolean>(() => isOledDarkMode());
  useEffect(() => {
    const sync = () => {
      const next = isOledDarkMode();
      setEnabled(next);
      applyOledDarkMode(next);
      syncColorModeAttr();
    };
    sync();
    window.addEventListener(OLED_DARK_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(OLED_DARK_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return [enabled, setOledDarkMode];
}

export const IPHONE_PREVIEW_STORAGE_KEY = "nearfa-dev-iphone-preview-v1";
export const IPHONE_PREVIEW_EVENT = "nearfa-dev-iphone-preview-change";

export function isIphonePreviewEnabled(): boolean {
  try {
    return localStorage.getItem(IPHONE_PREVIEW_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function applyIphonePreview(enabled: boolean) {
  if (typeof document === "undefined") return;
  const el = document.documentElement;
  if (enabled) {
    el.dataset.iphonePreview = "true";
  } else {
    delete el.dataset.iphonePreview;
  }
}

export function setIphonePreviewEnabled(enabled: boolean) {
  try {
    if (enabled) {
      localStorage.setItem(IPHONE_PREVIEW_STORAGE_KEY, "1");
    } else {
      localStorage.removeItem(IPHONE_PREVIEW_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
  applyIphonePreview(enabled);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(IPHONE_PREVIEW_EVENT));
  }
}

export function useIphonePreview(): [boolean, (next: boolean) => void] {
  const [enabled, setEnabled] = useState<boolean>(() => isIphonePreviewEnabled());
  useEffect(() => {
    const sync = () => {
      const next = isIphonePreviewEnabled();
      setEnabled(next);
    };
    sync();
    window.addEventListener(IPHONE_PREVIEW_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(IPHONE_PREVIEW_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return [enabled, setIphonePreviewEnabled];
}

export function syncColorModeAttr() {
  if (typeof document === "undefined") return;
  const el = document.documentElement;
  if (el.dataset.oledDark === "true") {
    el.dataset.colorMode = "dark";
    return;
  }
  const theme = el.dataset.theme;
  if (theme === "custom") {
    el.dataset.colorMode = relativeLuminance(getSavedCustomTheme().bg) < 0.25 ? "dark" : "light";
    return;
  }

  const appDesign = el.dataset.appDesign;
  const paletteActive = el.dataset.appDesignPalette === "true";

  let isDark = false;
  if (appDesign && paletteActive) {
    isDark = DARK_STUDIO_DESIGNS.has(appDesign);
  } else {
    isDark = DARK_THEMES.has(theme ?? DEFAULT_THEME);
  }
  el.dataset.colorMode = isDark ? "dark" : "light";
}

export function applyTheme(theme: ThemeId, custom?: CustomThemeConfig) {
  document.documentElement.dataset.theme = theme;
  if (theme === "custom") {
    applyCustomVars(custom ?? getSavedCustomTheme());
  } else {
    clearCustomVars();
  }
  applyOledDarkMode(isOledDarkMode());
  syncColorModeAttr();
}

export function getThemeDisplayName(theme: ThemeId): string {
  if (theme === "custom") return "لون مخصص";
  return THEMES.find((t) => t.id === theme)?.name ?? "ليلي ملكي";
}

export function useTheme(): [
  ThemeId,
  (theme: ThemeId) => void,
  CustomThemeConfig,
  (next: CustomThemeConfig) => void,
] {
  const [theme, setThemeState] = useState<ThemeId>(DEFAULT_THEME);
  const [customColors, setCustomColorsState] = useState<CustomThemeConfig>(DEFAULT_CUSTOM_COLORS);

  useEffect(() => {
    const sync = () => {
      const saved = getSavedTheme();
      const savedCustom = getSavedCustomTheme();
      setThemeState(saved);
      setCustomColorsState(savedCustom);
      applyTheme(saved, savedCustom);
    };
    sync();
    window.addEventListener(THEME_EVENT, sync);
    return () => window.removeEventListener(THEME_EVENT, sync);
  }, []);

  const setTheme = (next: ThemeId) => {
    try {
      localStorage.setItem(THEME_KEY, next);
      localStorage.setItem(THEME_V3_KEY, "1");
      localStorage.setItem("nearfa-profile-updated-at", String(Date.now()));
    } catch {
      // ignore storage errors
    }
    if (next !== "custom" && !DARK_THEMES.has(next) && isOledDarkMode()) {
      setOledDarkMode(false);
    }
    const latestCustom = getSavedCustomTheme();
    applyTheme(next, latestCustom);
    setThemeState(next);
    window.dispatchEvent(new Event(THEME_EVENT));
  };

  const setCustomColors = (next: CustomThemeConfig) => {
    try {
      localStorage.setItem(CUSTOM_THEME_KEY, JSON.stringify(next));
      localStorage.setItem(THEME_KEY, "custom");
      localStorage.setItem(THEME_V3_KEY, "1");
      localStorage.setItem("nearfa-profile-updated-at", String(Date.now()));
    } catch {
      // ignore storage errors
    }
    if (relativeLuminance(next.bg) >= 0.25 && isOledDarkMode()) {
      setOledDarkMode(false);
    }
    applyTheme("custom", next);
    setCustomColorsState(next);
    setThemeState("custom");
    window.dispatchEvent(new Event(THEME_EVENT));
  };

  return [theme, setTheme, customColors, setCustomColors];
}

export function applyAppPalette(paletteId: string, flipped: boolean) {
  const palette = APP_COLOR_PALETTES.find((p) => p.id === paletteId) ?? APP_COLOR_PALETTES[0];
  try {
    localStorage.setItem(PALETTE_ID_KEY, palette.id);
    localStorage.setItem(PALETTE_FLIPPED_KEY, flipped ? "1" : "0");
    localStorage.setItem(THEME_V3_KEY, "1");
    localStorage.setItem("nearfa-profile-updated-at", String(Date.now()));
  } catch {
    // ignore storage errors
  }

  if (palette.isOled && flipped) {
    try {
      localStorage.setItem(OLED_DARK_STORAGE_KEY, "1");
      localStorage.setItem(THEME_KEY, "blobs-ink");
    } catch {
      // ignore
    }
    clearCustomVars();
    document.documentElement.dataset.theme = "blobs-ink";
    applyOledDarkMode(true);
    syncColorModeAttr();
    window.dispatchEvent(new Event(OLED_DARK_EVENT));
    window.dispatchEvent(new Event(THEME_EVENT));
    return;
  }

  // Turn off OLED overlay so chosen color palette shines cleanly
  try {
    localStorage.removeItem(OLED_DARK_STORAGE_KEY);
  } catch {
    // ignore
  }
  applyOledDarkMode(false);

  if (palette.id === "brown-cream" && !flipped) {
    try {
      localStorage.setItem(THEME_KEY, "blobs-ink");
    } catch {
      // ignore
    }
    clearCustomVars();
    document.documentElement.dataset.theme = "blobs-ink";
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", "#FAF6EE");
    syncColorModeAttr();
    window.dispatchEvent(new Event(OLED_DARK_EVENT));
    window.dispatchEvent(new Event(THEME_EVENT));
    return;
  }

  const nextCustom: CustomThemeConfig = flipped
    ? { bg: palette.flippedBg, accent: palette.flippedAccent }
    : { bg: palette.creamBg, accent: palette.creamAccent };

  try {
    localStorage.setItem(CUSTOM_THEME_KEY, JSON.stringify(nextCustom));
    localStorage.setItem(THEME_KEY, "custom");
  } catch {
    // ignore
  }
  document.documentElement.dataset.theme = "custom";
  applyCustomVars(nextCustom);
  syncColorModeAttr();
  window.dispatchEvent(new Event(OLED_DARK_EVENT));
  window.dispatchEvent(new Event(THEME_EVENT));
}

export function useAppPalette() {
  const [state, setState] = useState<{ paletteId: string; flipped: boolean }>(() =>
    getSavedPaletteState(),
  );

  useEffect(() => {
    const sync = () => setState(getSavedPaletteState());
    sync();
    window.addEventListener(THEME_EVENT, sync);
    window.addEventListener(OLED_DARK_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(THEME_EVENT, sync);
      window.removeEventListener(OLED_DARK_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const selectPalette = (paletteId: string, flipped?: boolean) => {
    const current = getSavedPaletteState();
    const nextFlipped = typeof flipped === "boolean" ? flipped : current.flipped;
    applyAppPalette(paletteId, nextFlipped);
    setState({ paletteId, flipped: nextFlipped });
  };

  const toggleFlipped = () => {
    const current = getSavedPaletteState();
    const nextFlipped = !current.flipped;
    applyAppPalette(current.paletteId, nextFlipped);
    setState({ paletteId: current.paletteId, flipped: nextFlipped });
  };

  const setFlipped = (nextFlipped: boolean) => {
    const current = getSavedPaletteState();
    applyAppPalette(current.paletteId, nextFlipped);
    setState({ paletteId: current.paletteId, flipped: nextFlipped });
  };

  const activePalette =
    APP_COLOR_PALETTES.find((p) => p.id === state.paletteId) ?? APP_COLOR_PALETTES[0];

  return {
    paletteId: state.paletteId,
    flipped: state.flipped,
    activePalette,
    selectPalette,
    toggleFlipped,
    setFlipped,
  };
}
