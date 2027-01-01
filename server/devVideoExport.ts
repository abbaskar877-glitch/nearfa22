import { spawn, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { generateTeacherNaLesson, type TeacherNaLesson } from "./teacherNaService.ts";
import { synthesizeMaleSpeech } from "./ttsService.ts";

export type DevExportLayout = "compact" | "youtube" | "tiktok" | "square";

export interface DevExportCue {
  startSec: number;
  endSec: number;
  text: string;
  translation?: string;
  pron?: string;
}

export interface DevExportSlice {
  rawStartSec: number;
  durationSec: number;
}

export interface DevExportStyleOptions {
  bgColor?: string;
  textColor?: string;
  pronColor?: string;
  transColor?: string;
  fontScale?: number;
}

export interface DevExportOptions {
  videoUrl: string;
  title: string;
  lang?: string;
  startSec: number;
  durationSec: number;
  slices?: DevExportSlice[];
  fullEpisode?: boolean;
  layout?: DevExportLayout;
  cues: DevExportCue[];
  includeTranslation: boolean;
  includePronunciation: boolean;
  includeTeacherNa?: boolean;
  antiCopyrightMode?: boolean;
  isRtlTarget?: boolean;
  style?: DevExportStyleOptions;
  signal?: AbortSignal;
}

export interface DevExportResult {
  filePath: string;
  downloadName: string;
  cleanup: () => void;
}

const MAX_CLIP_DURATION_SEC = 120;
const MAX_FULL_EPISODE_DURATION_SEC = 1200; // 20 min max for stitched full episode
const MIN_DURATION_SEC = 5;
const MAX_CUES = 900;
const CLIP_TIMEOUT_MS = 300_000;
const FULL_EPISODE_TIMEOUT_MS = 600_000;
const TEACHER_NA_INTERVAL_SEC = 30;

const COMPACT_WIDTH = 854;
const COMPACT_MAX_VIDEO_HEIGHT = 480;
const COMPACT_BAR_HEIGHT = 256;

const DEFAULT_STYLE = {
  bgColor: "#000000",
  textColor: "#FFFFFF",
  pronColor: "#E4E4E7",
  transColor: "#FFFFFF",
  fontScale: 1.0,
};

let activeExportCount = 0;

export function isDevExportBusy(): boolean {
  return activeExportCount >= 1;
}

export function normalizeExportLayout(raw: unknown): DevExportLayout {
  if (raw === "youtube" || raw === "tiktok" || raw === "square") return raw;
  return "compact";
}

function normalizeHexColor(raw: unknown, fallback: string): string {
  if (typeof raw !== "string") return fallback;
  const clean = raw.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(clean)) return clean.toUpperCase();
  if (/^#[0-9a-fA-F]{3}$/.test(clean)) {
    const r = clean[1];
    const g = clean[2];
    const b = clean[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return fallback;
}

function getHexLuma(hex: string): number {
  const clean = normalizeHexColor(hex, "#000000").slice(1);
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function hexToAssColor(hex: string, alphaHex = "00"): string {
  const clean = normalizeHexColor(hex, "#FFFFFF").slice(1);
  const rr = clean.slice(0, 2);
  const gg = clean.slice(2, 4);
  const bb = clean.slice(4, 6);
  return `&H${alphaHex}${bb}${gg}${rr}`;
}

function computeDividerHex(bgHex: string): string {
  const clean = normalizeHexColor(bgHex, "#000000").slice(1);
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  if (luma < 32) return "#27272A";
  const factor = luma > 128 ? 0.86 : 1.35;
  const clampByte = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  const nr = clampByte(r * factor).toString(16).padStart(2, "0");
  const ng = clampByte(g * factor).toString(16).padStart(2, "0");
  const nb = clampByte(b * factor).toString(16).padStart(2, "0");
  return `#${nr}${ng}${nb}`.toUpperCase();
}

function probeVideoMeta(
  videoUrl: string,
): { width: number; height: number; hasAudio: boolean } | null {
  try {
    const res = spawnSync(
      "ffprobe",
      [
        "-v",
        "error",
        "-user_agent",
        "Mozilla/5.0 (compatible; NearfaExporter/1.0)",
        "-show_entries",
        "stream=codec_type,width,height",
        "-of",
        "csv=p=0:s=,",
        videoUrl,
      ],
      { encoding: "utf8", timeout: 8000 },
    );
    if (res.status !== 0) return null;
    const lines = (res.stdout || "").trim().split(/\r?\n/);
    let width = 0;
    let height = 0;
    let hasAudio = false;
    for (const line of lines) {
      const parts = line.split(",");
      if (parts[0] === "video" && parts.length >= 3) {
        const w = Number(parts[1]);
        const h = Number(parts[2]);
        if (Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0) {
          width = w;
          height = h;
        }
      } else if (parts[0] === "audio") {
        hasAudio = true;
      }
    }
    if (width <= 0 || height <= 0) return null;
    return { width, height, hasAudio };
  } catch {
    return null;
  }
}

function probeFileDurationSec(filePath: string): number {
  try {
    const res = spawnSync(
      "ffprobe",
      [
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        filePath,
      ],
      { encoding: "utf8", timeout: 5000 },
    );
    const val = Number((res.stdout || "").trim());
    return Number.isFinite(val) && val > 0 ? val : 0;
  } catch {
    return 0;
  }
}

function makeEven(n: number): number {
  const rounded = Math.round(n);
  return rounded % 2 === 0 ? rounded : rounded + 1;
}

interface CanvasGeometry {
  layout: DevExportLayout;
  stageWidth: number;
  stageHeight: number;
  videoBoxW: number;
  videoBoxH: number;
  videoOffsetX: number;
  videoOffsetY: number;
  subBoxTop: number;
  subBoxHeight: number;
  marginL: number;
  marginR: number;
  isOverlayOnVideo: boolean;
  drawDivider: boolean;
  drawSoftScrim: boolean;
}

function computeCanvasGeometry(
  layout: DevExportLayout,
  srcDims: { width: number; height: number } | null,
): CanvasGeometry {
  const srcW = srcDims?.width ?? 1280;
  const srcH = srcDims?.height ?? 720;

  if (layout === "youtube") {
    const stageWidth = 1280;
    const stageHeight = 720;
    const scaleFactor = Math.min(stageWidth / srcW, stageHeight / srcH);
    const actualH = makeEven(Math.min(stageHeight, Math.max(280, srcH * scaleFactor)));
    const unusedH = stageHeight - actualH;

    if (unusedH >= 185) {
      const videoOffsetY = 10;
      const subBoxTop = videoOffsetY + actualH + 6;
      return {
        layout,
        stageWidth,
        stageHeight,
        videoBoxW: stageWidth,
        videoBoxH: actualH,
        videoOffsetX: 0,
        videoOffsetY,
        subBoxTop,
        subBoxHeight: stageHeight - subBoxTop - 6,
        marginL: 60,
        marginR: 60,
        isOverlayOnVideo: true,
        drawDivider: false,
        drawSoftScrim: false,
      };
    }

    const subBoxHeight = 186;
    return {
      layout,
      stageWidth,
      stageHeight,
      videoBoxW: stageWidth,
      videoBoxH: stageHeight,
      videoOffsetX: 0,
      videoOffsetY: 0,
      subBoxTop: stageHeight - subBoxHeight - 10,
      subBoxHeight,
      marginL: 60,
      marginR: 60,
      isOverlayOnVideo: true,
      drawDivider: false,
      drawSoftScrim: false,
    };
  }

  if (layout === "tiktok") {
    const stageWidth = 720;
    const stageHeight = 1280;
    const maxVidH = 510;
    const scaleFactor = Math.min(stageWidth / srcW, maxVidH / srcH);
    const actualH = makeEven(Math.min(maxVidH, Math.max(250, srcH * scaleFactor)));
    const subBoxHeight = 330;
    const totalActiveH = actualH + 22 + subBoxHeight;
    const videoOffsetY = makeEven(Math.max(155, Math.min(240, (1050 - totalActiveH) / 2 + 100)));
    return {
      layout,
      stageWidth,
      stageHeight,
      videoBoxW: stageWidth,
      videoBoxH: actualH,
      videoOffsetX: 0,
      videoOffsetY,
      subBoxTop: videoOffsetY + actualH + 18,
      subBoxHeight,
      marginL: 26,
      marginR: 40,
      isOverlayOnVideo: false,
      drawDivider: true,
      drawSoftScrim: false,
    };
  }

  if (layout === "square") {
    const stageWidth = 864;
    const stageHeight = 864;
    const maxVidH = 500;
    const scaleFactor = Math.min(stageWidth / srcW, maxVidH / srcH);
    const actualH = makeEven(Math.min(maxVidH, Math.max(240, srcH * scaleFactor)));
    const spareH = stageHeight - actualH;
    const subBoxHeight = Math.min(310, Math.max(240, spareH - 28));
    const topPad = makeEven(Math.max(12, (stageHeight - actualH - subBoxHeight) / 2));
    return {
      layout,
      stageWidth,
      stageHeight,
      videoBoxW: stageWidth,
      videoBoxH: actualH,
      videoOffsetX: 0,
      videoOffsetY: topPad,
      subBoxTop: topPad + actualH + 8,
      subBoxHeight: stageHeight - (topPad + actualH + 14),
      marginL: 24,
      marginR: 24,
      isOverlayOnVideo: false,
      drawDivider: true,
      drawSoftScrim: false,
    };
  }

  // Default "compact": 16:9-friendly video + large double-sized readable subtitle bar
  const scaleW = COMPACT_WIDTH / srcW;
  const rawH = Math.round(srcH * scaleW);
  const videoH = makeEven(Math.min(COMPACT_MAX_VIDEO_HEIGHT, Math.max(240, rawH)));
  return {
    layout: "compact",
    stageWidth: COMPACT_WIDTH,
    stageHeight: videoH + COMPACT_BAR_HEIGHT,
    videoBoxW: COMPACT_WIDTH,
    videoBoxH: videoH,
    videoOffsetX: 0,
    videoOffsetY: 0,
    subBoxTop: videoH + 4,
    subBoxHeight: COMPACT_BAR_HEIGHT - 10,
    marginL: 16,
    marginR: 16,
    isOverlayOnVideo: false,
    drawDivider: true,
    drawSoftScrim: false,
  };
}

function formatAssTime(totalSec: number): string {
  const safe = Math.max(0, totalSec);
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = Math.floor(safe % 60);
  const cs = Math.min(99, Math.floor((safe - Math.floor(safe)) * 100));
  return `${hours}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}

function escapeAssText(raw: string): string {
  return String(raw || "")
    .replace(/\r?\n/g, " ")
    .replace(/\\/g, "＼")
    .replace(/\{/g, "（")
    .replace(/\}/g, "）")
    .replace(/\s+/g, " ")
    .trim();
}

function wrapLine(text: string, maxChars: number): string {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length <= 1 || text.length <= maxChars) return text;
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= 2) {
        lines[lines.length - 1] = `${lines[lines.length - 1]} ${current}`;
        current = "";
        break;
      }
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 2).join("\\N");
}

function containsArabic(text: string): boolean {
  return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(text);
}

function hasSafeHttpsUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:" && u.protocol !== "http:") return false;
    const host = u.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "::1" ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      host.endsWith(".internal")
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function sanitizeDownloadFilename(
  title: string,
  startSec: number,
  durationSec: number,
  fullEpisode?: boolean,
  layout?: DevExportLayout,
): string {
  const clean =
    String(title || "clip")
      .replace(/[^a-zA-Z0-9_-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 36) || "clip";
  const tag = layout && layout !== "compact" ? `_${layout}` : "";
  if (fullEpisode) {
    return `${clean}${tag}_full-episode.mp4`;
  }
  const m1 = `${Math.floor(startSec / 60)}m${String(Math.floor(startSec % 60)).padStart(2, "0")}s`;
  const end = startSec + durationSec;
  const m2 = `${Math.floor(end / 60)}m${String(Math.floor(end % 60)).padStart(2, "0")}s`;
  return `${clean}${tag}_${m1}-${m2}.mp4`;
}

function buildAssContent(opts: {
  geom: CanvasGeometry;
  cues: DevExportCue[];
  durationSec: number;
  includeTranslation: boolean;
  includePronunciation: boolean;
  isRtlTarget: boolean;
  antiCopyrightBadge?: boolean;
  bgColor: string;
  textColor: string;
  pronColor: string;
  transColor: string;
  fontScale: number;
}): string {
  const { geom } = opts;
  const scale = Math.max(0.75, Math.min(1.25, opts.fontScale || 1.0));

  // Double-sized bold high-readability fonts across all layouts
  let baseTargetSize = Math.round(48 * scale);
  let baseTargetArSize = Math.round(54 * scale);
  let basePronSize = Math.round(46 * scale);
  let baseTransSize = Math.round(56 * scale);

  if (geom.layout === "youtube") {
    baseTargetSize = Math.round(46 * scale);
    baseTargetArSize = Math.round(52 * scale);
    basePronSize = Math.round(44 * scale);
    baseTransSize = Math.round(54 * scale);
  } else if (geom.layout === "tiktok") {
    baseTargetSize = Math.round(50 * scale);
    baseTargetArSize = Math.round(54 * scale);
    basePronSize = Math.round(48 * scale);
    baseTransSize = Math.round(58 * scale);
  } else if (geom.layout === "square") {
    baseTargetSize = Math.round(48 * scale);
    baseTargetArSize = Math.round(52 * scale);
    basePronSize = Math.round(46 * scale);
    baseTransSize = Math.round(56 * scale);
  }

  const resolvedText =
    geom.isOverlayOnVideo && getHexLuma(opts.textColor) < 110 ? "#FFFFFF" : opts.textColor;
  const resolvedPron =
    geom.isOverlayOnVideo && getHexLuma(opts.pronColor) < 110 ? "#E2E8F0" : opts.pronColor;
  const resolvedTrans =
    geom.isOverlayOnVideo && getHexLuma(opts.transColor) < 110 ? "#FDE68A" : opts.transColor;

  const assTarget = hexToAssColor(resolvedText);
  const assPron = hexToAssColor(resolvedPron);
  const assTrans = hexToAssColor(resolvedTrans);

  const outlineColor = geom.isOverlayOnVideo ? "&H00000000" : hexToAssColor(opts.bgColor);
  const backColor = geom.isOverlayOnVideo ? "&HA8000000" : hexToAssColor(opts.bgColor);
  const outlineWidth = geom.isOverlayOnVideo ? 3.2 : 0;
  const shadowDepth = geom.isOverlayOnVideo ? 1.8 : 0;

  const header = `[Script Info]
Title: Developer Subtitle Export
ScriptType: v4.00+
PlayResX: ${geom.stageWidth}
PlayResY: ${geom.stageHeight}
WrapStyle: 2
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.601

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Target,Noto Sans,${baseTargetSize},${assTarget},${assTarget},${outlineColor},${backColor},-1,0,0,0,100,100,0,0,1,${outlineWidth},${shadowDepth},8,${geom.marginL},${geom.marginR},0,1
Style: TargetAr,Noto Sans Arabic,${baseTargetArSize},${assTarget},${assTarget},${outlineColor},${backColor},-1,0,0,0,100,100,0,0,1,${outlineWidth},${shadowDepth},8,${geom.marginL},${geom.marginR},0,1
Style: Pron,Noto Sans Arabic,${basePronSize},${assPron},${assPron},${outlineColor},${backColor},-1,0,0,0,100,100,0,0,1,${outlineWidth},${shadowDepth},8,${geom.marginL},${geom.marginR},0,1
Style: Trans,Noto Sans Arabic,${baseTransSize},${assTrans},${assTrans},${outlineColor},${backColor},-1,0,0,0,100,100,0,0,1,${outlineWidth},${shadowDepth},8,${geom.marginL},${geom.marginR},0,1
Style: EduBadge,Noto Sans Arabic,28,&H30FFFFFF,&H30FFFFFF,&H00000000,&H90000000,-1,0,0,0,100,100,0,0,1,2.0,1.0,9,24,24,18,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;

  const availW = geom.stageWidth - geom.marginL - geom.marginR;
  const widthFactor = availW / 818;
  const maxEnChars = Math.max(20, Math.round((38 * widthFactor) / scale));
  const maxArChars = Math.max(20, Math.round((36 * widthFactor) / scale));
  const maxPronChars = Math.max(22, Math.round((42 * widthFactor) / scale));

  const formatBidiWrapped = (wrapped: string, rtl: boolean): string =>
    rtl
      ? wrapped
          .split("\\N")
          .map((seg) => `\u202B${seg}\u202C`)
          .join("\\N")
      : wrapped;

  const centerX = Math.round((geom.marginL + (geom.stageWidth - geom.marginR)) / 2);
  const barTop = geom.subBoxTop;
  const usableBarH = geom.subBoxHeight;

  const events: string[] = [];
  if (opts.antiCopyrightBadge && opts.durationSec > 0.5) {
    const endTag = formatAssTime(opts.durationSec);
    events.push(
      `Dialogue: 5,0:00:00.00,${endTag},EduBadge,,0,0,0,,{\\an9\\pos(${geom.stageWidth - 24},14)}\u202Bشرح الأستاذة نا · تعلّم بالأنميشن\u202C`,
    );
  }
  const safeCues = opts.cues
    .filter((c) => c.endSec > 0 && c.startSec < opts.durationSec)
    .slice(0, MAX_CUES);

  for (const cue of safeCues) {
    const start = Math.max(0, cue.startSec);
    const end = Math.min(opts.durationSec, Math.max(start + 0.35, cue.endSec));
    if (end <= start) continue;

    const sTime = formatAssTime(start);
    const eTime = formatAssTime(end);

    interface BlockItem {
      layer: number;
      style: string;
      text: string;
      lineCount: number;
      baseFs: number;
      lineHeightRatio: number;
    }

    const blocks: BlockItem[] = [];

    const rawTarget = escapeAssText(cue.text).slice(0, 220);
    if (rawTarget) {
      const isArTarget = opts.isRtlTarget || containsArabic(rawTarget);
      const wrapped = wrapLine(rawTarget, isArTarget ? maxArChars : maxEnChars);
      blocks.push({
        layer: 2,
        style: isArTarget ? "TargetAr" : "Target",
        text: formatBidiWrapped(wrapped, isArTarget),
        lineCount: wrapped.split("\\N").length,
        baseFs: isArTarget ? baseTargetArSize : baseTargetSize,
        lineHeightRatio: isArTarget ? 0.94 : 1.0,
      });
    }

    if (opts.includePronunciation && cue.pron) {
      const rawPron = escapeAssText(cue.pron).slice(0, 200);
      if (rawPron) {
        const isArPron = containsArabic(rawPron);
        const wrappedPron = wrapLine(rawPron, maxPronChars);
        blocks.push({
          layer: 1,
          style: "Pron",
          text: formatBidiWrapped(wrappedPron, isArPron),
          lineCount: wrappedPron.split("\\N").length,
          baseFs: basePronSize,
          lineHeightRatio: 0.92,
        });
      }
    }

    if (opts.includeTranslation && cue.translation) {
      const rawTrans = escapeAssText(cue.translation).slice(0, 240);
      if (rawTrans) {
        const isArTrans = containsArabic(rawTrans);
        const wrappedTrans = wrapLine(rawTrans, maxArChars);
        blocks.push({
          layer: 0,
          style: "Trans",
          text: formatBidiWrapped(wrappedTrans, isArTrans),
          lineCount: wrappedTrans.split("\\N").length,
          baseFs: baseTransSize,
          lineHeightRatio: 0.94,
        });
      }
    }

    if (blocks.length === 0) continue;

    const minGap = blocks.length > 1 ? (geom.layout === "youtube" ? 2 : 6) : 0;
    const rawTotalH =
      blocks.reduce((sum, b) => sum + b.lineCount * b.baseFs * b.lineHeightRatio, 0) +
      (blocks.length - 1) * minGap;
    const fitFactor = rawTotalH > usableBarH ? Math.max(0.65, usableBarH / rawTotalH) : 1;

    const blockHeights = blocks.map((b) =>
      Math.round(b.lineCount * b.baseFs * fitFactor * b.lineHeightRatio),
    );
    const totalContentH = blockHeights.reduce((a, b) => a + b, 0);
    const evenGap =
      geom.layout === "youtube"
        ? minGap
        : Math.max(minGap, Math.floor((usableBarH - totalContentH) / (blocks.length + 1)));

    let cursorY = geom.isOverlayOnVideo
      ? barTop + Math.max(0, usableBarH - totalContentH - evenGap * (blocks.length - 1) - 4)
      : barTop + Math.max(2, Math.floor((usableBarH - totalContentH - evenGap * (blocks.length - 1)) / 2));

    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      const fs = Math.round(b.baseFs * fitFactor);
      const override = `{\\an8\\fs${fs}\\pos(${centerX},${Math.round(cursorY)})}`;
      events.push(`Dialogue: ${b.layer},${sTime},${eTime},${b.style},,0,0,0,,${override}${b.text}`);
      cursorY += blockHeights[i] + evenGap;
    }
  }

  return header + events.join("\n") + "\n";
}

function escapeAssFilterPath(filePath: string): string {
  return filePath
    .replace(/\\/g, "\\\\")
    .replace(/:/g, "\\:")
    .replace(/'/g, "\\'")
    .replace(/\[/g, "\\[")
    .replace(/\]/g, "\\]");
}

function runFfmpeg(args: string[], timeoutMs: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn("ffmpeg", args, {
      stdio: ["ignore", "ignore", "pipe"],
    });

    let stderrTail = "";
    child.stderr.on("data", (chunk: Buffer) => {
      stderrTail += chunk.toString("utf8");
      if (stderrTail.length > 4000) {
        stderrTail = stderrTail.slice(-4000);
      }
    });

    let settled = false;
    const finish = (err?: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (signal) signal.removeEventListener("abort", onAbort);
      if (err) reject(err);
      else resolve();
    };

    const onAbort = () => {
      try {
        child.kill("SIGKILL");
      } catch {
        // ignore
      }
      finish(new Error("EXPORT_CANCELLED"));
    };

    const timer = setTimeout(() => {
      try {
        child.kill("SIGKILL");
      } catch {
        // ignore
      }
      finish(new Error("EXPORT_TIMEOUT"));
    }, timeoutMs);

    if (signal) {
      if (signal.aborted) {
        onAbort();
        return;
      }
      signal.addEventListener("abort", onAbort, { once: true });
    }

    child.on("error", (err) => {
      finish(new Error(`FFMPEG_SPAWN_ERROR:${err.message}`));
    });

    child.on("close", (code) => {
      if (code === 0) finish();
      else {
        const lastLine = stderrTail.trim().split(/\r?\n/).slice(-3).join(" | ");
        finish(new Error(`FFMPEG_FAILED_${code}:${lastLine.slice(0, 220)}`));
      }
    });
  });
}

function normalizeSlices(
  slices: DevExportSlice[] | undefined,
  fallbackStart: number,
  fallbackDur: number,
  maxTotalDuration: number,
): DevExportSlice[] {
  const raw =
    Array.isArray(slices) && slices.length > 0
      ? slices
      : [{ rawStartSec: fallbackStart, durationSec: fallbackDur }];
  const clean: DevExportSlice[] = [];
  let acc = 0;
  for (const s of raw.slice(0, 18)) {
    const start = Math.max(0, Number.isFinite(s.rawStartSec) ? s.rawStartSec : 0);
    const dur = Math.max(0.5, Number.isFinite(s.durationSec) ? s.durationSec : 1);
    const remaining = maxTotalDuration - acc;
    if (remaining <= 0.4) break;
    const clampedDur = Math.min(dur, remaining);
    const prev = clean[clean.length - 1];
    if (
      prev &&
      start >= prev.rawStartSec + prev.durationSec &&
      start - (prev.rawStartSec + prev.durationSec) <= 1.2
    ) {
      const gap = start - (prev.rawStartSec + prev.durationSec);
      const added = Math.min(
        gap + clampedDur,
        maxTotalDuration - (acc - prev.durationSec) - prev.durationSec,
      );
      prev.durationSec += added;
      acc += added;
    } else {
      clean.push({ rawStartSec: start, durationSec: clampedDur });
      acc += clampedDur;
    }
  }
  if (clean.length === 0) {
    clean.push({
      rawStartSec: Math.max(0, fallbackStart),
      durationSec: Math.min(fallbackDur, maxTotalDuration),
    });
  }
  return clean;
}

const NA_FRAME_PATHS = {
  look_closed: path.resolve(process.cwd(), "src/assets/images/teacher_na_v2_base_1798823146834.jpg"),
  look_open: path.resolve(process.cwd(), "src/assets/images/teacher_na_v2_look_open_1798823172811.jpg"),
  look_blink: path.resolve(process.cwd(), "src/assets/images/teacher_na_v2_look_blink_1798823173288.jpg"),
  point_left_open: path.resolve(
    process.cwd(),
    "src/assets/images/teacher_na_v2_point_left_open_1798823172434.jpg",
  ),
  point_left_closed: path.resolve(
    process.cwd(),
    "src/assets/images/teacher_na_v2_point_left_closed_1798823197452.jpg",
  ),
  point_right_open: path.resolve(
    process.cwd(),
    "src/assets/images/teacher_na_v2_point_right_open_1798823171392.jpg",
  ),
  gesture_right: path.resolve(
    process.cwd(),
    "src/assets/images/teacher_na_v2_gesture_right_side_1798823197823.jpg",
  ),
};

function buildFallbackExportLesson(title: string, cues: DevExportCue[]): TeacherNaLesson {
  const picked: Array<{ word: string; pronAr: string; meaningAr: string }> = [];
  const seen = new Set<string>();
  for (const cue of cues) {
    const words = (cue.text || "")
      .replace(/[^\p{L}\p{N}\s'-]/gu, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 4);
    const chosen = words.sort((a, b) => b.length - a.length)[0];
    if (!chosen) continue;
    const key = chosen.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    picked.push({
      word: chosen,
      pronAr: cue.pron ? cue.pron.slice(0, 28) : chosen,
      meaningAr: cue.translation ? cue.translation.slice(0, 36) : "عبارة من المشهد",
    });
    if (picked.length >= 3) break;
  }
  if (picked.length === 0) {
    picked.push({ word: "Watch carefully", pronAr: "ووتش كيرفولي", meaningAr: "انتبه زين" });
  }
  const first = picked[0];
  return {
    chalkboardTitle: `ملخص كلمات: ${title.slice(0, 24)}`,
    greetingAr: "مرحبا، خلونا نثبت أهم الكلمات اللي سمعناها بهذا المقطع على السبورة.",
    words: picked.map((p, idx) => ({
      word: p.word,
      pronAr: p.pronAr,
      meaningAr: p.meaningAr,
      contextNoteAr: "انذكرت بسياق الحوار.",
      wordSpeakAr: `${idx === 0 ? "أول كلمة" : idx === 1 ? "الكلمة الثانية" : "آخر كلمة"} هي ${p.word}، معناها ${p.meaningAr}.`,
      exampleTarget: p.word,
      exampleAr: p.meaningAr,
    })),
    quiz: {
      questionAr: `شنو معنى كلمة (${first.word}) اللي سمعناها هسة؟`,
      options: [first.meaningAr, "مكان بعيد", "وقت الغداء"],
      correctIndex: 0,
      praiseAr: "عاشت إيدك، جوابك مضبوط.",
      explainAr: `كلمة ${first.word} معناها ${first.meaningAr}.`,
    },
    discussionStarterAr: "جرّب تكتب جملة من عندك على وحدة من هاي الكلمات.",
    spokenScriptAr: `مرحبا، خلونا نراجع أهم كلمات هذا المقطع: ${picked.map((p) => `${p.word} معناها ${p.meaningAr}`).join("، ")}. شنو معنى كلمة ${first.word}؟`,
  };
}

interface AudioBeat {
  kind: "greeting" | "word" | "quiz";
  wordIdx?: number;
  startSec: number;
  endSec: number;
  pose: "look" | "point_left" | "point_right" | "gesture_right";
  wavPath?: string;
  text: string;
}

function createSilenceWavBuffer(durationSec: number, sampleRate = 44100, channels = 2): Buffer {
  const numSamples = Math.max(1, Math.round(durationSec * sampleRate));
  const byteLength = numSamples * channels * 2;
  const header = Buffer.alloc(44 + byteLength);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + byteLength, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * channels * 2, 28);
  header.writeUInt16LE(channels * 2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(byteLength, 40);
  return header;
}

function concatStereoWavFiles(parts: string[], outPath: string): number {
  const pcmChunks: Buffer[] = [];
  for (const p of parts) {
    if (!fs.existsSync(p)) continue;
    const raw = fs.readFileSync(p);
    const dataIdx = raw.indexOf("data");
    if (dataIdx >= 0 && raw.length > dataIdx + 8) {
      const len = raw.readUInt32LE(dataIdx + 4);
      pcmChunks.push(raw.subarray(dataIdx + 8, Math.min(raw.length, dataIdx + 8 + len)));
    }
  }
  const body = Buffer.concat(pcmChunks);
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + body.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(2, 22);
  header.writeUInt32LE(44100, 24);
  header.writeUInt32LE(44100 * 4, 28);
  header.writeUInt16LE(4, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(body.length, 40);
  fs.writeFileSync(outPath, Buffer.concat([header, body]));
  return body.length / (44100 * 4);
}

function analyzeAudioLipSyncFrames(opts: {
  wavPath: string;
  totalDurationSec: number;
  beats: AudioBeat[];
}): string {
  const stepSec = 0.08; // 12.5 fps crisp anime lip-sync cadence
  const sampleRate = 2000;
  const samplesPerStep = Math.round(sampleRate * stepSec);
  let pcm: Buffer = Buffer.alloc(0);

  if (fs.existsSync(opts.wavPath)) {
    try {
      const res = spawnSync(
        "ffmpeg",
        ["-v", "error", "-i", opts.wavPath, "-f", "s16le", "-ac", "1", "-ar", String(sampleRate), "pipe:1"],
        { maxBuffer: 8 * 1024 * 1024 },
      );
      if (res.status === 0 && Buffer.isBuffer(res.stdout)) {
        pcm = res.stdout;
      }
    } catch {
      pcm = Buffer.alloc(0);
    }
  }

  const totalFrames = Math.max(10, Math.ceil(opts.totalDurationSec / stepSec));
  const lines: string[] = ["ffconcat version 1.0"];
  let openStreak = 0;
  let lastBlinkFrame = -20;

  for (let f = 0; f < totalFrames; f++) {
    const t = f * stepSec;
    const beat =
      opts.beats.find((b) => t >= b.startSec && t < b.endSec) ??
      opts.beats[opts.beats.length - 1];
    const pose = beat?.pose ?? "look";

    // Compute RMS energy for this 80ms frame
    let rms = 0;
    const startByte = f * samplesPerStep * 2;
    const endByte = Math.min(pcm.length, startByte + samplesPerStep * 2);
    if (endByte - startByte >= 4) {
      let sumSq = 0;
      const count = Math.floor((endByte - startByte) / 2);
      for (let i = 0; i < count; i++) {
        const s = pcm.readInt16LE(startByte + i * 2) / 32768;
        sumSq += s * s;
      }
      rms = Math.sqrt(sumSq / Math.max(1, count));
    }

    let mouthOpen = rms > 0.024;
    if (mouthOpen) {
      openStreak += 1;
      if (openStreak % 4 === 0) mouthOpen = false; // Natural syllable modulation
    } else {
      openStreak = 0;
    }

    const doBlink = !mouthOpen && pose === "look" && f - lastBlinkFrame >= 36;
    if (doBlink) lastBlinkFrame = f;

    let framePath = NA_FRAME_PATHS.look_closed;
    if (pose === "point_left") {
      framePath = mouthOpen ? NA_FRAME_PATHS.point_left_open : NA_FRAME_PATHS.point_left_closed;
    } else if (pose === "point_right") {
      framePath = mouthOpen ? NA_FRAME_PATHS.point_right_open : NA_FRAME_PATHS.look_closed;
    } else if (pose === "gesture_right") {
      framePath = mouthOpen ? NA_FRAME_PATHS.gesture_right : NA_FRAME_PATHS.look_closed;
    } else {
      framePath = doBlink
        ? NA_FRAME_PATHS.look_blink
        : mouthOpen
          ? NA_FRAME_PATHS.look_open
          : NA_FRAME_PATHS.look_closed;
    }

    lines.push(`file '${framePath.replace(/'/g, "'\\''")}'`);
    lines.push(`duration ${stepSec.toFixed(3)}`);
  }

  // Repeat final frame without duration so FFmpeg concat demuxer renders the exact final frame cleanly
  lines.push(`file '${NA_FRAME_PATHS.look_closed.replace(/'/g, "'\\''")}'`);
  return lines.join("\n") + "\n";
}

function buildTeacherNaBoardAss(opts: {
  geom: CanvasGeometry;
  lesson: TeacherNaLesson;
  beats: AudioBeat[];
  durationSec: number;
}): string {
  const { geom, lesson, beats, durationSec } = opts;
  const W = geom.stageWidth;
  const H = geom.stageHeight;
  const isVertical = geom.layout === "tiktok" || geom.layout === "square";

  // Chalkboard region:
  // - On YouTube (1280x720): left 54% blank chalkboard of the 16:9 stage
  // - On Compact (854x736): left 54% of top 16:9 board + bottom 256px quiz/caption strip
  // - On TikTok / Square: full-width lower emerald wooden chalkboard underneath 16:9 animated Teacher Na
  const boardLeft = isVertical ? Math.round(W * 0.06) : Math.round(W * 0.055);
  const boardRight = isVertical ? Math.round(W * 0.94) : Math.round(W * 0.57);
  const boardTop =
    geom.layout === "tiktok"
      ? 526
      : geom.layout === "square"
        ? 514
        : geom.layout === "compact"
          ? 80
          : Math.round(H * 0.165);
  const boardBottom =
    geom.layout === "tiktok"
      ? 1120
      : geom.layout === "square"
        ? 840
        : geom.layout === "compact"
          ? 386
          : Math.round(H * 0.80);

  const cx = Math.round((boardLeft + boardRight) / 2);
  const maxW = boardRight - boardLeft;

  // DOUBLE-SIZED Chalkboard Typography
  const titleFs = geom.layout === "youtube" ? 40 : geom.layout === "tiktok" ? 44 : 34;
  const bigWordFs = geom.layout === "youtube" ? 66 : geom.layout === "tiktok" ? 64 : 50;
  const bigMeanFs = geom.layout === "youtube" ? 50 : geom.layout === "tiktok" ? 52 : 40;
  const bigPronFs = geom.layout === "youtube" ? 38 : geom.layout === "tiktok" ? 40 : 31;
  const noteFs = geom.layout === "youtube" ? 30 : geom.layout === "tiktok" ? 34 : 26;
  const quizFs = geom.layout === "youtube" ? 40 : geom.layout === "tiktok" ? 42 : 34;
  const ansFs = geom.layout === "youtube" ? 44 : geom.layout === "tiktok" ? 46 : 36;

  const rtl = (s: string) => `\u202B${escapeAssText(s)}\u202C`;
  const endAll = formatAssTime(durationSec);

  const header = `[Script Info]
Title: Teacher Na Animated 16:9 Lesson
ScriptType: v4.00+
PlayResX: ${W}
PlayResY: ${H}
WrapStyle: 2
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.601

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: BoardTitle,Noto Sans Arabic,${titleFs},&H008AF3FE,&H008AF3FE,&H00102A1F,&H80000000,-1,0,0,0,100,100,0,0,1,2.4,1.2,8,20,20,0,1
Style: BoardWordBig,Noto Sans,${bigWordFs},&H007CF5FE,&H007CF5FE,&H000D2218,&H90000000,-1,0,0,0,100,100,0,0,1,3.2,1.6,8,20,20,0,1
Style: BoardMeanBig,Noto Sans Arabic,${bigMeanFs},&H00FFFFFF,&H00FFFFFF,&H000D2218,&H90000000,-1,0,0,0,100,100,0,0,1,2.8,1.4,8,20,20,0,1
Style: BoardPronBig,Noto Sans Arabic,${bigPronFs},&H00D1FAE5,&H00D1FAE5,&H000D2218,&H80000000,-1,0,0,0,100,100,0,0,1,2.2,1.0,8,20,20,0,1
Style: BoardNote,Noto Sans Arabic,${noteFs},&H00E2E8F0,&H00E2E8F0,&H000D2218,&H80000000,-1,0,0,0,100,100,0,0,1,2.0,1.0,8,20,20,0,1
Style: BoardQuiz,Noto Sans Arabic,${quizFs},&H009FF7FF,&H009FF7FF,&H000D2218,&H90000000,-1,0,0,0,100,100,0,0,1,2.6,1.2,8,20,20,0,1
Style: BoardAnswer,Noto Sans Arabic,${ansFs},&H006EE7B7,&H006EE7B7,&H00062E1F,&H90000000,-1,0,0,0,100,100,0,0,1,2.8,1.4,8,20,20,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;

  const events: string[] = [];

  // Board Header across whole break
  events.push(
    `Dialogue: 3,0:00:00.00,${endAll},BoardTitle,,0,0,0,,{\\an8\\pos(${cx},${boardTop})\\fad(220,0)}${rtl(lesson.chalkboardTitle || "سبورة الأستاذة نا")}`,
  );

  const midBoardY = Math.round((boardTop + boardBottom) / 2);
  const maxArBoardChars = Math.max(18, Math.round(maxW / (bigMeanFs * 0.48)));
  const maxNoteChars = Math.max(22, Math.round(maxW / (noteFs * 0.46)));

  const greetingBeat = beats.find((b) => b.kind === "greeting");
  if (greetingBeat) {
    const s = formatAssTime(greetingBeat.startSec);
    const e = formatAssTime(greetingBeat.endSec);
    const greetWrapped = wrapLine(escapeAssText(lesson.greetingAr), maxNoteChars)
      .split("\\N")
      .map((seg) => `\u202B${seg}\u202C`)
      .join("\\N");
    events.push(
      `Dialogue: 4,${s},${e},BoardMeanBig,,0,0,0,,{\\an8\\fs${noteFs + 8}\\pos(${cx},${midBoardY - 35})\\fad(220,180)}${greetWrapped}`,
    );
  }

  // Spotlight Word-by-Word Presentation in HUGE 2x+ Chalk Letters!
  const wordBeats = beats.filter((b) => b.kind === "word" && typeof b.wordIdx === "number");
  for (const wb of wordBeats) {
    const w = lesson.words[wb.wordIdx ?? 0];
    if (!w) continue;
    const s = formatAssTime(wb.startSec);
    const e = formatAssTime(wb.endSec);

    const wTxt = escapeAssText(w.word).slice(0, 28);
    const mWrapped = wrapLine(escapeAssText(w.meaningAr), maxArBoardChars)
      .split("\\N")
      .map((seg) => `\u202B${seg}\u202C`)
      .join("\\N");
    const pTxt = rtl(`(${w.pronAr})`);
    const noteWrapped = wrapLine(escapeAssText(w.contextNoteAr), maxNoteChars)
      .split("\\N")
      .map((seg) => `\u202B${seg}\u202C`)
      .join("\\N");

    const wordY = boardTop + titleFs + 18;
    const meanY = wordY + bigWordFs + 14;
    const pronY = meanY + (mWrapped.includes("\\N") ? bigMeanFs * 2 + 8 : bigMeanFs + 10);
    const noteY = pronY + bigPronFs + 16;

    events.push(
      `Dialogue: 5,${s},${e},BoardWordBig,,0,0,0,,{\\an8\\pos(${cx},${wordY})\\fad(200,150)}${wTxt}`,
    );
    events.push(
      `Dialogue: 5,${s},${e},BoardMeanBig,,0,0,0,,{\\an8\\pos(${cx},${meanY})\\fad(220,150)}${mWrapped}`,
    );
    events.push(
      `Dialogue: 4,${s},${e},BoardPronBig,,0,0,0,,{\\an8\\pos(${cx},${pronY})\\fad(240,150)}${pTxt}`,
    );
    events.push(
      `Dialogue: 3,${s},${e},BoardNote,,0,0,0,,{\\an8\\pos(${cx},${noteY})\\fad(260,150)}${noteWrapped}`,
    );
  }

  // Quiz Question + Answer Reveal on the Board (or bottom bar on Compact)
  const quizBeat = beats.find((b) => b.kind === "quiz");
  if (quizBeat) {
    const qs = formatAssTime(quizBeat.startSec);
    const qe = formatAssTime(quizBeat.endSec);
    const ansStart = Math.max(quizBeat.startSec + 0.8, quizBeat.endSec - 2.1);

    const qY = geom.layout === "compact" ? 500 : boardTop + titleFs + 36;
    const qCenterX = geom.layout === "compact" ? Math.round(W / 2) : cx;
    const qMaxChars = Math.max(20, Math.round((geom.layout === "compact" ? W - 80 : maxW) / (quizFs * 0.48)));

    const qWrapped = wrapLine(escapeAssText(lesson.quiz.questionAr), qMaxChars)
      .split("\\N")
      .map((seg) => `\u202B${seg}\u202C`)
      .join("\\N");
    events.push(
      `Dialogue: 5,${qs},${qe},BoardQuiz,,0,0,0,,{\\an8\\pos(${qCenterX},${qY})\\fad(220,0)}${qWrapped}`,
    );

    const rightAns = lesson.quiz.options[lesson.quiz.correctIndex] || lesson.quiz.options[0] || "";
    if (rightAns) {
      const ansY = qY + (qWrapped.includes("\\N") ? quizFs * 2 + 24 : quizFs + 28);
      events.push(
        `Dialogue: 6,${formatAssTime(ansStart)},${qe},BoardAnswer,,0,0,0,,{\\an8\\pos(${qCenterX},${ansY})\\fad(200,0)}${rtl(`✓ الجواب: ${rightAns}`)}`,
      );
    }
  }

  return header + events.join("\n") + "\n";
}

async function renderTeacherNaSegment(opts: {
  workDir: string;
  segTag: string;
  geom: CanvasGeometry;
  title: string;
  lang: string;
  cues: DevExportCue[];
  winStartSec: number;
  winEndSec: number;
  outPath: string;
  signal?: AbortSignal;
}): Promise<boolean> {
  if (!fs.existsSync(NA_FRAME_PATHS.look_closed)) return false;

  let lesson: TeacherNaLesson;
  try {
    lesson = await generateTeacherNaLesson({
      title: opts.title,
      lang: opts.lang,
      windowStartSec: opts.winStartSec,
      windowEndSec: opts.winEndSec,
      lines: opts.cues.slice(0, 28).map((c) => ({
        en: c.text,
        ar: c.translation,
        pron: c.pron,
        startSec: c.startSec,
        endSec: c.endSec,
      })),
    });
  } catch {
    lesson = buildFallbackExportLesson(opts.title, opts.cues);
  }

  const segDir = path.join(opts.workDir, `tna_${opts.segTag}`);
  fs.mkdirSync(segDir, { recursive: true });

  // Build sequenced teaching beats: greeting -> word 0 -> word 1 -> word 2 -> quiz
  type RawBeat = {
    kind: AudioBeat["kind"];
    wordIdx?: number;
    pose: AudioBeat["pose"];
    text: string;
  };
  const candidates: RawBeat[] = [
    { kind: "greeting", pose: "gesture_right", text: lesson.greetingAr },
    ...lesson.words.slice(0, 3).map((w, idx): RawBeat => ({
      kind: "word",
      wordIdx: idx,
      pose: idx % 2 === 0 ? "point_left" : "point_right",
      text:
        w.wordSpeakAr?.trim() ||
        `الكلمة ${idx + 1}: ${w.word}، معناها ${w.meaningAr}. ${w.contextNoteAr}`,
    })),
    {
      kind: "quiz",
      pose: "look",
      text: `سؤال سريع: ${lesson.quiz.questionAr}`,
    },
  ];
  const rawBeats = candidates.filter((b) => Boolean(b.text?.trim()));

  const gapWavPath = path.join(segDir, "gap.wav");
  fs.writeFileSync(gapWavPath, createSilenceWavBuffer(0.28));
  const tailPauseWavPath = path.join(segDir, "tail.wav");
  fs.writeFileSync(tailPauseWavPath, createSilenceWavBuffer(2.1));

  const wavParts: string[] = [];
  const beats: AudioBeat[] = [];
  let cursor = 0;

  for (let i = 0; i < rawBeats.length; i++) {
    const rb = rawBeats[i];
    const mp3Path = path.join(segDir, `b_${i}.mp3`);
    const wavPath = path.join(segDir, `b_${i}.wav`);
    let beatDur = 2.4;
    let synthesized = false;

    try {
      const tts = await synthesizeMaleSpeech({
        text: rb.text,
        lang: "ar",
        rate: 1.03,
        voice: "f1",
      });
      if (tts?.buffer?.length > 256) {
        fs.writeFileSync(mp3Path, tts.buffer);
        const conv = spawnSync(
          "ffmpeg",
          ["-y", "-v", "error", "-i", mp3Path, "-ar", "44100", "-ac", "2", "-f", "wav", wavPath],
          { timeout: 10_000 },
        );
        if (conv.status === 0 && fs.existsSync(wavPath)) {
          const d = probeFileDurationSec(wavPath);
          if (d >= 0.4) {
            beatDur = d;
            synthesized = true;
          }
        }
      }
    } catch {
      synthesized = false;
    }

    if (!synthesized) {
      fs.writeFileSync(wavPath, createSilenceWavBuffer(beatDur));
    }

    wavParts.push(wavPath);
    const startSec = cursor;
    let endSec = cursor + beatDur;
    if (rb.kind === "quiz") {
      wavParts.push(tailPauseWavPath);
      endSec += 2.1;
    } else if (i < rawBeats.length - 1) {
      wavParts.push(gapWavPath);
      endSec += 0.28;
    }

    beats.push({
      kind: rb.kind,
      wordIdx: rb.wordIdx,
      pose: rb.pose,
      startSec,
      endSec,
      wavPath,
      text: rb.text,
    });
    cursor = endSec;
  }

  const combinedWavPath = path.join(segDir, "teacher_voice.wav");
  const totalDurationSec = Math.max(4, concatStereoWavFiles(wavParts, combinedWavPath));

  const framesTxtPath = path.join(segDir, "frames.txt");
  fs.writeFileSync(
    framesTxtPath,
    analyzeAudioLipSyncFrames({ wavPath: combinedWavPath, totalDurationSec, beats }),
    "utf8",
  );

  const boardAssPath = path.join(segDir, "board.ass");
  fs.writeFileSync(
    boardAssPath,
    buildTeacherNaBoardAss({ geom: opts.geom, lesson, beats, durationSec: totalDurationSec }),
    "utf8",
  );
  const escapedBoardAss = escapeAssFilterPath(boardAssPath);

  // Maintain 16:9 Teacher Na classroom proportions across ALL export sizes!
  const W = opts.geom.stageWidth;
  const H = opts.geom.stageHeight;
  let bgFilter = "";
  if (opts.geom.layout === "youtube") {
    bgFilter = `scale=${W}:${H}:force_original_aspect_ratio=increase:flags=fast_bilinear,crop=${W}:${H}`;
  } else if (opts.geom.layout === "compact") {
    // Top 854x480 is true 16:9 + 256px lower oak chalkboard strip for quiz/notes
    bgFilter = `scale=${W}:480:force_original_aspect_ratio=increase:flags=fast_bilinear,crop=${W}:480,pad=${W}:${H}:0:0:color=#163B2C,drawbox=x=0:y=480:w=${W}:h=5:color=#6B4423:t=fill`;
  } else if (opts.geom.layout === "tiktok") {
    // Uncropped true 16:9 classroom (720x406) above wide framed chalkboard
    bgFilter = `scale=${W}:406:force_original_aspect_ratio=increase:flags=fast_bilinear,crop=${W}:406,pad=${W}:${H}:0:82:color=#0F172A,drawbox=x=24:y=496:w=${W - 48}:h=650:color=#163B2C:t=fill,drawbox=x=24:y=496:w=${W - 48}:h=650:color=#6B4423:t=8`;
  } else {
    // square 864x864: Uncropped true 16:9 (864x486) + lower chalkboard
    bgFilter = `scale=${W}:486:force_original_aspect_ratio=increase:flags=fast_bilinear,crop=${W}:486,pad=${W}:${H}:0:0:color=#0F172A,drawbox=x=20:y=492:w=${W - 40}:h=360:color=#163B2C:t=fill,drawbox=x=20:y=492:w=${W - 40}:h=360:color=#6B4423:t=6`;
  }

  const args: string[] = [
    "-hide_banner",
    "-loglevel",
    "error",
    "-y",
    "-f",
    "concat",
    "-safe",
    "0",
    "-i",
    framesTxtPath,
    "-i",
    combinedWavPath,
    "-vf",
    `${bgFilter},setsar=1,ass='${escapedBoardAss}',fps=30,format=yuv420p`,
    "-t",
    totalDurationSec.toFixed(2),
    "-c:v",
    "libx264",
    "-preset",
    "ultrafast",
    "-crf",
    "23",
    "-pix_fmt",
    "yuv420p",
    "-c:a",
    "aac",
    "-b:a",
    "128k",
    "-ar",
    "44100",
    "-ac",
    "2",
    "-shortest",
    opts.outPath,
  ];

  await runFfmpeg(args, 120_000, opts.signal);
  return fs.existsSync(opts.outPath) && fs.statSync(opts.outPath).size > 1024;
}

export async function renderCartoonClipWithSubtitles(
  opts: DevExportOptions,
): Promise<DevExportResult> {
  if (!hasSafeHttpsUrl(opts.videoUrl)) {
    throw new Error("INVALID_VIDEO_URL");
  }
  if (isDevExportBusy()) {
    throw new Error("EXPORT_BUSY");
  }

  const layout = normalizeExportLayout(opts.layout);
  const maxCap = opts.fullEpisode ? MAX_FULL_EPISODE_DURATION_SEC : MAX_CLIP_DURATION_SEC;
  const fallbackStart = Math.max(0, Number.isFinite(opts.startSec) ? opts.startSec : 0);
  const fallbackDur = Math.min(
    maxCap,
    Math.max(MIN_DURATION_SEC, Number.isFinite(opts.durationSec) ? opts.durationSec : 60),
  );

  const slices = normalizeSlices(opts.slices, fallbackStart, fallbackDur, maxCap);
  const totalDurationSec = Number(slices.reduce((sum, s) => sum + s.durationSec, 0).toFixed(2));

  const bgColor = normalizeHexColor(opts.style?.bgColor, DEFAULT_STYLE.bgColor);
  const textColor = normalizeHexColor(opts.style?.textColor, DEFAULT_STYLE.textColor);
  const pronColor = normalizeHexColor(opts.style?.pronColor, DEFAULT_STYLE.pronColor);
  const transColor = normalizeHexColor(opts.style?.transColor, DEFAULT_STYLE.transColor);
  const dividerColor = computeDividerHex(bgColor);
  const fontScale =
    typeof opts.style?.fontScale === "number" && Number.isFinite(opts.style.fontScale)
      ? Math.max(0.75, Math.min(1.25, opts.style.fontScale))
      : DEFAULT_STYLE.fontScale;

  const jobId = crypto.randomBytes(8).toString("hex");
  const workDir = path.join(os.tmpdir(), `dev-export-${jobId}`);
  fs.mkdirSync(workDir, { recursive: true });
  const assPath = path.join(workDir, "subs.ass");
  const mainPartPath = path.join(workDir, "main_part.mp4");
  const outPath = path.join(workDir, "clip.mp4");

  const cleanup = () => {
    try {
      fs.rmSync(workDir, { recursive: true, force: true });
    } catch {
      // ignore cleanup failures
    }
  };

  activeExportCount += 1;
  try {
    const meta = probeVideoMeta(opts.videoUrl);
    const srcDims = meta ? { width: meta.width, height: meta.height } : null;
    const hasAudio = meta?.hasAudio ?? true;
    const geom = computeCanvasGeometry(layout, srcDims);
    const stageBg = geom.isOverlayOnVideo ? "#000000" : bgColor;
    const includeTeacherNa = Boolean(opts.includeTeacherNa);
    const antiCopyright = Boolean(opts.antiCopyrightMode);

    const assContent = buildAssContent({
      geom,
      cues: opts.cues,
      durationSec: totalDurationSec,
      includeTranslation: opts.includeTranslation,
      includePronunciation: opts.includePronunciation,
      isRtlTarget: Boolean(opts.isRtlTarget),
      antiCopyrightBadge: antiCopyright,
      bgColor: stageBg,
      textColor,
      pronColor,
      transColor,
      fontScale,
    });
    fs.writeFileSync(assPath, assContent, "utf8");

    const escapedAss = escapeAssFilterPath(assPath);
    const preset = "ultrafast";
    const timeoutMs = opts.fullEpisode ? FULL_EPISODE_TIMEOUT_MS : CLIP_TIMEOUT_MS;

    const stageChain: string[] = [
      `pad=${geom.stageWidth}:${geom.stageHeight}:${geom.videoOffsetX}:${geom.videoOffsetY}:color=${stageBg}`,
    ];
    if (antiCopyright) {
      stageChain.push("eq=contrast=1.04:saturation=1.07:brightness=0.01");
    }
    if (geom.drawDivider) {
      stageChain.push(
        `drawbox=x=0:y=${geom.videoOffsetY + geom.videoBoxH}:w=${geom.stageWidth}:h=2:color=${dividerColor}:t=fill`,
      );
    }
    if (geom.drawSoftScrim) {
      stageChain.push(
        `drawbox=x=0:y=${geom.subBoxTop - 4}:w=${geom.stageWidth}:h=${geom.stageHeight - geom.subBoxTop + 4}:color=black@0.42:t=fill`,
      );
    }
    stageChain.push("setsar=1");
    stageChain.push(`ass='${escapedAss}'`);
    if (includeTeacherNa) {
      stageChain.push("fps=30");
    }

    const audioPolish = antiCopyright
      ? "aformat=sample_rates=44100:channel_layouts=stereo,highpass=f=45,equalizer=f=2800:width_type=h:width=1200:g=1.6,acompressor=threshold=-18dB:ratio=2:attack=15:release=120"
      : "aformat=sample_rates=44100:channel_layouts=stereo";

    const renderTarget = includeTeacherNa ? mainPartPath : outPath;
    const ffmpegArgs: string[] = ["-hide_banner", "-loglevel", "error", "-y"];

    if (slices.length === 1) {
      const slice = slices[0];
      const filterSimple = [
        `scale=${geom.videoBoxW}:${geom.videoBoxH}:force_original_aspect_ratio=decrease:flags=fast_bilinear`,
        `pad=${geom.videoBoxW}:${geom.videoBoxH}:(ow-iw)/2:(oh-ih)/2:color=${stageBg}`,
        ...stageChain,
      ].join(",");

      ffmpegArgs.push(
        "-user_agent",
        "Mozilla/5.0 (compatible; NearfaExporter/1.0)",
        "-seekable",
        "1",
        "-ss",
        slice.rawStartSec.toFixed(2),
        "-t",
        slice.durationSec.toFixed(2),
        "-i",
        opts.videoUrl,
      );
      if (!hasAudio && includeTeacherNa) {
        ffmpegArgs.push(
          "-f",
          "lavfi",
          "-t",
          slice.durationSec.toFixed(2),
          "-i",
          "anullsrc=r=44100:cl=stereo",
        );
      }
      ffmpegArgs.push(
        "-t",
        slice.durationSec.toFixed(2),
        "-avoid_negative_ts",
        "make_zero",
        "-vf",
        filterSimple,
        "-map",
        "0:v:0",
      );
      if (hasAudio) {
        ffmpegArgs.push("-map", "0:a:0", "-af", audioPolish);
      } else if (includeTeacherNa) {
        ffmpegArgs.push("-map", "1:a:0");
      }
    } else {
      const filterParts: string[] = [];
      const concatInputs: string[] = [];

      slices.forEach((slice, idx) => {
        ffmpegArgs.push(
          "-user_agent",
          "Mozilla/5.0 (compatible; NearfaExporter/1.0)",
          "-seekable",
          "1",
          "-ss",
          slice.rawStartSec.toFixed(2),
          "-t",
          slice.durationSec.toFixed(2),
          "-i",
          opts.videoUrl,
        );
        filterParts.push(
          `[${idx}:v]scale=${geom.videoBoxW}:${geom.videoBoxH}:force_original_aspect_ratio=decrease:flags=fast_bilinear,pad=${geom.videoBoxW}:${geom.videoBoxH}:(ow-iw)/2:(oh-ih)/2:color=${stageBg},setsar=1,setpts=PTS-STARTPTS[v${idx}]`,
        );
        if (hasAudio) {
          filterParts.push(
            `[${idx}:a]${audioPolish},asetpts=PTS-STARTPTS[a${idx}]`,
          );
          concatInputs.push(`[v${idx}][a${idx}]`);
        } else {
          concatInputs.push(`[v${idx}]`);
        }
      });

      if (hasAudio) {
        filterParts.push(
          `${concatInputs.join("")}concat=n=${slices.length}:v=1:a=1[vcat][acat]`,
        );
        filterParts.push(`[vcat]${stageChain.join(",")}[vout]`);
        ffmpegArgs.push(
          "-filter_complex",
          filterParts.join(";"),
          "-map",
          "[vout]",
          "-map",
          "[acat]",
          "-t",
          totalDurationSec.toFixed(2),
        );
      } else {
        if (includeTeacherNa) {
          ffmpegArgs.push(
            "-f",
            "lavfi",
            "-t",
            totalDurationSec.toFixed(2),
            "-i",
            "anullsrc=r=44100:cl=stereo",
          );
        }
        filterParts.push(
          `${concatInputs.join("")}concat=n=${slices.length}:v=1:a=0[vcat]`,
        );
        filterParts.push(`[vcat]${stageChain.join(",")}[vout]`);
        ffmpegArgs.push(
          "-filter_complex",
          filterParts.join(";"),
          "-map",
          "[vout]",
          ...(includeTeacherNa ? ["-map", `${slices.length}:a:0`] : []),
          "-t",
          totalDurationSec.toFixed(2),
        );
      }
    }

    ffmpegArgs.push(
      "-c:v",
      "libx264",
      "-preset",
      preset,
      "-crf",
      "23",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-b:a",
      "128k",
      "-ar",
      "44100",
      "-ac",
      "2",
      "-movflags",
      "+faststart",
      "-threads",
      "0",
      renderTarget,
    );

    await runFfmpeg(ffmpegArgs, timeoutMs, opts.signal);

    if (includeTeacherNa) {
      const actualMainDur = Math.max(1, probeFileDurationSec(mainPartPath) || totalDurationSec);
      const intervals: Array<{ start: number; end: number }> = [];
      let cursor = 0;
      while (cursor < actualMainDur - 0.5) {
        const remaining = actualMainDur - cursor;
        if (remaining <= TEACHER_NA_INTERVAL_SEC + 8) {
          intervals.push({ start: cursor, end: actualMainDur });
          break;
        }
        intervals.push({ start: cursor, end: cursor + TEACHER_NA_INTERVAL_SEC });
        cursor += TEACHER_NA_INTERVAL_SEC;
      }
      if (intervals.length === 0) {
        intervals.push({ start: 0, end: actualMainDur });
      }

      const timelineParts: string[] = [];

      // Split cartoon & generate animated Teacher Na 16:9 explanation break after each 30s chunk
      for (let i = 0; i < intervals.length; i++) {
        const iv = intervals[i];
        let cartoonPiecePath = mainPartPath;

        if (intervals.length > 1) {
          cartoonPiecePath = path.join(workDir, `cartoon_piece_${i}.mp4`);
          await runFfmpeg(
            [
              "-hide_banner",
              "-loglevel",
              "error",
              "-y",
              "-ss",
              iv.start.toFixed(2),
              "-t",
              Math.max(0.5, iv.end - iv.start).toFixed(2),
              "-i",
              mainPartPath,
              "-c:v",
              "libx264",
              "-preset",
              "ultrafast",
              "-crf",
              "22",
              "-pix_fmt",
              "yuv420p",
              "-c:a",
              "aac",
              "-b:a",
              "128k",
              "-ar",
              "44100",
              "-ac",
              "2",
              cartoonPiecePath,
            ],
            90_000,
            opts.signal,
          );
        }
        timelineParts.push(cartoonPiecePath);

        const chunkCues = opts.cues.filter(
          (c) => c.endSec >= iv.start - 1 && c.startSec <= iv.end + 1,
        );
        const teacherPartPath = path.join(workDir, `teacher_piece_${i}.mp4`);
        const ok = await renderTeacherNaSegment({
          workDir,
          segTag: String(i),
          geom,
          title: opts.title,
          lang: opts.lang || "en",
          cues: chunkCues.length > 0 ? chunkCues : opts.cues,
          winStartSec: iv.start,
          winEndSec: iv.end,
          outPath: teacherPartPath,
          signal: opts.signal,
        });
        if (ok) {
          timelineParts.push(teacherPartPath);
        }
      }

      if (timelineParts.length <= 1) {
        fs.renameSync(mainPartPath, outPath);
      } else {
        const catInputs: string[] = [];
        const normFilters: string[] = [];
        const concatPairs: string[] = [];

        timelineParts.forEach((p, idx) => {
          catInputs.push("-i", p);
          normFilters.push(`[${idx}:v]setsar=1,format=yuv420p,fps=30[v${idx}]`);
          normFilters.push(`[${idx}:a]aformat=sample_rates=44100:channel_layouts=stereo[a${idx}]`);
          concatPairs.push(`[v${idx}][a${idx}]`);
        });

        normFilters.push(
          `${concatPairs.join("")}concat=n=${timelineParts.length}:v=1:a=1[v][a]`,
        );

        await runFfmpeg(
          [
            "-hide_banner",
            "-loglevel",
            "error",
            "-y",
            ...catInputs,
            "-filter_complex",
            normFilters.join(";"),
            "-map",
            "[v]",
            "-map",
            "[a]",
            "-c:v",
            "libx264",
            "-preset",
            "ultrafast",
            "-crf",
            "23",
            "-pix_fmt",
            "yuv420p",
            "-c:a",
            "aac",
            "-b:a",
            "128k",
            "-ar",
            "44100",
            "-ac",
            "2",
            "-movflags",
            "+faststart",
            "-threads",
            "0",
            outPath,
          ],
          timeoutMs,
          opts.signal,
        );
      }
    }

    if (!fs.existsSync(outPath) || fs.statSync(outPath).size < 1024) {
      throw new Error("EMPTY_OUTPUT");
    }

    return {
      filePath: outPath,
      downloadName: sanitizeDownloadFilename(
        opts.title,
        fallbackStart,
        totalDurationSec,
        opts.fullEpisode,
        layout,
      ),
      cleanup,
    };
  } catch (err) {
    cleanup();
    throw err;
  } finally {
    activeExportCount = Math.max(0, activeExportCount - 1);
  }
}
