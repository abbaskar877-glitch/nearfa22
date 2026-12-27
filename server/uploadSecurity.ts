import { recordSecurityEvent } from "./securityAudit.ts";

const BLOCKED_EXTENSIONS = new Set([
  "exe",
  "dll",
  "bat",
  "cmd",
  "com",
  "sh",
  "bash",
  "zsh",
  "ps1",
  "vbs",
  "vbe",
  "hta",
  "js",
  "mjs",
  "cjs",
  "jsx",
  "ts",
  "tsx",
  "html",
  "htm",
  "xhtml",
  "svg",
  "svgz",
  "php",
  "phtml",
  "py",
  "rb",
  "pl",
  "jar",
  "war",
  "class",
  "msi",
  "scr",
  "pif",
  "apk",
  "ipa",
  "dmg",
  "pkg",
  "app",
  "deb",
  "rpm",
  "elf",
  "bin",
  "iso",
  "jsp",
  "asp",
  "aspx",
]);

const ALLOWED_EXTENSIONS = new Set([
  "pdf",
  "docx",
  "txt",
  "md",
  "srt",
  "vtt",
  "csv",
  "json",
  "log",
  "png",
  "jpg",
  "jpeg",
  "webp",
  "gif",
  "mp3",
  "wav",
  "ogg",
  "m4a",
  "aac",
  "flac",
  "opus",
  "weba",
  "mp4",
  "webm",
  "mov",
  "mkv",
  "m4v",
  "avi",
]);

const BLOCKED_MIME_TYPES = new Set([
  "text/html",
  "application/xhtml+xml",
  "image/svg+xml",
  "text/javascript",
  "application/javascript",
  "application/x-javascript",
  "application/x-msdownload",
  "application/x-msdos-program",
  "application/x-executable",
  "application/x-elf",
  "application/x-sh",
  "application/x-shellscript",
  "application/x-httpd-php",
  "application/java-archive",
]);

const MAX_SIZE_BYTES_BY_EXT: Record<string, number> = {
  png: 25 * 1024 * 1024,
  jpg: 25 * 1024 * 1024,
  jpeg: 25 * 1024 * 1024,
  webp: 25 * 1024 * 1024,
  gif: 25 * 1024 * 1024,
  txt: 25 * 1024 * 1024,
  md: 25 * 1024 * 1024,
  srt: 25 * 1024 * 1024,
  vtt: 25 * 1024 * 1024,
  csv: 25 * 1024 * 1024,
  json: 25 * 1024 * 1024,
  log: 25 * 1024 * 1024,
  pdf: 150 * 1024 * 1024,
  docx: 100 * 1024 * 1024,
};

function getExt(fileName: string): string {
  const clean = fileName.trim().toLowerCase();
  const base = clean.split(/[/\\]/).pop() || clean;
  const idx = base.lastIndexOf(".");
  if (idx <= 0 || idx === base.length - 1) return "";
  return base.slice(idx + 1).replace(/[^a-z0-9]/g, "");
}

function hasExecutableOrMarkupMagic(buf: Buffer): string | null {
  if (buf.length >= 2 && buf[0] === 0x4d && buf[1] === 0x5a) return "pe-executable"; // MZ
  if (buf.length >= 4 && buf[0] === 0x7f && buf[1] === 0x45 && buf[2] === 0x4c && buf[3] === 0x46) {
    return "elf-executable";
  }
  if (buf.length >= 4) {
    const magic32 = buf.readUInt32BE(0);
    if (
      magic32 === 0xfeedface ||
      magic32 === 0xfeedfacf ||
      magic32 === 0xcafebabe ||
      magic32 === 0xcefaedfe ||
      magic32 === 0xcffaedfe
    ) {
      return "macho-or-class-executable";
    }
  }
  if (buf.length >= 2 && buf[0] === 0x23 && buf[1] === 0x21) return "shell-shebang"; // #!

  const headText = buf.subarray(0, Math.min(buf.length, 512)).toString("utf8").trimStart().toLowerCase();
  if (
    headText.startsWith("<!doctype html") ||
    headText.startsWith("<html") ||
    headText.startsWith("<script") ||
    headText.startsWith("<svg") ||
    (headText.startsWith("<?xml") && headText.includes("<svg"))
  ) {
    return "active-html-or-svg-markup";
  }
  return null;
}

function matchesExpectedMagic(ext: string, buf: Buffer): boolean {
  if (buf.length < 4) return false;
  switch (ext) {
    case "pdf":
      return buf.subarray(0, Math.min(buf.length, 1024)).includes(Buffer.from("%PDF-"));
    case "docx":
      return (
        buf[0] === 0x50 &&
        buf[1] === 0x4b &&
        ((buf[2] === 0x03 && buf[3] === 0x04) || (buf[2] === 0x05 && buf[3] === 0x06))
      );
    case "png":
      return (
        buf.length >= 8 &&
        buf[0] === 0x89 &&
        buf[1] === 0x50 &&
        buf[2] === 0x4e &&
        buf[3] === 0x47 &&
        buf[4] === 0x0d &&
        buf[5] === 0x0a &&
        buf[6] === 0x1a &&
        buf[7] === 0x0a
      );
    case "jpg":
    case "jpeg":
      return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    case "gif": {
      const sig = buf.subarray(0, 6).toString("ascii");
      return sig === "GIF87a" || sig === "GIF89a";
    }
    case "webp":
      return (
        buf.length >= 12 &&
        buf.subarray(0, 4).toString("ascii") === "RIFF" &&
        buf.subarray(8, 12).toString("ascii") === "WEBP"
      );
    case "wav":
      return (
        buf.length >= 12 &&
        buf.subarray(0, 4).toString("ascii") === "RIFF" &&
        buf.subarray(8, 12).toString("ascii") === "WAVE"
      );
    case "ogg":
    case "opus":
      return buf.subarray(0, 4).toString("ascii") === "OggS";
    case "flac":
      return buf.subarray(0, 4).toString("ascii") === "fLaC";
    case "mp4":
    case "m4a":
    case "m4v":
    case "mov":
      return buf.length >= 12 && buf.subarray(4, 8).toString("ascii") === "ftyp";
    case "webm":
    case "mkv":
    case "weba":
      return buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3;
    case "mp3":
      return (
        buf.subarray(0, 3).toString("ascii") === "ID3" ||
        (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0)
      );
    case "avi":
      return (
        buf.length >= 12 &&
        buf.subarray(0, 4).toString("ascii") === "RIFF" &&
        buf.subarray(8, 12).toString("ascii") === "AVI "
      );
    default:
      return true;
  }
}

export function validateUploadedFileSecurity(params: {
  fileName: string;
  mimeType?: string;
  fileSizeBytes?: number;
  buffer?: Buffer;
  ip?: string;
  uid?: string;
  path?: string;
}): { ok: true } | { ok: false; status: number; code: string; error: string } {
  const cleanMime = (params.mimeType || "").split(";")[0].trim().toLowerCase();
  const ext = getExt(params.fileName || "");
  const size = params.buffer?.length ?? params.fileSizeBytes ?? 0;

  const deny = (status: number, code: string, error: string, detail: string) => {
    recordSecurityEvent(
      {
        type: "UPLOAD_BLOCKED",
        severity: status === 415 ? "high" : "medium",
        ip: params.ip,
        uid: params.uid,
        path: params.path,
        detail: `${code}:${ext || "noext"}:${detail}`,
      },
      { throttleKey: `upload-blk:${params.ip || "unk"}:${code}`, throttleMs: 10_000 },
    );
    return { ok: false as const, status, code, error };
  };

  if (cleanMime && BLOCKED_MIME_TYPES.has(cleanMime)) {
    return deny(
      415,
      "BLOCKED_MIME",
      "نوع الملف المرفوع غير مسموح به لأسباب أمنية.",
      cleanMime,
    );
  }

  if (ext && BLOCKED_EXTENSIONS.has(ext)) {
    return deny(
      415,
      "BLOCKED_EXTENSION",
      "امتداد الملف غير مسموح به لأسباب أمنية.",
      "disallowed-ext",
    );
  }

  if (ext && !ALLOWED_EXTENSIONS.has(ext)) {
    return deny(
      415,
      "UNSUPPORTED_EXTENSION",
      "صيغة الملف غير مدعومة حالياً. الصيغ المسموحة تشمل PDF وDOCX والنصوص والصور والصوت والفيديو.",
      "unsupported-ext",
    );
  }

  const maxForExt = ext ? MAX_SIZE_BYTES_BY_EXT[ext] : undefined;
  if (maxForExt && size > maxForExt) {
    return deny(
      413,
      "FILE_TOO_LARGE",
      `حجم الملف يتجاوز الحد المسموح لهذا النوع (${Math.round(maxForExt / (1024 * 1024))} ميجابايت).`,
      `size=${size}`,
    );
  }

  if (params.buffer && params.buffer.length > 0) {
    const danger = hasExecutableOrMarkupMagic(params.buffer);
    if (danger) {
      return deny(
        415,
        "DANGEROUS_CONTENT_SIGNATURE",
        "تم رفض الملف لأن محتواه الفعلي يحتوي توقيعاً غير آمن.",
        danger,
      );
    }

    if (ext && !matchesExpectedMagic(ext, params.buffer)) {
      return deny(
        415,
        "MIME_MAGIC_MISMATCH",
        "محتوى الملف لا يطابق امتداده المعلن. يرجى رفع ملف سليم.",
        "magic-mismatch",
      );
    }
  }

  return { ok: true };
}
