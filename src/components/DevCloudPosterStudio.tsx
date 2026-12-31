import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Cloud,
  Download,
  ImagePlus,
  Move,
  RefreshCw,
  RotateCcw,
  Share2,
  Sparkles,
  Trash2,
  Type,
  Upload,
  UserRound,
  Volume2,
  Wand2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { MascotBallSvg, type MascotExpression } from "./MascotBall";
import { NiRobot } from "./NiRobot";
import {
  consumePendingDevPosterPayload,
  OPEN_DEV_POSTER_EVENT,
  type DevPosterPayload,
} from "../lib/devPosterBridge";
import { LANGUAGES } from "../lib/prefs";
import type { NiMood } from "../lib/niCompanion";
import type { SentencesResponse, WordTuple } from "../lib/queries";
import { playAudio } from "../utils/audioEngine";
import { cn } from "../lib/utils";

type StudioActorId = "none" | "ni" | "na" | "cat-white" | "cat-navy";
type StudioPoseId = "hold" | "point" | "wave" | "cheer" | "present" | "think";
type StudioBgId = "transparent" | "cream" | "white" | "dark";
type StudioFrameStyle = "sign" | "cloud" | "banner" | "none";
type AspectRatioId = "16:9" | "9:16" | "1:1";
type StudioTabId = "content" | "type" | "scene";

const POSTER_SETTINGS_KEY = "nearfa-dev-poster-settings-v1";

interface PersistedPosterSettings {
  actor: StudioActorId;
  pose: StudioPoseId;
  frameStyle: StudioFrameStyle;
  bg: StudioBgId;
  aspectRatio: AspectRatioId;
  fontScale: number;
  widthScale: number;
  fontPresetId: string;
  customFontInput: string;
  activeFontFamily: string;
  showMeaning: boolean;
  showExamples: boolean;
  frameOffset: { x: number; y: number };
  charOffset: { x: number; y: number };
  genLang: string;
  bgImageDataUrl: string;
  bgDim: number;
  bgBlur: number;
}

const DEFAULT_POSTER_SETTINGS: PersistedPosterSettings = {
  actor: "ni",
  pose: "hold",
  frameStyle: "sign",
  bg: "transparent",
  aspectRatio: "16:9",
  fontScale: 1.25,
  widthScale: 1.0,
  fontPresetId: "cairo",
  customFontInput: "",
  activeFontFamily: '"Cairo", sans-serif',
  showMeaning: true,
  showExamples: true,
  frameOffset: { x: 0, y: 0 },
  charOffset: { x: 0, y: 0 },
  genLang: "en",
  bgImageDataUrl: "",
  bgDim: 0.25,
  bgBlur: 0,
};

function loadPersistedPosterSettings(fallbackLang: string): PersistedPosterSettings {
  if (typeof window === "undefined") return { ...DEFAULT_POSTER_SETTINGS, genLang: fallbackLang || "en" };
  try {
    const raw = localStorage.getItem(POSTER_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_POSTER_SETTINGS, genLang: fallbackLang || "en" };
    const parsed = JSON.parse(raw) as Partial<PersistedPosterSettings>;
    return {
      actor: parsed.actor ?? DEFAULT_POSTER_SETTINGS.actor,
      pose: parsed.pose ?? DEFAULT_POSTER_SETTINGS.pose,
      frameStyle: parsed.frameStyle ?? DEFAULT_POSTER_SETTINGS.frameStyle,
      bg: parsed.bg ?? DEFAULT_POSTER_SETTINGS.bg,
      aspectRatio: parsed.aspectRatio ?? DEFAULT_POSTER_SETTINGS.aspectRatio,
      fontScale:
        typeof parsed.fontScale === "number" && Number.isFinite(parsed.fontScale)
          ? Math.max(0.55, Math.min(3.2, parsed.fontScale))
          : DEFAULT_POSTER_SETTINGS.fontScale,
      widthScale:
        typeof parsed.widthScale === "number" && Number.isFinite(parsed.widthScale)
          ? Math.max(0.55, Math.min(1.4, parsed.widthScale))
          : DEFAULT_POSTER_SETTINGS.widthScale,
      fontPresetId: parsed.fontPresetId || DEFAULT_POSTER_SETTINGS.fontPresetId,
      customFontInput: typeof parsed.customFontInput === "string" ? parsed.customFontInput : "",
      activeFontFamily: parsed.activeFontFamily || DEFAULT_POSTER_SETTINGS.activeFontFamily,
      showMeaning: typeof parsed.showMeaning === "boolean" ? parsed.showMeaning : true,
      showExamples: typeof parsed.showExamples === "boolean" ? parsed.showExamples : true,
      frameOffset:
        parsed.frameOffset && typeof parsed.frameOffset.x === "number" && typeof parsed.frameOffset.y === "number"
          ? parsed.frameOffset
          : { x: 0, y: 0 },
      charOffset:
        parsed.charOffset && typeof parsed.charOffset.x === "number" && typeof parsed.charOffset.y === "number"
          ? parsed.charOffset
          : { x: 0, y: 0 },
      genLang: parsed.genLang || fallbackLang || "en",
      bgImageDataUrl: typeof parsed.bgImageDataUrl === "string" ? parsed.bgImageDataUrl : "",
      bgDim:
        typeof parsed.bgDim === "number" && Number.isFinite(parsed.bgDim)
          ? Math.max(0, Math.min(0.75, parsed.bgDim))
          : DEFAULT_POSTER_SETTINGS.bgDim,
      bgBlur:
        typeof parsed.bgBlur === "number" && Number.isFinite(parsed.bgBlur)
          ? Math.max(0, Math.min(16, parsed.bgBlur))
          : DEFAULT_POSTER_SETTINGS.bgBlur,
    };
  } catch {
    return { ...DEFAULT_POSTER_SETTINGS, genLang: fallbackLang || "en" };
  }
}

function savePersistedPosterSettings(settings: PersistedPosterSettings) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(POSTER_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // If bgImageDataUrl exceeds quota, still persist all other settings safely!
    try {
      localStorage.setItem(
        POSTER_SETTINGS_KEY,
        JSON.stringify({ ...settings, bgImageDataUrl: "" }),
      );
    } catch {
      // ignore storage errors
    }
  }
}

const FALLBACK_EXAMPLES_BY_WORD: Record<string, { text: string; meaning: string }> = {
  serendipity: {
    text: "Finding this quiet café was pure serendipity.",
    meaning: "العثور على هذا المقهى الهادئ كان صدفة جميلة.",
  },
  resilience: {
    text: "Her resilience helped her bounce back even stronger.",
    meaning: "ساعدتها مرونتها على العودة أقوى من قبل.",
  },
  eloquent: {
    text: "He gave an eloquent speech that moved the whole room.",
    meaning: "ألقى خطاباً بليغاً أثّر في جميع الحاضرين.",
  },
  milestone: {
    text: "Finishing this course is a major milestone in your journey.",
    meaning: "إنهاء هذا المسار إنجاز مهم جداً في رحلتك.",
  },
  breakthrough: {
    text: "Scientists announced a major breakthrough in medicine.",
    meaning: "أعلن العلماء عن قفزة نوعية كبيرة في الطب.",
  },
  perspective: {
    text: "Traveling gives you a fresh perspective on daily life.",
    meaning: "السفر يمنحك منظوراً جديداً للحياة اليومية.",
  },
  fluency: {
    text: "Daily speaking builds real fluency over time.",
    meaning: "التحدث اليومي يبني طلاقة حقيقية مع الوقت.",
  },
  komorebi: {
    text: "木漏れ日が森の道を優しく照らしていた。",
    meaning: "كانت أشعة الشمس المتسللة بين الشجر تضيء طريق الغابة بلطف.",
  },
  épanouissement: {
    text: "La lecture contribue à l'épanouissement personnel.",
    meaning: "القراءة تساهم في الازدهار والتطوّر الشخصي.",
  },
};

interface FontPreset {
  id: string;
  label: string;
  family: string;
  googleName?: string;
}

const FONT_PRESETS: FontPreset[] = [
  { id: "cairo", label: "Cairo", family: '"Cairo", sans-serif', googleName: "Cairo:wght@600;700;800;900" },
  { id: "tajawal", label: "Tajawal", family: '"Tajawal", sans-serif', googleName: "Tajawal:wght@500;700;800;900" },
  { id: "alexandria", label: "Alexandria", family: '"Alexandria", sans-serif', googleName: "Alexandria:wght@600;700;800;900" },
  { id: "readex", label: "Readex Pro", family: '"Readex Pro", sans-serif', googleName: "Readex+Pro:wght@500;600;700" },
  { id: "amiri", label: "Amiri نسخ", family: '"Amiri", serif', googleName: "Amiri:wght@400;700" },
  { id: "ruqaa", label: "Aref Ruqaa رقعة", family: '"Aref Ruqaa", serif', googleName: "Aref+Ruqaa:wght@400;700" },
  { id: "kufi", label: "Noto Kufi كوفي", family: '"Noto Kufi Arabic", sans-serif', googleName: "Noto+Kufi+Arabic:wght@600;700;800" },
  { id: "changa", label: "Changa", family: '"Changa", sans-serif', googleName: "Changa:wght@600;700;800" },
  { id: "almarai", label: "Almarai", family: '"Almarai", sans-serif', googleName: "Almarai:wght@700;800" },
  { id: "messiri", label: "El Messiri", family: '"El Messiri", sans-serif', googleName: "El+Messiri:wght@600;700" },
  { id: "lalezar", label: "Lalezar عريض", family: '"Lalezar", cursive', googleName: "Lalezar" },
  { id: "jakarta", label: "Jakarta", family: '"Plus Jakarta Sans", sans-serif', googleName: "Plus+Jakarta+Sans:wght@600;700;800" },
  { id: "cormorant", label: "Cormorant", family: '"Cormorant Garamond", serif', googleName: "Cormorant+Garamond:ital,wght@0,600;0,700;1,700" },
  { id: "playfair", label: "Playfair", family: '"Playfair Display", serif', googleName: "Playfair+Display:wght@700;800;900" },
  { id: "montserrat", label: "Montserrat", family: '"Montserrat", sans-serif', googleName: "Montserrat:wght@600;700;800;900" },
  { id: "poppins", label: "Poppins", family: '"Poppins", sans-serif', googleName: "Poppins:wght@600;700;800" },
  { id: "mono", label: "JetBrains Mono", family: '"JetBrains Mono", monospace', googleName: "JetBrains+Mono:wght@600;700" },
];

const loadedGoogleFonts = new Set<string>();

async function ensureGoogleFontLoaded(googleSpec: string) {
  if (typeof document === "undefined" || !googleSpec.trim()) return;
  const clean = googleSpec.trim();
  if (!loadedGoogleFonts.has(clean)) {
    loadedGoogleFonts.add(clean);
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?family=${clean.replace(/\s+/g, "+")}&display=swap`;
    document.head.appendChild(link);
    await new Promise<void>((resolve) => {
      link.onload = () => resolve();
      link.onerror = () => resolve();
      window.setTimeout(resolve, 1400);
    });
  }
  try {
    if ("fonts" in document) {
      await document.fonts.ready;
    }
  } catch {
    // ignore font readiness error
  }
}

interface DidYouKnowPreset {
  lang: string;
  text: string;
  focusWord: string;
  meaning: string;
  pronunciation?: string;
}

const DID_YOU_KNOW_BANK: DidYouKnowPreset[] = [
  {
    lang: "en",
    text: "Serendipity",
    focusWord: "Serendipity",
    meaning: "الصدفة الجميلة أو التوفيق غير المتوقع",
    pronunciation: "/ˌserənˈdɪpəti/",
  },
  {
    lang: "en",
    text: "Every small step forward builds lasting fluency.",
    focusWord: "fluency",
    meaning: "كل خطوة صغيرة للأمام تبني طلاقة راسخة في اللغة",
    pronunciation: "/ˈfluːənsi/",
  },
  {
    lang: "en",
    text: "Resilience",
    focusWord: "Resilience",
    meaning: "المرونة والقدرة على النهوض بعد الصعاب",
    pronunciation: "/rɪˈzɪliəns/",
  },
  {
    lang: "ja",
    text: "木漏れ日 (Komorebi)",
    focusWord: "Komorebi",
    meaning: "أشعة الشمس المتسللة بين أوراق الشجر",
    pronunciation: "[komoɾebi]",
  },
  {
    lang: "fr",
    text: "Épanouissement",
    focusWord: "Épanouissement",
    meaning: "الازدهار والتطوّر الشخصي",
    pronunciation: "/e.pa.nwi.sə.mɑ̃/",
  },
];

const FALLBACK_WORDS_BY_LANG: Record<string, Array<[string, string, string?]>> = {
  en: [
    ["Resilience", "المرونة والقدرة على النهوض بعد الصعاب", "/rɪˈzɪliəns/"],
    ["Eloquent", "فصيح اللسان وبليغ التعبير", "/ˈeləkwənt/"],
    ["Milestone", "نقطة تحوّل أو إنجاز مهم", "/ˈmaɪlstoʊn/"],
    ["Breakthrough", "قفزة نوعية للأمام", "/ˈbreɪkθruː/"],
    ["Perspective", "زاوية نظر أو منظور مختلف", "/pərˈspektɪv/"],
  ],
  fr: [
    ["Épanouissement", "الازدهار والتطوّر الشخصي", "/e.pa.nwi.sə.mɑ̃/"],
    ["Bienveillance", "اللطف وحسن النية", "/bjɛ̃.vɛ.jɑ̃s/"],
    ["Persévérance", "المثابرة وعدم الاستسلام", "/pɛʁ.se.ve.ʁɑ̃s/"],
  ],
  es: [
    ["Esperanza", "الأمل والتفاؤل بالمستقبل", "[espeˈɾansa]"],
    ["Sabiduría", "الحكمة العميقة", "[sabiðuˈɾi.a]"],
  ],
  de: [
    ["Zuversicht", "الثقة والأمل بالمستقبل", "[ˈtsuːfɛɐ̯ˌzɪçt]"],
    ["Fortschritt", "التقدّم والتطوّر المستمر", "[ˈfɔʁtˌʃʁɪt]"],
  ],
  ja: [
    ["継続 (Keizoku)", "الاستمرار والمواظبة تصنع القوة", "[ke̞ːzo̞kɯ̟ᵝ]"],
    ["発見 (Hakken)", "اكتشاف جديد مدهش", "[hak̚ke̞ɴ]"],
  ],
};

const FALLBACK_SENTENCES_BY_LANG: Record<
  string,
  Array<{ text: string; meaning: string; focus?: string; pronunciation?: string }>
> = {
  en: [
    {
      text: "Consistent daily practice turns difficult words into second nature.",
      meaning: "الممارسة اليومية المنتظمة تحوّل الكلمات الصعبة إلى عادة طبيعية.",
      focus: "Consistent",
      pronunciation: "/kənˈsɪstənt/",
    },
    {
      text: "Curiosity is the strongest engine behind every new language you master.",
      meaning: "الفضول هو المحرّك الأقوى وراء كل لغة جديدة تتقنها.",
      focus: "Curiosity",
      pronunciation: "/ˌkjʊəriˈɒsəti/",
    },
  ],
};

const ACTOR_OPTIONS: Array<{ id: StudioActorId; label: string }> = [
  { id: "ni", label: "ني (Ni)" },
  { id: "na", label: "نا (Na)" },
  { id: "cat-white", label: "البيضاء" },
  { id: "cat-navy", label: "السوداء" },
  { id: "none", label: "بدون" },
];

const POSE_OPTIONS: Array<{ id: StudioPoseId; label: string }> = [
  { id: "hold", label: "يحمل اللافتة" },
  { id: "point", label: "تأشير" },
  { id: "wave", label: "تلويح" },
  { id: "cheer", label: "حماس" },
  { id: "present", label: "عرض" },
  { id: "think", label: "تفكير" },
];

const FRAME_OPTIONS: Array<{ id: StudioFrameStyle; label: string }> = [
  { id: "sign", label: "لافتة" },
  { id: "cloud", label: "غيمة" },
  { id: "banner", label: "بطاقة لطيفة" },
  { id: "none", label: "بدون إطار" },
];

const BG_OPTIONS: Array<{ id: StudioBgId; label: string }> = [
  { id: "transparent", label: "شفاف PNG" },
  { id: "cream", label: "كريمي" },
  { id: "white", label: "أبيض" },
  { id: "dark", label: "داكن" },
];

const ASPECT_RATIO_OPTIONS: Array<{ id: AspectRatioId; label: string; width: number; height: number }> = [
  { id: "16:9", label: "16:9", width: 2400, height: 1350 },
  { id: "9:16", label: "9:16", width: 1350, height: 2400 },
  { id: "1:1", label: "1:1", width: 1800, height: 1800 },
];

const CLOUD_PATH_D =
  "M 46,128 C 16,128 4,106 12,78 C 4,50 24,22 58,26 C 78,6 116,6 138,22 C 164,4 204,4 230,20 C 258,4 298,4 322,22 C 344,6 380,10 396,30 C 424,28 438,56 426,84 C 434,112 414,132 384,130 C 360,148 320,148 294,134 C 266,150 224,150 196,134 C 168,150 128,150 102,134 C 78,146 58,142 46,128 Z";

function tokenizeDisplayWords(text: string): string[] {
  return text
    .trim()
    .split(/\s+/)
    .map((w) => w.trim())
    .filter(Boolean);
}

function stripTokenPunctuation(token: string): string {
  return token.replace(/^[«»"'“”‘’(\[{.,!?;:،؟]+|[«»"'“”‘’)\]}.,!?;:،؟]+$/g, "");
}

function hasArabicOrRtl(text: string): boolean {
  return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(text);
}

function speakText(text: string, lang = "en") {
  const clean = (text || "").trim();
  if (!clean) return;
  const resolvedLang = lang.startsWith("ja")
    ? "ja"
    : lang.startsWith("fr")
      ? "fr"
      : lang.startsWith("es")
        ? "es"
        : lang.startsWith("de")
          ? "de"
          : lang.startsWith("en-gb")
            ? "en-gb"
            : "en";
  playAudio(clean, { lang: resolvedLang, key: `poster-studio-${resolvedLang}-${clean}` });
}

function mapStudioPoseToNi(
  pose: StudioPoseId,
  actorOnLeft: boolean,
): {
  mood: NiMood;
  staticPose: "point-right" | "point-left" | "wave" | "cheer" | "think" | "present" | "hold-up";
  facing: 1 | -1;
  lookX: number;
  lookY: number;
} {
  const facing: 1 | -1 = pose === "hold" ? 1 : actorOnLeft ? 1 : -1;
  const lookX = pose === "hold" ? 0 : actorOnLeft ? 0.55 : -0.55;

  switch (pose) {
    case "hold":
      return { mood: "happy", staticPose: "hold-up", facing: 1, lookX: 0, lookY: -0.45 };
    case "point":
      return {
        mood: "happy",
        staticPose: actorOnLeft ? "point-right" : "point-left",
        facing,
        lookX,
        lookY: -0.25,
      };
    case "wave":
      return { mood: "wave", staticPose: "wave", facing, lookX: lookX * 0.6, lookY: -0.1 };
    case "cheer":
      return { mood: "celebrate", staticPose: "cheer", facing, lookX: 0, lookY: -0.3 };
    case "present":
      return { mood: "happy", staticPose: "present", facing, lookX, lookY: -0.15 };
    case "think":
      return {
        mood: "think",
        staticPose: "think",
        facing,
        lookX: actorOnLeft ? 0.7 : -0.7,
        lookY: -0.4,
      };
  }
}

function mapStudioPoseToCat(
  pose: StudioPoseId,
  actorOnLeft: boolean,
): {
  expression: MascotExpression;
  gazeX: number;
  gazeY: number;
  leftArmDeg: number;
  rightArmDeg: number;
  tiltDeg: number;
} {
  const gazeX = pose === "hold" ? 0 : actorOnLeft ? 2.6 : -2.6;

  switch (pose) {
    case "hold":
      return {
        expression: "happy_wink",
        gazeX: 0,
        gazeY: -1.6,
        leftArmDeg: 108,
        rightArmDeg: -108,
        tiltDeg: 0,
      };
    case "point":
      return {
        expression: "normal",
        gazeX,
        gazeY: -0.7,
        leftArmDeg: actorOnLeft ? 10 : 54,
        rightArmDeg: actorOnLeft ? -54 : -10,
        tiltDeg: actorOnLeft ? 4 : -4,
      };
    case "wave":
      return {
        expression: "happy_wink",
        gazeX: gazeX * 0.6,
        gazeY: -0.5,
        leftArmDeg: actorOnLeft ? 12 : 66,
        rightArmDeg: actorOnLeft ? -66 : -12,
        tiltDeg: actorOnLeft ? -4 : 4,
      };
    case "cheer":
      return { expression: "happy_arcs", gazeX: 0, gazeY: -0.8, leftArmDeg: 62, rightArmDeg: -62, tiltDeg: 0 };
    case "present":
      return {
        expression: "surprised",
        gazeX,
        gazeY: -0.6,
        leftArmDeg: 44,
        rightArmDeg: -44,
        tiltDeg: actorOnLeft ? 3 : -3,
      };
    case "think":
      return {
        expression: "squint",
        gazeX: gazeX * 0.9,
        gazeY: -1.4,
        leftArmDeg: actorOnLeft ? 14 : 38,
        rightArmDeg: actorOnLeft ? -38 : -14,
        tiltDeg: -6,
      };
  }
}

function getDefaultCoords(opts: {
  aspectRatio: AspectRatioId;
  hasActor: boolean;
  pose: StudioPoseId;
  frameStyle: StudioFrameStyle;
  widthScale: number;
}): {
  frameCenterX: number;
  frameCenterY: number;
  frameW: number;
  charCenterX: number;
  charCenterY: number;
  charSize: number;
} {
  const isPortrait = opts.aspectRatio === "9:16";
  const isSquare = opts.aspectRatio === "1:1";
  const baseFrameW = isPortrait ? 0.86 : isSquare ? 0.78 : 0.68;
  const frameW = Math.min(0.94, Math.max(0.36, baseFrameW * opts.widthScale));

  if (!opts.hasActor) {
    return {
      frameCenterX: 0.5,
      frameCenterY: 0.5,
      frameW,
      charCenterX: 0.5,
      charCenterY: 0.82,
      charSize: 0.24,
    };
  }

  if (opts.pose === "hold") {
    return {
      frameCenterX: 0.5,
      frameCenterY: isPortrait ? 0.39 : 0.37,
      frameW: Math.min(0.92, Math.max(0.4, (isPortrait ? 0.86 : 0.74) * opts.widthScale)),
      charCenterX: 0.5,
      charCenterY: isPortrait ? 0.77 : 0.76,
      charSize: isPortrait ? 0.24 : isSquare ? 0.25 : 0.23,
    };
  }

  if (isPortrait) {
    return {
      frameCenterX: 0.5,
      frameCenterY: 0.38,
      frameW,
      charCenterX: 0.5,
      charCenterY: 0.78,
      charSize: 0.24,
    };
  }

  return {
    frameCenterX: 0.38,
    frameCenterY: 0.5,
    frameW: Math.min(0.68, Math.max(0.34, 0.58 * opts.widthScale)),
    charCenterX: 0.8,
    charCenterY: 0.54,
    charSize: isSquare ? 0.27 : 0.24,
  };
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  font: string,
): string[] {
  ctx.font = font;
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function drawHighlightedLine(
  ctx: CanvasRenderingContext2D,
  line: string,
  centerX: number,
  baselineY: number,
  font: string,
  fontSize: number,
  textColor: string,
  focusWord: string,
  highlightFill: string,
  highlightStroke: string,
) {
  ctx.font = font;
  ctx.textBaseline = "alphabetic";
  const cleanFocus = stripTokenPunctuation(focusWord).toLowerCase();
  const isRtl = hasArabicOrRtl(line);

  if (!cleanFocus) {
    ctx.direction = isRtl ? "rtl" : "ltr";
    ctx.textAlign = "center";
    ctx.fillStyle = textColor;
    ctx.fillText(line, centerX, baselineY);
    return;
  }

  const rawTokens = line.split(/\s+/).filter(Boolean);
  const runs: Array<{ tokens: string[]; rtl: boolean }> = [];
  for (const tok of rawTokens) {
    const tokRtl = hasArabicOrRtl(tok);
    const prev = runs[runs.length - 1];
    if (!isRtl) {
      if (!prev) runs.push({ tokens: [tok], rtl: false });
      else prev.tokens.push(tok);
    } else if (!tokRtl) {
      if (prev && !prev.rtl) prev.tokens.push(tok);
      else runs.push({ tokens: [tok], rtl: false });
    } else {
      runs.push({ tokens: [tok], rtl: true });
    }
  }

  const visualTokens: string[] = [];
  if (!isRtl) {
    for (const r of runs) visualTokens.push(...r.tokens);
  } else {
    for (let i = runs.length - 1; i >= 0; i--) {
      const r = runs[i];
      if (r.rtl) {
        for (let j = r.tokens.length - 1; j >= 0; j--) visualTokens.push(r.tokens[j]);
      } else {
        visualTokens.push(...r.tokens);
      }
    }
  }

  const spaceW = ctx.measureText(" ").width;
  const widths = visualTokens.map((t) => ctx.measureText(t).width);
  const totalW =
    widths.reduce((acc, w) => acc + w, 0) + Math.max(0, visualTokens.length - 1) * spaceW;

  let cursorX = centerX - totalW / 2;
  ctx.direction = "ltr";
  ctx.textAlign = "left";

  for (let i = 0; i < visualTokens.length; i++) {
    const tok = visualTokens[i];
    const w = widths[i];
    const stripped = stripTokenPunctuation(tok).toLowerCase();
    const isMatch = stripped.length > 0 && stripped === cleanFocus;

    if (isMatch) {
      const padX = Math.max(12, Math.round(fontSize * 0.14));
      const pillTop = baselineY - fontSize * 0.86;
      const pillH = fontSize * 1.12;
      const rx = Math.max(14, Math.round(fontSize * 0.18));
      ctx.save();
      ctx.fillStyle = highlightFill;
      ctx.beginPath();
      ctx.roundRect(cursorX - padX, pillTop, w + padX * 2, pillH, rx);
      ctx.fill();
      ctx.strokeStyle = highlightStroke;
      ctx.lineWidth = Math.max(3, Math.round(fontSize * 0.04));
      ctx.beginPath();
      ctx.moveTo(cursorX - 4, baselineY + fontSize * 0.16);
      ctx.lineTo(cursorX + w + 4, baselineY + fontSize * 0.16);
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = isMatch ? "#4A3222" : textColor;
    ctx.fillText(tok, cursorX, baselineY);
    cursorX += w + spaceW;
  }
}

async function svgElementToHighResImage(
  svgEl: SVGSVGElement,
  renderW: number,
  renderH: number,
): Promise<HTMLImageElement> {
  const cloned = svgEl.cloneNode(true) as SVGSVGElement;
  cloned.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  cloned.setAttribute("width", String(renderW));
  cloned.setAttribute("height", String(renderH));
  if (!cloned.getAttribute("viewBox")) {
    cloned.setAttribute("viewBox", `0 0 ${renderW} ${renderH}`);
  }
  const xml = new XMLSerializer().serializeToString(cloned);
  const svgBlob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(svgBlob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("تعذّر تجهيز رسمة الشخصية"));
      el.src = url;
    });
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function buildPosterPngBlob(opts: {
  svgEl: SVGSVGElement | null;
  actor: StudioActorId;
  pose: StudioPoseId;
  bg: StudioBgId;
  bgImageDataUrl: string;
  bgDim: number;
  bgBlur: number;
  frameStyle: StudioFrameStyle;
  mainText: string;
  meaningText: string;
  pronunciationText: string;
  exampleText: string;
  exampleMeaning: string;
  focusWord: string;
  showMeaning: boolean;
  showExamples: boolean;
  aspectRatio: AspectRatioId;
  fontScale: number;
  widthScale: number;
  fontFamily: string;
  frameOffsetX: number;
  frameOffsetY: number;
  charOffsetX: number;
  charOffsetY: number;
}): Promise<Blob> {
  if (typeof document !== "undefined" && "fonts" in document) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore
    }
  }

  const spec = ASPECT_RATIO_OPTIONS.find((a) => a.id === opts.aspectRatio) || ASPECT_RATIO_OPTIONS[0];
  const W = spec.width;
  const H = spec.height;
  const minDim = Math.min(W, H);

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");

  // Background
  if (opts.bgImageDataUrl) {
    try {
      const bgImg = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("bg load failed"));
        el.src = opts.bgImageDataUrl;
      });
      const imgRatio = bgImg.width / Math.max(1, bgImg.height);
      const canvasRatio = W / H;
      let drawW = W;
      let drawH = H;
      let drawX = 0;
      let drawY = 0;
      if (imgRatio > canvasRatio) {
        drawW = H * imgRatio;
        drawX = (W - drawW) / 2;
      } else {
        drawH = W / imgRatio;
        drawY = (H - drawH) / 2;
      }
      ctx.save();
      if (opts.bgBlur > 0) {
        ctx.filter = `blur(${Math.round(opts.bgBlur * (W / 600))}px)`;
      }
      const pad = opts.bgBlur > 0 ? Math.round(opts.bgBlur * (W / 300)) : 0;
      ctx.drawImage(bgImg, drawX - pad, drawY - pad, drawW + pad * 2, drawH + pad * 2);
      ctx.restore();
      if (opts.bgDim > 0) {
        ctx.fillStyle = `rgba(18, 12, 8, ${opts.bgDim})`;
        ctx.fillRect(0, 0, W, H);
      }
    } catch {
      ctx.fillStyle = "#FAF6EE";
      ctx.fillRect(0, 0, W, H);
    }
  } else if (opts.bg === "cream") {
    ctx.fillStyle = "#FAF6EE";
    ctx.fillRect(0, 0, W, H);
  } else if (opts.bg === "white") {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, W, H);
  } else if (opts.bg === "dark") {
    ctx.fillStyle = "#141210";
    ctx.fillRect(0, 0, W, H);
  } else {
    ctx.clearRect(0, 0, W, H);
  }

  const hasActor = opts.actor !== "none" && Boolean(opts.svgEl);
  const isCat = opts.actor === "cat-white" || opts.actor === "cat-navy";
  const coords = getDefaultCoords({
    aspectRatio: opts.aspectRatio,
    hasActor,
    pose: opts.pose,
    frameStyle: opts.frameStyle,
    widthScale: opts.widthScale,
  });

  const frameCenterX = Math.max(0.15, Math.min(0.85, coords.frameCenterX + opts.frameOffsetX)) * W;
  const frameCenterY = Math.max(0.15, Math.min(0.85, coords.frameCenterY + opts.frameOffsetY)) * H;
  const frameW = Math.round(coords.frameW * W);

  const charW = Math.round(coords.charSize * minDim * (isCat ? 1.05 : 1));
  const charH = isCat ? charW : Math.round(charW * (150 / 124));
  const charCenterX = Math.max(0.1, Math.min(0.9, coords.charCenterX + opts.charOffsetX)) * W;
  const charCenterY = Math.max(0.12, Math.min(0.9, coords.charCenterY + opts.charOffsetY)) * H;
  const charX = Math.round(charCenterX - charW / 2);
  const charY = Math.round(charCenterY - charH / 2);

  // Compute genuinely large proportional typography!
  const mainClean = opts.mainText.trim();
  const mainLen = mainClean.length;
  const baseMainSize =
    mainLen <= 14 ? 148 : mainLen <= 28 ? 116 : mainLen <= 68 ? 88 : 70;
  const mainFontSize = Math.round(baseMainSize * opts.fontScale * (W / 2400));
  const mainFont = `900 ${mainFontSize}px ${opts.fontFamily}`;
  const mainLineHeight = Math.round(mainFontSize * 1.28);

  const meaningClean = opts.showMeaning ? opts.meaningText.trim() : "";
  const meaningFontSize = Math.round(62 * opts.fontScale * (W / 2400));
  const meaningFont = `700 ${meaningFontSize}px ${opts.fontFamily}`;
  const meaningLineHeight = Math.round(meaningFontSize * 1.38);

  const pronClean = opts.pronunciationText.trim();
  const pronFontSize = Math.round(54 * opts.fontScale * (W / 2400));
  const pronFontStack = hasArabicOrRtl(pronClean)
    ? `${opts.fontFamily}, "Amiri", serif`
    : `"Cormorant Garamond", ${opts.fontFamily}, Georgia, serif`;
  const pronFont = hasArabicOrRtl(pronClean)
    ? `700 ${pronFontSize}px ${pronFontStack}`
    : `700 italic ${pronFontSize}px ${pronFontStack}`;
  const pronLineHeight = Math.round(pronFontSize * 1.38);

  const sidePad = opts.frameStyle === "cloud" ? Math.round(frameW * 0.14) : Math.round(frameW * 0.08);
  const maxTextW = Math.max(240, frameW - sidePad * 2);

  const mainLines = wrapTextLines(ctx, mainClean, maxTextW, mainFont);
  const mainBlockH = Math.max(mainLineHeight, mainLines.length * mainLineHeight);

  // Measure side-by-side Meaning + Pronunciation below mainText (guaranteed ZERO overlap!)
  ctx.font = meaningFont;
  const meaningSingleW = meaningClean ? ctx.measureText(meaningClean).width : 0;
  ctx.font = pronFont;
  const pronSingleW = pronClean ? ctx.measureText(pronClean).width : 0;
  const sideGap = Math.max(40, Math.round(meaningFontSize * 0.85));

  const canFitSideBySide =
    Boolean(meaningClean && pronClean) &&
    meaningSingleW + sideGap + pronSingleW <= maxTextW;

  const meaningLines =
    meaningClean && !canFitSideBySide
      ? wrapTextLines(ctx, meaningClean, maxTextW, meaningFont)
      : meaningClean
        ? [meaningClean]
        : [];

  const subGapFromMain =
    meaningClean || pronClean ? Math.max(28, Math.round(mainFontSize * 0.24)) : 0;

  let subBlockH = 0;
  if (canFitSideBySide) {
    subBlockH = Math.max(meaningLineHeight, pronLineHeight);
  } else {
    if (meaningLines.length > 0) subBlockH += meaningLines.length * meaningLineHeight;
    if (meaningLines.length > 0 && pronClean) subBlockH += Math.max(14, Math.round(pronFontSize * 0.28));
    if (pronClean) subBlockH += pronLineHeight;
  }

  const exampleClean = opts.showExamples ? opts.exampleText.trim() : "";
  const exampleMeaningClean = opts.showExamples && exampleClean ? opts.exampleMeaning.trim() : "";
  const exampleFontSize = Math.round(44 * opts.fontScale * (W / 2400));
  const exampleFont = `700 ${exampleFontSize}px ${opts.fontFamily}`;
  const exampleLineHeight = Math.round(exampleFontSize * 1.38);
  const exampleMeaningFontSize = Math.round(38 * opts.fontScale * (W / 2400));
  const exampleMeaningFont = `600 ${exampleMeaningFontSize}px ${opts.fontFamily}`;
  const exampleMeaningLineHeight = Math.round(exampleMeaningFontSize * 1.35);

  const exampleLines = exampleClean
    ? wrapTextLines(ctx, exampleClean, Math.max(200, maxTextW - 56), exampleFont)
    : [];
  const exampleMeaningLines = exampleMeaningClean
    ? wrapTextLines(ctx, exampleMeaningClean, Math.max(200, maxTextW - 56), exampleMeaningFont)
    : [];
  const exampleGapTop = exampleLines.length > 0 ? Math.max(28, Math.round(mainFontSize * 0.24)) : 0;
  const exampleBoxPadY = exampleLines.length > 0 ? Math.round(28 * (W / 2400)) : 0;
  const exampleBlockH =
    exampleLines.length > 0
      ? exampleLines.length * exampleLineHeight +
        (exampleMeaningLines.length > 0
          ? Math.round(10 * (W / 2400)) + exampleMeaningLines.length * exampleMeaningLineHeight
          : 0) +
        exampleBoxPadY * 2
      : 0;

  const totalTextH = mainBlockH + subGapFromMain + subBlockH + exampleGapTop + exampleBlockH;
  const vertPad = opts.frameStyle === "cloud" ? 130 : 96;
  const minFrameH = opts.frameStyle === "cloud" ? 460 : 340;
  const frameH = Math.max(minFrameH, totalTextH + vertPad * 2);
  const frameX = Math.round(frameCenterX - frameW / 2);
  const frameY = Math.round(frameCenterY - frameH / 2);

  // Draw character first (or after frame? In hold pose, frame sits slightly above hands OR character hands grip frame bottom)
  // Actually drawing frame first then hands/character on bottom edge looks awesome if character is behind or overlapping bottom!
  // Let's draw character behind frame for 'hold', or character front in 'point'? Wait: if character is behind frame bottom edge with hands raised, the raised arms touch the bottom of the sign naturally!
  // Let's draw character BEFORE frame when pose === "hold" or AFTER frame when not "hold" — wait: if frame has fill and covers hands, arms wouldn't show gripping it. If we draw character AFTER frame and position frame bottom right at the top of raised hands, both the face AND the raised hands holding the bottom rim look crystal clear!
  const drawFrame = () => {
    if (opts.frameStyle === "none") return;

    if (opts.frameStyle === "cloud") {
      ctx.save();
      ctx.translate(frameX, frameY);
      ctx.scale(frameW / 440, frameH / 164);
      const outerCloud = new Path2D(CLOUD_PATH_D);

      ctx.save();
      ctx.shadowColor = opts.bg === "dark" ? "rgba(0,0,0,0.48)" : "rgba(59,37,24,0.16)";
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 10;
      ctx.fillStyle = "#FAF6EE";
      ctx.fill(outerCloud);
      ctx.restore();

      ctx.strokeStyle = "#3B2518";
      ctx.lineWidth = 3.2;
      ctx.lineJoin = "round";
      ctx.stroke(outerCloud);
      ctx.restore();
      return;
    }

    if (opts.frameStyle === "sign") {
      ctx.save();
      ctx.shadowColor = opts.bg === "dark" ? "rgba(0,0,0,0.52)" : "rgba(59,37,24,0.22)";
      ctx.shadowBlur = 28;
      ctx.shadowOffsetY = 12;
      ctx.fillStyle = "#FAF5E8";
      ctx.beginPath();
      ctx.roundRect(frameX, frameY, frameW, frameH, 54);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = "#4A3222";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.roundRect(frameX, frameY, frameW, frameH, 54);
      ctx.stroke();

      ctx.strokeStyle = "#C99B63";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(frameX + 20, frameY + 20, frameW - 40, frameH - 40, 38);
      ctx.stroke();

      // Cute wooden signboard corner pins
      ctx.fillStyle = "#9E6E46";
      for (const [px, py] of [
        [frameX + 48, frameY + 48],
        [frameX + frameW - 48, frameY + 48],
        [frameX + 48, frameY + frameH - 48],
        [frameX + frameW - 48, frameY + frameH - 48],
      ]) {
        ctx.beginPath();
        ctx.arc(px, py, 9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    // Banner (cute card)
    ctx.save();
    ctx.shadowColor = opts.bg === "dark" ? "rgba(0,0,0,0.48)" : "rgba(59,37,24,0.18)";
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.roundRect(frameX, frameY, frameW, frameH, 48);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = "#9E6E46";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(frameX, frameY, frameW, frameH, 48);
    ctx.stroke();

    // Cute top header ribbon accent
    ctx.fillStyle = "#F7B986";
    ctx.beginPath();
    ctx.roundRect(frameCenterX - 90, frameY - 12, 180, 24, 12);
    ctx.fill();
    ctx.restore();
  };

  drawFrame();

  // Draw Typography centered inside frameCenterX / frameCenterY (ZERO overlap)
  const mainColor = opts.frameStyle === "none" && opts.bg === "dark" ? "#FAF6EE" : "#2D1B10";
  const meaningColor = opts.frameStyle === "none" && opts.bg === "dark" ? "#E8DAC4" : "#5D4230";
  const pronColor = opts.frameStyle === "none" && opts.bg === "dark" ? "#F7B986" : "#A6632D";

  let curY = frameCenterY - totalTextH / 2 + mainFontSize * 0.85;

  for (const line of mainLines) {
    drawHighlightedLine(
      ctx,
      line,
      frameCenterX,
      curY,
      mainFont,
      mainFontSize,
      mainColor,
      opts.focusWord,
      "rgba(247, 185, 134, 0.52)",
      "#B5763D",
    );
    curY += mainLineHeight;
  }

  if (meaningClean || pronClean) {
    curY += subGapFromMain - (mainLineHeight - mainFontSize * 0.85) + Math.max(meaningFontSize, pronFontSize) * 0.35;

    if (canFitSideBySide) {
      const totalRowW = meaningSingleW + sideGap + pronSingleW;
      // Right-to-left visual comfort: Meaning on right, Pronunciation beside it on left
      const startLeft = frameCenterX - totalRowW / 2;
      ctx.textBaseline = "alphabetic";
      ctx.textAlign = "left";
      ctx.direction = "ltr";

      // Draw pronunciation on left, meaning on right
      ctx.font = pronFont;
      ctx.fillStyle = pronColor;
      ctx.fillText(pronClean, startLeft, curY);

      ctx.font = meaningFont;
      ctx.fillStyle = meaningColor;
      ctx.direction = hasArabicOrRtl(meaningClean) ? "rtl" : "ltr";
      ctx.textAlign = "right";
      ctx.fillText(meaningClean, startLeft + totalRowW, curY);
    } else {
      ctx.textBaseline = "alphabetic";
      ctx.textAlign = "center";
      if (meaningLines.length > 0) {
        ctx.font = meaningFont;
        ctx.fillStyle = meaningColor;
        for (const mLine of meaningLines) {
          ctx.direction = hasArabicOrRtl(mLine) ? "rtl" : "ltr";
          ctx.fillText(mLine, frameCenterX, curY);
          curY += meaningLineHeight;
        }
      }
      if (pronClean) {
        if (meaningLines.length > 0) {
          curY += Math.max(10, Math.round(pronFontSize * 0.22));
        }
        ctx.font = pronFont;
        ctx.fillStyle = pronColor;
        ctx.direction = hasArabicOrRtl(pronClean) ? "rtl" : "ltr";
        ctx.fillText(pronClean, frameCenterX, curY);
      }
    }
  }

  // Draw optional example sentence card inside the frame
  if (exampleLines.length > 0) {
    const useDarkText = !(opts.frameStyle === "none" && (opts.bg === "dark" || Boolean(opts.bgImageDataUrl)));
    const boxTop =
      (meaningClean || pronClean ? curY + exampleGapTop : frameCenterY - totalTextH / 2 + mainBlockH + exampleGapTop);
    const boxW = Math.min(maxTextW, Math.round(maxTextW * 0.96));
    const boxX = Math.round(frameCenterX - boxW / 2);

    ctx.save();
    ctx.fillStyle = useDarkText ? "rgba(158, 110, 70, 0.11)" : "rgba(255, 255, 255, 0.16)";
    ctx.beginPath();
    ctx.roundRect(boxX, boxTop, boxW, exampleBlockH, 26);
    ctx.fill();
    ctx.strokeStyle = useDarkText ? "rgba(158, 110, 70, 0.32)" : "rgba(255, 255, 255, 0.35)";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    let exY = boxTop + exampleBoxPadY + exampleFontSize * 0.85;
    for (const exLine of exampleLines) {
      drawHighlightedLine(
        ctx,
        exLine,
        frameCenterX,
        exY,
        exampleFont,
        exampleFontSize,
        useDarkText ? "#3B2518" : "#FAF6EE",
        opts.focusWord,
        "rgba(247, 185, 134, 0.55)",
        "#B5763D",
      );
      exY += exampleLineHeight;
    }
    if (exampleMeaningLines.length > 0) {
      exY += Math.round(10 * (W / 2400));
      ctx.font = exampleMeaningFont;
      ctx.fillStyle = useDarkText ? "#6E523D" : "#EFE1CA";
      ctx.textAlign = "center";
      for (const emLine of exampleMeaningLines) {
        ctx.direction = hasArabicOrRtl(emLine) ? "rtl" : "ltr";
        ctx.fillText(emLine, frameCenterX, exY);
        exY += exampleMeaningLineHeight;
      }
    }
  }

  // Draw character on top of frame edge so hands appear gripping the bottom of the sign/cloud
  if (hasActor && opts.svgEl) {
    const charImg = await svgElementToHighResImage(opts.svgEl, charW * 2, charH * 2);
    ctx.drawImage(charImg, charX, charY, charW, charH);
  }

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error("تعذّر توليد ملف الصورة"));
      },
      "image/png",
      1.0,
    );
  });
}

export function DevCloudPosterStudio({
  defaultLang = "en",
  initialPayload,
}: {
  defaultLang?: string;
  initialPayload?: DevPosterPayload | null;
}) {
  const initialSettings = useMemo(
    () => loadPersistedPosterSettings(initialPayload?.lang || defaultLang || "en"),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const [actor, setActor] = useState<StudioActorId>(initialSettings.actor);
  const [pose, setPose] = useState<StudioPoseId>(initialSettings.pose);
  const [frameStyle, setFrameStyle] = useState<StudioFrameStyle>(initialSettings.frameStyle);
  const [bg, setBg] = useState<StudioBgId>(initialSettings.bg);
  const [aspectRatio, setAspectRatio] = useState<AspectRatioId>(initialSettings.aspectRatio);

  const [fontScale, setFontScale] = useState<number>(initialSettings.fontScale);
  const [widthScale, setWidthScale] = useState<number>(initialSettings.widthScale);
  const [fontPresetId, setFontPresetId] = useState<string>(initialSettings.fontPresetId);
  const [customFontInput, setCustomFontInput] = useState<string>(initialSettings.customFontInput);
  const [activeFontFamily, setActiveFontFamily] = useState<string>(initialSettings.activeFontFamily);
  const [uploadedFontName, setUploadedFontName] = useState<string>("");

  const [genLang, setGenLang] = useState<string>(initialPayload?.lang || initialSettings.genLang || defaultLang || "en");
  const [mainText, setMainText] = useState<string>(
    initialPayload?.text || "Serendipity",
  );
  const [focusWord, setFocusWord] = useState<string>(
    initialPayload?.focusWord || "Serendipity",
  );
  const [pronunciationText, setPronunciationText] = useState<string>(
    initialPayload?.pronunciation ?? "/ˌserənˈdɪpəti/",
  );
  const [meaningText, setMeaningText] = useState<string>(
    initialPayload?.meaning ?? "الصدفة الجميلة أو التوفيق غير المتوقع",
  );
  const [showMeaning, setShowMeaning] = useState<boolean>(initialSettings.showMeaning);

  const [showExamples, setShowExamples] = useState<boolean>(initialSettings.showExamples);
  const [exampleText, setExampleText] = useState<string>(() => {
    const key = stripTokenPunctuation(initialPayload?.text || "Serendipity").toLowerCase();
    return FALLBACK_EXAMPLES_BY_WORD[key]?.text || "";
  });
  const [exampleMeaning, setExampleMeaning] = useState<string>(() => {
    const key = stripTokenPunctuation(initialPayload?.text || "Serendipity").toLowerCase();
    return FALLBACK_EXAMPLES_BY_WORD[key]?.meaning || "";
  });

  const [bgImageDataUrl, setBgImageDataUrl] = useState<string>(initialSettings.bgImageDataUrl);
  const [bgDim, setBgDim] = useState<number>(initialSettings.bgDim);
  const [bgBlur, setBgBlur] = useState<number>(initialSettings.bgBlur);

  const [activeTab, setActiveTab] = useState<StudioTabId>("content");
  const [inlineEditField, setInlineEditField] = useState<
    null | "main" | "meaning" | "pron" | "example" | "exampleMeaning"
  >(null);

  // Free drag offsets (normalized stage ratios -0.4..+0.4)
  const [frameOffset, setFrameOffset] = useState<{ x: number; y: number }>(initialSettings.frameOffset);
  const [charOffset, setCharOffset] = useState<{ x: number; y: number }>(initialSettings.charOffset);

  const [busyGen, setBusyGen] = useState<null | "sentence" | "word" | "lookup" | "example">(null);
  const [exporting, setExporting] = useState<boolean>(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageDims, setStageDims] = useState<{ w: number; h: number }>({ w: 560, h: 315 });

  const actorSvgRef = useRef<SVGSVGElement | null>(null);
  const fontFileInputRef = useRef<HTMLInputElement | null>(null);
  const bgImageInputRef = useRef<HTMLInputElement | null>(null);
  const cachedWordsRef = useRef<Record<string, WordTuple[]>>({});
  const cachedSentencesRef = useRef<Record<string, SentencesResponse["items"]>>({});
  const lastFetchedExampleKeyRef = useRef<string>("");

  // Persist ALL studio visual & layout settings so the next poster starts right where you left off
  useEffect(() => {
    savePersistedPosterSettings({
      actor,
      pose,
      frameStyle,
      bg,
      aspectRatio,
      fontScale,
      widthScale,
      fontPresetId: fontPresetId === "uploaded" ? "cairo" : fontPresetId,
      customFontInput,
      activeFontFamily: fontPresetId === "uploaded" ? '"Cairo", sans-serif' : activeFontFamily,
      showMeaning,
      showExamples,
      frameOffset,
      charOffset,
      genLang,
      bgImageDataUrl,
      bgDim,
      bgBlur,
    });
  }, [
    activeFontFamily,
    actor,
    aspectRatio,
    bg,
    bgBlur,
    bgDim,
    bgImageDataUrl,
    charOffset,
    customFontInput,
    fontPresetId,
    fontScale,
    frameOffset,
    frameStyle,
    genLang,
    pose,
    showExamples,
    showMeaning,
    widthScale,
  ]);

  // Reload saved Google font on mount so typography immediately matches last session
  useEffect(() => {
    if (initialSettings.fontPresetId === "custom" && initialSettings.customFontInput.trim()) {
      ensureGoogleFontLoaded(`${initialSettings.customFontInput.trim()}:wght@400;600;700;800;900`);
    } else if (initialSettings.fontPresetId && initialSettings.fontPresetId !== "cairo") {
      const preset = FONT_PRESETS.find((p) => p.id === initialSettings.fontPresetId);
      if (preset?.googleName) {
        ensureGoogleFontLoaded(preset.googleName);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFetchExampleForWord = useCallback(
    async (wordOverride?: string, langOverride?: string, silent = false) => {
      const clean = stripTokenPunctuation(wordOverride ?? (focusWord || mainText)).trim();
      const targetLang = langOverride || genLang;
      if (!clean) return;
      const fb = FALLBACK_EXAMPLES_BY_WORD[clean.toLowerCase()];
      setBusyGen("example");
      try {
        const qs = new URLSearchParams({
          lang: targetLang,
          uiLang: "ar",
          level: "-1",
          search: clean,
          page: "0",
          sort: "default",
          mode: "smart",
        });
        const res = await fetch(`/api/sentences?${qs.toString()}`);
        if (res.ok) {
          const data = (await res.json()) as SentencesResponse;
          if (Array.isArray(data.items) && data.items.length > 0) {
            const picked = data.items[0];
            setExampleText(picked.text || "");
            setExampleMeaning(picked.meaning || "");
            if (!silent) toast.success(`تم جلب مثال على «${clean}»`);
            return;
          }
        }
        if (fb) {
          setExampleText(fb.text);
          setExampleMeaning(fb.meaning);
          if (!silent) toast.success(`تم جلب مثال على «${clean}»`);
        } else if (!silent) {
          toast.info("لا يوجد مثال محفوظ لهذه الكلمة حالياً، يمكنك كتابته مباشرة");
        }
      } catch {
        if (fb) {
          setExampleText(fb.text);
          setExampleMeaning(fb.meaning);
        } else if (!silent) {
          toast.error("تعذّر جلب المثال الآن");
        }
      } finally {
        setBusyGen(null);
      }
    },
    [focusWord, genLang, mainText],
  );

  const handleUploadBgImage = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const rawUrl = typeof reader.result === "string" ? reader.result : "";
      if (!rawUrl) return;
      const img = new Image();
      img.onload = () => {
        const maxSide = 1600;
        let w = img.width;
        let h = img.height;
        if (w > maxSide || h > maxSide) {
          const scale = maxSide / Math.max(w, h);
          w = Math.max(1, Math.round(w * scale));
          h = Math.max(1, Math.round(h * scale));
        }
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const ctx = c.getContext("2d");
        if (!ctx) {
          setBgImageDataUrl(rawUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const compressed = c.toDataURL("image/jpeg", 0.82);
        setBgImageDataUrl(compressed);
        toast.success("تم تطبيق صورة الخلفية وحفظها");
      };
      img.onerror = () => {
        toast.error("تعذّر قراءة صورة الخلفية");
      };
      img.src = rawUrl;
    };
    reader.onerror = () => toast.error("تعذّر قراءة ملف الصورة");
    reader.readAsDataURL(file);
  }, []);

  const handleResetSettings = useCallback(() => {
    setActor(DEFAULT_POSTER_SETTINGS.actor);
    setPose(DEFAULT_POSTER_SETTINGS.pose);
    setFrameStyle(DEFAULT_POSTER_SETTINGS.frameStyle);
    setBg(DEFAULT_POSTER_SETTINGS.bg);
    setAspectRatio(DEFAULT_POSTER_SETTINGS.aspectRatio);
    setFontScale(DEFAULT_POSTER_SETTINGS.fontScale);
    setWidthScale(DEFAULT_POSTER_SETTINGS.widthScale);
    setFontPresetId(DEFAULT_POSTER_SETTINGS.fontPresetId);
    setCustomFontInput(DEFAULT_POSTER_SETTINGS.customFontInput);
    setActiveFontFamily(DEFAULT_POSTER_SETTINGS.activeFontFamily);
    setUploadedFontName("");
    setShowMeaning(DEFAULT_POSTER_SETTINGS.showMeaning);
    setShowExamples(DEFAULT_POSTER_SETTINGS.showExamples);
    setFrameOffset({ x: 0, y: 0 });
    setCharOffset({ x: 0, y: 0 });
    setBgImageDataUrl("");
    setBgDim(DEFAULT_POSTER_SETTINGS.bgDim);
    setBgBlur(DEFAULT_POSTER_SETTINGS.bgBlur);
    toast.success("تمت إعادة الإعدادات للوضع الافتراضي");
  }, []);

  // Sync incoming payload ONLY for text fields — preserve ALL saved layout/font/actor/bg/example toggle settings!
  useEffect(() => {
    if (!initialPayload) return;
    const nextText = initialPayload.text || "";
    const nextLang = initialPayload.lang || genLang;
    setMainText(nextText);
    setMeaningText(initialPayload.meaning ?? "");
    setPronunciationText(initialPayload.pronunciation ?? "");
    if (initialPayload.lang) setGenLang(initialPayload.lang);
    const words = tokenizeDisplayWords(nextText);
    const nextFocus =
      initialPayload.focusWord ??
      (words.length === 1 ? stripTokenPunctuation(words[0]) : "");
    setFocusWord(nextFocus);
    setInlineEditField(null);

    const lookupWord = stripTokenPunctuation(nextFocus || (words.length === 1 ? words[0] : "")).trim();
    const fb = lookupWord ? FALLBACK_EXAMPLES_BY_WORD[lookupWord.toLowerCase()] : undefined;
    setExampleText(fb?.text || "");
    setExampleMeaning(fb?.meaning || "");

    const fetchKey = `${nextLang}:${lookupWord}`;
    if (showExamples && lookupWord && lastFetchedExampleKeyRef.current !== fetchKey) {
      lastFetchedExampleKeyRef.current = fetchKey;
      void handleFetchExampleForWord(lookupWord, nextLang, true);
    }
    // Intentionally omit showExamples/genLang/handleFetchExampleForWord from deps so toggling settings never overwrites text
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload]);

  // Observe live preview container dimensions so preview font size matches canvas ratio accurately
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const rect = entry.contentRect;
        if (rect.width > 0 && rect.height > 0) {
          setStageDims({ w: rect.width, h: rect.height });
        }
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [aspectRatio]);

  // Ensure preset Google Font is loaded whenever changed
  const selectPresetFont = useCallback(async (preset: FontPreset) => {
    setFontPresetId(preset.id);
    setUploadedFontName("");
    setActiveFontFamily(preset.family);
    if (preset.googleName) {
      await ensureGoogleFontLoaded(preset.googleName);
    }
  }, []);

  const applyCustomGoogleFont = useCallback(async () => {
    const name = customFontInput.trim();
    if (!name) return;
    setFontPresetId("custom");
    setUploadedFontName("");
    setActiveFontFamily(`"${name}", "Cairo", sans-serif`);
    await ensureGoogleFontLoaded(`${name}:wght@400;600;700;800;900`);
    toast.success(`تم تطبيق خط «${name}»`);
  }, [customFontInput]);

  const handleUploadFontFile = useCallback(async (file: File) => {
    try {
      const buf = await file.arrayBuffer();
      const fontName = `NearfaCustomFont_${Date.now()}`;
      const face = new FontFace(fontName, buf);
      const loaded = await face.load();
      document.fonts.add(loaded);
      await document.fonts.ready;
      setFontPresetId("uploaded");
      setUploadedFontName(file.name);
      setActiveFontFamily(`"${fontName}", "Cairo", sans-serif`);
      toast.success(`تم تحميل خط «${file.name}» بنجاح`);
    } catch {
      toast.error("تعذّر قراءة ملف الخط، تأكد أنه بصيغة ttf / otf / woff2");
    }
  }, []);

  // Pointer drag handler for both frame & character directly on preview stage
  const dragStateRef = useRef<{
    target: "frame" | "char";
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);

  const startDrag = useCallback(
    (target: "frame" | "char", e: React.PointerEvent) => {
      // Do not steal clicks from interactive inline inputs/buttons
      const el = e.target as HTMLElement | null;
      if (el?.closest("input, textarea, button, [data-no-drag='true']")) return;
      e.preventDefault();
      e.stopPropagation();
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      dragStateRef.current = {
        target,
        startX: e.clientX,
        startY: e.clientY,
        origX: target === "frame" ? frameOffset.x : charOffset.x,
        origY: target === "frame" ? frameOffset.y : charOffset.y,
        moved: false,
      };
    },
    [charOffset.x, charOffset.y, frameOffset.x, frameOffset.y],
  );

  const moveDrag = useCallback((e: React.PointerEvent) => {
    const st = dragStateRef.current;
    const stage = stageRef.current;
    if (!st || !stage) return;
    const dxPx = e.clientX - st.startX;
    const dyPx = e.clientY - st.startY;
    if (Math.abs(dxPx) > 4 || Math.abs(dyPx) > 4) {
      st.moved = true;
    }
    const rect = stage.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nextX = Math.max(-0.42, Math.min(0.42, st.origX + dxPx / rect.width));
    const nextY = Math.max(-0.42, Math.min(0.42, st.origY + dyPx / rect.height));
    if (st.target === "frame") setFrameOffset({ x: nextX, y: nextY });
    else setCharOffset({ x: nextX, y: nextY });
  }, []);

  const endDrag = useCallback((e: React.PointerEvent) => {
    if (dragStateRef.current) {
      try {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      dragStateRef.current = null;
    }
  }, []);

  const tokens = useMemo(() => tokenizeDisplayWords(mainText), [mainText]);
  const coords = useMemo(
    () =>
      getDefaultCoords({
        aspectRatio,
        hasActor: actor !== "none",
        pose,
        frameStyle,
        widthScale,
      }),
    [actor, aspectRatio, frameStyle, pose, widthScale],
  );

  const niPoseCfg = useMemo(() => mapStudioPoseToNi(pose, false), [pose]);
  const catPoseCfg = useMemo(() => mapStudioPoseToCat(pose, false), [pose]);

  const handleRandomFact = useCallback(() => {
    const pick = DID_YOU_KNOW_BANK[Math.floor(Math.random() * DID_YOU_KNOW_BANK.length)];
    setMainText(pick.text);
    setFocusWord(pick.focusWord);
    setPronunciationText(pick.pronunciation || "");
    setMeaningText(pick.meaning);
    const fb = FALLBACK_EXAMPLES_BY_WORD[stripTokenPunctuation(pick.focusWord).toLowerCase()];
    setExampleText(fb?.text || "");
    setExampleMeaning(fb?.meaning || "");
  }, []);

  const handleRandomSentence = useCallback(async () => {
    setBusyGen("sentence");
    try {
      let pool = cachedSentencesRef.current[genLang];
      if (!pool || pool.length === 0) {
        const randPage = Math.floor(Math.random() * 4);
        const res = await fetch(
          `/api/sentences?lang=${encodeURIComponent(genLang)}&uiLang=ar&level=-1&search=&page=${randPage}&sort=default&mode=smart`,
        );
        if (res.ok) {
          const data = (await res.json()) as SentencesResponse;
          if (Array.isArray(data.items) && data.items.length > 0) {
            pool = data.items;
            cachedSentencesRef.current[genLang] = pool;
          }
        }
      }
      if (pool && pool.length > 0) {
        const picked = pool[Math.floor(Math.random() * pool.length)];
        const words = tokenizeDisplayWords(picked.text).map(stripTokenPunctuation).filter((w) => w.length >= 4);
        const highlight = words.length > 0 ? words[Math.floor(Math.random() * words.length)] : "";
        setMainText(picked.text);
        setMeaningText(picked.meaning || "");
        setPronunciationText("");
        setFocusWord(highlight);
        setShowMeaning(Boolean(picked.meaning));
      } else {
        const fbList = FALLBACK_SENTENCES_BY_LANG[genLang] ?? FALLBACK_SENTENCES_BY_LANG.en;
        const picked = fbList[Math.floor(Math.random() * fbList.length)];
        setMainText(picked.text);
        setMeaningText(picked.meaning);
        setPronunciationText(picked.pronunciation || "");
        setFocusWord(picked.focus ?? "");
        setShowMeaning(true);
      }
    } catch {
      const fbList = FALLBACK_SENTENCES_BY_LANG[genLang] ?? FALLBACK_SENTENCES_BY_LANG.en;
      const picked = fbList[Math.floor(Math.random() * fbList.length)];
      setMainText(picked.text);
      setMeaningText(picked.meaning);
      setPronunciationText(picked.pronunciation || "");
      setFocusWord(picked.focus ?? "");
      setShowMeaning(true);
    } finally {
      setBusyGen(null);
    }
  }, [genLang]);

  const handleRandomWord = useCallback(async () => {
    setBusyGen("word");
    try {
      let list = cachedWordsRef.current[genLang];
      if (!list || list.length === 0) {
        const res = await fetch(`/api/words?lang=${encodeURIComponent(genLang)}&uiLang=ar`);
        if (res.ok) {
          const data = (await res.json()) as WordTuple[];
          if (Array.isArray(data) && data.length > 0) {
            list = data;
            cachedWordsRef.current[genLang] = list;
          }
        }
      }
      if (list && list.length > 0) {
        const picked = list[Math.floor(Math.random() * Math.min(list.length, 6000))];
        const word = String(picked[0] ?? "").trim();
        const pron = String(picked[1] ?? "").trim();
        const meaning = String(picked[2] ?? "").trim();
        setMainText(word);
        setFocusWord(stripTokenPunctuation(word));
        setPronunciationText(pron);
        setMeaningText(meaning);
        const fb = FALLBACK_EXAMPLES_BY_WORD[stripTokenPunctuation(word).toLowerCase()];
        setExampleText(fb?.text || "");
        setExampleMeaning(fb?.meaning || "");
        if (showExamples && word) {
          void handleFetchExampleForWord(word, genLang, true);
        }
      } else {
        const fbList = FALLBACK_WORDS_BY_LANG[genLang] ?? FALLBACK_WORDS_BY_LANG.en;
        const picked = fbList[Math.floor(Math.random() * fbList.length)];
        setMainText(picked[0]);
        setFocusWord(stripTokenPunctuation(picked[0]));
        setPronunciationText(picked[2] || "");
        setMeaningText(picked[1]);
        const fb = FALLBACK_EXAMPLES_BY_WORD[stripTokenPunctuation(picked[0]).toLowerCase()];
        setExampleText(fb?.text || "");
        setExampleMeaning(fb?.meaning || "");
      }
    } catch {
      const fbList = FALLBACK_WORDS_BY_LANG[genLang] ?? FALLBACK_WORDS_BY_LANG.en;
      const picked = fbList[Math.floor(Math.random() * fbList.length)];
      setMainText(picked[0]);
      setFocusWord(stripTokenPunctuation(picked[0]));
      setPronunciationText(picked[2] || "");
      setMeaningText(picked[1]);
      const fb = FALLBACK_EXAMPLES_BY_WORD[stripTokenPunctuation(picked[0]).toLowerCase()];
      setExampleText(fb?.text || "");
      setExampleMeaning(fb?.meaning || "");
    } finally {
      setBusyGen(null);
    }
  }, [genLang, handleFetchExampleForWord, showExamples]);

  const handleLookupFocusedWord = useCallback(
    async (wordOverride?: string) => {
      const clean = stripTokenPunctuation(wordOverride ?? (focusWord || mainText)).trim();
      if (!clean) return;
      setBusyGen("lookup");
      try {
        const qs = new URLSearchParams({
          lang: genLang,
          word: clean,
          uiLang: "ar",
          context: mainText.slice(0, 180),
        });
        const res = await fetch(`/api/word-lookup?${qs.toString()}`);
        if (res.ok) {
          const data = (await res.json()) as { meaning?: string; pronunciation?: string; pron?: string };
          if (data?.meaning) {
            setMeaningText(data.meaning);
            const p = data.pronunciation || data.pron;
            if (p) setPronunciationText(p);
            setShowMeaning(true);
            toast.success(`تم جلب معنى ونطق «${clean}»`);
            return;
          }
        }
        toast.info("يمكنك تعديل المعنى والنطق مباشرة بالضغط عليهما");
      } catch {
        toast.error("تعذّر جلب المعنى الآن");
      } finally {
        setBusyGen(null);
      }
    },
    [focusWord, genLang, mainText],
  );

  const triggerDownloadOrShare = useCallback(
    async (mode: "download" | "share") => {
      if (actor !== "none" && !actorSvgRef.current) {
        toast.error("يرجى الانتظار لحين تجهيز الشخصية");
        return;
      }
      setExporting(true);
      try {
        const blob = await buildPosterPngBlob({
          svgEl: actor === "none" ? null : actorSvgRef.current,
          actor,
          pose,
          bg,
          bgImageDataUrl,
          bgDim,
          bgBlur,
          frameStyle,
          mainText,
          meaningText,
          pronunciationText,
          exampleText,
          exampleMeaning,
          focusWord,
          showMeaning,
          showExamples,
          aspectRatio,
          fontScale,
          widthScale,
          fontFamily: activeFontFamily,
          frameOffsetX: frameOffset.x,
          frameOffsetY: frameOffset.y,
          charOffsetX: charOffset.x,
          charOffsetY: charOffset.y,
        });
        const spec = ASPECT_RATIO_OPTIONS.find((a) => a.id === aspectRatio) || ASPECT_RATIO_OPTIONS[0];
        const filename = `nearfa-${actor}-${aspectRatio.replace(":", "-")}-${Date.now()}.png`;
        const file = new File([blob], filename, { type: "image/png" });

        if (
          mode === "share" &&
          typeof navigator !== "undefined" &&
          typeof navigator.share === "function" &&
          typeof navigator.canShare === "function" &&
          navigator.canShare({ files: [file] })
        ) {
          await navigator.share({
            files: [file],
            title: mainText.slice(0, 40) || "nearfa",
          });
          toast.success("تم فتح قائمة الحفظ والمشاركة");
          return;
        }

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 4000);
        toast.success(`تم تنزيل الصورة بدقة (${spec.width}×${spec.height})`);
      } catch (err) {
        if ((err as { name?: string })?.name !== "AbortError") {
          toast.error("تعذّر حفظ الصورة، جرّب مجدداً");
        }
      } finally {
        setExporting(false);
      }
    },
    [
      activeFontFamily,
      actor,
      aspectRatio,
      bg,
      bgBlur,
      bgDim,
      bgImageDataUrl,
      charOffset.x,
      charOffset.y,
      exampleMeaning,
      exampleText,
      focusWord,
      fontScale,
      frameOffset.x,
      frameOffset.y,
      frameStyle,
      mainText,
      meaningText,
      pose,
      pronunciationText,
      showExamples,
      showMeaning,
      widthScale,
    ],
  );

  const previewBgStyle = useMemo<React.CSSProperties>(() => {
    if (bg === "cream") return { backgroundColor: "#FAF6EE" };
    if (bg === "white") return { backgroundColor: "#FFFFFF" };
    if (bg === "dark") return { backgroundColor: "#141210" };
    return {
      backgroundImage:
        "linear-gradient(45deg, rgba(158,110,70,0.08) 25%, transparent 25%), linear-gradient(-45deg, rgba(158,110,70,0.08) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(158,110,70,0.08) 75%), linear-gradient(-45deg, transparent 75%, rgba(158,110,70,0.08) 75%)",
      backgroundSize: "18px 18px",
      backgroundPosition: "0 0, 0 9px, 9px -9px, -9px 0px",
    };
  }, [bg]);

  const currentSpec = ASPECT_RATIO_OPTIONS.find((a) => a.id === aspectRatio) || ASPECT_RATIO_OPTIONS[0];
  const previewRatio = stageDims.w / currentSpec.width;
  const mainLen = mainText.trim().length;
  const exportBaseMain = mainLen <= 14 ? 148 : mainLen <= 28 ? 116 : mainLen <= 68 ? 88 : 70;
  const previewMainPx = Math.max(18, Math.round(exportBaseMain * fontScale * previewRatio));
  const previewMeaningPx = Math.max(12, Math.round(62 * fontScale * previewRatio));
  const previewPronPx = Math.max(11, Math.round(54 * fontScale * previewRatio));
  const previewExamplePx = Math.max(11, Math.round(44 * fontScale * previewRatio));
  const previewExampleMeaningPx = Math.max(10, Math.round(38 * fontScale * previewRatio));

  const frameLeftPct = Math.max(15, Math.min(85, (coords.frameCenterX + frameOffset.x) * 100));
  const frameTopPct = Math.max(15, Math.min(85, (coords.frameCenterY + frameOffset.y) * 100));
  const frameWidthPct = Math.round(coords.frameW * 100);

  const charLeftPct = Math.max(10, Math.min(90, (coords.charCenterX + charOffset.x) * 100));
  const charTopPct = Math.max(12, Math.min(90, (coords.charCenterY + charOffset.y) * 100));
  const previewCharPx = Math.max(64, Math.round(coords.charSize * Math.min(stageDims.w, stageDims.h)));

  const cleanFocusLower = stripTokenPunctuation(focusWord).toLowerCase();
  const useLightTextOnStage = frameStyle === "none" && (bg === "dark" || Boolean(bgImageDataUrl));
  const textInkMain = useLightTextOnStage ? "#FAF6EE" : "#2D1B10";
  const textInkMeaning = useLightTextOnStage ? "#E8DAC4" : "#5D4230";
  const textInkPron = useLightTextOnStage ? "#F7B986" : "#A6632D";

  return (
    <section
      aria-label="استوديو سحب الصور"
      className="mt-6 space-y-3 border-t border-[#9E6E46]/25 pt-5"
    >
      {/* Compact Header */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-[#4A3222] text-[#FAF6EE]">
            <Wand2 className="size-4" />
          </span>
          <div className="min-w-0">
            <h2 className="truncate font-display text-[14.5px] font-black text-[#3B2518]">
              صانع الصور والملصقات
            </h2>
            <p className="truncate text-[10.5px] font-semibold text-[#755B4A]">
              اسحب الشخصية أو اللوحة بيدك، واضغط على أي نص لتعديله فوراً
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {(frameOffset.x !== 0 || frameOffset.y !== 0 || charOffset.x !== 0 || charOffset.y !== 0) && (
            <button
              type="button"
              onClick={() => {
                setFrameOffset({ x: 0, y: 0 });
                setCharOffset({ x: 0, y: 0 });
              }}
              title="إعادة ضبط المواقع"
              className="inline-flex h-7 items-center gap-1 rounded-full border border-[#9E6E46]/40 bg-[#FAF6EE] px-2 text-[10px] font-bold text-[#4A3222]"
            >
              <RotateCcw className="size-3" />
              <span>توسيط</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleResetSettings}
            title="إعادة ضبط الإعدادات المحفوظة"
            className="inline-flex h-7 items-center gap-1 rounded-full border border-[#9E6E46]/40 bg-[#FAF6EE] px-2 text-[10px] font-bold text-[#4A3222] hover:bg-[#EFE5D2]"
          >
            <RotateCcw className="size-3" />
            <span>افتراضي</span>
          </button>
          <button
            type="button"
            onClick={() => speakText(focusWord || mainText, genLang)}
            title="استماع النطق"
            className="grid size-8 place-items-center rounded-full border border-[#9E6E46]/40 bg-[#FAF6EE] text-[#4A3222] hover:bg-[#EFE5D2]"
          >
            <Volume2 className="size-4" />
          </button>
        </div>
      </div>

      {/* Live Interactive Drag & Inline-Edit Stage */}
      <div
        ref={stageRef}
        dir="ltr"
        style={{
          ...previewBgStyle,
          aspectRatio:
            aspectRatio === "9:16" ? "9 / 16" : aspectRatio === "1:1" ? "1 / 1" : "16 / 9",
        }}
        className={cn(
          "relative mx-auto w-full touch-none select-none overflow-hidden rounded-2xl border border-[#9E6E46]/35 shadow-inner",
          aspectRatio === "9:16" ? "max-w-[330px]" : aspectRatio === "1:1" ? "max-w-[440px]" : "w-full",
        )}
      >
        {/* Optional Developer Custom Background Image */}
        {bgImageDataUrl && (
          <>
            <img
              src={bgImageDataUrl}
              alt=""
              aria-hidden="true"
              style={{
                filter: bgBlur > 0 ? `blur(${bgBlur}px)` : undefined,
                transform: bgBlur > 0 ? "scale(1.06)" : undefined,
              }}
              className="pointer-events-none absolute inset-0 size-full object-cover"
            />
            {bgDim > 0 && (
              <div
                aria-hidden="true"
                style={{ backgroundColor: `rgba(18, 12, 8, ${bgDim})` }}
                className="pointer-events-none absolute inset-0"
              />
            )}
          </>
        )}

        {/* Draggable Frame + Word (Top) + Meaning & Pronunciation Side-by-Side (Bottom) */}
        <div
          dir="rtl"
          onPointerDown={(e) => startDrag("frame", e)}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          style={{
            left: `${frameLeftPct}%`,
            top: `${frameTopPct}%`,
            width: `${frameWidthPct}%`,
            transform: "translate(-50%, -50%)",
          }}
          className={cn(
            "absolute z-10 cursor-grab active:cursor-grabbing",
            frameStyle === "cloud" && "px-6 py-5 sm:px-9 sm:py-7",
            frameStyle === "sign" &&
              "rounded-[22px] border-[3px] border-[#4A3222] bg-[#FAF5E8] px-5 py-4 shadow-[0_10px_24px_-10px_rgba(59,37,24,0.28)]",
            frameStyle === "banner" &&
              "rounded-[20px] border-2 border-[#9E6E46] bg-white px-5 py-4 shadow-[0_10px_24px_-10px_rgba(59,37,24,0.22)]",
            frameStyle === "none" && "px-3 py-2",
          )}
        >
          {frameStyle === "cloud" && (
            <svg
              aria-hidden="true"
              viewBox="0 0 440 164"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 size-full overflow-visible drop-shadow-[0_10px_18px_rgba(59,37,24,0.16)]"
            >
              <path
                d={CLOUD_PATH_D}
                fill="#FAF6EE"
                stroke="#3B2518"
                strokeWidth="3"
                strokeLinejoin="round"
              />
            </svg>
          )}
          {frameStyle === "sign" && (
            <>
              <span className="pointer-events-none absolute inset-[6px] rounded-[15px] border border-[#C99B63]/75" />
              <span className="pointer-events-none absolute right-3 top-3 size-1.5 rounded-full bg-[#9E6E46]" />
              <span className="pointer-events-none absolute left-3 top-3 size-1.5 rounded-full bg-[#9E6E46]" />
              <span className="pointer-events-none absolute bottom-3 right-3 size-1.5 rounded-full bg-[#9E6E46]" />
              <span className="pointer-events-none absolute bottom-3 left-3 size-1.5 rounded-full bg-[#9E6E46]" />
            </>
          )}
          {frameStyle === "banner" && (
            <span className="pointer-events-none absolute -top-1.5 left-1/2 h-3 w-16 -translate-x-1/2 rounded-full bg-[#F7B986]" />
          )}

          {/* Typography Block: 1. Word/Sentence TOP, 2. Meaning + Pronunciation beside each other BELOW (ZERO overlap) */}
          <div className="relative z-10 flex flex-col items-center text-center">
            {/* TOP: Main Word or Sentence */}
            {inlineEditField === "main" ? (
              <textarea
                data-no-drag="true"
                autoFocus
                rows={2}
                value={mainText}
                onChange={(e) => setMainText(e.target.value)}
                onBlur={() => setInlineEditField(null)}
                dir="auto"
                className="w-full resize-none rounded-xl border border-[#9E6E46] bg-white/95 px-2.5 py-1.5 text-center text-[15px] font-bold text-[#2D1B10] outline-none"
              />
            ) : (
              <button
                type="button"
                data-no-drag="true"
                onClick={() => setInlineEditField("main")}
                dir={hasArabicOrRtl(mainText) ? "rtl" : "ltr"}
                style={{
                  fontSize: `${previewMainPx}px`,
                  fontFamily: activeFontFamily,
                  lineHeight: 1.28,
                  color: textInkMain,
                }}
                title="اضغط لتعديل الكلمة أو الجملة"
                className="max-w-full cursor-text break-words font-black transition hover:opacity-85"
              >
                {tokens.length === 0 ? (
                  <span className="opacity-45">اضغط للكتابة...</span>
                ) : (
                  tokens.map((tok, i) => {
                    const isFocus =
                      cleanFocusLower.length > 0 &&
                      stripTokenPunctuation(tok).toLowerCase() === cleanFocusLower;
                    return (
                      <React.Fragment key={`${tok}-${i}`}>
                        <span
                          className={cn(
                            isFocus &&
                              "inline-block rounded-lg bg-[#F7B986]/55 px-1.5 py-0.5 text-[#4A3222] underline decoration-[#B5763D] decoration-2 underline-offset-4",
                          )}
                        >
                          {tok}
                        </span>
                        {i < tokens.length - 1 ? " " : ""}
                      </React.Fragment>
                    );
                  })
                )}
              </button>
            )}

            {/* BELOW: Meaning + Pronunciation side-by-side (wraps cleanly with zero overlap at any size!) */}
            {((showMeaning && meaningText.trim()) || pronunciationText.trim() || inlineEditField === "meaning" || inlineEditField === "pron") && (
              <div
                dir="rtl"
                style={{
                  marginTop: `${Math.max(8, Math.round(previewMainPx * 0.22))}px`,
                }}
                className="flex w-full flex-wrap items-baseline justify-center gap-x-4 gap-y-1.5"
              >
                {/* Meaning */}
                {inlineEditField === "meaning" ? (
                  <input
                    data-no-drag="true"
                    autoFocus
                    type="text"
                    value={meaningText}
                    onChange={(e) => setMeaningText(e.target.value)}
                    onBlur={() => setInlineEditField(null)}
                    dir="auto"
                    placeholder="المعنى..."
                    className="min-w-[120px] flex-1 rounded-lg border border-[#9E6E46] bg-white/95 px-2 py-1 text-center text-[12px] font-bold text-[#2D1B10] outline-none"
                  />
                ) : (
                  showMeaning &&
                  meaningText.trim() && (
                    <button
                      type="button"
                      data-no-drag="true"
                      onClick={() => setInlineEditField("meaning")}
                      dir={hasArabicOrRtl(meaningText) ? "rtl" : "ltr"}
                      style={{
                        fontSize: `${previewMeaningPx}px`,
                        fontFamily: activeFontFamily,
                        lineHeight: 1.38,
                        color: textInkMeaning,
                      }}
                      title="اضغط لتعديل المعنى"
                      className="max-w-full cursor-text break-words font-bold hover:opacity-80"
                    >
                      {meaningText}
                    </button>
                  )
                )}

                {/* Pronunciation right beside Meaning */}
                {inlineEditField === "pron" ? (
                  <input
                    data-no-drag="true"
                    autoFocus
                    type="text"
                    value={pronunciationText}
                    onChange={(e) => setPronunciationText(e.target.value)}
                    onBlur={() => setInlineEditField(null)}
                    dir="auto"
                    placeholder="النطق..."
                    className="min-w-[100px] rounded-lg border border-[#9E6E46] bg-white/95 px-2 py-1 text-center text-[12px] font-semibold text-[#A46731] outline-none"
                  />
                ) : (
                  pronunciationText.trim() && (
                    <button
                      type="button"
                      data-no-drag="true"
                      onClick={() => setInlineEditField("pron")}
                      dir={hasArabicOrRtl(pronunciationText) ? "rtl" : "ltr"}
                      style={{
                        fontSize: `${previewPronPx}px`,
                        fontFamily: hasArabicOrRtl(pronunciationText)
                          ? activeFontFamily
                          : `"Cormorant Garamond", ${activeFontFamily}, Georgia, serif`,
                        lineHeight: 1.38,
                        color: textInkPron,
                      }}
                      title="اضغط لتعديل النطق"
                      className={cn(
                        "max-w-full shrink-0 cursor-text break-words font-bold hover:opacity-80",
                        !hasArabicOrRtl(pronunciationText) && "italic",
                      )}
                    >
                      {pronunciationText}
                    </button>
                  )
                )}
              </div>
            )}

            {/* OPTIONAL EXAMPLE SENTENCE INSIDE THE FRAME */}
            {showExamples &&
              (exampleText.trim() || inlineEditField === "example" || inlineEditField === "exampleMeaning") && (
                <div
                  style={{
                    marginTop: `${Math.max(8, Math.round(previewMainPx * 0.2))}px`,
                    backgroundColor: useLightTextOnStage
                      ? "rgba(255,255,255,0.16)"
                      : "rgba(158,110,70,0.10)",
                    borderColor: useLightTextOnStage
                      ? "rgba(255,255,255,0.34)"
                      : "rgba(158,110,70,0.32)",
                  }}
                  className="w-full max-w-[96%] rounded-xl border px-3 py-2 text-center"
                >
                  {inlineEditField === "example" ? (
                    <textarea
                      data-no-drag="true"
                      autoFocus
                      rows={2}
                      value={exampleText}
                      onChange={(e) => setExampleText(e.target.value)}
                      onBlur={() => setInlineEditField(null)}
                      dir="auto"
                      placeholder="اكتب جملة مثال..."
                      className="w-full resize-none rounded-lg border border-[#9E6E46] bg-white/95 px-2 py-1 text-center text-[12px] font-bold text-[#2D1B10] outline-none"
                    />
                  ) : (
                    <button
                      type="button"
                      data-no-drag="true"
                      onClick={() => setInlineEditField("example")}
                      dir={hasArabicOrRtl(exampleText) ? "rtl" : "ltr"}
                      style={{
                        fontSize: `${previewExamplePx}px`,
                        fontFamily: activeFontFamily,
                        lineHeight: 1.38,
                        color: useLightTextOnStage ? "#FAF6EE" : "#3B2518",
                      }}
                      title="اضغط لتعديل المثال"
                      className="max-w-full cursor-text break-words font-bold hover:opacity-85"
                    >
                      {tokenizeDisplayWords(exampleText).map((tok, i, arr) => {
                        const isFocus =
                          cleanFocusLower.length > 0 &&
                          stripTokenPunctuation(tok).toLowerCase() === cleanFocusLower;
                        return (
                          <React.Fragment key={`ex-${tok}-${i}`}>
                            <span
                              className={cn(
                                isFocus &&
                                  "inline-block rounded bg-[#F7B986]/55 px-1 text-[#4A3222] underline decoration-[#B5763D]",
                              )}
                            >
                              {tok}
                            </span>
                            {i < arr.length - 1 ? " " : ""}
                          </React.Fragment>
                        );
                      })}
                    </button>
                  )}

                  {inlineEditField === "exampleMeaning" ? (
                    <input
                      data-no-drag="true"
                      autoFocus
                      type="text"
                      value={exampleMeaning}
                      onChange={(e) => setExampleMeaning(e.target.value)}
                      onBlur={() => setInlineEditField(null)}
                      dir="auto"
                      placeholder="ترجمة المثال..."
                      className="mt-1 w-full rounded-lg border border-[#9E6E46] bg-white/95 px-2 py-0.5 text-center text-[11px] font-semibold text-[#5D4230] outline-none"
                    />
                  ) : (
                    exampleMeaning.trim() && (
                      <button
                        type="button"
                        data-no-drag="true"
                        onClick={() => setInlineEditField("exampleMeaning")}
                        dir={hasArabicOrRtl(exampleMeaning) ? "rtl" : "ltr"}
                        style={{
                          fontSize: `${previewExampleMeaningPx}px`,
                          fontFamily: activeFontFamily,
                          lineHeight: 1.35,
                          color: useLightTextOnStage ? "#EFE1CA" : "#6E523D",
                        }}
                        title="اضغط لتعديل ترجمة المثال"
                        className="mt-0.5 block w-full cursor-text break-words font-semibold hover:opacity-85"
                      >
                        {exampleMeaning}
                      </button>
                    )
                  )}
                </div>
              )}
          </div>
        </div>

        {/* Draggable Character */}
        {actor !== "none" && (
          <div
            onPointerDown={(e) => startDrag("char", e)}
            onPointerMove={moveDrag}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            style={{
              left: `${charLeftPct}%`,
              top: `${charTopPct}%`,
              transform: "translate(-50%, -50%)",
            }}
            className="absolute z-20 cursor-grab active:cursor-grabbing"
          >
            {actor === "ni" || actor === "na" ? (
              <NiRobot
                character={actor}
                size={previewCharPx}
                mood={niPoseCfg.mood}
                facing={niPoseCfg.facing}
                lookX={niPoseCfg.lookX}
                lookY={niPoseCfg.lookY}
                staticPose={niPoseCfg.staticPose}
                disableCssAnimations
                staticSvgRef={actorSvgRef}
              />
            ) : (
              <div
                style={{
                  width: `${previewCharPx}px`,
                  height: `${previewCharPx}px`,
                  transform: `rotate(${catPoseCfg.tiltDeg}deg)`,
                }}
              >
                <MascotBallSvg
                  variant={actor === "cat-white" ? "white" : "navy"}
                  expression={catPoseCfg.expression}
                  gazeX={catPoseCfg.gazeX}
                  gazeY={catPoseCfg.gazeY}
                  leftArmDeg={catPoseCfg.leftArmDeg}
                  rightArmDeg={catPoseCfg.rightArmDeg}
                  svgRef={actorSvgRef}
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Simple 3-Tab Studio Switcher (Zero Clutter) */}
      <div className="rounded-2xl border border-[#9E6E46]/30 bg-[#F7F1E3]/92 p-3 text-[#3B2518]">
        <div className="mb-3 grid grid-cols-3 gap-1.5 rounded-xl bg-[#EFE5D2]/85 p-1">
          {(
            [
              { id: "content", label: "الكلمة والنص", Icon: Wand2 },
              { id: "type", label: "الخط والعرض", Icon: Type },
              { id: "scene", label: "الشخصية واللافتة", Icon: UserRound },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={cn(
                  "flex h-9 items-center justify-center gap-1.5 rounded-lg text-[11px] font-extrabold transition whitespace-nowrap",
                  active ? "bg-[#4A3222] text-[#FAF6EE] shadow-xs" : "text-[#5C4537] hover:bg-[#FAF6EE]/60",
                )}
              >
                <Icon className="size-3.5 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab 1: Content */}
        {activeTab === "content" && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <select
                aria-label="لغة الكلمات"
                value={genLang}
                onChange={(e) => setGenLang(e.target.value)}
                className="h-8 rounded-xl border border-[#9E6E46]/40 bg-[#FAF6EE] px-2.5 text-[11px] font-bold text-[#3B2518]"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.flag} {l.name}
                  </option>
                ))}
              </select>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={busyGen !== null}
                  onClick={handleRandomWord}
                  className="inline-flex h-8 items-center gap-1 rounded-xl border border-[#9E6E46]/40 bg-[#FAF6EE] px-2.5 text-[11px] font-extrabold hover:bg-[#EFE5D2]"
                >
                  <Sparkles className="size-3 text-[#9E6E46]" />
                  <span>كلمة</span>
                </button>
                <button
                  type="button"
                  disabled={busyGen !== null}
                  onClick={handleRandomSentence}
                  className="inline-flex h-8 items-center gap-1 rounded-xl border border-[#9E6E46]/40 bg-[#FAF6EE] px-2.5 text-[11px] font-extrabold hover:bg-[#EFE5D2]"
                >
                  <RefreshCw className={cn("size-3", busyGen === "sentence" && "animate-spin")} />
                  <span>جملة</span>
                </button>
                <button
                  type="button"
                  disabled={busyGen !== null}
                  onClick={handleRandomFact}
                  className="inline-flex h-8 items-center gap-1 rounded-xl border border-[#9E6E46]/40 bg-[#FAF6EE] px-2.5 text-[11px] font-extrabold hover:bg-[#EFE5D2]"
                >
                  <span>جاهز</span>
                </button>
              </div>
            </div>

            <textarea
              rows={2}
              value={mainText}
              onChange={(e) => setMainText(e.target.value)}
              dir="auto"
              placeholder="الكلمة أو الجملة (تظهر في الأعلى)..."
              className="w-full resize-none rounded-xl border border-[#9E6E46]/35 bg-[#FAF6EE] px-3 py-2 text-[13px] font-bold text-[#3B2518] outline-none focus:border-[#4A3222]"
            />

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={meaningText}
                  onChange={(e) => setMeaningText(e.target.value)}
                  disabled={!showMeaning}
                  dir="auto"
                  placeholder="المعنى بالعربي..."
                  className="h-9 min-w-0 flex-1 rounded-xl border border-[#9E6E46]/35 bg-[#FAF6EE] px-3 text-[12px] font-semibold text-[#3B2518] outline-none disabled:opacity-50"
                />
                <button
                  type="button"
                  onClick={() => setShowMeaning((v) => !v)}
                  className={cn(
                    "h-9 shrink-0 rounded-xl border px-2.5 text-[10.5px] font-extrabold whitespace-nowrap",
                    showMeaning
                      ? "border-[#4A3222] bg-[#4A3222] text-[#FAF6EE]"
                      : "border-[#9E6E46]/35 bg-[#FAF6EE] text-[#755B4A]",
                  )}
                >
                  {showMeaning ? "ظاهر" : "مخفي"}
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={pronunciationText}
                  onChange={(e) => setPronunciationText(e.target.value)}
                  dir="auto"
                  placeholder="النطق (بجانب المعنى)..."
                  className="h-9 min-w-0 flex-1 rounded-xl border border-[#9E6E46]/35 bg-[#FAF6EE] px-3 text-[12.5px] font-semibold text-[#A46731] outline-none"
                />
                <button
                  type="button"
                  disabled={busyGen !== null}
                  onClick={() => handleLookupFocusedWord()}
                  title="جلب المعنى والنطق تلقائياً"
                  className="h-9 shrink-0 rounded-xl border border-[#9E6E46]/40 bg-[#FAF6EE] px-2.5 text-[10.5px] font-extrabold text-[#4A3222] hover:bg-[#EFE5D2] whitespace-nowrap"
                >
                  {busyGen === "lookup" ? "..." : "جلب تلقائي"}
                </button>
              </div>
            </div>

            {/* Optional Example Sentence Controls */}
            <div className="space-y-1.5 rounded-xl border border-[#9E6E46]/25 bg-[#EFE5D2]/45 p-2">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="text-[11px] font-extrabold text-[#4A3222]">
                  مثال على الكلمة داخل الصورة:
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={busyGen !== null}
                    onClick={() => {
                      setShowExamples(true);
                      void handleFetchExampleForWord();
                    }}
                    className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#9E6E46]/40 bg-[#FAF6EE] px-2.5 text-[10.5px] font-extrabold text-[#4A3222] hover:bg-[#EFE5D2]"
                  >
                    <RefreshCw className={cn("size-3", busyGen === "example" && "animate-spin")} />
                    <span>{busyGen === "example" ? "جارٍ..." : "جلب مثال"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowExamples((v) => !v)}
                    className={cn(
                      "h-7 rounded-lg border px-2.5 text-[10.5px] font-extrabold transition",
                      showExamples
                        ? "border-[#4A3222] bg-[#4A3222] text-[#FAF6EE]"
                        : "border-[#9E6E46]/35 bg-[#FAF6EE] text-[#755B4A]",
                    )}
                  >
                    {showExamples ? "مع أمثلة" : "بدون أمثلة"}
                  </button>
                </div>
              </div>
              {showExamples && (
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  <input
                    type="text"
                    value={exampleText}
                    onChange={(e) => setExampleText(e.target.value)}
                    dir="auto"
                    placeholder="جملة المثال (مثال: Finding this café was pure serendipity.)"
                    className="h-9 min-w-0 rounded-xl border border-[#9E6E46]/35 bg-[#FAF6EE] px-3 text-[11.5px] font-semibold text-[#3B2518] outline-none"
                  />
                  <input
                    type="text"
                    value={exampleMeaning}
                    onChange={(e) => setExampleMeaning(e.target.value)}
                    dir="auto"
                    placeholder="ترجمة المثال بالعربي (اختياري)..."
                    className="h-9 min-w-0 rounded-xl border border-[#9E6E46]/35 bg-[#FAF6EE] px-3 text-[11.5px] font-semibold text-[#5C4537] outline-none"
                  />
                </div>
              )}
            </div>

            {tokens.length > 1 && (
              <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
                <span className="shrink-0 text-[10.5px] font-extrabold text-[#755B4A]">
                  تمييز كلمة:
                </span>
                {tokens.slice(0, 24).map((tok, i) => {
                  const clean = stripTokenPunctuation(tok);
                  if (!clean) return null;
                  const active = cleanFocusLower === clean.toLowerCase();
                  return (
                    <button
                      key={`${clean}-${i}`}
                      type="button"
                      onClick={() => {
                        setFocusWord(active ? "" : clean);
                        if (!active) speakText(clean, genLang);
                      }}
                      className={cn(
                        "inline-flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-[10.5px] font-bold transition",
                        active
                          ? "border-[#4A3222] bg-[#F7B986] text-[#3B2518]"
                          : "border-[#9E6E46]/30 bg-[#FAF6EE] text-[#5C4537]",
                      )}
                    >
                      {active && <Check className="size-3" strokeWidth={3} />}
                      <span>{clean}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Fonts, Size & Width (No Limits!) */}
        {activeTab === "type" && (
          <div className="space-y-3">
            {/* Font Size + Width Sliders */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] font-extrabold text-[#4A3222]">
                  <span>حجم الخط</span>
                  <span className="rounded-full bg-[#FAF6EE] px-2 py-0.5 text-[10px] tabular-nums">
                    {Math.round(fontScale * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0.55"
                  max="3.2"
                  step="0.05"
                  value={fontScale}
                  onChange={(e) => setFontScale(parseFloat(e.target.value))}
                  className="h-2 w-full cursor-pointer accent-[#4A3222]"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] font-extrabold text-[#4A3222]">
                  <span>عرض اللوحة والنص</span>
                  <span className="rounded-full bg-[#FAF6EE] px-2 py-0.5 text-[10px] tabular-nums">
                    {Math.round(widthScale * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0.55"
                  max="1.4"
                  step="0.05"
                  value={widthScale}
                  onChange={(e) => setWidthScale(parseFloat(e.target.value))}
                  className="h-2 w-full cursor-pointer accent-[#4A3222]"
                />
              </div>
            </div>

            {/* Free Font Presets */}
            <div className="space-y-1.5">
              <span className="block text-[11px] font-extrabold text-[#4A3222]">
                اختر أي خط:
              </span>
              <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
                {FONT_PRESETS.map((preset) => {
                  const active = fontPresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => selectPresetFont(preset)}
                      style={{ fontFamily: preset.family }}
                      className={cn(
                        "h-8 shrink-0 rounded-xl border px-3 text-[11.5px] font-bold transition whitespace-nowrap",
                        active
                          ? "border-[#4A3222] bg-[#4A3222] text-[#FAF6EE]"
                          : "border-[#9E6E46]/35 bg-[#FAF6EE] text-[#3B2518] hover:border-[#4A3222]/60",
                      )}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Unlimited Custom Google Font or Local Font File Upload */}
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={customFontInput}
                onChange={(e) => setCustomFontInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    applyCustomGoogleFont();
                  }
                }}
                placeholder="اكتب اسم أي خط (مثال: Harmattan, Rubik, Lora)..."
                className="h-9 min-w-[160px] flex-1 rounded-xl border border-[#9E6E46]/35 bg-[#FAF6EE] px-3 text-[11.5px] font-bold text-[#3B2518] outline-none"
              />
              <button
                type="button"
                onClick={applyCustomGoogleFont}
                className="h-9 shrink-0 rounded-xl bg-[#4A3222] px-3 text-[11px] font-extrabold text-[#FAF6EE]"
              >
                تطبيق الخط
              </button>
              <input
                ref={fontFileInputRef}
                type="file"
                accept=".ttf,.otf,.woff,.woff2"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleUploadFontFile(file);
                }}
              />
              <button
                type="button"
                onClick={() => fontFileInputRef.current?.click()}
                className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border border-[#9E6E46]/45 bg-[#FAF6EE] px-3 text-[11px] font-extrabold text-[#4A3222] hover:bg-[#EFE5D2]"
              >
                <Upload className="size-3.5" />
                <span>{uploadedFontName ? "تغيير ملف الخط" : "رفع ملف خط"}</span>
              </button>
            </div>
          </div>
        )}

        {/* Tab 3: Character, Holding Pose, Sign Frame, Aspect & Background */}
        {activeTab === "scene" && (
          <div className="space-y-3">
            <div className="grid grid-cols-5 gap-1.5">
              {ACTOR_OPTIONS.map((item) => {
                const active = actor === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActor(item.id)}
                    className={cn(
                      "h-8 rounded-xl border px-1 text-[10.5px] font-extrabold transition whitespace-nowrap",
                      active
                        ? "border-[#4A3222] bg-[#4A3222] text-[#FAF6EE]"
                        : "border-[#9E6E46]/35 bg-[#FAF6EE] text-[#3B2518]",
                    )}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            {actor !== "none" && (
              <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
                <span className="inline-flex shrink-0 items-center gap-1 text-[10.5px] font-extrabold text-[#755B4A]">
                  <Move className="size-3" />
                  الوضعية:
                </span>
                {POSE_OPTIONS.map((item) => {
                  const active = pose === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setPose(item.id);
                        setFrameOffset({ x: 0, y: 0 });
                        setCharOffset({ x: 0, y: 0 });
                      }}
                      className={cn(
                        "h-8 shrink-0 rounded-xl border px-3 text-[11px] font-bold transition whitespace-nowrap",
                        active
                          ? "border-[#4A3222] bg-[#4A3222] text-[#FAF6EE]"
                          : "border-[#9E6E46]/35 bg-[#FAF6EE] text-[#3B2518]",
                      )}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-4 gap-1.5">
              {FRAME_OPTIONS.map((item) => {
                const active = frameStyle === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFrameStyle(item.id)}
                    className={cn(
                      "inline-flex h-8 items-center justify-center gap-1 rounded-xl border px-1.5 text-[10.5px] font-extrabold transition whitespace-nowrap",
                      active
                        ? "border-[#4A3222] bg-[#4A3222] text-[#FAF6EE]"
                        : "border-[#9E6E46]/35 bg-[#FAF6EE] text-[#3B2518]",
                    )}
                  >
                    {item.id === "cloud" && <Cloud className="size-3" />}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                {ASPECT_RATIO_OPTIONS.map((item) => {
                  const active = aspectRatio === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setAspectRatio(item.id)}
                      className={cn(
                        "h-8 rounded-xl border px-2.5 text-[10.5px] font-extrabold transition",
                        active
                          ? "border-[#4A3222] bg-[#4A3222] text-[#FAF6EE]"
                          : "border-[#9E6E46]/35 bg-[#FAF6EE] text-[#3B2518]",
                      )}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-1">
                {BG_OPTIONS.map((item) => {
                  const active = bg === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setBg(item.id)}
                      className={cn(
                        "h-8 rounded-xl border px-2.5 text-[10.5px] font-extrabold transition",
                        active
                          ? "border-[#4A3222] bg-[#4A3222] text-[#FAF6EE]"
                          : "border-[#9E6E46]/35 bg-[#FAF6EE] text-[#3B2518]",
                      )}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Developer Custom Background Image */}
            <div className="space-y-2 rounded-xl border border-[#9E6E46]/25 bg-[#EFE5D2]/45 p-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold text-[#4A3222]">
                  صورة خلفية مخصصة:
                </span>
                <div className="flex items-center gap-1.5">
                  <input
                    ref={bgImageInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleUploadBgImage(file);
                      e.target.value = "";
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => bgImageInputRef.current?.click()}
                    className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-[#4A3222]/40 bg-[#FAF6EE] px-3 text-[11px] font-extrabold text-[#3B2518] hover:bg-[#EFE5D2]"
                  >
                    <ImagePlus className="size-3.5 text-[#9E6E46]" />
                    <span>{bgImageDataUrl ? "تغيير الخلفية" : "رفع صورة خلفية"}</span>
                  </button>
                  {bgImageDataUrl && (
                    <button
                      type="button"
                      onClick={() => setBgImageDataUrl("")}
                      aria-label="حذف صورة الخلفية"
                      className="inline-flex h-8 items-center gap-1 rounded-xl border border-[#DC2626]/35 bg-[#FEE2E2]/80 px-2.5 text-[10.5px] font-extrabold text-[#991B1B]"
                    >
                      <Trash2 className="size-3.5" />
                      <span>إزالة</span>
                    </button>
                  )}
                </div>
              </div>
              {bgImageDataUrl && (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10.5px] font-bold text-[#5C4537]">
                      <span>التعتيم</span>
                      <span className="tabular-nums">{Math.round(bgDim * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="0.75"
                      step="0.05"
                      value={bgDim}
                      onChange={(e) => setBgDim(parseFloat(e.target.value))}
                      className="h-2 w-full cursor-pointer accent-[#4A3222]"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10.5px] font-bold text-[#5C4537]">
                      <span>الضبابية</span>
                      <span className="tabular-nums">{bgBlur}px</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="16"
                      step="1"
                      value={bgBlur}
                      onChange={(e) => setBgBlur(parseInt(e.target.value, 10))}
                      className="h-2 w-full cursor-pointer accent-[#4A3222]"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Prominent 1-Tap Export & Share */}
        <div className="mt-3 grid grid-cols-1 gap-2 border-t border-[#9E6E46]/20 pt-3 sm:grid-cols-2">
          <button
            type="button"
            disabled={exporting}
            onClick={() => triggerDownloadOrShare("download")}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-[#4A3222] px-4 text-[12.5px] font-black text-[#FAF6EE] shadow-sm transition hover:bg-[#3B2518] active:scale-[0.985] disabled:opacity-60 whitespace-nowrap"
          >
            <Download className="size-4 shrink-0" />
            <span>{exporting ? "جارٍ التصدير..." : "تحويل وسحب الصورة PNG"}</span>
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={() => triggerDownloadOrShare("share")}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-[#4A3222]/40 bg-[#FAF6EE] px-4 text-[12.5px] font-black text-[#3B2518] transition hover:bg-[#EFE5D2] active:scale-[0.985] disabled:opacity-60 whitespace-nowrap"
          >
            <Share2 className="size-4 shrink-0" />
            <span>حفظ / مشاركة بالهاتف</span>
          </button>
        </div>
      </div>
    </section>
  );
}

/**
 * Global Developer Modal allowing instant 1-tap poster creation & direct editing
 * from any word or sentence inside the app when in Developer Mode.
 */
export function DevCloudPosterModal() {
  const [payload, setPayload] = useState<DevPosterPayload | null>(() =>
    consumePendingDevPosterPayload(),
  );

  useEffect(() => {
    const onOpen = (e: Event) => {
      const detail = (e as CustomEvent<DevPosterPayload>).detail;
      if (detail) setPayload(detail);
    };
    window.addEventListener(OPEN_DEV_POSTER_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_DEV_POSTER_EVENT, onOpen);
  }, []);

  if (!payload) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="تحويل الكلمة أو الجملة إلى صورة"
      className="fixed inset-0 z-[140] flex items-end justify-center bg-[#2A1B12]/45 p-2 sm:items-center sm:p-4"
      onClick={() => setPayload(null)}
    >
      <div
        dir="rtl"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-[28px] border border-[#C99B63]/65 bg-[#FAF6EE] p-4 text-[#3B2518] shadow-2xl"
      >
        <div className="mb-1 flex items-center justify-between gap-2">
          <span className="text-[12px] font-black text-[#755B4A]">
            وضع المطوّر · تعديل وسحب فوري
          </span>
          <button
            type="button"
            onClick={() => setPayload(null)}
            aria-label="إغلاق"
            className="grid size-8 place-items-center rounded-full border border-[#9E6E46]/35 bg-white text-[#3B2518] hover:bg-[#EFE5D2]"
          >
            <X className="size-4" />
          </button>
        </div>
        <DevCloudPosterStudio defaultLang={payload.lang || "en"} initialPayload={payload} />
      </div>
    </div>
  );
}
