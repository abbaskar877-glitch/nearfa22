import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import {
  getPackedFileMtimeMs,
  hasPackedFile,
  listPackedDirEntries,
  readPackedBuffer,
} from "./dataPack.ts";

export function resolveCompressedPath(filePath: string): string | null {
  if (fs.existsSync(`${filePath}.br`)) return `${filePath}.br`;
  if (fs.existsSync(`${filePath}.gz`)) return `${filePath}.gz`;
  if (fs.existsSync(filePath)) return filePath;
  return null;
}

export function existsCompressed(filePath: string): boolean {
  if (resolveCompressedPath(filePath) !== null) return true;
  return (
    hasPackedFile(`${filePath}.br`) ||
    hasPackedFile(`${filePath}.gz`) ||
    hasPackedFile(filePath)
  );
}

export function getCompressedMtimeMs(filePath: string): number | null {
  const actual = resolveCompressedPath(filePath);
  if (actual) {
    try {
      return fs.statSync(actual).mtimeMs;
    } catch {
      return null;
    }
  }
  return (
    getPackedFileMtimeMs(`${filePath}.br`) ??
    getPackedFileMtimeMs(`${filePath}.gz`) ??
    getPackedFileMtimeMs(filePath)
  );
}

export function readBufferCompressed(filePath: string): Buffer | null {
  const actual = resolveCompressedPath(filePath);
  if (actual) {
    const raw = fs.readFileSync(actual);
    if (actual.endsWith(".br")) {
      return zlib.brotliDecompressSync(raw);
    }
    if (actual.endsWith(".gz")) {
      return zlib.gunzipSync(raw);
    }
    return raw;
  }

  const packedBr = readPackedBuffer(`${filePath}.br`);
  if (packedBr !== null) {
    return zlib.brotliDecompressSync(packedBr);
  }
  const packedGz = readPackedBuffer(`${filePath}.gz`);
  if (packedGz !== null) {
    return zlib.gunzipSync(packedGz);
  }
  return readPackedBuffer(filePath);
}

export function readTextCompressed(filePath: string): string | null {
  const buf = readBufferCompressed(filePath);
  return buf ? buf.toString("utf8") : null;
}

export function readJsonCompressed<T>(filePath: string): T | null {
  try {
    const text = readTextCompressed(filePath);
    if (text === null) return null;
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

export function readJsonCompressedStrict<T>(filePath: string): T {
  const text = readTextCompressed(filePath);
  if (text === null) {
    throw new Error(`Compressed/plain file not found: ${filePath}`);
  }
  return JSON.parse(text) as T;
}

export function writeJsonCompressed(
  filePath: string,
  data: unknown,
  quality = 5,
): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const payload = Buffer.from(JSON.stringify(data), "utf8");
  const compressed = zlib.brotliCompressSync(payload, {
    params: {
      [zlib.constants.BROTLI_PARAM_MODE]: zlib.constants.BROTLI_MODE_TEXT,
      [zlib.constants.BROTLI_PARAM_QUALITY]: quality,
    },
  });
  const brPath = `${filePath}.br`;
  const tmpPath = `${brPath}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(tmpPath, compressed);
  fs.renameSync(tmpPath, brPath);
  if (fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
    } catch {
      // ignore cleanup error
    }
  }
}

export function listJsonEntries(dirPath: string): string[] {
  const names = new Set<string>();
  const addEntry = (entry: string) => {
    if (entry.endsWith(".json.br")) {
      names.add(entry.slice(0, -3));
    } else if (entry.endsWith(".json.gz")) {
      names.add(entry.slice(0, -3));
    } else if (entry.endsWith(".json")) {
      names.add(entry);
    }
  };
  if (fs.existsSync(dirPath)) {
    for (const entry of fs.readdirSync(dirPath)) {
      addEntry(entry);
    }
  }
  for (const entry of listPackedDirEntries(dirPath)) {
    addEntry(entry);
  }
  return Array.from(names).sort();
}
