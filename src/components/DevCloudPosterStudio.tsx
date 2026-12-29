import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  Check,
  Download,
  RefreshCw,
  Share2,
  Sparkles,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";
import { MascotBallSvg, type MascotExpression } from "./MascotBall";
import { NiRobot } from "./NiRobot";
import { LANGUAGES } from "../lib/prefs";
import type { NiMood } from "../lib/niCompanion";
import type { SentencesResponse, WordTuple } from "../lib/queries";
import { cn } from "../lib/utils";

type StudioActorId = "ni" | "na" | "cat-white" | "cat-navy";
type StudioPoseId = "point" | "wave" | "cheer" | "present" | "think" | "happy";
type StudioBgId = "transparent" | "cream" | "white" | "dark";
type ActorSide = "right" | "left";

interface DidYouKnowPreset {
  lang: string;
  header: string;
  text: string;
  focusWord: string;
  meaning: string;
}

const DID_YOU_KNOW_BANK: DidYouKnowPreset[] = [
  {
    lang: "en",
    header: "هل تعلم؟",
    text: "كلمة Serendipity تعني الصدفة السعيدة التي تقودك لاكتشاف جميل لم تكن تبحث عنه",
    focusWord: "Serendipity",
    meaning: "الصدفة الجميلة أو التوفيق غير المتوقع",
  },
  {
    lang: "en",
    header: "هل تعلم؟",
    text: "في الإنجليزية كلمة Queue تحتفظ بنطق حرف Q فقط مع أربعة أحرف صامتة بعدها",
    focusWord: "Queue",
    meaning: "طابور أو صف انتظار",
  },
  {
    lang: "en",
    header: "تعلّم بأن:",
    text: "Every small step forward builds lasting fluency.",
    focusWord: "fluency",
    meaning: "كل خطوة صغيرة للأمام تبني طلاقة راسخة في اللغة.",
  },
  {
    lang: "ja",
    header: "هل تعلم؟",
    text: "كلمة Komorebi اليابانية تصف أشعة الشمس المتسللة برفق بين أوراق الشجر",
    focusWord: "Komorebi",
    meaning: "ضوء الشمس المتخلل لأوراق الأشجار (木漏れ日)",
  },
  {
    lang: "fr",
    header: "كلمة اليوم",
    text: "L'apprentissage est un trésor qui suit son propriétaire partout.",
    focusWord: "trésor",
    meaning: "التعلّم كنز يتبع صاحبه أينما ذهب.",
  },
  {
    lang: "es",
    header: "هل تعلم؟",
    text: "Aprender un idioma nuevo abre una ventana al mundo.",
    focusWord: "ventana",
    meaning: "تعلّم لغة جديدة يفتح نافذة على العالم.",
  },
  {
    lang: "de",
    header: "كلمة اليوم",
    text: "Fernweh تعني الحنين إلى أماكن بعيدة لم تزرها من قبل",
    focusWord: "Fernweh",
    meaning: "الشوق للسفر واستكشاف آفاق بعيدة",
  },
];

const FALLBACK_WORDS_BY_LANG: Record<string, Array<[string, string]>> = {
  en: [
    ["Resilience", "المرونة والقدرة على النهوض بعد الصعاب"],
    ["Eloquent", "فصيح اللسان وبليغ التعبير"],
    ["Milestone", "نقطة تحوّل أو إنجاز مهم"],
    ["Breakthrough", "اختراق أو قفزة نوعية للأمام"],
    ["Perspective", "زاوية نظر أو منظور مختلف"],
  ],
  fr: [
    ["Épanouissement", "الازدهار والتطوّر الشخصي"],
    ["Bienveillance", "اللطف وحسن النية"],
    ["Persévérance", "المثابرة وعدم الاستسلام"],
  ],
  es: [
    ["Esperanza", "الأمل والتفاؤل بالمستقبل"],
    ["Sabiduría", "الحكمة العميقة"],
    ["Amanecer", "بزوغ الفجر وبداية جديدة"],
  ],
  de: [
    ["Zuversicht", "الثقة والأمل بالمستقبل"],
    ["Fortschritt", "التقدّم والتطوّر المستمر"],
    ["Gelassenheit", "الهدوء والاتزان الداخلي"],
  ],
  ja: [
    ["継続 (Keizoku)", "الاستمرار والمواظبة تصنع القوة"],
    ["発見 (Hakken)", "اكتشاف جديد مدهش"],
    ["成長 (Seichō)", "النمو والتطوّر في المهارة"],
  ],
};

const FALLBACK_SENTENCES_BY_LANG: Record<string, Array<{ text: string; meaning: string; focus?: string }>> = {
  en: [
    {
      text: "Consistent daily practice turns difficult words into second nature.",
      meaning: "الممارسة اليومية المنتظمة تحوّل الكلمات الصعبة إلى عادة طبيعية.",
      focus: "Consistent",
    },
    {
      text: "Curiosity is the strongest engine behind every new language you master.",
      meaning: "الفضول هو المحرّك الأقوى وراء كل لغة جديدة تتقنها.",
      focus: "Curiosity",
    },
    {
      text: "Listening carefully helps your ear catch the natural rhythm of speech.",
      meaning: "الاستماع بتركيز يساعد أذنك على التقاط الإيقاع الطبيعي للكلام.",
      focus: "rhythm",
    },
  ],
  fr: [
    {
      text: "La patience et la pratique régulière mènent toujours à la maîtrise.",
      meaning: "الصبر والممارسة المنتظمة يقودان دائماً إلى الإتقان.",
      focus: "maîtrise",
    },
  ],
  es: [
    {
      text: "Cada palabra nueva que aprendes fortalece tu confianza al hablar.",
      meaning: "كل كلمة جديدة تتعلمها تقوّي ثقتك عند التحدّث.",
      focus: "confianza",
    },
  ],
  de: [
    {
      text: "Übung macht den Meister und jede Minute zählt.",
      meaning: "الممارسة تصنع الإتقان وكل دقيقة تتعلم فيها تُحدث فرقاً.",
      focus: "Meister",
    },
  ],
};

const HEADER_PRESETS = [
  "هل تعلم؟",
  "تعلّم بأن:",
  "كلمة اليوم",
  "جملة مفيدة",
  "قاعدة سريعة",
  "",
] as const;

const ACTOR_OPTIONS: Array<{ id: StudioActorId; label: string }> = [
  { id: "ni", label: "ني (Ni)" },
  { id: "na", label: "نا (Na)" },
  { id: "cat-white", label: "البزونة البيضاء" },
  { id: "cat-navy", label: "البزونة السوداء" },
];

const POSE_OPTIONS: Array<{ id: StudioPoseId; label: string }> = [
  { id: "point", label: "تأشير للغيمة" },
  { id: "wave", label: "تلويح وترحيب" },
  { id: "cheer", label: "فرح وحماس" },
  { id: "present", label: "عرض وتقديم" },
  { id: "think", label: "تفكير وتساؤل" },
  { id: "happy", label: "سعادة وغمزة" },
];

const BG_OPTIONS: Array<{ id: StudioBgId; label: string }> = [
  { id: "transparent", label: "شفاف PNG" },
  { id: "cream", label: "كريمي دافئ" },
  { id: "white", label: "أبيض نقي" },
  { id: "dark", label: "أسود فحمي" },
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

function mapStudioPoseToNi(
  pose: StudioPoseId,
  actorSide: ActorSide,
): {
  mood: NiMood;
  staticPose: "point-right" | "point-left" | "wave" | "cheer" | "think" | "present";
  facing: 1 | -1;
  lookX: number;
  lookY: number;
} {
  // Character looks & points inward toward the cloud:
  // If actorSide === "left", cloud is to the RIGHT (+X)
  // If actorSide === "right", cloud is to the LEFT (-X)
  const towardCloudRight = actorSide === "left";
  const facing: 1 | -1 = towardCloudRight ? 1 : -1;
  const lookX = towardCloudRight ? 0.55 : -0.55;

  switch (pose) {
    case "point":
      return {
        mood: "happy",
        staticPose: towardCloudRight ? "point-right" : "point-left",
        facing,
        lookX,
        lookY: -0.25,
      };
    case "wave":
      return {
        mood: "wave",
        staticPose: "wave",
        facing,
        lookX: lookX * 0.6,
        lookY: -0.1,
      };
    case "cheer":
      return {
        mood: "celebrate",
        staticPose: "cheer",
        facing,
        lookX: 0,
        lookY: -0.3,
      };
    case "present":
      return {
        mood: "happy",
        staticPose: "present",
        facing,
        lookX,
        lookY: -0.15,
      };
    case "think":
      return {
        mood: "think",
        staticPose: "think",
        facing,
        lookX: towardCloudRight ? 0.7 : -0.7,
        lookY: -0.4,
      };
    case "happy":
      return {
        mood: "laugh",
        staticPose: towardCloudRight ? "point-right" : "point-left",
        facing,
        lookX: lookX * 0.4,
        lookY: -0.1,
      };
  }
}

function mapStudioPoseToCat(
  pose: StudioPoseId,
  actorSide: ActorSide,
): {
  expression: MascotExpression;
  gazeX: number;
  gazeY: number;
  leftArmDeg: number;
  rightArmDeg: number;
  tiltDeg: number;
} {
  const towardCloudRight = actorSide === "left";
  const gazeX = towardCloudRight ? 2.6 : -2.6;

  switch (pose) {
    case "point":
      return {
        expression: "normal",
        gazeX,
        gazeY: -0.7,
        leftArmDeg: towardCloudRight ? 10 : 54,
        rightArmDeg: towardCloudRight ? -54 : -10,
        tiltDeg: towardCloudRight ? 4 : -4,
      };
    case "wave":
      return {
        expression: "happy_wink",
        gazeX: gazeX * 0.6,
        gazeY: -0.5,
        leftArmDeg: towardCloudRight ? 12 : 66,
        rightArmDeg: towardCloudRight ? -66 : -12,
        tiltDeg: towardCloudRight ? -4 : 4,
      };
    case "cheer":
      return {
        expression: "happy_arcs",
        gazeX: 0,
        gazeY: -0.8,
        leftArmDeg: 62,
        rightArmDeg: -62,
        tiltDeg: 0,
      };
    case "present":
      return {
        expression: "surprised",
        gazeX,
        gazeY: -0.6,
        leftArmDeg: 44,
        rightArmDeg: -44,
        tiltDeg: towardCloudRight ? 3 : -3,
      };
    case "think":
      return {
        expression: "squint",
        gazeX: gazeX * 0.9,
        gazeY: -1.4,
        leftArmDeg: towardCloudRight ? 14 : 38,
        rightArmDeg: towardCloudRight ? -38 : -14,
        tiltDeg: -6,
      };
    case "happy":
      return {
        expression: "happy_wink",
        gazeX: gazeX * 0.5,
        gazeY: -0.4,
        leftArmDeg: 48,
        rightArmDeg: -48,
        tiltDeg: towardCloudRight ? 5 : -5,
      };
  }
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

/**
 * Draws a centered line of text and highlights any matching `focusWord` with a golden pill & crisp underline.
 * Handles both pure RTL/LTR and mixed RTL-Arabic + embedded Latin focus words without overlap.
 */
function drawHighlightedLine(
  ctx: CanvasRenderingContext2D,
  line: string,
  centerX: number,
  baselineY: number,
  font: string,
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
  // Group into visual runs so RTL draws tokens right-to-left while adjacent Latin chunks remain LTR inside an RTL sentence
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

  // Ordered sequence from left-to-right on canvas
  const visualTokens: string[] = [];
  if (!isRtl) {
    for (const r of runs) visualTokens.push(...r.tokens);
  } else {
    // RTL flows right-to-left: so visual left-to-right order is reversed runs, keeping LTR sub-runs internally left-to-right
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
      const padX = 14;
      const pillTop = baselineY - 48;
      const pillH = 62;
      const rx = 18;
      ctx.save();
      ctx.fillStyle = highlightFill;
      ctx.beginPath();
      ctx.roundRect(cursorX - padX, pillTop, w + padX * 2, pillH, rx);
      ctx.fill();
      ctx.strokeStyle = highlightStroke;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cursorX - 4, baselineY + 12);
      ctx.lineTo(cursorX + w + 4, baselineY + 12);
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
  svgEl: SVGSVGElement;
  actor: StudioActorId;
  actorSide: ActorSide;
  bg: StudioBgId;
  headerText: string;
  mainText: string;
  meaningText: string;
  focusWord: string;
  showMeaning: boolean;
}): Promise<Blob> {
  if (typeof document !== "undefined" && "fonts" in document) {
    try {
      await document.fonts.ready;
    } catch {
      // continue cleanly
    }
  }

  // Ultra-crisp 2400x1260 studio poster canvas (no outer frames or chrome)
  const W = 2400;
  const H = 1260;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");

  // 1. Optional clean solid canvas background (or pure transparent alpha)
  if (opts.bg === "cream") {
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

  // Layout geometry: Cloud + Character cleanly balanced side by side
  const actorOnRight = opts.actorSide === "right";
  const cloudX = actorOnRight ? 90 : 750;
  const cloudY = 120;
  const cloudW = 1560;
  const cloudH = 1020;

  // 2. Crisp 2-layer Scalloped Cloud Vector
  ctx.save();
  ctx.translate(cloudX, cloudY);
  ctx.scale(cloudW / 440, cloudH / 164);
  const outerCloud = new Path2D(CLOUD_PATH_D);

  // Soft elevation drop shadow under cloud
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

  // Inner subtle rim stroke
  ctx.save();
  ctx.translate(220, 80);
  ctx.scale(0.955, 0.9);
  ctx.translate(-220, -80);
  ctx.strokeStyle = "rgba(158, 110, 70, 0.58)";
  ctx.lineWidth = 1.6;
  ctx.stroke(outerCloud);
  ctx.restore();
  ctx.restore();

  // 3. Draw Crisp Typography inside the Cloud
  const cloudCenterX = cloudX + cloudW / 2;
  const cloudCenterY = cloudY + cloudH / 2 - 8;
  const maxTextW = cloudW - 310;

  const fontStack = 'Cairo, Tajawal, "IBM Plex Sans Arabic", "Plus Jakarta Sans", system-ui, sans-serif';
  const mainLen = opts.mainText.trim().length;
  const mainFontSize = mainLen > 120 ? 44 : mainLen > 75 ? 52 : mainLen > 38 ? 60 : 72;
  const mainFont = `800 ${mainFontSize}px ${fontStack}`;
  const mainLineHeight = Math.round(mainFontSize * 1.48);

  const headerClean = opts.headerText.trim();
  const headerFont = `900 44px ${fontStack}`;

  const meaningClean = opts.showMeaning ? opts.meaningText.trim() : "";
  const meaningFont = `700 38px ${fontStack}`;
  const meaningLineHeight = 56;

  const mainLines = wrapTextLines(ctx, opts.mainText, maxTextW, mainFont);
  const meaningLines = meaningClean ? wrapTextLines(ctx, meaningClean, maxTextW - 40, meaningFont) : [];

  const headerHeight = headerClean ? 68 : 0;
  const mainBlockHeight = mainLines.length * mainLineHeight;
  const meaningGap = meaningLines.length > 0 ? 34 : 0;
  const meaningBlockHeight = meaningLines.length * meaningLineHeight;
  const totalBlockH = headerHeight + mainBlockHeight + meaningGap + meaningBlockHeight;

  let curY = cloudCenterY - totalBlockH / 2 + 44;

  if (headerClean) {
    ctx.font = headerFont;
    ctx.direction = hasArabicOrRtl(headerClean) ? "rtl" : "ltr";
    ctx.textAlign = "center";
    ctx.fillStyle = "#9E6E46";
    ctx.fillText(headerClean, cloudCenterX, curY);
    curY += headerHeight;
  }

  for (const line of mainLines) {
    drawHighlightedLine(
      ctx,
      line,
      cloudCenterX,
      curY,
      mainFont,
      "#2D1B10",
      opts.focusWord,
      "rgba(247, 185, 134, 0.55)",
      "#B5763D",
    );
    curY += mainLineHeight;
  }

  if (meaningLines.length > 0) {
    curY += meaningGap;
    ctx.font = meaningFont;
    ctx.fillStyle = "#6E523F";
    ctx.textAlign = "center";
    for (const mLine of meaningLines) {
      ctx.direction = hasArabicOrRtl(mLine) ? "rtl" : "ltr";
      ctx.fillText(mLine, cloudCenterX, curY);
      curY += meaningLineHeight;
    }
  }

  // 4. Composite High-DPI Vector Character Beside Cloud
  const isCat = opts.actor === "cat-white" || opts.actor === "cat-navy";
  const charW = isCat ? 700 : 660;
  const charH = isCat ? 700 : Math.round(660 * (150 / 124));
  const charImg = await svgElementToHighResImage(opts.svgEl, charW * 2, charH * 2);

  const charX = actorOnRight ? cloudX + cloudW - 70 : cloudX - charW + 70;
  const charY = H / 2 - charH / 2 + 30;
  ctx.drawImage(charImg, charX, charY, charW, charH);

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

export function DevCloudPosterStudio({ defaultLang = "en" }: { defaultLang?: string }) {
  const [actor, setActor] = useState<StudioActorId>("ni");
  const [pose, setPose] = useState<StudioPoseId>("point");
  const [actorSide, setActorSide] = useState<ActorSide>("right");
  const [bg, setBg] = useState<StudioBgId>("transparent");

  const [genLang, setGenLang] = useState<string>(defaultLang || "en");
  const [headerText, setHeaderText] = useState<string>("هل تعلم؟");
  const [mainText, setMainText] = useState<string>(
    "Every small step forward builds lasting fluency.",
  );
  const [focusWord, setFocusWord] = useState<string>("fluency");
  const [meaningText, setMeaningText] = useState<string>(
    "كل خطوة صغيرة للأمام تبني طلاقة راسخة في اللغة.",
  );
  const [showMeaning, setShowMeaning] = useState<boolean>(true);

  const [busyGen, setBusyGen] = useState<null | "sentence" | "word" | "lookup">(null);
  const [exporting, setExporting] = useState<boolean>(false);

  const actorSvgRef = useRef<SVGSVGElement | null>(null);
  const cachedWordsRef = useRef<Record<string, WordTuple[]>>({});
  const cachedSentencesRef = useRef<Record<string, SentencesResponse["items"]>>({});

  const tokens = useMemo(() => tokenizeDisplayWords(mainText), [mainText]);

  const niPoseCfg = useMemo(() => mapStudioPoseToNi(pose, actorSide), [pose, actorSide]);
  const catPoseCfg = useMemo(() => mapStudioPoseToCat(pose, actorSide), [pose, actorSide]);

  const handleRandomFact = useCallback(() => {
    const pick = DID_YOU_KNOW_BANK[Math.floor(Math.random() * DID_YOU_KNOW_BANK.length)];
    setHeaderText(pick.header);
    setMainText(pick.text);
    setFocusWord(pick.focusWord);
    setMeaningText(pick.meaning);
    setShowMeaning(true);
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
        setHeaderText("جملة مفيدة");
        setMainText(picked.text);
        setMeaningText(picked.meaning || "");
        setFocusWord(highlight);
        setShowMeaning(Boolean(picked.meaning));
      } else {
        const fbList = FALLBACK_SENTENCES_BY_LANG[genLang] ?? FALLBACK_SENTENCES_BY_LANG.en;
        const picked = fbList[Math.floor(Math.random() * fbList.length)];
        setHeaderText("جملة مفيدة");
        setMainText(picked.text);
        setMeaningText(picked.meaning);
        setFocusWord(picked.focus ?? "");
        setShowMeaning(true);
      }
    } catch {
      const fbList = FALLBACK_SENTENCES_BY_LANG[genLang] ?? FALLBACK_SENTENCES_BY_LANG.en;
      const picked = fbList[Math.floor(Math.random() * fbList.length)];
      setHeaderText("جملة مفيدة");
      setMainText(picked.text);
      setMeaningText(picked.meaning);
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
        const meaning = String(picked[1] ?? "").trim();
        setHeaderText("كلمة اليوم");
        setMainText(word);
        setFocusWord(stripTokenPunctuation(word));
        setMeaningText(meaning);
        setShowMeaning(Boolean(meaning));
      } else {
        const fbList = FALLBACK_WORDS_BY_LANG[genLang] ?? FALLBACK_WORDS_BY_LANG.en;
        const picked = fbList[Math.floor(Math.random() * fbList.length)];
        setHeaderText("كلمة اليوم");
        setMainText(picked[0]);
        setFocusWord(stripTokenPunctuation(picked[0]));
        setMeaningText(picked[1]);
        setShowMeaning(true);
      }
    } catch {
      const fbList = FALLBACK_WORDS_BY_LANG[genLang] ?? FALLBACK_WORDS_BY_LANG.en;
      const picked = fbList[Math.floor(Math.random() * fbList.length)];
      setHeaderText("كلمة اليوم");
      setMainText(picked[0]);
      setFocusWord(stripTokenPunctuation(picked[0]));
      setMeaningText(picked[1]);
      setShowMeaning(true);
    } finally {
      setBusyGen(null);
    }
  }, [genLang]);

  const handleLookupFocusedWord = useCallback(async () => {
    const clean = stripTokenPunctuation(focusWord).trim();
    if (!clean) {
      toast.info("حدّد كلمة أولاً من الشريط بالأسفل");
      return;
    }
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
        const data = (await res.json()) as { meaning?: string };
        if (data?.meaning) {
          setMeaningText(`${clean} = ${data.meaning}`);
          setShowMeaning(true);
          toast.success(`تم جلب معنى «${clean}»`);
          return;
        }
      }
      toast.info("لم يُعثر على ترجمة تلقائية، يمكنك كتابتها مباشرة");
    } catch {
      toast.error("تعذّر جلب الترجمة الآن");
    } finally {
      setBusyGen(null);
    }
  }, [focusWord, genLang, mainText]);

  const triggerDownloadOrShare = useCallback(
    async (mode: "download" | "share") => {
      if (!actorSvgRef.current) {
        toast.error("يرجى الانتظار لحين تجهيز الشخصية");
        return;
      }
      setExporting(true);
      try {
        const blob = await buildPosterPngBlob({
          svgEl: actorSvgRef.current,
          actor,
          actorSide,
          bg,
          headerText,
          mainText,
          meaningText,
          focusWord,
          showMeaning,
        });
        const filename = `nearfa-${actor}-${pose}-${Date.now()}.png`;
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
            title: headerText || "نيرفا",
          });
          toast.success("تم فتح قائمة الحفظ والمشاركة بالهاتف");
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
        toast.success("تم تنزيل الصورة عالية الجودة (2400×1260)");
      } catch (err) {
        if ((err as { name?: string })?.name !== "AbortError") {
          toast.error("تعذّر حفظ الصورة، جرّب مجدداً");
        }
      } finally {
        setExporting(false);
      }
    },
    [actor, actorSide, bg, focusWord, headerText, mainText, meaningText, pose, showMeaning],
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

  const cleanFocusLower = stripTokenPunctuation(focusWord).toLowerCase();

  return (
    <section
      aria-label="استوديو صور الغيمة للمطوّر"
      className="mt-8 space-y-4 border-t border-[#9E6E46]/30 pt-6"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-xl bg-[#4A3222] text-[#FAF6EE]">
            <Wand2 className="size-4" />
          </span>
          <div>
            <h2 className="font-display text-[15px] font-black text-[#3B2518]">
              استوديو صور الغيمة والشخصيات
            </h2>
            <p className="text-[11px] font-semibold text-[#755B4A]">
              صمّم وسجّل صوراً عالية الدقة بدون إطارات للهاتف (خاص بالمطوّر)
            </p>
          </div>
        </div>
        <span className="rounded-full border border-[#9E6E46]/40 bg-[#9E6E46]/12 px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#4A3222] whitespace-nowrap shrink-0">
          2400×1260 HD
        </span>
      </div>

      {/* Live Frameless Stage Preview (Exactly mirrors PNG export without clutter) */}
      <div
        dir="ltr"
        style={previewBgStyle}
        className="relative flex min-h-[210px] w-full items-center justify-center overflow-hidden rounded-2xl px-2 py-4 sm:min-h-[250px] sm:px-5"
      >
        <div
          className={cn(
            "flex w-full max-w-[620px] items-center justify-center",
            actorSide === "left" ? "flex-row" : "flex-row-reverse",
          )}
        >
          {/* Character SVG */}
          <div
            className={cn(
              "relative z-10 flex shrink-0 items-center justify-center",
              actorSide === "left" ? "-mr-3 sm:-mr-5" : "-ml-3 sm:-ml-5",
            )}
          >
            {actor === "ni" || actor === "na" ? (
              <NiRobot
                character={actor}
                size={112}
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
                className="h-[108px] w-[108px] sm:h-[126px] sm:w-[126px]"
                style={{ transform: `rotate(${catPoseCfg.tiltDeg}deg)` }}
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

          {/* Clean Scalloped Speech Cloud */}
          <div
            dir="rtl"
            className="relative z-0 flex min-h-[146px] min-w-0 flex-1 items-center justify-center px-6 py-6 text-center sm:min-h-[182px] sm:px-10"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 440 164"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 size-full overflow-visible drop-shadow-[0_10px_18px_rgba(59,37,24,0.14)]"
            >
              <path
                d={CLOUD_PATH_D}
                fill="#FAF6EE"
                stroke="#3B2518"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              <path
                d={CLOUD_PATH_D}
                transform="translate(220 80) scale(0.955 0.90) translate(-220 -80)"
                fill="none"
                stroke="#9E6E46"
                strokeOpacity="0.58"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>

            <div className="relative z-10 max-w-full space-y-1.5">
              {headerText.trim() && (
                <p className="font-display text-[12px] font-black text-[#9E6E46] sm:text-[13.5px]">
                  {headerText}
                </p>
              )}
              <p
                dir={hasArabicOrRtl(mainText) ? "rtl" : "ltr"}
                className="font-display text-[14.5px] font-extrabold leading-relaxed text-[#2D1B10] sm:text-[18px]"
              >
                {tokens.map((tok, i) => {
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
                })}
              </p>
              {showMeaning && meaningText.trim() && (
                <p
                  dir={hasArabicOrRtl(meaningText) ? "rtl" : "ltr"}
                  className="pt-0.5 text-[11.5px] font-bold leading-snug text-[#6E523F] sm:text-[13px]"
                >
                  {meaningText}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Controls Panel */}
      <div className="space-y-3.5 rounded-2xl border border-[#9E6E46]/30 bg-[#F7F1E3]/90 p-3.5 text-[#3B2518]">
        {/* Row 1: Character Selection */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11.5px] font-extrabold text-[#4A3222]">الشخصية</span>
            <button
              type="button"
              onClick={() => setActorSide((s) => (s === "right" ? "left" : "right"))}
              className="rounded-full border border-[#9E6E46]/40 bg-[#FAF6EE] px-2.5 py-0.5 text-[10.5px] font-bold text-[#4A3222] transition hover:bg-[#EFE5D2] whitespace-nowrap shrink-0"
            >
              الجهة: {actorSide === "right" ? "يمين الغيمة" : "يسار الغيمة"}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {ACTOR_OPTIONS.map((item) => {
              const active = actor === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActor(item.id)}
                  className={cn(
                    "h-9 rounded-xl border px-2 text-[11.5px] font-extrabold transition whitespace-nowrap",
                    active
                      ? "border-[#4A3222] bg-[#4A3222] text-[#FAF6EE]"
                      : "border-[#9E6E46]/35 bg-[#FAF6EE] text-[#3B2518] hover:border-[#4A3222]/60",
                  )}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Row 2: Character Pose / Movement */}
        <div className="space-y-1.5">
          <span className="block text-[11.5px] font-extrabold text-[#4A3222]">حركة وإشارة الشخصية</span>
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {POSE_OPTIONS.map((item) => {
              const active = pose === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPose(item.id)}
                  className={cn(
                    "h-8 shrink-0 rounded-xl border px-3 text-[11px] font-bold transition whitespace-nowrap",
                    active
                      ? "border-[#4A3222] bg-[#4A3222] text-[#FAF6EE]"
                      : "border-[#9E6E46]/35 bg-[#FAF6EE] text-[#3B2518] hover:border-[#4A3222]/60",
                  )}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Row 3: Quick Sentence / Word / Did-You-Know Generator */}
        <div className="space-y-2 border-t border-[#9E6E46]/20 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11.5px] font-extrabold text-[#4A3222]">توليد سريع أو كتابة حرة</span>
            <select
              aria-label="لغة الجمل والكلمات"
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
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              disabled={busyGen !== null}
              onClick={handleRandomSentence}
              className="inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-[#9E6E46]/40 bg-[#FAF6EE] px-2 text-[11px] font-extrabold text-[#3B2518] transition hover:bg-[#EFE5D2] active:scale-[0.98] disabled:opacity-60 whitespace-nowrap"
            >
              <RefreshCw className={cn("size-3.5", busyGen === "sentence" && "animate-spin")} />
              <span>جملة عشوائية</span>
            </button>
            <button
              type="button"
              disabled={busyGen !== null}
              onClick={handleRandomWord}
              className="inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-[#9E6E46]/40 bg-[#FAF6EE] px-2 text-[11px] font-extrabold text-[#3B2518] transition hover:bg-[#EFE5D2] active:scale-[0.98] disabled:opacity-60 whitespace-nowrap"
            >
              <Sparkles className="size-3.5 text-[#9E6E46]" />
              <span>كلمة عشوائية</span>
            </button>
            <button
              type="button"
              disabled={busyGen !== null}
              onClick={handleRandomFact}
              className="inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-[#9E6E46]/40 bg-[#FAF6EE] px-2 text-[11px] font-extrabold text-[#3B2518] transition hover:bg-[#EFE5D2] active:scale-[0.98] disabled:opacity-60 whitespace-nowrap"
            >
              <Wand2 className="size-3.5 text-[#9E6E46]" />
              <span>هل تعلم جاهزة</span>
            </button>
          </div>
        </div>

        {/* Row 4: Cloud Header Presets & Text Inputs */}
        <div className="space-y-2.5 border-t border-[#9E6E46]/20 pt-3">
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {HEADER_PRESETS.map((preset) => {
              const label = preset || "بدون عنوان";
              const active = headerText === preset;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => setHeaderText(preset)}
                  className={cn(
                    "h-7 shrink-0 rounded-full border px-2.5 text-[10.5px] font-bold transition whitespace-nowrap",
                    active
                      ? "border-[#4A3222] bg-[#4A3222] text-[#FAF6EE]"
                      : "border-[#9E6E46]/35 bg-[#FAF6EE] text-[#755B4A]",
                  )}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <input
            type="text"
            value={headerText}
            onChange={(e) => setHeaderText(e.target.value)}
            placeholder="عنوان الغيمة (مثال: هل تعلم؟)"
            className="h-9 w-full rounded-xl border border-[#9E6E46]/35 bg-[#FAF6EE] px-3 text-[12px] font-bold text-[#3B2518] placeholder:text-[#9E6E46]/70"
          />

          <textarea
            rows={2}
            value={mainText}
            onChange={(e) => setMainText(e.target.value)}
            dir="auto"
            placeholder="اكتب الكلمة أو الجملة أو المعلومة داخل الغيمة..."
            className="w-full resize-none rounded-xl border border-[#9E6E46]/35 bg-[#FAF6EE] px-3 py-2 text-[12.5px] font-bold text-[#3B2518] placeholder:text-[#9E6E46]/70"
          />

          {/* Interactive Word Focus Picker */}
          {tokens.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold text-[#4A3222]">
                  حدّد الكلمة المميّزة داخل الغيمة:
                </span>
                <div className="flex items-center gap-1.5">
                  {focusWord && (
                    <>
                      <button
                        type="button"
                        disabled={busyGen === "lookup"}
                        onClick={handleLookupFocusedWord}
                        className="rounded-lg border border-[#9E6E46]/40 bg-[#FAF6EE] px-2 py-0.5 text-[10px] font-extrabold text-[#4A3222] hover:bg-[#EFE5D2] whitespace-nowrap"
                      >
                        {busyGen === "lookup" ? "..." : "جلب معناها"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setFocusWord("")}
                        className="rounded-lg border border-[#9E6E46]/30 bg-transparent px-2 py-0.5 text-[10px] font-bold text-[#755B4A]"
                      >
                        إلغاء التحديد
                      </button>
                    </>
                  )}
                </div>
              </div>
              <div className="no-scrollbar flex flex-wrap gap-1.5">
                {tokens.slice(0, 28).map((tok, i) => {
                  const cleanTok = stripTokenPunctuation(tok);
                  if (!cleanTok) return null;
                  const active = cleanFocusLower === cleanTok.toLowerCase();
                  return (
                    <button
                      key={`${cleanTok}-${i}`}
                      type="button"
                      onClick={() => setFocusWord(active ? "" : cleanTok)}
                      dir="auto"
                      className={cn(
                        "inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-extrabold transition",
                        active
                          ? "border-[#4A3222] bg-[#F7B986]/70 text-[#3B2518]"
                          : "border-[#9E6E46]/30 bg-[#FAF6EE] text-[#5C4537] hover:border-[#9E6E46]",
                      )}
                    >
                      {active && <Check className="size-3" strokeWidth={3} />}
                      <span>{cleanTok}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Optional Meaning Line */}
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={meaningText}
              onChange={(e) => setMeaningText(e.target.value)}
              disabled={!showMeaning}
              dir="auto"
              placeholder="المعنى أو الترجمة بالعربي (اختياري)..."
              className="h-9 flex-1 rounded-xl border border-[#9E6E46]/35 bg-[#FAF6EE] px-3 text-[12px] font-semibold text-[#3B2518] disabled:opacity-50"
            />
            <button
              type="button"
              onClick={() => setShowMeaning((v) => !v)}
              className={cn(
                "h-9 shrink-0 rounded-xl border px-3 text-[11px] font-extrabold transition whitespace-nowrap",
                showMeaning
                  ? "border-[#4A3222] bg-[#4A3222] text-[#FAF6EE]"
                  : "border-[#9E6E46]/35 bg-[#FAF6EE] text-[#755B4A]",
              )}
            >
              {showMeaning ? "المعنى ظاهر" : "مخفي"}
            </button>
          </div>
        </div>

        {/* Row 5: Export Background & Direct Save Buttons */}
        <div className="space-y-2.5 border-t border-[#9E6E46]/20 pt-3">
          <div className="grid grid-cols-4 gap-1.5">
            {BG_OPTIONS.map((item) => {
              const active = bg === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setBg(item.id)}
                  className={cn(
                    "h-8 rounded-xl border px-1.5 text-[10.5px] font-extrabold transition whitespace-nowrap",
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

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              disabled={exporting}
              onClick={() => triggerDownloadOrShare("download")}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-[#4A3222] px-4 text-[12.5px] font-black text-[#FAF6EE] shadow-sm transition hover:bg-[#3B2518] active:scale-[0.985] disabled:opacity-60 whitespace-nowrap"
            >
              <Download className="size-4 shrink-0" />
              <span>{exporting ? "جارٍ تجهيز الصورة..." : "سحب وتنزيل الصورة للهاتف"}</span>
            </button>
            <button
              type="button"
              disabled={exporting}
              onClick={() => triggerDownloadOrShare("share")}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-[#4A3222]/40 bg-[#FAF6EE] px-4 text-[12.5px] font-black text-[#3B2518] transition hover:bg-[#EFE5D2] active:scale-[0.985] disabled:opacity-60 whitespace-nowrap"
            >
              <Share2 className="size-4 shrink-0" />
              <span>حفظ بالمعرض / مشاركة</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
