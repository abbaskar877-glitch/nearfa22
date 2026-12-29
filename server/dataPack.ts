import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "..", "data");
const CURRICULUM_DIR = path.resolve(__dirname, "..", "curriculum-data");
const PACK_MAGIC = "NFPK";

interface PackEntryRef {
  packPath: string;
  offset: number;
  length: number;
  mtimeMs: number;
  isRawFile?: boolean;
}

interface PackIndexState {
  initialized: boolean;
  entries: Map<string, PackEntryRef>;
  prefixes: Set<string>;
}

const state: PackIndexState = {
  initialized: false,
  entries: new Map(),
  prefixes: new Set(),
};

function normalizeRel(absOrRelPath: string): string {
  const rel = path.isAbsolute(absOrRelPath)
    ? path.relative(DATA_DIR, absOrRelPath)
    : absOrRelPath;
  return rel.replace(/\\/g, "/").replace(/^\/+/, "");
}

function registerPrefixes(relPath: string): void {
  const parts = relPath.split("/");
  for (let i = 1; i < parts.length; i++) {
    state.prefixes.add(parts.slice(0, i).join("/"));
  }
}

function loadPackFile(packPath: string): void {
  let fd: number | null = null;
  try {
    const stat = fs.statSync(packPath);
    fd = fs.openSync(packPath, "r");
    const head = Buffer.alloc(8);
    if (fs.readSync(fd, head, 0, 8, 0) !== 8) return;
    if (head.subarray(0, 4).toString("ascii") !== PACK_MAGIC) return;
    const headerLen = head.readUInt32LE(4);
    if (headerLen <= 0 || headerLen > 16 * 1024 * 1024) return;
    const headerBuf = Buffer.alloc(headerLen);
    if (fs.readSync(fd, headerBuf, 0, headerLen, 8) !== headerLen) return;
    const parsed = JSON.parse(headerBuf.toString("utf8")) as {
      v?: number;
      entries?: Record<string, [number, number]>;
    };
    if (!parsed || typeof parsed.entries !== "object" || !parsed.entries) return;
    const payloadStart = 8 + headerLen;
    for (const [key, range] of Object.entries(parsed.entries)) {
      if (!Array.isArray(range) || range.length !== 2) continue;
      const offset = Number(range[0]);
      const length = Number(range[1]);
      if (!Number.isFinite(offset) || !Number.isFinite(length) || offset < 0 || length < 0) {
        continue;
      }
      const normKey = normalizeRel(key);
      state.entries.set(normKey, {
        packPath,
        offset: payloadStart + offset,
        length,
        mtimeMs: stat.mtimeMs,
      });
      registerPrefixes(normKey);
    }
  } catch {
    // ignore corrupt/missing pack file
  } finally {
    if (fd !== null) {
      try {
        fs.closeSync(fd);
      } catch {
        // ignore close error
      }
    }
  }
}

function registerLooseDir(baseDir: string, currentDir = baseDir): void {
  if (!fs.existsSync(currentDir)) return;
  try {
    for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
      const fullPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        registerLooseDir(baseDir, fullPath);
      } else if (entry.isFile()) {
        if (/\.pack(\.\d+)?$/i.test(entry.name)) continue;
        const rel = path.relative(baseDir, fullPath).replace(/\\/g, "/").replace(/^\/+/, "");
        const stat = fs.statSync(fullPath);
        state.entries.set(rel, {
          packPath: fullPath,
          offset: 0,
          length: stat.size,
          mtimeMs: stat.mtimeMs,
          isRawFile: true,
        });
        registerPrefixes(rel);
      }
    }
  } catch {
    // ignore read dir errors
  }
}

function scanPacksInDir(dirPath: string): void {
  if (!fs.existsSync(dirPath)) return;
  try {
    const names = fs.readdirSync(dirPath).sort();
    for (const name of names) {
      if (/\.pack(\.\d+)?$/i.test(name)) {
        loadPackFile(path.join(dirPath, name));
      }
    }
  } catch {
    // ignore read dir errors
  }
}

function ensureInitialized(): void {
  if (state.initialized) return;
  state.initialized = true;
  scanPacksInDir(CURRICULUM_DIR);
  registerLooseDir(CURRICULUM_DIR);
  scanPacksInDir(DATA_DIR);
}

export function hasPackedFile(filePath: string): boolean {
  ensureInitialized();
  return state.entries.has(normalizeRel(filePath));
}

export function getPackedFileMtimeMs(filePath: string): number | null {
  ensureInitialized();
  const ref = state.entries.get(normalizeRel(filePath));
  return ref ? ref.mtimeMs : null;
}

export function hasPackedDir(dirPath: string): boolean {
  ensureInitialized();
  const prefix = normalizeRel(dirPath).replace(/\/+$/, "");
  return state.prefixes.has(prefix);
}

export function readPackedBuffer(filePath: string): Buffer | null {
  ensureInitialized();
  const ref = state.entries.get(normalizeRel(filePath));
  if (!ref) return null;
  if (ref.isRawFile) {
    try {
      return fs.readFileSync(ref.packPath);
    } catch {
      return null;
    }
  }
  if (ref.length === 0) return Buffer.alloc(0);
  let fd: number | null = null;
  try {
    fd = fs.openSync(ref.packPath, "r");
    const buf = Buffer.alloc(ref.length);
    const bytesRead = fs.readSync(fd, buf, 0, ref.length, ref.offset);
    if (bytesRead !== ref.length) return null;
    return buf;
  } catch {
    return null;
  } finally {
    if (fd !== null) {
      try {
        fs.closeSync(fd);
      } catch {
        // ignore close error
      }
    }
  }
}

export function listPackedDirEntries(dirPath: string): string[] {
  ensureInitialized();
  const prefix = normalizeRel(dirPath).replace(/\/+$/, "");
  const prefixSlash = prefix ? `${prefix}/` : "";
  const results: string[] = [];
  for (const key of state.entries.keys()) {
    if (!key.startsWith(prefixSlash)) continue;
    const rest = key.slice(prefixSlash.length);
    if (!rest || rest.includes("/")) continue;
    results.push(rest);
  }
  return results;
}

const namedPackCache = new Map<
  string,
  { entries: Map<string, { offset: number; length: number }>; packPath: string }
>();

function loadNamedPack(packFileName: string) {
  const cached = namedPackCache.get(packFileName);
  if (cached) return cached;
  const packPath = path.join(DATA_DIR, packFileName);
  const map = new Map<string, { offset: number; length: number }>();
  if (!fs.existsSync(packPath)) {
    return null;
  }
  let fd: number | null = null;
  try {
    fd = fs.openSync(packPath, "r");
    const head = Buffer.alloc(8);
    if (fs.readSync(fd, head, 0, 8, 0) !== 8) return null;
    if (head.subarray(0, 4).toString("ascii") !== PACK_MAGIC) return null;
    const headerLen = head.readUInt32LE(4);
    if (headerLen <= 0 || headerLen > 16 * 1024 * 1024) return null;
    const headerBuf = Buffer.alloc(headerLen);
    if (fs.readSync(fd, headerBuf, 0, headerLen, 8) !== headerLen) return null;
    const parsed = JSON.parse(headerBuf.toString("utf8")) as {
      entries?: Record<string, [number, number]>;
    };
    const payloadStart = 8 + headerLen;
    if (parsed?.entries && typeof parsed.entries === "object") {
      for (const [k, r] of Object.entries(parsed.entries)) {
        if (Array.isArray(r) && r.length === 2) {
          map.set(k.replace(/\\/g, "/").replace(/^\/+/, ""), {
            offset: payloadStart + Number(r[0]),
            length: Number(r[1]),
          });
        }
      }
    }
    const loaded = { entries: map, packPath };
    namedPackCache.set(packFileName, loaded);
    return loaded;
  } catch {
    return null;
  } finally {
    if (fd !== null) {
      try {
        fs.closeSync(fd);
      } catch {
        // ignore close error
      }
    }
  }
}

export function readFromNamedPack(packFileName: string, entryKey: string): Buffer | null {
  const pack = loadNamedPack(packFileName);
  if (!pack) return null;
  const cleanKey = entryKey.replace(/\\/g, "/").replace(/^\/+/, "");
  const ref = pack.entries.get(cleanKey);
  if (!ref) return null;
  if (ref.length === 0) return Buffer.alloc(0);
  let fd: number | null = null;
  try {
    fd = fs.openSync(pack.packPath, "r");
    const buf = Buffer.alloc(ref.length);
    return fs.readSync(fd, buf, 0, ref.length, ref.offset) === ref.length ? buf : null;
  } catch {
    return null;
  } finally {
    if (fd !== null) {
      try {
        fs.closeSync(fd);
      } catch {
        // ignore close error
      }
    }
  }
}
