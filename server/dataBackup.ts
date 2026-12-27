import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import zlib from "node:zlib";
import { isPathInsideDirectory } from "./localJsonStore.ts";
import { signHmacDigest, verifyHmacDigest } from "./security.ts";
import { recordSecurityEvent } from "./securityAudit.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..");
const DEFAULT_DATA_DIR = path.resolve(PROJECT_ROOT, "data");
const DEFAULT_BACKUPS_DIR = path.resolve(PROJECT_ROOT, "backups");

export const MAX_RETAINED_BACKUPS = 7;
export const BACKUP_TARGETS = [
  "subscriptions.json",
  "course-active-devices.json",
  "daily-quotas.json",
  "security-audit.jsonl",
] as const;

const BACKUP_FILE_RE = /^nearfa-backup-\d{8}-\d{6}-[a-f0-9]{6}\.json\.gz$/;
const BACKUP_HMAC_PURPOSE = "data-backup-archive-v1";
const DEFAULT_INTERVAL_MS = 6 * 60 * 60_000; // Every 6 hours

interface BackupFileEntry {
  name: string;
  sizeBytes: number;
  sha256: string;
  contentBase64: string;
}

interface BackupManifest {
  version: 1;
  createdAt: string;
  reason: "manual" | "scheduled" | "test";
  files: BackupFileEntry[];
}

interface SignedBackupEnvelope {
  manifest: BackupManifest;
  signature: string;
}

export interface BackupSummary {
  fileName: string;
  createdAt: string;
  reason: "manual" | "scheduled" | "test";
  sizeBytes: number;
  fileCount: number;
  fileNames: string[];
  retainedCount: number;
  verified: boolean;
}

function sha256Hex(buf: Buffer): string {
  return crypto.createHash("sha256").update(buf).digest("hex");
}

function canonicalizeManifest(manifest: BackupManifest): string {
  const normalizedFiles = manifest.files
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((f) => `${f.name}:${f.sizeBytes}:${f.sha256}`);
  return `${manifest.version}|${manifest.createdAt}|${manifest.reason}|${normalizedFiles.join(",")}`;
}

function formatBackupTimestamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}-` +
    `${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}`
  );
}

function resolveSafeBackupPath(fileName: string, backupsDir: string): string | null {
  const cleanName = path.basename(fileName.trim());
  if (!BACKUP_FILE_RE.test(cleanName)) return null;
  const fullPath = path.resolve(backupsDir, cleanName);
  if (!isPathInsideDirectory(fullPath, backupsDir)) return null;
  return fullPath;
}

function pruneOldBackups(backupsDir: string, keep = MAX_RETAINED_BACKUPS): string[] {
  if (!fs.existsSync(backupsDir)) return [];
  const entries = fs
    .readdirSync(backupsDir)
    .filter((name) => BACKUP_FILE_RE.test(name))
    .sort()
    .reverse();

  const kept = entries.slice(0, keep);
  const toDelete = entries.slice(keep);
  for (const name of toDelete) {
    const target = resolveSafeBackupPath(name, backupsDir);
    if (!target) continue;
    try {
      fs.unlinkSync(target);
    } catch {
      // ignore cleanup errors
    }
  }
  return kept;
}

export function createDataBackup(options?: {
  reason?: "manual" | "scheduled" | "test";
  dataDir?: string;
  backupsDir?: string;
  keepCount?: number;
  allowEmpty?: boolean;
}): { ok: true; backup: BackupSummary } | { ok: false; error: string } {
  const reason = options?.reason ?? "manual";
  const dataDir = path.resolve(options?.dataDir ?? DEFAULT_DATA_DIR);
  const backupsDir = path.resolve(options?.backupsDir ?? DEFAULT_BACKUPS_DIR);
  const keepCount = Math.max(1, Math.min(30, Math.floor(options?.keepCount ?? MAX_RETAINED_BACKUPS)));

  try {
    const files: BackupFileEntry[] = [];
    for (const relName of BACKUP_TARGETS) {
      const sourcePath = path.resolve(dataDir, relName);
      if (!isPathInsideDirectory(sourcePath, dataDir)) continue;
      if (!fs.existsSync(sourcePath)) continue;
      const stat = fs.statSync(sourcePath);
      if (!stat.isFile()) continue;
      const buf = fs.readFileSync(sourcePath);
      files.push({
        name: relName,
        sizeBytes: buf.length,
        sha256: sha256Hex(buf),
        contentBase64: buf.toString("base64"),
      });
    }

    if (files.length === 0 && !options?.allowEmpty) {
      return { ok: false, error: "لا توجد ملفات مخزنة حالياً لأخذ نسخة احتياطية منها." };
    }

    const now = new Date();
    const manifest: BackupManifest = {
      version: 1,
      createdAt: now.toISOString(),
      reason,
      files,
    };
    const envelope: SignedBackupEnvelope = {
      manifest,
      signature: signHmacDigest(BACKUP_HMAC_PURPOSE, canonicalizeManifest(manifest)),
    };

    const compressed = zlib.gzipSync(Buffer.from(JSON.stringify(envelope), "utf8"), { level: 6 });

    if (!fs.existsSync(backupsDir)) {
      fs.mkdirSync(backupsDir, { recursive: true, mode: 0o700 });
    }

    const nonce = crypto.randomBytes(3).toString("hex");
    const fileName = `nearfa-backup-${formatBackupTimestamp(now)}-${nonce}.json.gz`;
    const targetPath = resolveSafeBackupPath(fileName, backupsDir);
    if (!targetPath) {
      return { ok: false, error: "مسار النسخة الاحتياطية غير صالح." };
    }

    const tmpPath = `${targetPath}.tmp.${process.pid}.${Date.now()}`;
    fs.writeFileSync(tmpPath, compressed, { mode: 0o600 });
    fs.renameSync(tmpPath, targetPath);

    const retained = pruneOldBackups(backupsDir, keepCount);

    recordSecurityEvent({
      type: "DATA_BACKUP_CREATED",
      severity: "info",
      path: reason === "manual" ? "/api/admin/backup" : "scheduled-backup",
      detail: `files=${files.length}:bytes=${compressed.length}:retained=${retained.length}`,
    });

    return {
      ok: true,
      backup: {
        fileName,
        createdAt: manifest.createdAt,
        reason,
        sizeBytes: compressed.length,
        fileCount: files.length,
        fileNames: files.map((f) => f.name),
        retainedCount: retained.length,
        verified: true,
      },
    };
  } catch {
    recordSecurityEvent({
      type: "DATA_BACKUP_FAILED",
      severity: "high",
      path: reason === "manual" ? "/api/admin/backup" : "scheduled-backup",
      detail: `backup-write-failed:${reason}`,
    });
    return { ok: false, error: "تعذّر إنشاء النسخة الاحتياطية الآمنة حالياً." };
  }
}

export function verifyDataBackupIntegrity(
  fileName: string,
  options?: { backupsDir?: string },
):
  | { ok: true; fileName: string; manifest: BackupManifest; sizeBytes: number }
  | { ok: false; reason: string } {
  const backupsDir = path.resolve(options?.backupsDir ?? DEFAULT_BACKUPS_DIR);
  const fullPath = resolveSafeBackupPath(fileName, backupsDir);
  if (!fullPath) {
    return { ok: false, reason: "invalid-backup-filename" };
  }
  if (!fs.existsSync(fullPath)) {
    return { ok: false, reason: "backup-not-found" };
  }

  try {
    const rawGz = fs.readFileSync(fullPath);
    const jsonBuf = zlib.gunzipSync(rawGz, { maxOutputLength: 32 * 1024 * 1024 });
    const parsed = JSON.parse(jsonBuf.toString("utf8")) as Partial<SignedBackupEnvelope>;
    if (!parsed || typeof parsed !== "object" || !parsed.manifest || typeof parsed.signature !== "string") {
      return { ok: false, reason: "malformed-backup-envelope" };
    }

    const { manifest, signature } = parsed;
    if (
      manifest.version !== 1 ||
      typeof manifest.createdAt !== "string" ||
      !Array.isArray(manifest.files)
    ) {
      return { ok: false, reason: "invalid-backup-manifest" };
    }

    const allowedTargets = new Set<string>(BACKUP_TARGETS);
    for (const entry of manifest.files) {
      if (
        !entry ||
        typeof entry.name !== "string" ||
        !allowedTargets.has(entry.name) ||
        typeof entry.sha256 !== "string" ||
        !/^[a-f0-9]{64}$/i.test(entry.sha256) ||
        typeof entry.contentBase64 !== "string" ||
        typeof entry.sizeBytes !== "number"
      ) {
        return { ok: false, reason: "invalid-manifest-entry" };
      }
      const decoded = Buffer.from(entry.contentBase64, "base64");
      if (decoded.length !== entry.sizeBytes || sha256Hex(decoded) !== entry.sha256.toLowerCase()) {
        return { ok: false, reason: `file-checksum-mismatch:${entry.name}` };
      }
    }

    const sigOk = verifyHmacDigest(
      BACKUP_HMAC_PURPOSE,
      canonicalizeManifest(manifest),
      signature,
    );
    if (!sigOk) {
      return { ok: false, reason: "hmac-signature-mismatch" };
    }

    return {
      ok: true,
      fileName: path.basename(fullPath),
      manifest,
      sizeBytes: rawGz.length,
    };
  } catch {
    return { ok: false, reason: "archive-decode-failed" };
  }
}

export function restoreDataBackup(
  fileName: string,
  options?: { backupsDir?: string; dataDir?: string },
): { ok: true; restoredFiles: string[] } | { ok: false; reason: string } {
  const backupsDir = path.resolve(options?.backupsDir ?? DEFAULT_BACKUPS_DIR);
  const dataDir = path.resolve(options?.dataDir ?? DEFAULT_DATA_DIR);

  const verification = verifyDataBackupIntegrity(fileName, { backupsDir });
  if (!verification.ok) {
    return verification;
  }

  try {
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true, mode: 0o700 });
    }
    const restoredFiles: string[] = [];
    for (const entry of verification.manifest.files) {
      const destPath = path.resolve(dataDir, entry.name);
      if (!isPathInsideDirectory(destPath, dataDir)) continue;
      const buf = Buffer.from(entry.contentBase64, "base64");
      const tmp = `${destPath}.restore.${process.pid}.${Date.now()}`;
      fs.writeFileSync(tmp, buf, { mode: 0o600 });
      fs.renameSync(tmp, destPath);
      restoredFiles.push(entry.name);
    }
    return { ok: true, restoredFiles };
  } catch {
    return { ok: false, reason: "restore-write-failed" };
  }
}

export function listDataBackups(options?: { backupsDir?: string }): Array<{
  fileName: string;
  sizeBytes: number;
  createdAtMs: number;
}> {
  const backupsDir = path.resolve(options?.backupsDir ?? DEFAULT_BACKUPS_DIR);
  if (!fs.existsSync(backupsDir)) return [];
  try {
    return fs
      .readdirSync(backupsDir)
      .filter((name) => BACKUP_FILE_RE.test(name))
      .sort()
      .reverse()
      .map((fileName) => {
        const fullPath = resolveSafeBackupPath(fileName, backupsDir);
        if (!fullPath) return null;
        try {
          const stat = fs.statSync(fullPath);
          return {
            fileName,
            sizeBytes: stat.size,
            createdAtMs: Math.floor(stat.mtimeMs),
          };
        } catch {
          return null;
        }
      })
      .filter((item): item is { fileName: string; sizeBytes: number; createdAtMs: number } => Boolean(item));
  } catch {
    return [];
  }
}

let scheduledBackupTimer: ReturnType<typeof setInterval> | null = null;

export function startScheduledDataBackups(intervalMs = DEFAULT_INTERVAL_MS): void {
  if (scheduledBackupTimer) return;
  const safeInterval = Math.max(15 * 60_000, intervalMs);
  scheduledBackupTimer = setInterval(() => {
    createDataBackup({ reason: "scheduled" });
  }, safeInterval);
  scheduledBackupTimer.unref?.();
}
