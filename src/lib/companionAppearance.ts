import { useCallback, useEffect, useState } from "react";
import type { AchievementBadge } from "./achievements";

export type NiHatStyle =
  | "straw"
  | "explorer"
  | "cap"
  | "beanie"
  | "wizard"
  | "crown"
  | "none";

export type NaHairStyle = "classic" | "long-curly" | "curly-ponytail";

export type NiHairStyle = "none" | "movie-curly";

export type NaClipStyle = "star" | "heart" | "moon" | "bow" | "crown" | "black-bow";

export type NaHatStyle = "none" | "season1" | "obsidian";

export type NiNecklaceStyle = "none" | "yellow-flowers" | "rose-flowers" | "obsidian-flowers";

export type CompanionAuraStyle =
  | "none"
  | "teal"
  | "aurora"
  | "starlight"
  | "cosmic";

export type VectorLayerShape =
  | {
      type: "circle";
      cx: number;
      cy: number;
      r: number;
      fill: string;
      stroke?: string;
      strokeWidth?: number;
      opacity?: number;
    }
  | {
      type: "ellipse";
      cx: number;
      cy: number;
      rx: number;
      ry: number;
      fill: string;
      stroke?: string;
      strokeWidth?: number;
      opacity?: number;
    }
  | {
      type: "rect";
      x: number;
      y: number;
      width: number;
      height: number;
      rx?: number;
      fill: string;
      stroke?: string;
      strokeWidth?: number;
      opacity?: number;
    }
  | {
      type: "path";
      d: string;
      fill: string;
      stroke?: string;
      strokeWidth?: number;
      strokeLinecap?: "round" | "butt" | "square";
      opacity?: number;
    }
  | {
      type: "polygon";
      points: string;
      fill: string;
      stroke?: string;
      strokeWidth?: number;
      opacity?: number;
    };

export interface CompanionPaletteOverride {
  hairTop?: string;
  hairMid?: string;
  hairDeep?: string;
  hairSheen?: string;
  hatCrown?: string;
  hatBrim?: string;
  hatBand?: string;
  outfitAccent?: string;
  dressTrim?: string;
  eyeMain?: string;
  visorRim?: string;
}

export interface CustomCompanionItem {
  id: string;
  target: "ni" | "na" | "both" | "app";
  slot: "hat" | "hair" | "outfit" | "accessory" | "aura";
  attachPoint: "head" | "torso" | "aura";
  titleAr: string;
  descriptionAr: string;
  unlockSource: "free" | "badge" | "event" | "developer";
  unlockBadgeId?: string;
  paletteOverride?: CompanionPaletteOverride;
  vectorLayers: VectorLayerShape[];
  createdBy: "system" | "developer" | "ai";
  createdAt: number;
}

export interface CompanionAppearanceConfig {
  naHairStyle?: NaHairStyle;
  naHairPresetId: string;
  naClipStyle: NaClipStyle;
  naHatStyle: NaHatStyle;
  naOutfitId?: string;
  niHairStyle?: NiHairStyle;
  niHairPresetId?: string;
  niHatStyle: NiHatStyle;
  niHatColorId: string;
  niNecklaceStyle: NiNecklaceStyle;
  niOutfitId?: string;
  outfitId: string;
  visorId: string;
  auraStyle: CompanionAuraStyle;
  equippedCustomIds: string[];
  unlockedRewardIds: string[];
}

export interface HairPreset {
  id: string;
  labelAr: string;
  top: string;
  mid: string;
  deep: string;
  sheen: string;
  requiredBadgeId?: string;
  devOnly?: boolean;
}

export interface HatColorPreset {
  id: string;
  labelAr: string;
  crownTop: string;
  crownMid: string;
  crownDeep: string;
  bandHex: string;
  requiredBadgeId?: string;
}

export interface OutfitPreset {
  id: string;
  labelAr: string;
  accent: string;
  accentDeep: string;
  trimStart: string;
  trimMid: string;
  trimEnd: string;
  beltBuckle: string;
  requiredBadgeId?: string;
}

export interface VisorPreset {
  id: string;
  labelAr: string;
  eyeMain: string;
  eyeBright: string;
  visorRim: string;
  requiredBadgeId?: string;
}

export const NA_HAIR_PRESETS: HairPreset[] = [
  {
    id: "na-hair-default",
    labelAr: "أزرق ليلي (الافتراضي)",
    top: "#31568D",
    mid: "#1B3560",
    deep: "#0D1E3B",
    sheen: "#7EC9F2",
  },
  {
    id: "na-hair-sky",
    labelAr: "سماوي حريري",
    top: "#38BDF8",
    mid: "#0284C7",
    deep: "#075985",
    sheen: "#E0F2FE",
    requiredBadgeId: "first-task",
  },
  {
    id: "na-hair-rose",
    labelAr: "شعر نا الوردي",
    top: "#FB7185",
    mid: "#E11D48",
    deep: "#881337",
    sheen: "#FFE4E6",
    requiredBadgeId: "nir-pass-s1-t30",
  },
  {
    id: "na-hair-amber",
    labelAr: "ذهبي عسلي",
    top: "#FBBF24",
    mid: "#D97706",
    deep: "#78350F",
    sheen: "#FEF3C7",
    requiredBadgeId: "tasks-45",
  },
  {
    id: "na-hair-violet",
    labelAr: "أرجواني نجمي",
    top: "#A78BFA",
    mid: "#7C3AED",
    deep: "#4C1D95",
    sheen: "#EDE9FE",
    requiredBadgeId: "tasks-120",
  },
  {
    id: "na-hair-silver",
    labelAr: "فضي قمري نادر",
    top: "#E2E8F0",
    mid: "#94A3B8",
    deep: "#334155",
    sheen: "#FFFFFF",
    requiredBadgeId: "tasks-260",
  },
  {
    id: "na-hair-black",
    labelAr: "شعر نا الأسود الملكي",
    top: "#374151",
    mid: "#111827",
    deep: "#030712",
    sheen: "#9CA3AF",
    requiredBadgeId: "store-black-only",
  },
  {
    id: "na-hair-chestnut",
    labelAr: "كستنائي غني دافئ",
    top: "#9A5B32",
    mid: "#643318",
    deep: "#381808",
    sheen: "#E6A87C",
    devOnly: true,
  },
  {
    id: "na-hair-burgundy",
    labelAr: "عنابي مخملي",
    top: "#BE185D",
    mid: "#831843",
    deep: "#4A0724",
    sheen: "#FBCFE8",
    devOnly: true,
  },
  {
    id: "na-hair-emerald",
    labelAr: "زمردي تركوازي",
    top: "#2DD4BF",
    mid: "#0F766E",
    deep: "#064E3B",
    sheen: "#CCFBF1",
    devOnly: true,
  },
];

export const NA_HAIR_STYLES: Array<{
  id: NaHairStyle;
  rewardId: string;
  labelAr: string;
  descAr: string;
  devOnly?: boolean;
}> = [
  {
    id: "classic",
    rewardId: "na-style-classic",
    labelAr: "ناعم كلاسيكي",
    descAr: "التسريحة الملساء الافتراضية",
  },
  {
    id: "long-curly",
    rewardId: "na-style-long-curly",
    labelAr: "كيرلي طويل مموّج",
    descAr: "خصلات طويلة بكيرلي كثيف",
    devOnly: true,
  },
  {
    id: "curly-ponytail",
    rewardId: "na-style-curly-ponytail",
    labelAr: "ذيل حصان كيرلي مرفوع",
    descAr: "شعر مرفوع بربطة ونازل كيرلي",
    devOnly: true,
  },
];

export const NI_HAIR_STYLES: Array<{
  id: NiHairStyle;
  rewardId: string;
  labelAr: string;
  descAr: string;
  devOnly?: boolean;
}> = [
  {
    id: "none",
    rewardId: "ni-style-none",
    labelAr: "بدون شعر",
    descAr: "خوذة ني الكلاسيكية",
  },
  {
    id: "movie-curly",
    rewardId: "ni-style-movie-curly",
    labelAr: "كيرلي سينمائي للرقبة",
    descAr: "تسريحة كيرلي راقية تصل للرقبة",
    devOnly: true,
  },
];

export const NI_HAIR_PRESETS: HairPreset[] = [
  {
    id: "ni-hair-black",
    labelAr: "أسود سينمائي فاخر",
    top: "#28303F",
    mid: "#111622",
    deep: "#04060B",
    sheen: "#64748B",
    devOnly: true,
  },
  {
    id: "ni-hair-espresso",
    labelAr: "بني إسبريسو داكن",
    top: "#5C3A24",
    mid: "#382012",
    deep: "#1B0D06",
    sheen: "#A47252",
    devOnly: true,
  },
  {
    id: "ni-hair-chestnut",
    labelAr: "كستنائي دافئ",
    top: "#9A5B32",
    mid: "#683619",
    deep: "#3B1A08",
    sheen: "#DFA177",
    devOnly: true,
  },
  {
    id: "ni-hair-honey",
    labelAr: "أشقر عسلي",
    top: "#EAB308",
    mid: "#B45309",
    deep: "#713F12",
    sheen: "#FEF08A",
    devOnly: true,
  },
  {
    id: "ni-hair-midnight",
    labelAr: "أزرق ليلي سينمائي",
    top: "#3B82F6",
    mid: "#1E3A8A",
    deep: "#0F172A",
    sheen: "#93C5FD",
    devOnly: true,
  },
  {
    id: "ni-hair-burgundy",
    labelAr: "عنابي فاخر",
    top: "#BE123C",
    mid: "#7F1D1D",
    deep: "#450A0A",
    sheen: "#FDA4AF",
    devOnly: true,
  },
  {
    id: "ni-hair-silver",
    labelAr: "فضي رمادي أنيق",
    top: "#CBD5E1",
    mid: "#64748B",
    deep: "#1E293B",
    sheen: "#F8FAFC",
    devOnly: true,
  },
];

export const NA_CLIP_PRESETS: Array<{
  id: NaClipStyle;
  rewardId: string;
  labelAr: string;
  color: string;
  requiredBadgeId?: string;
}> = [
  { id: "star", rewardId: "na-clip-star", labelAr: "نجمة (الافتراضي)", color: "#5EEAD4" },
  { id: "heart", rewardId: "na-clip-heart", labelAr: "قلب وردي", color: "#FB7185", requiredBadgeId: "stars-15" },
  { id: "moon", rewardId: "na-clip-moon", labelAr: "هلال فضي", color: "#E2E8F0", requiredBadgeId: "reviews-40" },
  { id: "bow", rewardId: "na-clip-bow", labelAr: "فيونكة لؤلؤية", color: "#F472B6", requiredBadgeId: "stars-75" },
  { id: "crown", rewardId: "na-clip-crown", labelAr: "تاج ماسي", color: "#FDE047", requiredBadgeId: "stars-220" },
  { id: "black-bow", rewardId: "na-clip-black-bow", labelAr: "فيونكة سوداء", color: "#111827", requiredBadgeId: "store-black-only" },
];

export const NA_HAT_STYLES: Array<{
  id: NaHatStyle;
  rewardId: string;
  labelAr: string;
  requiredBadgeId?: string;
}> = [
  { id: "none", rewardId: "na-hat-none", labelAr: "بدون قبعة (الافتراضي)" },
  {
    id: "season1",
    rewardId: "na-hat-season1",
    labelAr: "قبعة نا الياقوتية (مستوى ٥)",
    requiredBadgeId: "nir-pass-s1-t5",
  },
  {
    id: "obsidian",
    rewardId: "na-hat-black",
    labelAr: "قبعة نا السوداء الملكية",
    requiredBadgeId: "store-black-only",
  },
];

export const NI_NECKLACE_STYLES: Array<{
  id: NiNecklaceStyle;
  rewardId: string;
  labelAr: string;
  requiredBadgeId?: string;
}> = [
  { id: "none", rewardId: "ni-necklace-none", labelAr: "بدون قلادة (الافتراضي)" },
  {
    id: "rose-flowers",
    rewardId: "ni-necklace-rose",
    labelAr: "قلادة الزهور الزهرية (مستوى ٣٠)",
    requiredBadgeId: "nir-pass-s1-t30",
  },
  {
    id: "yellow-flowers",
    rewardId: "ni-necklace-flowers",
    labelAr: "قلادة الزهور الصفراء (الموسم ١)",
    requiredBadgeId: "nir-pass-s1-finale",
  },
  {
    id: "obsidian-flowers",
    rewardId: "ni-necklace-black",
    labelAr: "قلادة ني السوداء الفاخرة",
    requiredBadgeId: "store-black-only",
  },
];

export const NA_BODY_ACCESSORIES: Array<{
  id: "default" | "rose" | "obsidian";
  rewardId: string;
  outfitId: string;
  labelAr: string;
  color: string;
  requiredBadgeId?: string;
}> = [
  {
    id: "default",
    rewardId: "na-accessories-default",
    outfitId: "",
    labelAr: "الأصلية (الافتراضية)",
    color: "#14B8A6",
  },
  {
    id: "rose",
    rewardId: "na-accessories-rose",
    outfitId: "outfit-crimson",
    labelAr: "إكسسوارات نا الوردية (مستوى ١٥)",
    color: "#F43F5E",
    requiredBadgeId: "nir-pass-s1-t15",
  },
  {
    id: "obsidian",
    rewardId: "na-accessories-black",
    outfitId: "outfit-obsidian",
    labelAr: "إكسسوارات نا السوداء",
    color: "#111827",
    requiredBadgeId: "store-black-only",
  },
];

export const NI_BODY_ACCESSORIES: Array<{
  id: "default" | "rose" | "obsidian";
  rewardId: string;
  outfitId: string;
  labelAr: string;
  color: string;
  requiredBadgeId?: string;
}> = [
  {
    id: "default",
    rewardId: "ni-accessories-default",
    outfitId: "",
    labelAr: "الأصلية (الافتراضية)",
    color: "#14B8A6",
  },
  {
    id: "rose",
    rewardId: "ni-accessories-rose",
    outfitId: "outfit-crimson",
    labelAr: "إكسسوارات ني الوردية (مستوى ١٥)",
    color: "#F43F5E",
    requiredBadgeId: "nir-pass-s1-t15",
  },
  {
    id: "obsidian",
    rewardId: "ni-accessories-black",
    outfitId: "outfit-obsidian",
    labelAr: "إكسسوارات ني السوداء",
    color: "#111827",
    requiredBadgeId: "store-black-only",
  },
];

export const NI_HAT_STYLES: Array<{
  id: NiHatStyle;
  rewardId: string;
  labelAr: string;
  requiredBadgeId?: string;
}> = [
  { id: "straw", rewardId: "ni-hat-straw", labelAr: "قبعة القش (الافتراضية)" },
  { id: "none", rewardId: "ni-hat-none", labelAr: "بدون قبعة (إظهار الرأس والشعر)" },
  { id: "explorer", rewardId: "ni-hat-explorer", labelAr: "قبعة المستكشف", requiredBadgeId: "streak-3" },
  { id: "cap", rewardId: "ni-hat-cap", labelAr: "كاب رياضي", requiredBadgeId: "xp-500" },
  { id: "beanie", rewardId: "ni-hat-beanie", labelAr: "قبعة صوفية", requiredBadgeId: "streak-7" },
  { id: "wizard", rewardId: "ni-hat-wizard", labelAr: "قبعة الساحر الفلكي", requiredBadgeId: "streak-14" },
  { id: "crown", rewardId: "ni-hat-crown", labelAr: "تاج البطولة الذهبي", requiredBadgeId: "streak-30" },
];

export const NI_HAT_COLORS: HatColorPreset[] = [
  {
    id: "gold-straw",
    labelAr: "ذهبي كلاسيكي",
    crownTop: "#FFF5BE",
    crownMid: "#F4B732",
    crownDeep: "#B86B0C",
    bandHex: "#F43F5E",
  },
  {
    id: "teal-ocean",
    labelAr: "تركواز محيطي",
    crownTop: "#CCFBF1",
    crownMid: "#14B8A6",
    crownDeep: "#0F766E",
    bandHex: "#FDE047",
    requiredBadgeId: "first-task",
  },
  {
    id: "navy-cobalt",
    labelAr: "أزرق كوني",
    crownTop: "#DBEAFE",
    crownMid: "#3B82F6",
    crownDeep: "#1D4ED8",
    bandHex: "#38BDF8",
    requiredBadgeId: "streak-3",
  },
  {
    id: "crimson-flame",
    labelAr: "قبعة ني الياقوتية (مستوى ٥)",
    crownTop: "#FFE4E6",
    crownMid: "#F43F5E",
    crownDeep: "#9F1239",
    bandHex: "#FDE047",
    requiredBadgeId: "nir-pass-s1-t5",
  },
  {
    id: "obsidian-royal",
    labelAr: "أسود ملكي فاخر",
    crownTop: "#64748B",
    crownMid: "#1E293B",
    crownDeep: "#090D16",
    bandHex: "#FACC15",
    requiredBadgeId: "streak-30",
  },
];

export const OUTFIT_PRESETS: OutfitPreset[] = [
  {
    id: "outfit-default",
    labelAr: "الزيّ السماوي الأصلي",
    accent: "#14B8A6",
    accentDeep: "#0284C7",
    trimStart: "#0369A1",
    trimMid: "#14B8A6",
    trimEnd: "#0284C7",
    beltBuckle: "#FDE047",
  },
  {
    id: "outfit-mint",
    labelAr: "طقم النعناع المنعش",
    accent: "#2DD4BF",
    accentDeep: "#0D9488",
    trimStart: "#0F766E",
    trimMid: "#5EEAD4",
    trimEnd: "#14B8A6",
    beltBuckle: "#FDE047",
    requiredBadgeId: "words-100",
  },
  {
    id: "outfit-royal",
    labelAr: "الطقم الأرجواني الملكي",
    accent: "#8B5CF6",
    accentDeep: "#6D28D9",
    trimStart: "#5B21B6",
    trimMid: "#A78BFA",
    trimEnd: "#7C3AED",
    beltBuckle: "#FDE047",
    requiredBadgeId: "words-300",
  },
  {
    id: "outfit-emerald",
    labelAr: "الطقم الزمردي",
    accent: "#10B981",
    accentDeep: "#047857",
    trimStart: "#065F46",
    trimMid: "#34D399",
    trimEnd: "#059669",
    beltBuckle: "#FEF08A",
    requiredBadgeId: "words-750",
  },
  {
    id: "outfit-crimson",
    labelAr: "طقم الياقوت القرمزي",
    accent: "#F43F5E",
    accentDeep: "#BE123C",
    trimStart: "#9F1239",
    trimMid: "#FB7185",
    trimEnd: "#E11D48",
    beltBuckle: "#FDE047",
    requiredBadgeId: "words-1500",
  },
  {
    id: "outfit-legend-gold",
    labelAr: "الطقم الذهبي الأسطوري",
    accent: "#F59E0B",
    accentDeep: "#B45309",
    trimStart: "#92400E",
    trimMid: "#FDE047",
    trimEnd: "#D97706",
    beltBuckle: "#FFFFFF",
    requiredBadgeId: "words-3500",
  },
  {
    id: "outfit-obsidian",
    labelAr: "الطقم الأسود الفاخر",
    accent: "#1F2937",
    accentDeep: "#030712",
    trimStart: "#090D16",
    trimMid: "#374151",
    trimEnd: "#111827",
    beltBuckle: "#FACC15",
    requiredBadgeId: "store-black-only",
  },
];

export const VISOR_PRESETS: VisorPreset[] = [
  {
    id: "visor-default",
    labelAr: "عيون تركوازية (الافتراضية)",
    eyeMain: "#2EEAD5",
    eyeBright: "#E0FFF9",
    visorRim: "#67F0DF",
  },
  {
    id: "visor-gold",
    labelAr: "عيون ذهبية متوهّجة",
    eyeMain: "#FACC15",
    eyeBright: "#FEF9C3",
    visorRim: "#FDE047",
    requiredBadgeId: "reviews-250",
  },
];

export const AURA_PRESETS: Array<{
  id: CompanionAuraStyle;
  rewardId: string;
  labelAr: string;
  color: string;
  requiredBadgeId?: string;
}> = [
  { id: "none", rewardId: "aura-none", labelAr: "بدون هالة", color: "#94A3B8" },
  { id: "teal", rewardId: "aura-teal", labelAr: "هالة تركوازية", color: "#2DD4BF", requiredBadgeId: "xp-2500" },
  { id: "aurora", rewardId: "aura-aurora", labelAr: "هالة الشفق القطبي", color: "#A78BFA", requiredBadgeId: "xp-10000" },
  { id: "starlight", rewardId: "aura-starlight", labelAr: "هالة النجوم السماوية", color: "#38BDF8", requiredBadgeId: "xp-35000" },
  { id: "cosmic", rewardId: "aura-cosmic-crown", labelAr: "الهالة الكونية الذهبية", color: "#FACC15", requiredBadgeId: "xp-100000" },
];

const APPEARANCE_KEY = "nearfa-companion-appearance-v1";
const APPEARANCE_EVENT = "nearfa-companion-appearance-change";
const CUSTOM_CATALOG_KEY = "nearfa-custom-cosmetics-cache-v1";

export const DEFAULT_COMPANION_APPEARANCE: CompanionAppearanceConfig = {
  naHairStyle: "classic",
  naHairPresetId: "na-hair-default",
  naClipStyle: "star",
  naHatStyle: "none",
  niHairStyle: "none",
  niHairPresetId: "ni-hair-black",
  niHatStyle: "straw",
  niHatColorId: "gold-straw",
  niNecklaceStyle: "none",
  outfitId: "outfit-default",
  visorId: "visor-default",
  auraStyle: "none",
  equippedCustomIds: [],
  unlockedRewardIds: [],
};

export function readCompanionAppearance(): CompanionAppearanceConfig {
  if (typeof window === "undefined") return { ...DEFAULT_COMPANION_APPEARANCE };
  try {
    const raw = localStorage.getItem(APPEARANCE_KEY);
    if (!raw) return { ...DEFAULT_COMPANION_APPEARANCE };
    const parsed = JSON.parse(raw) as Partial<CompanionAppearanceConfig>;
    return {
      naHairStyle:
        parsed.naHairStyle === "long-curly" ||
        parsed.naHairStyle === "curly-ponytail" ||
        parsed.naHairStyle === "classic"
          ? parsed.naHairStyle
          : "classic",
      naHairPresetId:
        typeof parsed.naHairPresetId === "string" &&
        NA_HAIR_PRESETS.some((p) => p.id === parsed.naHairPresetId)
          ? parsed.naHairPresetId
          : "na-hair-default",
      niHairStyle:
        parsed.niHairStyle === "movie-curly" || parsed.niHairStyle === "none"
          ? parsed.niHairStyle
          : "none",
      niHairPresetId:
        typeof parsed.niHairPresetId === "string" &&
        NI_HAIR_PRESETS.some((p) => p.id === parsed.niHairPresetId)
          ? parsed.niHairPresetId
          : "ni-hair-black",
      naClipStyle:
        typeof parsed.naClipStyle === "string" &&
        NA_CLIP_PRESETS.some((p) => p.id === parsed.naClipStyle)
          ? (parsed.naClipStyle as NaClipStyle)
          : "star",
      naHatStyle:
        typeof parsed.naHatStyle === "string" &&
        NA_HAT_STYLES.some((p) => p.id === parsed.naHatStyle)
          ? (parsed.naHatStyle as NaHatStyle)
          : "none",
      naOutfitId:
        typeof parsed.naOutfitId === "string" &&
        OUTFIT_PRESETS.some((p) => p.id === parsed.naOutfitId)
          ? parsed.naOutfitId
          : undefined,
      niHatStyle:
        typeof parsed.niHatStyle === "string" &&
        NI_HAT_STYLES.some((p) => p.id === parsed.niHatStyle)
          ? (parsed.niHatStyle as NiHatStyle)
          : "straw",
      niHatColorId:
        typeof parsed.niHatColorId === "string" &&
        NI_HAT_COLORS.some((p) => p.id === parsed.niHatColorId)
          ? parsed.niHatColorId
          : "gold-straw",
      niNecklaceStyle:
        typeof parsed.niNecklaceStyle === "string" &&
        NI_NECKLACE_STYLES.some((p) => p.id === parsed.niNecklaceStyle)
          ? (parsed.niNecklaceStyle as NiNecklaceStyle)
          : "none",
      niOutfitId:
        typeof parsed.niOutfitId === "string" &&
        OUTFIT_PRESETS.some((p) => p.id === parsed.niOutfitId)
          ? parsed.niOutfitId
          : undefined,
      outfitId:
        typeof parsed.outfitId === "string" &&
        OUTFIT_PRESETS.some((p) => p.id === parsed.outfitId)
          ? parsed.outfitId
          : "outfit-default",
      visorId:
        typeof parsed.visorId === "string" &&
        VISOR_PRESETS.some((p) => p.id === parsed.visorId)
          ? parsed.visorId
          : "visor-default",
      auraStyle:
        typeof parsed.auraStyle === "string" &&
        AURA_PRESETS.some((p) => p.id === parsed.auraStyle)
          ? (parsed.auraStyle as CompanionAuraStyle)
          : "none",
      equippedCustomIds: Array.isArray(parsed.equippedCustomIds)
        ? parsed.equippedCustomIds.filter((x): x is string => typeof x === "string").slice(0, 12)
        : [],
      unlockedRewardIds: Array.isArray(parsed.unlockedRewardIds)
        ? parsed.unlockedRewardIds.filter((x): x is string => typeof x === "string").slice(0, 80)
        : [],
    };
  } catch {
    return { ...DEFAULT_COMPANION_APPEARANCE };
  }
}

export function writeCompanionAppearance(patch: Partial<CompanionAppearanceConfig>): CompanionAppearanceConfig {
  const prev = readCompanionAppearance();
  const next: CompanionAppearanceConfig = {
    ...prev,
    ...patch,
    equippedCustomIds: patch.equippedCustomIds ?? prev.equippedCustomIds,
    unlockedRewardIds: patch.unlockedRewardIds ?? prev.unlockedRewardIds,
  };
  try {
    localStorage.setItem(APPEARANCE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(APPEARANCE_EVENT));
  } catch {
    // ignore quota errors
  }
  return next;
}

export function unlockCustomRewards(ids: string[]) {
  const clean = ids.map((s) => s.trim()).filter(Boolean);
  if (clean.length === 0) return;
  const prev = readCompanionAppearance();
  const merged = Array.from(new Set([...prev.unlockedRewardIds, ...clean]));
  writeCompanionAppearance({ unlockedRewardIds: merged });
}

export function equipCustomCosmetic(id: string, equip = true) {
  const prev = readCompanionAppearance();
  const unlocked = prev.unlockedRewardIds.includes(id)
    ? prev.unlockedRewardIds
    : [...prev.unlockedRewardIds, id];
  const equipped = equip
    ? Array.from(new Set([...prev.equippedCustomIds, id]))
    : prev.equippedCustomIds.filter((x) => x !== id);
  writeCompanionAppearance({
    unlockedRewardIds: unlocked,
    equippedCustomIds: equipped,
  });
}

let cachedCosmeticsMem: CustomCompanionItem[] | null = null;
let cosmeticsFetchInFlight: Promise<CustomCompanionItem[]> | null = null;
let lastCosmeticsFetchAt = 0;

export function readCachedCustomCosmetics(): CustomCompanionItem[] {
  if (cachedCosmeticsMem) return cachedCosmeticsMem;
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(CUSTOM_CATALOG_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    cachedCosmeticsMem = Array.isArray(parsed) ? parsed : [];
    return cachedCosmeticsMem;
  } catch {
    return [];
  }
}

export function writeCachedCustomCosmetics(items: CustomCompanionItem[]) {
  const nextJson = JSON.stringify(items);
  let prevJson: string | null = null;
  try {
    prevJson = localStorage.getItem(CUSTOM_CATALOG_KEY);
  } catch {
    // ignore
  }
  cachedCosmeticsMem = items;
  if (prevJson === nextJson) return;
  try {
    localStorage.setItem(CUSTOM_CATALOG_KEY, nextJson);
    window.dispatchEvent(new Event(APPEARANCE_EVENT));
  } catch {
    // ignore quota errors
  }
}

export async function refreshCustomCosmeticsFromServer(force = false): Promise<CustomCompanionItem[]> {
  const now = Date.now();
  if (!force && now - lastCosmeticsFetchAt < 120_000 && cachedCosmeticsMem) {
    return cachedCosmeticsMem;
  }
  if (!force && cosmeticsFetchInFlight) {
    return cosmeticsFetchInFlight;
  }
  cosmeticsFetchInFlight = (async () => {
    try {
      const res = await fetch("/api/cosmetics", { cache: "no-store" });
      lastCosmeticsFetchAt = Date.now();
      if (!res.ok) return readCachedCustomCosmetics();
      const data = (await res.json()) as { items?: CustomCompanionItem[] };
      const items = Array.isArray(data.items) ? data.items : [];
      writeCachedCustomCosmetics(items);
      return items;
    } catch {
      return readCachedCustomCosmetics();
    } finally {
      cosmeticsFetchInFlight = null;
    }
  })();
  return cosmeticsFetchInFlight;
}

export function isPresetUnlocked(
  requiredBadgeId: string | undefined,
  unlockedBadges: AchievementBadge[],
  unlockedRewardIds: string[],
  rewardId: string,
  isAdmin = false,
): boolean {
  if (isAdmin || !requiredBadgeId) return true;
  if (unlockedRewardIds.includes(rewardId) || unlockedRewardIds.includes(requiredBadgeId)) return true;
  return unlockedBadges.some((b) => b.id === requiredBadgeId && b.unlocked);
}

export function useCompanionAppearance(): {
  appearance: CompanionAppearanceConfig;
  customItems: CustomCompanionItem[];
  updateAppearance: (patch: Partial<CompanionAppearanceConfig>) => void;
  toggleCustomItem: (id: string) => void;
  resetAppearance: () => void;
} {
  const [appearance, setAppearance] = useState<CompanionAppearanceConfig>(() =>
    readCompanionAppearance(),
  );
  const [customItems, setCustomItems] = useState<CustomCompanionItem[]>(() =>
    readCachedCustomCosmetics(),
  );

  useEffect(() => {
    const sync = () => {
      setAppearance(readCompanionAppearance());
      setCustomItems(readCachedCustomCosmetics());
    };
    window.addEventListener(APPEARANCE_EVENT, sync);
    window.addEventListener("storage", sync);
    // Deduped, lazy once-per-session fetch — zero network or render storm across multiple NiRobot instances
    if (Date.now() - lastCosmeticsFetchAt > 120_000) {
      void refreshCustomCosmeticsFromServer(false).then((items) => {
        setCustomItems((prev) => (prev === items ? prev : items));
      });
    }
    return () => {
      window.removeEventListener(APPEARANCE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const updateAppearance = useCallback((patch: Partial<CompanionAppearanceConfig>) => {
    setAppearance(writeCompanionAppearance(patch));
  }, []);

  const toggleCustomItem = useCallback((id: string) => {
    const curr = readCompanionAppearance();
    const active = curr.equippedCustomIds.includes(id);
    const nextEquipped = active
      ? curr.equippedCustomIds.filter((x) => x !== id)
      : [...curr.equippedCustomIds, id];
    setAppearance(writeCompanionAppearance({ equippedCustomIds: nextEquipped }));
  }, []);

  const resetAppearance = useCallback(() => {
    const curr = readCompanionAppearance();
    setAppearance(
      writeCompanionAppearance({
        ...DEFAULT_COMPANION_APPEARANCE,
        unlockedRewardIds: curr.unlockedRewardIds,
      }),
    );
  }, []);

  return {
    appearance,
    customItems,
    updateAppearance,
    toggleCustomItem,
    resetAppearance,
  };
}
