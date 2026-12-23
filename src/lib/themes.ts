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
  | "gray";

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

function applyCustomVars(cfg: CustomThemeConfig) {
  const el = document.documentElement;
  const bgLum = relativeLuminance(cfg.bg);
  const isBgDark = bgLum < 0.25;
  const fg = bestInkOn(cfg.bg);
  const card = isBgDark ? mixHex(cfg.bg, "#FFFFFF", 0.06) : mixHex(cfg.bg, "#FFFFFF", 0.55);
  const secondary = isBgDark ? mixHex(cfg.bg, "#FFFFFF", 0.1) : mixHex(cfg.bg, cfg.accent, 0.14);
  const muted = isBgDark ? mixHex(cfg.bg, "#FFFFFF", 0.08) : mixHex(cfg.bg, cfg.accent, 0.1);
  const mutedFg = mixHex(fg, cfg.bg, 0.36);
  const border = isBgDark ? mixHex(cfg.bg, "#FFFFFF", 0.18) : mixHex(cfg.bg, cfg.accent, 0.22);

  const primaryFg = bestInkOn(cfg.accent);
  const surfaceBg = isBgDark ? mixHex(cfg.bg, "#FFFFFF", 0.08) : cfg.accent;
  const surfaceFg = bestInkOn(surfaceBg);
  const surfaceMuted = mixHex(surfaceBg, "#000000", 0.2);
  const surfaceSecondary = mixHex(surfaceBg, "#FFFFFF", 0.12);
  const surfaceBorder = mixHex(surfaceBg, surfaceFg, 0.24);
  const surfacePrimary = isBgDark ? cfg.accent : cfg.bg;
  const surfacePrimaryFg = bestInkOn(surfacePrimary);

  const navBg = isBgDark ? mixHex(cfg.bg, "#000000", 0.18) : mixHex(cfg.accent, "#000000", 0.12);
  const navFg = bestInkOn(navBg);

  const vars: Record<string, string> = {
    "--background": cfg.bg,
    "--foreground": fg,
    "--card": card,
    "--card-foreground": fg,
    "--popover": card,
    "--popover-foreground": fg,
    "--primary": cfg.accent,
    "--primary-foreground": primaryFg,
    "--secondary": secondary,
    "--secondary-foreground": fg,
    "--muted": muted,
    "--muted-foreground": mutedFg,
    "--accent": secondary,
    "--accent-foreground": fg,
    "--border": border,
    "--input": border,
    "--ring": cfg.accent,
    "--bar": cfg.accent,

    "--s-bg": surfaceBg,
    "--s-fg": surfaceFg,
    "--s-muted-fg": mixHex(surfaceFg, surfaceBg, 0.28),
    "--s-muted": surfaceMuted,
    "--s-secondary": surfaceSecondary,
    "--s-border": surfaceBorder,
    "--s-primary": surfacePrimary,
    "--s-primary-fg": surfacePrimaryFg,

    "--h-bg": `linear-gradient(160deg, ${mixHex(surfaceBg, "#FFFFFF", 0.08)}, ${mixHex(surfaceBg, "#000000", 0.12)})`,
    "--h-fg": surfaceFg,
    "--h-muted-fg": mixHex(surfaceFg, surfaceBg, 0.26),
    "--h-muted": surfaceMuted,
    "--h-border": surfaceBorder,
    "--h-primary": surfacePrimary,
    "--h-primary-fg": surfacePrimaryFg,
    "--h-bar": surfacePrimary,
    "--h-shadow": "0 24px 42px -28px rgba(0, 0, 0, 0.45)",

    "--n-bg": navBg,
    "--n-fg": navFg,
    "--n-muted-fg": mixHex(navFg, navBg, 0.3),
    "--n-primary": surfacePrimary,
    "--n-primary-fg": surfacePrimaryFg,
    "--n-border": mixHex(navBg, navFg, 0.2),

    "--reading-bg": "#FFFFFF",
    "--reading-fg": "#1B1917",
    "--reading-ring": cfg.accent,
  };

  for (const [k, v] of Object.entries(vars)) {
    el.style.setProperty(k, v);
  }
}

function clearCustomVars() {
  const el = document.documentElement;
  for (const k of CUSTOM_CSS_VAR_KEYS) {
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
  const appDesign = el.dataset.appDesign;
  const paletteActive = el.dataset.appDesignPalette === "true";

  let isDark = false;
  if (appDesign && paletteActive) {
    isDark = DARK_STUDIO_DESIGNS.has(appDesign);
  } else {
    const theme = el.dataset.theme;
    if (theme === "custom") {
      isDark = relativeLuminance(getSavedCustomTheme().bg) < 0.25;
    } else {
      isDark = DARK_THEMES.has(theme ?? DEFAULT_THEME);
    }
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
    applyTheme("custom", next);
    setCustomColorsState(next);
    setThemeState("custom");
    window.dispatchEvent(new Event(THEME_EVENT));
  };

  return [theme, setTheme, customColors, setCustomColors];
}
