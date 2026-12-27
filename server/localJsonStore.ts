import fs from "node:fs";
import path from "node:path";

/**
 * Storage adapter contract for server-side key/value & JSON state stores.
 * Keeping read/write operations behind this interface allows migrating local
 * HMAC-protected JSON stores to Firestore or Redis later without changing API routes.
 */
export interface JsonStorageAdapter<T> {
  readonly name: string;
  readonly location: string;
  read(): T | null;
  write(data: T): boolean;
  exists(): boolean;
}

export function isPathInsideDirectory(candidatePath: string, baseDir: string): boolean {
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(candidatePath);
  return resolvedTarget.startsWith(`${resolvedBase}${path.sep}`);
}

export function createAtomicJsonFileAdapter<T>(options: {
  name: string;
  baseDir: string;
  fileName: string;
}): JsonStorageAdapter<T> {
  const baseDir = path.resolve(options.baseDir);
  const filePath = path.resolve(baseDir, options.fileName);

  if (!isPathInsideDirectory(filePath, baseDir)) {
    throw new Error(`Storage path escapes base directory for adapter: ${options.name}`);
  }

  return {
    name: options.name,
    location: filePath,

    exists(): boolean {
      try {
        return fs.existsSync(filePath);
      } catch {
        return false;
      }
    },

    read(): T | null {
      try {
        if (!fs.existsSync(filePath)) return null;
        const raw = fs.readFileSync(filePath, "utf8");
        return JSON.parse(raw) as T;
      } catch {
        return null;
      }
    },

    write(data: T): boolean {
      try {
        if (!fs.existsSync(baseDir)) {
          fs.mkdirSync(baseDir, { recursive: true, mode: 0o700 });
        }
        const tmp = `${filePath}.tmp.${process.pid}.${Date.now()}`;
        fs.writeFileSync(tmp, JSON.stringify(data), { encoding: "utf8", mode: 0o600 });
        fs.renameSync(tmp, filePath);
        return true;
      } catch {
        return false;
      }
    },
  };
}
