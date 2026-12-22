import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32Buffer(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC32_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function toDosTimeDate(date: Date): { dosTime: number; dosDate: number } {
  const year = Math.max(1980, date.getFullYear());
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const seconds = Math.floor(date.getSeconds() / 2);
  const dosTime = (hours << 11) | (minutes << 5) | seconds;
  const dosDate = ((year - 1980) << 9) | (month << 5) | day;
  return { dosTime, dosDate };
}

const EXCLUDED_DIRS = new Set([
  "node_modules",
  "dist",
  "build",
  ".git",
  ".aistudio",
  ".cache",
  ".vite",
  "tmp",
]);

const EXCLUDED_FILES = new Set([
  ".env",
  ".env.local",
  ".env.production",
  ".env.development",
  ".DS_Store",
  "nearfa-app.zip",
  "DRAFT_firestore.rules",
]);

const SENSITIVE_DATA_FILES = new Set([
  "analytics-state.json",
  "progress-vault.json",
  "support-chat.json",
  "subscriptions.json",
  "story-reports.json",
  "community-stories.json",
  "banned-authors.json",
  "leaderboard-state.json",
  "quick-credentials.json",
  "email-accounts.json",
  "security-audit.jsonl",
  "security-audit.json",
  ".session-secret.key",
]);

function isSensitiveExportFile(relPath: string, fileName: string): boolean {
  const lower = fileName.toLowerCase();
  if (EXCLUDED_FILES.has(fileName) || lower.startsWith(".env")) return true;
  if (
    lower.endsWith(".log") ||
    lower.endsWith(".jsonl") ||
    lower.endsWith(".key") ||
    lower.endsWith(".pem") ||
    lower.endsWith(".p12")
  ) {
    return true;
  }
  if (lower.includes("service-account") || lower.includes("credentials")) return true;
  if (relPath.startsWith("data/") && SENSITIVE_DATA_FILES.has(fileName)) return true;
  return false;
}

const ALREADY_COMPRESSED_EXTS = new Set([
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".gif",
  ".mp3",
  ".mp4",
  ".webm",
  ".ogg",
  ".zip",
  ".gz",
  ".woff",
  ".woff2",
  ".glb",
]);

function collectProjectFiles(rootDir: string): Array<{ absPath: string; relPath: string; mtime: Date }> {
  const entries: Array<{ absPath: string; relPath: string; mtime: Date }> = [];
  const resolvedRoot = path.resolve(rootDir);

  const walk = (dir: string, relBase: string) => {
    const items = fs.readdirSync(dir, { withFileTypes: true });
    items.sort((a, b) => a.name.localeCompare(b.name));
    for (const item of items) {
      if (item.isSymbolicLink()) continue;
      if (item.isDirectory()) {
        if (EXCLUDED_DIRS.has(item.name)) continue;
        const nextAbs = path.resolve(dir, item.name);
        if (!nextAbs.startsWith(`${resolvedRoot}${path.sep}`)) continue;
        const nextRel = relBase ? `${relBase}/${item.name}` : item.name;
        walk(nextAbs, nextRel);
      } else if (item.isFile()) {
        const absPath = path.resolve(dir, item.name);
        if (!absPath.startsWith(`${resolvedRoot}${path.sep}`)) continue;
        const relPath = relBase ? `${relBase}/${item.name}` : item.name;
        if (isSensitiveExportFile(relPath, item.name)) continue;
        const stat = fs.statSync(absPath);
        entries.push({ absPath, relPath, mtime: stat.mtime });
      }
    }
  };

  walk(resolvedRoot, "");
  return entries;
}

interface CentralEntry {
  nameBuf: Buffer;
  crc: number;
  compSize: number;
  uncompSize: number;
  method: number;
  dosTime: number;
  dosDate: number;
  offset: number;
}

function writeAll(fd: number, buf: Buffer): void {
  let offset = 0;
  while (offset < buf.length) {
    const written = fs.writeSync(fd, buf, offset, buf.length - offset);
    offset += written;
  }
}

function buildZipFileOnDisk(rootDir: string, outZipPath: string): string {
  const tmpZipPath = `${outZipPath}.tmp-${process.pid}-${Date.now()}`;
  const files = collectProjectFiles(rootDir);
  const centralEntries: CentralEntry[] = [];
  const fd = fs.openSync(tmpZipPath, "w");
  let offset = 0;

  try {
    for (const file of files) {
      const raw = fs.readFileSync(file.absPath);
      const ext = path.extname(file.relPath).toLowerCase();
      const useStore =
        raw.length === 0 ||
        ALREADY_COMPRESSED_EXTS.has(ext) ||
        raw.length > 25 * 1024 * 1024;
      const compressed = useStore ? raw : zlib.deflateRawSync(raw, { level: 3 });
      const method = useStore ? 0 : 8;
      const crc = crc32Buffer(raw);
      const { dosTime, dosDate } = toDosTimeDate(file.mtime);
      const nameBuf = Buffer.from(`nearfa-app/${file.relPath}`, "utf8");

      const localHeader = Buffer.alloc(30);
      localHeader.writeUInt32LE(0x04034b50, 0);
      localHeader.writeUInt16LE(20, 4);
      localHeader.writeUInt16LE(0x0800, 6);
      localHeader.writeUInt16LE(method, 8);
      localHeader.writeUInt16LE(dosTime, 10);
      localHeader.writeUInt16LE(dosDate, 12);
      localHeader.writeUInt32LE(crc, 14);
      localHeader.writeUInt32LE(compressed.length, 18);
      localHeader.writeUInt32LE(raw.length, 22);
      localHeader.writeUInt16LE(nameBuf.length, 26);
      localHeader.writeUInt16LE(0, 28);

      writeAll(fd, localHeader);
      writeAll(fd, nameBuf);
      if (compressed.length > 0) {
        writeAll(fd, compressed);
      }

      centralEntries.push({
        nameBuf,
        crc,
        compSize: compressed.length,
        uncompSize: raw.length,
        method,
        dosTime,
        dosDate,
        offset,
      });

      offset += localHeader.length + nameBuf.length + compressed.length;
    }

    const centralDirOffset = offset;
    let centralDirSize = 0;

    for (const entry of centralEntries) {
      const cdHeader = Buffer.alloc(46);
      cdHeader.writeUInt32LE(0x02014b50, 0);
      cdHeader.writeUInt16LE(20, 4);
      cdHeader.writeUInt16LE(20, 6);
      cdHeader.writeUInt16LE(0x0800, 8);
      cdHeader.writeUInt16LE(entry.method, 10);
      cdHeader.writeUInt16LE(entry.dosTime, 12);
      cdHeader.writeUInt16LE(entry.dosDate, 14);
      cdHeader.writeUInt32LE(entry.crc, 16);
      cdHeader.writeUInt32LE(entry.compSize, 20);
      cdHeader.writeUInt32LE(entry.uncompSize, 24);
      cdHeader.writeUInt16LE(entry.nameBuf.length, 28);
      cdHeader.writeUInt16LE(0, 30);
      cdHeader.writeUInt16LE(0, 32);
      cdHeader.writeUInt16LE(0, 34);
      cdHeader.writeUInt16LE(0, 36);
      cdHeader.writeUInt32LE(0, 38);
      cdHeader.writeUInt32LE(entry.offset, 42);

      writeAll(fd, cdHeader);
      writeAll(fd, entry.nameBuf);
      centralDirSize += cdHeader.length + entry.nameBuf.length;
    }

    const eocd = Buffer.alloc(22);
    eocd.writeUInt32LE(0x06054b50, 0);
    eocd.writeUInt16LE(0, 4);
    eocd.writeUInt16LE(0, 6);
    eocd.writeUInt16LE(centralEntries.length, 8);
    eocd.writeUInt16LE(centralEntries.length, 10);
    eocd.writeUInt32LE(centralDirSize, 12);
    eocd.writeUInt32LE(centralDirOffset, 16);
    eocd.writeUInt16LE(0, 20);
    writeAll(fd, eocd);
  } finally {
    fs.closeSync(fd);
  }

  fs.renameSync(tmpZipPath, outZipPath);
  return outZipPath;
}

const CACHE_TTL_MS = 10 * 60 * 1000;
let lastBuiltAt = 0;
let cachedZipPath = "";
let inflightBuild: Promise<string> | null = null;

export async function ensureAppZipArchive(rootDir: string): Promise<string> {
  const targetPath = path.join(os.tmpdir(), "nearfa-app.zip");
  const now = Date.now();
  if (
    cachedZipPath &&
    now - lastBuiltAt < CACHE_TTL_MS &&
    fs.existsSync(cachedZipPath)
  ) {
    return cachedZipPath;
  }
  if (inflightBuild) return inflightBuild;

  inflightBuild = Promise.resolve()
    .then(() => {
      const built = buildZipFileOnDisk(rootDir, targetPath);
      cachedZipPath = built;
      lastBuiltAt = Date.now();
      return built;
    })
    .finally(() => {
      inflightBuild = null;
    });

  return inflightBuild;
}
