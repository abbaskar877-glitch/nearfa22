import { useCallback, useEffect, useState } from "react";
import { syncColorModeAttr } from "./themes";

export type HomeSectionBlockId =
  | "quickTabs"
  | "goals"
  | "everyday"
  | "group:review"
  | "group:start"
  | "group:media"
  | "group:special"
  | "specialties";

export type HomeGroupId = "review" | "start" | "media" | "special";

export type StudioAppDesignId =
  | "nova"
  | "raycast"
  | "stripe"
  | "cupertino"
  | "duolingo"
  | "linear"
  | "notion"
  | "spotify"
  | "airbnb";

export type HomeDesignPresetId =
  | "signature"
  | StudioAppDesignId
  | "classic"
  | "bento"
  | "tiles"
  | "compact"
  | "focus"
  | "editorial"
  | "dock"
  | "magazine"
  | "capsule"
  | "dashboard"
  | "showcase"
  | "minimal";

export interface HomeDesignPresetMeta {
  id: HomeDesignPresetId;
  name: string;
  tagline: string;
  shapeLabel: string;
  tier: "studio" | "layout";
  brandHint?: string;
  /** [canvasHex, surfaceHex, accentHex, inkHex] for faithful miniature preview */
  paletteSwatches?: [string, string, string, string];
  sectionOrder: HomeSectionBlockId[];
}

export type HomeItemId =
  | "review_today"
  | "review_hard"
  | "placement"
  | "translate"
  | "vision_vocab"
  | "guide"
  | "level_zero"
  | "words"
  | "sentences"
  | "grammar"
  | "tracing"
  | "spelling"
  | "stories"
  | "listening"
  | "podcasts"
  | "cartoons"
  | "ai_coach"
  | "ni_na_call"
  | "anatomy"
  | "school"
  | "kids"
  | "sign_language";

export interface HomeItemMeta {
  id: HomeItemId;
  title: string;
  defaultGroup: HomeGroupId;
}

export const HOME_ITEM_CATALOG: HomeItemMeta[] = [
  { id: "review_today", title: "مراجعة ما درسته اليوم", defaultGroup: "review" },
  { id: "review_hard", title: "مراجعة الكلمات الصعبة", defaultGroup: "review" },
  { id: "placement", title: "اختبار تحديد المستوى", defaultGroup: "review" },

  { id: "translate", title: "المترجم الشامل", defaultGroup: "start" },
  { id: "vision_vocab", title: "عدسة الكاميرا والمفردات", defaultGroup: "start" },
  { id: "guide", title: "دلّيني · دليل التائهين", defaultGroup: "start" },
  { id: "level_zero", title: "المستوى صفر (اختياري)", defaultGroup: "start" },
  { id: "words", title: "القاموس", defaultGroup: "start" },
  { id: "sentences", title: "الجمل", defaultGroup: "start" },
  { id: "grammar", title: "القواعد", defaultGroup: "start" },
  { id: "tracing", title: "التدريب على الخط والتتبع", defaultGroup: "start" },
  { id: "spelling", title: "التدريب على الإملاء", defaultGroup: "start" },

  { id: "stories", title: "القصص والروايات المتدرجة", defaultGroup: "media" },
  { id: "listening", title: "إستماع", defaultGroup: "media" },
  { id: "podcasts", title: "البودكاست الصوتي", defaultGroup: "media" },
  { id: "cartoons", title: "المقاطع الكرتونية", defaultGroup: "media" },
  { id: "ai_coach", title: "المعلم الذكي للقراءة", defaultGroup: "media" },
  { id: "ni_na_call", title: "حوار مع Ni, NA", defaultGroup: "media" },

  { id: "anatomy", title: "التشريح ثلاثي الأبعاد", defaultGroup: "special" },
  { id: "school", title: "المناهج الدراسية · 22 دولة عربية", defaultGroup: "special" },
  { id: "kids", title: "علّم طفلك", defaultGroup: "special" },
  { id: "sign_language", title: "لغة الإشارة الشاملة", defaultGroup: "special" },
];

export const HOME_GROUP_LABELS: Record<HomeGroupId, string> = {
  review: "المراجعة",
  start: "ابدأ من هنا",
  media: "اقرأ واستمع",
  special: "مسارات خاصة",
};

export const HOME_BLOCK_LABELS: Record<HomeSectionBlockId, string> = {
  quickTabs: "القصص والأقسام السريعة",
  goals: "دروس اليوم والأهداف",
  everyday: "التحدث والأفعال اليومية",
  "group:review": "المراجعة",
  "group:start": "ابدأ من هنا",
  "group:media": "اقرأ واستمع",
  "group:special": "مسارات خاصة",
  specialties: "التخصصات",
};

export const DEFAULT_SECTION_ORDER: HomeSectionBlockId[] = [
  "quickTabs",
  "goals",
  "everyday",
  "group:review",
  "group:start",
  "group:media",
  "group:special",
  "specialties",
];

export const DEFAULT_GROUP_ITEMS: Record<HomeGroupId, HomeItemId[]> = {
  review: ["review_today", "review_hard", "placement"],
  start: ["guide", "translate", "vision_vocab", "level_zero", "words", "sentences", "grammar", "tracing", "spelling"],
  media: ["stories", "listening", "podcasts", "cartoons", "ai_coach", "ni_na_call"],
  special: ["school", "kids", "sign_language"],
};

export const HOME_DESIGN_PRESETS: HomeDesignPresetMeta[] = [
  // === 9 Flagship Full-App Studio Designs (transform entire app: palette, fonts, nav, cards, home) ===
  {
    id: "nova",
    name: "الكريمي والإسبريسو الدافئ (الافتراضي)",
    brandHint: "الشكل الافتراضي",
    tagline: "خلفية كريمية دافئة، بطاقات ناعمة، حبر إسبريسو عميق ولمعات برونزية متناغمة",
    shapeLabel: "الافتراضي الكامل",
    tier: "studio",
    paletteSwatches: ["#FAF6EE", "#F7F1E3", "#4A3222", "#9E6E46"],
    sectionOrder: [...DEFAULT_SECTION_ORDER],
  },
  {
    id: "signature",
    name: "هوية Blobs · الحبر والخوخ",
    tagline: "أبيض نقي مع حبر #1D1C2B وخوخ دافئ #F7B986 وموجات عضوية وشخصيتي نا وني",
    shapeLabel: "هوية كلاسيكية",
    tier: "layout",
    paletteSwatches: ["#FFFFFF", "#1D1C2B", "#F7B986", "#FCEBD8"],
    sectionOrder: [...DEFAULT_SECTION_ORDER],
  },
  {
    id: "raycast",
    name: "رايكاست الداكن",
    brandHint: "طابع Raycast Pro",
    tagline: "واجهة أوامر زجاجية سوداء، خطوط شعرية مضيئة، وحركة ضغط زنبركية فائقة السرعة",
    shapeLabel: "تطبيق كامل",
    tier: "studio",
    paletteSwatches: ["#09090B", "#141418", "#FF6363", "#FAFAFA"],
    sectionOrder: [
      "group:start",
      "goals",
      "group:review",
      "everyday",
      "quickTabs",
      "group:media",
      "specialties",
      "group:special",
    ],
  },
  {
    id: "stripe",
    name: "سترايب الدقيق",
    brandHint: "طابع Stripe",
    tagline: "بياض معماري هادئ، ظلال متعددة الطبقات، ونسب نيلي دقيق مع تفاعل ناعم",
    shapeLabel: "تطبيق كامل",
    tier: "studio",
    paletteSwatches: ["#F6F9FC", "#FFFFFF", "#635BFF", "#0A2540"],
    sectionOrder: [
      "goals",
      "group:start",
      "group:review",
      "quickTabs",
      "everyday",
      "group:media",
      "specialties",
      "group:special",
    ],
  },
  {
    id: "cupertino",
    name: "كوبرتينو",
    brandHint: "طابع Apple",
    tagline: "زجاج ضبابي ناعم، مساحات بيضاء هادئة، وحلقة نشاط يومية وشريط عائم",
    shapeLabel: "تطبيق كامل",
    tier: "studio",
    paletteSwatches: ["#F5F5F7", "#FFFFFF", "#0071E3", "#1D1D1F"],
    sectionOrder: [
      "goals",
      "group:start",
      "quickTabs",
      "group:review",
      "group:media",
      "everyday",
      "specialties",
      "group:special",
    ],
  },
  {
    id: "duolingo",
    name: "المرح التفاعلي",
    brandHint: "طابع Duolingo",
    tagline: "أزرار ثلاثية الأبعاد ملموسة، ألوان مشرقة محفّزة، ومسار يومي حيوي",
    shapeLabel: "تطبيق كامل",
    tier: "studio",
    paletteSwatches: ["#FFFFFF", "#F7F7F7", "#58CC02", "#3C3C3C"],
    sectionOrder: [
      "goals",
      "group:review",
      "group:start",
      "everyday",
      "quickTabs",
      "group:media",
      "group:special",
      "specialties",
    ],
  },
  {
    id: "linear",
    name: "الحرفة الهندسية",
    brandHint: "طابع Linear",
    tagline: "داكن هندسي فائق الدقة بخطوط رفيعة، أرقام مرصوفة، وشريط أوامر عائم",
    shapeLabel: "تطبيق كامل",
    tier: "studio",
    paletteSwatches: ["#0B0C0E", "#131519", "#5E6AD2", "#F4F5F8"],
    sectionOrder: [
      "group:start",
      "group:review",
      "goals",
      "everyday",
      "specialties",
      "group:media",
      "quickTabs",
      "group:special",
    ],
  },
  {
    id: "notion",
    name: "دفتر المعرفة",
    brandHint: "طابع Notion",
    tagline: "ورق دافئ هادئ بعناوين تحريرية فخمة وتنظيم كالمفكرة بلا أي ضوضاء",
    shapeLabel: "تطبيق كامل",
    tier: "studio",
    paletteSwatches: ["#FBF9F5", "#FFFFFF", "#B84A27", "#231F1C"],
    sectionOrder: [
      "group:start",
      "goals",
      "group:review",
      "group:media",
      "everyday",
      "group:special",
      "quickTabs",
      "specialties",
    ],
  },
  {
    id: "spotify",
    name: "المسرح الصوتي",
    brandHint: "طابع Spotify",
    tagline: "واجهة داكنة سينمائية مع شبكة وصول سريع فورية ورفوف أغلفة منزلقة",
    shapeLabel: "تطبيق كامل",
    tier: "studio",
    paletteSwatches: ["#121212", "#181818", "#1DB954", "#FFFFFF"],
    sectionOrder: [
      "quickTabs",
      "group:media",
      "specialties",
      "group:start",
      "everyday",
      "group:review",
      "group:special",
      "goals",
    ],
  },
  {
    id: "airbnb",
    name: "الاستكشاف الأنيق",
    brandHint: "طابع Airbnb",
    tagline: "أبيض معماري نظيف بظلال ناعمة وشريط استكشاف علوي وتبويبات أيقونات",
    shapeLabel: "تطبيق كامل",
    tier: "studio",
    paletteSwatches: ["#FFFFFF", "#F7F7F7", "#FF385C", "#222222"],
    sectionOrder: [
      "quickTabs",
      "specialties",
      "group:start",
      "group:media",
      "goals",
      "everyday",
      "group:review",
      "group:special",
    ],
  },

  // === 12 Home Screen Layout Designs ===
  {
    id: "classic",
    name: "الكلاسيكي",
    tagline: "غلاف علوي وقوائم منظّمة بصفوف كاملة",
    shapeLabel: "صفوف عمودية",
    tier: "layout",
    sectionOrder: [...DEFAULT_SECTION_ORDER],
  },
  {
    id: "bento",
    name: "شبكة البينتو",
    tagline: "بطاقات بأحجام متفاوتة ومربعات مميزة",
    shapeLabel: "مربعات متفاوتة",
    tier: "layout",
    sectionOrder: [
      "goals",
      "group:start",
      "everyday",
      "quickTabs",
      "group:media",
      "group:review",
      "group:special",
      "specialties",
    ],
  },
  {
    id: "tiles",
    name: "المربعات الواسعة",
    tagline: "شبكة ٢×٢ متناسقة بأيقونات كبيرة واضحة",
    shapeLabel: "مربعات متساوية",
    tier: "layout",
    sectionOrder: [
      "group:start",
      "group:media",
      "specialties",
      "quickTabs",
      "everyday",
      "group:review",
      "group:special",
      "goals",
    ],
  },
  {
    id: "compact",
    name: "المضغوط السريع",
    tagline: "خانات مكثّفة وتمرير قليل للوصول الفوري",
    shapeLabel: "مضغوط وعملي",
    tier: "layout",
    sectionOrder: [
      "goals",
      "group:review",
      "group:start",
      "everyday",
      "quickTabs",
      "group:media",
      "group:special",
      "specialties",
    ],
  },
  {
    id: "focus",
    name: "التركيز الهادئ",
    tagline: "غلاف كبير وبطاقات منفصلة بمساحات مريحة",
    shapeLabel: "بطاقات كبيرة",
    tier: "layout",
    sectionOrder: [
      "quickTabs",
      "goals",
      "group:start",
      "group:review",
      "group:media",
      "specialties",
      "everyday",
      "group:special",
    ],
  },
  {
    id: "editorial",
    name: "الأشرطة الحديثة",
    tagline: "رفوف أفقية منزلقة وزوايا حادة أنيقة",
    shapeLabel: "سحب أفقي",
    tier: "layout",
    sectionOrder: [
      "specialties",
      "quickTabs",
      "group:media",
      "everyday",
      "group:start",
      "group:review",
      "goals",
      "group:special",
    ],
  },
  {
    id: "dock",
    name: "الأيقونات الذكية",
    tagline: "شبكة ٣ أعمدة كشاشة تطبيقات الهاتف للوصول السريع",
    shapeLabel: "أيقونات مصغّرة",
    tier: "layout",
    sectionOrder: [
      "group:start",
      "group:review",
      "group:media",
      "group:special",
      "everyday",
      "quickTabs",
      "specialties",
      "goals",
    ],
  },
  {
    id: "magazine",
    name: "المجلة الأنيقة",
    tagline: "بطاقة رئيسية بارزة أول كل قسم تليها بطاقات مرقّمة",
    shapeLabel: "تصميم مجلة",
    tier: "layout",
    sectionOrder: [
      "quickTabs",
      "group:media",
      "group:start",
      "specialties",
      "everyday",
      "group:review",
      "goals",
      "group:special",
    ],
  },
  {
    id: "capsule",
    name: "الكبسولات الناعمة",
    tagline: "بطاقات دائرية ناعمة وأزرار انسيابية مريحة للعين",
    shapeLabel: "حواف دائرية",
    tier: "layout",
    sectionOrder: [
      "goals",
      "quickTabs",
      "group:review",
      "group:start",
      "group:media",
      "everyday",
      "group:special",
      "specialties",
    ],
  },
  {
    id: "dashboard",
    name: "لوحة القيادة",
    tagline: "مؤشرات رقمية واضحة في الأعلى ولوحات منظمة بدقة",
    shapeLabel: "لوحة مؤشرات",
    tier: "layout",
    sectionOrder: [
      "goals",
      "group:review",
      "everyday",
      "group:start",
      "specialties",
      "group:media",
      "group:special",
      "quickTabs",
    ],
  },
  {
    id: "showcase",
    name: "المعرض السينمائي",
    tagline: "غلاف طويل ملفت وبطاقات طولية واسعة كالمعرض",
    shapeLabel: "بطاقات طولية",
    tier: "layout",
    sectionOrder: [
      "quickTabs",
      "specialties",
      "group:media",
      "group:special",
      "group:start",
      "everyday",
      "group:review",
      "goals",
    ],
  },
  {
    id: "minimal",
    name: "البسيط الفائق",
    tagline: "واجهة هادئة بلا صناديق ثقيلة بخطوط فاصلة ناعمة",
    shapeLabel: "تخطيط هادئ",
    tier: "layout",
    sectionOrder: [
      "group:start",
      "group:review",
      "goals",
      "group:media",
      "everyday",
      "group:special",
      "quickTabs",
      "specialties",
    ],
  },
];

export const STUDIO_APP_DESIGNS = HOME_DESIGN_PRESETS.filter(
  (preset) => preset.tier === "studio",
);

export const HOME_LAYOUT_DESIGNS = HOME_DESIGN_PRESETS.filter(
  (preset) => preset.tier === "layout",
);

const HOME_DESIGN_SET = new Set<HomeDesignPresetId>(
  HOME_DESIGN_PRESETS.map((preset) => preset.id),
);

const STUDIO_DESIGN_SET = new Set<string>(
  STUDIO_APP_DESIGNS.map((preset) => preset.id),
);

export function isStudioAppDesign(id: HomeDesignPresetId): id is StudioAppDesignId {
  return STUDIO_DESIGN_SET.has(id);
}

export function getHomeDesignPreset(id: HomeDesignPresetId): HomeDesignPresetMeta {
  return HOME_DESIGN_PRESETS.find((p) => p.id === id) ?? HOME_DESIGN_PRESETS.find((p) => p.id === "nova") ?? HOME_DESIGN_PRESETS[0];
}

export interface AppWallpaperConfig {
  dataUrl: string | null;
  dim: number;
  blur: boolean;
}

export interface HomeLayoutConfig {
  designId: HomeDesignPresetId;
  useDesignPalette?: boolean;
  sectionOrder: HomeSectionBlockId[];
  groupItems: Record<HomeGroupId, HomeItemId[]>;
  hiddenItems: HomeItemId[];
  hiddenSections: HomeSectionBlockId[];
}

export interface AppCustomizationState {
  fontScale: number;
  headingScale: number;
  wallpaper: AppWallpaperConfig;
  homeLayout: HomeLayoutConfig;
}

export const FONT_SCALE_MIN = 0.85;
export const FONT_SCALE_MAX = 1.3;
export const HEADING_SCALE_MIN = 0.8;
export const HEADING_SCALE_MAX = 1.35;

export const FONT_SCALE_PRESETS: Array<{ value: number; label: string }> = [
  { value: 0.88, label: "صغير" },
  { value: 1.0, label: "عادي" },
  { value: 1.08, label: "متوسط" },
  { value: 1.16, label: "كبير" },
  { value: 1.26, label: "كبير جداً" },
];

export const HEADING_SCALE_PRESETS: Array<{ value: number; label: string }> = [
  { value: 0.85, label: "صغير" },
  { value: 1.0, label: "عادي" },
  { value: 1.12, label: "كبير" },
  { value: 1.25, label: "ضخم" },
];

const CUSTOMIZATION_KEY = "nearfa-app-customization-v1";
const HOME_V3_KEY = "nearfa-home-v3";
const WALLPAPER_KEY = "nearfa-app-wallpaper-v1";
const CUSTOMIZATION_EVENT = "nearfa-app-customization-change";

const ALL_BLOCK_IDS = new Set<HomeSectionBlockId>(DEFAULT_SECTION_ORDER);
const ALL_GROUP_IDS: HomeGroupId[] = ["review", "start", "media", "special"];
const ALL_ITEM_IDS = new Set<HomeItemId>(HOME_ITEM_CATALOG.map((item) => item.id));

function cloneDefaultHomeLayout(): HomeLayoutConfig {
  return {
    designId: "nova",
    useDesignPalette: true,
    sectionOrder: [...DEFAULT_SECTION_ORDER],
    groupItems: {
      review: [...DEFAULT_GROUP_ITEMS.review],
      start: [...DEFAULT_GROUP_ITEMS.start],
      media: [...DEFAULT_GROUP_ITEMS.media],
      special: [...DEFAULT_GROUP_ITEMS.special],
    },
    hiddenItems: [],
    hiddenSections: [],
  };
}

export const DEFAULT_CUSTOMIZATION: AppCustomizationState = {
  fontScale: 1.0,
  headingScale: 1.0,
  wallpaper: {
    dataUrl: null,
    dim: 0.45,
    blur: false,
  },
  homeLayout: cloneDefaultHomeLayout(),
};

function clampFontScale(value: unknown): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return 1.0;
  return Math.round(Math.min(FONT_SCALE_MAX, Math.max(FONT_SCALE_MIN, num)) * 100) / 100;
}

function clampHeadingScale(value: unknown): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return 1.0;
  return Math.round(Math.min(HEADING_SCALE_MAX, Math.max(HEADING_SCALE_MIN, num)) * 100) / 100;
}

function clampDim(value: unknown): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0.45;
  return Math.round(Math.min(0.85, Math.max(0.15, num)) * 100) / 100;
}

function normalizeHomeLayout(raw: unknown): HomeLayoutConfig {
  const fallback = cloneDefaultHomeLayout();
  if (!raw || typeof raw !== "object") return fallback;
  const obj = raw as Partial<HomeLayoutConfig>;

  const sectionOrder: HomeSectionBlockId[] = [];
  if (Array.isArray(obj.sectionOrder)) {
    for (const id of obj.sectionOrder) {
      if (ALL_BLOCK_IDS.has(id as HomeSectionBlockId) && !sectionOrder.includes(id as HomeSectionBlockId)) {
        sectionOrder.push(id as HomeSectionBlockId);
      }
    }
  }
  for (const id of DEFAULT_SECTION_ORDER) {
    if (!sectionOrder.includes(id)) {
      if (id === "everyday") {
        const goalsIdx = sectionOrder.indexOf("goals");
        const quickIdx = sectionOrder.indexOf("quickTabs");
        const insertAt = goalsIdx >= 0 ? goalsIdx + 1 : quickIdx >= 0 ? quickIdx + 1 : 0;
        sectionOrder.splice(insertAt, 0, id);
      } else {
        sectionOrder.push(id);
      }
    }
  }

  const assigned = new Set<HomeItemId>();
  const groupItems: Record<HomeGroupId, HomeItemId[]> = {
    review: [],
    start: [],
    media: [],
    special: [],
  };

  const rawGroups = obj.groupItems && typeof obj.groupItems === "object" ? obj.groupItems : {};
  for (const gid of ALL_GROUP_IDS) {
    const list = (rawGroups as Record<string, unknown>)[gid];
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      if (ALL_ITEM_IDS.has(item as HomeItemId) && !assigned.has(item as HomeItemId)) {
        groupItems[gid].push(item as HomeItemId);
        assigned.add(item as HomeItemId);
      }
    }
  }

  for (const meta of HOME_ITEM_CATALOG) {
    if (!assigned.has(meta.id)) {
      groupItems[meta.defaultGroup].push(meta.id);
      assigned.add(meta.id);
    }
  }

  const hiddenItems: HomeItemId[] = [];
  if (Array.isArray(obj.hiddenItems)) {
    for (const item of obj.hiddenItems) {
      if (ALL_ITEM_IDS.has(item as HomeItemId) && !hiddenItems.includes(item as HomeItemId)) {
        hiddenItems.push(item as HomeItemId);
      }
    }
  }

  const hiddenSections: HomeSectionBlockId[] = [];
  if (Array.isArray(obj.hiddenSections)) {
    for (const id of obj.hiddenSections) {
      if (ALL_BLOCK_IDS.has(id as HomeSectionBlockId) && !hiddenSections.includes(id as HomeSectionBlockId)) {
        hiddenSections.push(id as HomeSectionBlockId);
      }
    }
  }

  const designId: HomeDesignPresetId = HOME_DESIGN_SET.has(
    obj.designId as HomeDesignPresetId,
  )
    ? (obj.designId as HomeDesignPresetId)
    : "nova";

  const useDesignPalette = obj.useDesignPalette !== false;

  return {
    designId,
    useDesignPalette,
    sectionOrder,
    groupItems,
    hiddenItems,
    hiddenSections,
  };
}

export function readCustomizationState(): AppCustomizationState {
  if (typeof window === "undefined") {
    return {
      fontScale: 1.0,
      headingScale: 1.0,
      wallpaper: { ...DEFAULT_CUSTOMIZATION.wallpaper },
      homeLayout: cloneDefaultHomeLayout(),
    };
  }

  let fontScale = 1.0;
  let headingScale = 1.0;
  let dim = 0.45;
  let blur = false;
  let homeLayout = cloneDefaultHomeLayout();
  let dataUrl: string | null = null;

  try {
    const raw = localStorage.getItem(CUSTOMIZATION_KEY);
    const hasHomeV3 = Boolean(localStorage.getItem(HOME_V3_KEY));
    if (raw) {
      const parsed = JSON.parse(raw) as {
        fontScale?: unknown;
        headingScale?: unknown;
        wallpaperDim?: unknown;
        wallpaperBlur?: unknown;
        homeLayout?: unknown;
      };
      fontScale = clampFontScale(parsed.fontScale);
      headingScale = clampHeadingScale(parsed.headingScale);
      dim = clampDim(parsed.wallpaperDim);
      blur = Boolean(parsed.wallpaperBlur);
      const normalized = normalizeHomeLayout(parsed.homeLayout);
      homeLayout = hasHomeV3
        ? normalized
        : { ...normalized, designId: "nova", useDesignPalette: true };
    }
  } catch {
    // ignore invalid JSON
  }

  try {
    const wp = localStorage.getItem(WALLPAPER_KEY);
    if (wp && wp.startsWith("data:image/")) {
      dataUrl = wp;
    }
  } catch {
    // ignore storage errors
  }

  return {
    fontScale,
    headingScale,
    wallpaper: { dataUrl, dim, blur },
    homeLayout,
  };
}

export function applyCustomizationToDom(state?: AppCustomizationState) {
  if (typeof document === "undefined") return;
  const resolved = state ?? readCustomizationState();
  const clampedFont = clampFontScale(resolved.fontScale);
  const clampedHeading = clampHeadingScale(resolved.headingScale);
  const px = Math.round(16 * clampedFont * 100) / 100;
  document.documentElement.style.fontSize = `${px}px`;
  document.documentElement.style.setProperty("--app-font-scale", String(clampedFont));
  document.documentElement.style.setProperty("--app-heading-scale", String(clampedHeading));
  if (resolved.wallpaper.dataUrl) {
    document.documentElement.dataset.hasWallpaper = "true";
  } else {
    delete document.documentElement.dataset.hasWallpaper;
  }

  const designId = resolved.homeLayout.designId;
  if (isStudioAppDesign(designId)) {
    document.documentElement.dataset.appDesign = designId;
    document.documentElement.dataset.appDesignPalette =
      resolved.homeLayout.useDesignPalette === false ? "false" : "true";
  } else {
    delete document.documentElement.dataset.appDesign;
    delete document.documentElement.dataset.appDesignPalette;
  }
  syncColorModeAttr();
}

function saveCustomizationCore(next: AppCustomizationState): { ok: boolean; error?: string } {
  try {
    localStorage.setItem(HOME_V3_KEY, "1");
    localStorage.setItem(
      CUSTOMIZATION_KEY,
      JSON.stringify({
        fontScale: clampFontScale(next.fontScale),
        headingScale: clampHeadingScale(next.headingScale),
        wallpaperDim: clampDim(next.wallpaper.dim),
        wallpaperBlur: Boolean(next.wallpaper.blur),
        homeLayout: normalizeHomeLayout(next.homeLayout),
      }),
    );
  } catch {
    return { ok: false, error: "تعذّر حفظ إعدادات التخصيص في الذاكرة المحلية" };
  }

  try {
    if (next.wallpaper.dataUrl) {
      localStorage.setItem(WALLPAPER_KEY, next.wallpaper.dataUrl);
    } else {
      localStorage.removeItem(WALLPAPER_KEY);
    }
  } catch {
    return {
      ok: false,
      error: "حجم الصورة كبير على مساحة التخزين؛ اختر صورة أصغر",
    };
  }

  applyCustomizationToDom(next);
  try {
    localStorage.setItem("nearfa-profile-updated-at", String(Date.now()));
  } catch {
    // ignore storage errors
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(CUSTOMIZATION_EVENT));
  }
  return { ok: true };
}

export function setAppFontScale(scale: number) {
  const curr = readCustomizationState();
  saveCustomizationCore({
    ...curr,
    fontScale: clampFontScale(scale),
  });
}

export function setAppHeadingScale(scale: number) {
  const curr = readCustomizationState();
  saveCustomizationCore({
    ...curr,
    headingScale: clampHeadingScale(scale),
  });
}

export function setAppWallpaper(patch: Partial<AppWallpaperConfig>): { ok: boolean; error?: string } {
  const curr = readCustomizationState();
  return saveCustomizationCore({
    ...curr,
    wallpaper: {
      dataUrl: patch.dataUrl !== undefined ? patch.dataUrl : curr.wallpaper.dataUrl,
      dim: patch.dim !== undefined ? clampDim(patch.dim) : curr.wallpaper.dim,
      blur: patch.blur !== undefined ? Boolean(patch.blur) : curr.wallpaper.blur,
    },
  });
}

export function updateHomeLayout(updater: (prev: HomeLayoutConfig) => HomeLayoutConfig) {
  const curr = readCustomizationState();
  const updated = normalizeHomeLayout(updater(curr.homeLayout));
  saveCustomizationCore({
    ...curr,
    homeLayout: updated,
  });
}

export function resetHomeLayout() {
  const curr = readCustomizationState();
  saveCustomizationCore({
    ...curr,
    homeLayout: cloneDefaultHomeLayout(),
  });
}

export function applyHomeDesignPreset(
  presetId: HomeDesignPresetId,
  options?: { applyPresetOrder?: boolean; useDesignPalette?: boolean },
) {
  const preset = getHomeDesignPreset(presetId);
  const applyOrder = options?.applyPresetOrder !== false;
  const usePalette =
    options?.useDesignPalette !== undefined
      ? options.useDesignPalette
      : preset.tier === "studio";
  updateHomeLayout((prev) => ({
    ...prev,
    designId: preset.id,
    useDesignPalette: usePalette,
    sectionOrder: applyOrder ? [...preset.sectionOrder] : prev.sectionOrder,
  }));
}

export function setUseDesignPalette(enabled: boolean) {
  updateHomeLayout((prev) => ({
    ...prev,
    useDesignPalette: enabled,
  }));
}

export function moveSectionBlock(blockId: HomeSectionBlockId, direction: "up" | "down") {
  updateHomeLayout((prev) => {
    const order = [...prev.sectionOrder];
    const idx = order.indexOf(blockId);
    if (idx === -1) return prev;
    const targetIdx = direction === "up" ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= order.length) return prev;
    const [moved] = order.splice(idx, 1);
    order.splice(targetIdx, 0, moved);
    return { ...prev, sectionOrder: order };
  });
}

export function toggleSectionVisibility(blockId: HomeSectionBlockId) {
  updateHomeLayout((prev) => {
    const exists = prev.hiddenSections.includes(blockId);
    return {
      ...prev,
      hiddenSections: exists
        ? prev.hiddenSections.filter((id) => id !== blockId)
        : [...prev.hiddenSections, blockId],
    };
  });
}

export function moveHomeItemWithinOrAcross(
  itemId: HomeItemId,
  direction: "up" | "down",
) {
  updateHomeLayout((prev) => {
    const groupOrder = prev.sectionOrder
      .filter((s): s is `group:${HomeGroupId}` => s.startsWith("group:"))
      .map((s) => s.replace("group:", "") as HomeGroupId);
    const activeGroups: HomeGroupId[] =
      groupOrder.length === ALL_GROUP_IDS.length ? groupOrder : ALL_GROUP_IDS;

    const nextGroups: Record<HomeGroupId, HomeItemId[]> = {
      review: [...prev.groupItems.review],
      start: [...prev.groupItems.start],
      media: [...prev.groupItems.media],
      special: [...prev.groupItems.special],
    };

    const gIdx = activeGroups.findIndex((gid) => nextGroups[gid].includes(itemId));
    if (gIdx === -1) return prev;
    const gid = activeGroups[gIdx];
    const list = nextGroups[gid];
    const idx = list.indexOf(itemId);

    if (direction === "up") {
      if (idx > 0) {
        [list[idx - 1], list[idx]] = [list[idx], list[idx - 1]];
      } else if (gIdx > 0) {
        const prevGid = activeGroups[gIdx - 1];
        list.splice(idx, 1);
        nextGroups[prevGid].push(itemId);
      }
    } else {
      if (idx < list.length - 1) {
        [list[idx], list[idx + 1]] = [list[idx + 1], list[idx]];
      } else if (gIdx < activeGroups.length - 1) {
        const nextGid = activeGroups[gIdx + 1];
        list.splice(idx, 1);
        nextGroups[nextGid].unshift(itemId);
      }
    }

    return { ...prev, groupItems: nextGroups };
  });
}

export function moveHomeItemToGroup(itemId: HomeItemId, targetGroup: HomeGroupId) {
  updateHomeLayout((prev) => {
    const nextGroups: Record<HomeGroupId, HomeItemId[]> = {
      review: prev.groupItems.review.filter((id) => id !== itemId),
      start: prev.groupItems.start.filter((id) => id !== itemId),
      media: prev.groupItems.media.filter((id) => id !== itemId),
      special: prev.groupItems.special.filter((id) => id !== itemId),
    };
    nextGroups[targetGroup].push(itemId);
    return { ...prev, groupItems: nextGroups };
  });
}

export function toggleHomeItemVisibility(itemId: HomeItemId) {
  updateHomeLayout((prev) => {
    const exists = prev.hiddenItems.includes(itemId);
    return {
      ...prev,
      hiddenItems: exists
        ? prev.hiddenItems.filter((id) => id !== itemId)
        : [...prev.hiddenItems, itemId],
    };
  });
}

export async function compressWallpaperFile(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("اختر ملف صورة صالح");
  }
  if (file.size > 20 * 1024 * 1024) {
    throw new Error("حجم الصورة كبير جداً (الحد الأقصى ٢٠ ميغابايت)");
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("تعذّر قراءة الصورة"));
      image.src = objectUrl;
    });

    const maxDim = 1440;
    const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("تعذّر معالجة الصورة");
    }
    ctx.drawImage(img, 0, 0, width, height);

    let dataUrl = canvas.toDataURL("image/jpeg", 0.8);
    if (dataUrl.length > 2_200_000) {
      dataUrl = canvas.toDataURL("image/jpeg", 0.64);
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function useCustomization() {
  const [state, setState] = useState<AppCustomizationState>(() => readCustomizationState());

  useEffect(() => {
    const sync = () => {
      const latest = readCustomizationState();
      applyCustomizationToDom(latest);
      setState(latest);
    };
    sync();
    window.addEventListener(CUSTOMIZATION_EVENT, sync);
    return () => window.removeEventListener(CUSTOMIZATION_EVENT, sync);
  }, []);

  const updateFontScale = useCallback((scale: number) => {
    setAppFontScale(scale);
  }, []);

  const updateHeadingScale = useCallback((scale: number) => {
    setAppHeadingScale(scale);
  }, []);

  const updateWallpaper = useCallback((patch: Partial<AppWallpaperConfig>) => {
    return setAppWallpaper(patch);
  }, []);

  return {
    customization: state,
    updateFontScale,
    updateHeadingScale,
    updateWallpaper,
    applyHomeDesignPreset,
    setUseDesignPalette,
    moveSectionBlock,
    toggleSectionVisibility,
    moveHomeItemWithinOrAcross,
    moveHomeItemToGroup,
    toggleHomeItemVisibility,
    resetHomeLayout,
  };
}

if (typeof window !== "undefined") {
  applyCustomizationToDom();
}
