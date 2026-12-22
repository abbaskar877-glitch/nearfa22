import { PDFDocument } from "pdf-lib";

export interface PdfExportSegment {
  label: string;
  source: string;
  translation: string;
}

export interface PdfExportPayload {
  title: string;
  detectedLanguage: string;
  targetLanguageName: string;
  targetIsRtl: boolean;
  translatedText: string;
  segments: PdfExportSegment[];
  pageMeta?: {
    totalPages: number;
    startPage: number;
    endPage: number;
  };
  layout: "clean" | "bilingual";
}

// Crisp 200 DPI A4 canvas geometry (exact ISO A4 210x297mm proportion)
const PAGE_W = 1654;
const PAGE_H = 2339;
const A4_PT_W = 595.28;
const A4_PT_H = 841.89;

const MARGIN_X = 124;
const MARGIN_TOP = 132;
const MARGIN_BOTTOM = 128;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const CONTENT_BOTTOM = PAGE_H - MARGIN_BOTTOM;

const FONT_SANS = '"IBM Plex Sans Arabic", "Segoe UI", Tahoma, Arial, sans-serif';
const FONT_LATIN = '"IBM Plex Sans Arabic", system-ui, -apple-system, "Segoe UI", sans-serif';

const PALETTE = {
  paper: "#FFFFFF",
  ink: "#0F172A",
  body: "#1E293B",
  muted: "#64748B",
  subtle: "#94A3B8",
  rule: "#E2E8F0",
  ruleStrong: "#CBD5E1",
  surfaceSoft: "#F8FAFC",
  accent: "#0F172A",
  accentWarm: "#334155",
};

function hasArabicScript(text: string): boolean {
  return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(text);
}

function detectTextDirection(text: string, fallbackRtl: boolean): "rtl" | "ltr" {
  const rtlMatches = (text.match(/[\u0600-\u06FF\u0590-\u05FF]/g) || []).length;
  const ltrMatches = (text.match(/[A-Za-z\u00C0-\u024F\u0400-\u04FF\u3040-\u30FF\u4E00-\u9FFF]/g) || []).length;
  if (rtlMatches === 0 && ltrMatches === 0) return fallbackRtl ? "rtl" : "ltr";
  return rtlMatches >= ltrMatches ? "rtl" : "ltr";
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  font: string,
): string[] {
  ctx.font = font;
  const paragraphs = text.replace(/\r\n/g, "\n").split("\n");
  const lines: string[] = [];

  for (const rawPara of paragraphs) {
    const para = rawPara.trim();
    if (!para) {
      if (lines.length > 0 && lines[lines.length - 1] !== "") {
        lines.push("");
      }
      continue;
    }

    const words = para.split(/\s+/);
    let current = "";

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) {
          lines.push(current);
          current = "";
        }
        // Handle ultra-long single tokens (URLs, CJK blocks without spaces)
        if (ctx.measureText(word).width > maxWidth) {
          let chunk = "";
          for (const ch of Array.from(word)) {
            if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
              lines.push(chunk);
              chunk = ch;
            } else {
              chunk += ch;
            }
          }
          current = chunk;
        } else {
          current = word;
        }
      }
    }
    if (current) lines.push(current);
  }

  return lines;
}

function drawAlignedLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  xLeft: number,
  xRight: number,
  y: number,
  dir: "rtl" | "ltr",
  font: string,
  color: string,
) {
  ctx.save();
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.direction = dir;
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = dir === "rtl" ? "right" : "left";
  ctx.fillText(text, dir === "rtl" ? xRight : xLeft, y);
  ctx.restore();
}

function createPageCanvas(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement("canvas");
  canvas.width = PAGE_W;
  canvas.height = PAGE_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D unavailable");
  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(0, 0, PAGE_W, PAGE_H);
  return { canvas, ctx };
}

function drawTopAccentBar(ctx: CanvasRenderingContext2D, isFirstPage: boolean) {
  // Subtle publisher accent rule across top edge
  ctx.fillStyle = PALETTE.accent;
  ctx.fillRect(0, 0, PAGE_W, isFirstPage ? 14 : 6);
}

function drawRunningHeader(
  ctx: CanvasRenderingContext2D,
  title: string,
  targetIsRtl: boolean,
) {
  const headerY = 74;
  const shortTitle = title.length > 68 ? `${title.slice(0, 68)}…` : title;
  const titleDir = detectTextDirection(shortTitle, targetIsRtl);
  drawAlignedLine(
    ctx,
    shortTitle,
    MARGIN_X,
    PAGE_W - MARGIN_X,
    headerY,
    titleDir,
    `500 22px ${FONT_SANS}`,
    PALETTE.muted,
  );
  drawAlignedLine(
    ctx,
    "نيرفا · المترجم الشامل",
    MARGIN_X,
    PAGE_W - MARGIN_X,
    headerY,
    titleDir === "rtl" ? "ltr" : "rtl",
    `500 20px ${FONT_SANS}`,
    PALETTE.subtle,
  );
  ctx.strokeStyle = PALETTE.rule;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(MARGIN_X, headerY + 22);
  ctx.lineTo(PAGE_W - MARGIN_X, headerY + 22);
  ctx.stroke();
}

function drawRunningFooter(
  ctx: CanvasRenderingContext2D,
  pageNum: number,
  totalPages: number,
) {
  const ruleY = PAGE_H - 92;
  ctx.strokeStyle = PALETTE.rule;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(MARGIN_X, ruleY);
  ctx.lineTo(PAGE_W - MARGIN_X, ruleY);
  ctx.stroke();

  const textY = PAGE_H - 54;
  drawAlignedLine(
    ctx,
    `صفحة ${pageNum} من ${totalPages}`,
    MARGIN_X,
    PAGE_W - MARGIN_X,
    textY,
    "rtl",
    `600 21px ${FONT_SANS}`,
    PALETTE.muted,
  );
  drawAlignedLine(
    ctx,
    "Nearfa · Professional Translation Edition",
    MARGIN_X,
    PAGE_W - MARGIN_X,
    textY,
    "ltr",
    `400 19px ${FONT_LATIN}`,
    PALETTE.subtle,
  );
}

function drawEditorialCoverHeader(
  ctx: CanvasRenderingContext2D,
  payload: PdfExportPayload,
): number {
  let y = MARGIN_TOP;
  const docDir: "rtl" | "ltr" = payload.targetIsRtl ? "rtl" : "ltr";

  // Top quiet publisher kicker + date
  const today = new Date().toLocaleDateString("ar-IQ", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  drawAlignedLine(
    ctx,
    payload.layout === "bilingual"
      ? "نيرفا · إصدار الترجمة المزدوجة"
      : "نيرفا · إصدار الترجمة الاحترافية",
    MARGIN_X,
    PAGE_W - MARGIN_X,
    y,
    "rtl",
    `600 22px ${FONT_SANS}`,
    PALETTE.accentWarm,
  );
  drawAlignedLine(
    ctx,
    today,
    MARGIN_X,
    PAGE_W - MARGIN_X,
    y,
    "ltr",
    `400 20px ${FONT_SANS}`,
    PALETTE.muted,
  );

  y += 58;

  // Document Title (generous editorial display heading)
  const titleFont = `700 44px ${FONT_SANS}`;
  const titleText = (payload.title || "مستند مترجم").trim();
  const titleDir = detectTextDirection(titleText, payload.targetIsRtl);
  const titleLines = wrapTextLines(ctx, titleText, CONTENT_W, titleFont).slice(0, 3);
  for (const line of titleLines) {
    drawAlignedLine(ctx, line, MARGIN_X, PAGE_W - MARGIN_X, y, titleDir, titleFont, PALETTE.ink);
    y += 60;
  }

  // Metadata summary bar (clean unboxed typographic line)
  const metaParts: string[] = [];
  if (payload.detectedLanguage) metaParts.push(`اللغة الأصلية: ${payload.detectedLanguage}`);
  if (payload.targetLanguageName) metaParts.push(`إلى: ${payload.targetLanguageName}`);
  if (payload.pageMeta) {
    metaParts.push(
      `صفحات ${payload.pageMeta.startPage}–${payload.pageMeta.endPage} من أصل ${payload.pageMeta.totalPages}`,
    );
  }
  if (payload.segments.length > 1) {
    metaParts.push(`${payload.segments.length} مقاطع`);
  }

  const metaLine = metaParts.join("   ·   ");
  const metaFont = `400 22px ${FONT_SANS}`;
  const metaLines = wrapTextLines(ctx, metaLine, CONTENT_W, metaFont);
  y += 6;
  for (const ml of metaLines) {
    drawAlignedLine(ctx, ml, MARGIN_X, PAGE_W - MARGIN_X, y, "rtl", metaFont, PALETTE.muted);
    y += 34;
  }

  // Crisp double-tone divider under header
  y += 14;
  ctx.fillStyle = PALETTE.accent;
  ctx.fillRect(docDir === "rtl" ? PAGE_W - MARGIN_X - 110 : MARGIN_X, y, 110, 4);
  ctx.fillStyle = PALETTE.rule;
  ctx.fillRect(MARGIN_X, y + 3, CONTENT_W, 1.5);

  return y + 54;
}

export async function generateProfessionalTranslationPdf(
  payload: PdfExportPayload,
): Promise<Uint8Array> {
  // Ensure IBM Plex Sans Arabic is fully ready before measuring/drawing text
  if (typeof document !== "undefined" && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const pages: Array<{ canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D }> = [];

  const startNewPage = (isFirst: boolean): { ctx: CanvasRenderingContext2D; y: number } => {
    const page = createPageCanvas();
    pages.push(page);
    drawTopAccentBar(page.ctx, isFirst);
    if (isFirst) {
      const nextY = drawEditorialCoverHeader(page.ctx, payload);
      return { ctx: page.ctx, y: nextY };
    }
    drawRunningHeader(page.ctx, payload.title || "مستند مترجم", payload.targetIsRtl);
    return { ctx: page.ctx, y: MARGIN_TOP + 22 };
  };

  let { ctx, y } = startNewPage(true);

  const ensureSpace = (needed: number) => {
    if (y + needed > CONTENT_BOTTOM) {
      const next = startNewPage(false);
      ctx = next.ctx;
      y = next.y;
    }
  };

  const targetDir: "rtl" | "ltr" = payload.targetIsRtl ? "rtl" : "ltr";
  const bodyFont = `400 29px ${FONT_SANS}`;
  const bodyLineHeight = 52;
  const labelFont = `600 22px ${FONT_SANS}`;

  if (payload.layout === "bilingual" && payload.segments.length > 0) {
    // Editorial Penguin-style Parallel Two-Column Layout!
    const colGap = 48;
    const colW = Math.floor((CONTENT_W - colGap) / 2);
    const leftColX1 = MARGIN_X;
    const leftColX2 = MARGIN_X + colW;
    const rightColX1 = MARGIN_X + colW + colGap;
    const rightColX2 = PAGE_W - MARGIN_X;
    const dividerX = MARGIN_X + colW + Math.floor(colGap / 2);

    const biSourceFont = `400 24px ${FONT_SANS}`;
    const biTargetFont = `400 26px ${FONT_SANS}`;
    const biLineH = 44;

    // Column Header Strip
    const drawColumnLabels = () => {
      ensureSpace(52);
      ctx.fillStyle = PALETTE.surfaceSoft;
      ctx.fillRect(MARGIN_X, y - 28, CONTENT_W, 44);
      ctx.strokeStyle = PALETTE.rule;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(MARGIN_X, y - 28, CONTENT_W, 44);

      if (payload.targetIsRtl) {
        drawAlignedLine(ctx, "الترجمة", rightColX1 + 14, rightColX2 - 14, y, "rtl", labelFont, PALETTE.ink);
        drawAlignedLine(ctx, "النص الأصلي", leftColX1 + 14, leftColX2 - 14, y, "rtl", labelFont, PALETTE.muted);
      } else {
        drawAlignedLine(ctx, "Original", leftColX1 + 14, leftColX2 - 14, y, "ltr", labelFont, PALETTE.muted);
        drawAlignedLine(ctx, "Translation", rightColX1 + 14, rightColX2 - 14, y, "ltr", labelFont, PALETTE.ink);
      }
      y += 44;
    };

    drawColumnLabels();

    for (let i = 0; i < payload.segments.length; i += 1) {
      const seg = payload.segments[i];
      const srcDir = detectTextDirection(seg.source || "", false);
      const tgtDir = detectTextDirection(seg.translation || "", payload.targetIsRtl);

      const srcLines = seg.source
        ? wrapTextLines(ctx, seg.source, colW - 12, biSourceFont)
        : [];
      const tgtLines = wrapTextLines(ctx, seg.translation, colW - 12, biTargetFont);
      const maxRows = Math.max(srcLines.length, tgtLines.length, 1);

      // Draw section marker before starting segment
      ensureSpace(95);
      if (seg.label) {
        drawAlignedLine(
          ctx,
          seg.label,
          MARGIN_X,
          PAGE_W - MARGIN_X,
          y,
          "rtl",
          `600 20px ${FONT_SANS}`,
          PALETTE.muted,
        );
        y += 32;
      }

      let rowIdx = 0;
      while (rowIdx < maxRows) {
        if (y + biLineH > CONTENT_BOTTOM) {
          const next = startNewPage(false);
          ctx = next.ctx;
          y = next.y;
          drawColumnLabels();
        }

        const blockStartY = y - 26;
        let drawnOnThisPage = 0;

        while (rowIdx < maxRows && y + biLineH <= CONTENT_BOTTOM) {
          const sLine = srcLines[rowIdx];
          const tLine = tgtLines[rowIdx];

          if (payload.targetIsRtl) {
            if (tLine) {
              drawAlignedLine(ctx, tLine, rightColX1 + 8, rightColX2 - 4, y, tgtDir, biTargetFont, PALETTE.body);
            }
            if (sLine) {
              drawAlignedLine(ctx, sLine, leftColX1 + 4, leftColX2 - 8, y, srcDir, biSourceFont, PALETTE.muted);
            }
          } else {
            if (sLine) {
              drawAlignedLine(ctx, sLine, leftColX1 + 4, leftColX2 - 8, y, srcDir, biSourceFont, PALETTE.muted);
            }
            if (tLine) {
              drawAlignedLine(ctx, tLine, rightColX1 + 8, rightColX2 - 4, y, tgtDir, biTargetFont, PALETTE.body);
            }
          }

          y += biLineH;
          rowIdx += 1;
          drawnOnThisPage += 1;
        }

        // Draw subtle vertical hairline divider between columns for this page slice
        if (drawnOnThisPage > 0) {
          ctx.strokeStyle = PALETTE.rule;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(dividerX, blockStartY);
          ctx.lineTo(dividerX, y - 16);
          ctx.stroke();
        }
      }

      // Segment separator hairline
      if (i < payload.segments.length - 1) {
        y += 10;
        if (y < CONTENT_BOTTOM - 20) {
          ctx.strokeStyle = PALETTE.rule;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(MARGIN_X, y);
          ctx.lineTo(PAGE_W - MARGIN_X, y);
          ctx.stroke();
        }
        y += 38;
      }
    }
  } else {
    // Clean Editorial Single-Column Reading Edition
    const useSegments = payload.segments.length > 1;
    if (useSegments) {
      for (let i = 0; i < payload.segments.length; i += 1) {
        const seg = payload.segments[i];
        const segDir = detectTextDirection(seg.translation, payload.targetIsRtl);
        const lines = wrapTextLines(ctx, seg.translation, CONTENT_W, bodyFont);

        // Avoid orphaned section header at page bottom
        ensureSpace(seg.label ? 120 : 60);

        if (seg.label) {
          // Crisp editorial section heading
          drawAlignedLine(
            ctx,
            seg.label,
            MARGIN_X,
            PAGE_W - MARGIN_X,
            y,
            hasArabicScript(seg.label) ? "rtl" : targetDir,
            labelFont,
            PALETTE.muted,
          );
          y += 14;
          ctx.strokeStyle = PALETTE.rule;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(MARGIN_X, y);
          ctx.lineTo(PAGE_W - MARGIN_X, y);
          ctx.stroke();
          y += 42;
        }

        for (const line of lines) {
          if (line === "") {
            y += 22;
            continue;
          }
          ensureSpace(bodyLineHeight);
          drawAlignedLine(ctx, line, MARGIN_X, PAGE_W - MARGIN_X, y, segDir, bodyFont, PALETTE.body);
          y += bodyLineHeight;
        }

        y += 26;
      }
    } else {
      const cleanText = payload.translatedText.trim();
      const textDir = detectTextDirection(cleanText, payload.targetIsRtl);
      const lines = wrapTextLines(ctx, cleanText, CONTENT_W, bodyFont);
      for (const line of lines) {
        if (line === "") {
          y += 24;
          continue;
        }
        ensureSpace(bodyLineHeight);
        drawAlignedLine(ctx, line, MARGIN_X, PAGE_W - MARGIN_X, y, textDir, bodyFont, PALETTE.body);
        y += bodyLineHeight;
      }
    }
  }

  // Stamp running footers with final page count
  const totalPages = pages.length;
  for (let i = 0; i < totalPages; i += 1) {
    drawRunningFooter(pages[i].ctx, i + 1, totalPages);
  }

  // Assemble genuine ISO A4 PDF binary with pdf-lib
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(payload.title || "Nearfa Translation");
  pdfDoc.setCreator("Nearfa Translator Studio");
  pdfDoc.setProducer("Nearfa");

  for (const pageObj of pages) {
    const dataUrl = pageObj.canvas.toDataURL("image/jpeg", 0.94);
    const jpegBytes = await fetch(dataUrl).then((r) => r.arrayBuffer());
    const img = await pdfDoc.embedJpg(jpegBytes);
    const pdfPage = pdfDoc.addPage([A4_PT_W, A4_PT_H]);
    pdfPage.drawImage(img, {
      x: 0,
      y: 0,
      width: A4_PT_W,
      height: A4_PT_H,
    });
  }

  return await pdfDoc.save();
}
