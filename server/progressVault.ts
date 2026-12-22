import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "../data");
const VAULT_FILE = path.join(DATA_DIR, "progress-vault.json");

const KEY_PATTERN = /^[a-zA-Z0-9_:-]{6,140}$/;
const CODE_PATTERN = /^NF-[A-Z2-9]{4}-[A-Z2-9]{4}$/;
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export interface VaultRecord {
  key: string;
  syncCode?: string;
  updatedAt: number;
  snapshot: Record<string, unknown>;
}

interface PersistedVault {
  records: Record<string, VaultRecord>;
  codeToKey: Record<string, string>;
}

function loadVault(): PersistedVault {
  try {
    if (fs.existsSync(VAULT_FILE)) {
      const raw = JSON.parse(fs.readFileSync(VAULT_FILE, "utf8")) as Partial<PersistedVault>;
      return {
        records: raw.records && typeof raw.records === "object" ? raw.records : {},
        codeToKey: raw.codeToKey && typeof raw.codeToKey === "object" ? raw.codeToKey : {},
      };
    }
  } catch {
    // ignore corrupt vault file
  }
  return { records: {}, codeToKey: {} };
}

const vault: PersistedVault = loadVault();
let flushTimer: ReturnType<typeof setTimeout> | null = null;

const MAX_SNAPSHOT_BYTES = 2 * 1024 * 1024; // 2 MB max per account snapshot

function schedulePersist(): void {
  if (flushTimer) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const entries = Object.entries(vault.records);
      if (entries.length > 5000) {
        entries.sort((a, b) => (b[1]?.updatedAt ?? 0) - (a[1]?.updatedAt ?? 0));
        const kept = new Set(entries.slice(0, 4500).map(([k]) => k));
        for (const k of Object.keys(vault.records)) {
          if (!kept.has(k)) delete vault.records[k];
        }
        for (const [code, targetKey] of Object.entries(vault.codeToKey)) {
          if (!kept.has(targetKey)) delete vault.codeToKey[code];
        }
      }
      const tmp = `${VAULT_FILE}.tmp.${process.pid}.${Date.now()}`;
      fs.writeFileSync(tmp, JSON.stringify(vault), { encoding: "utf8", mode: 0o600 });
      fs.renameSync(tmp, VAULT_FILE);
    } catch {
      // ignore ephemeral FS write errors
    }
  }, 1000);
}

function randomCodePart(len: number): string {
  const bytes = crypto.randomBytes(len);
  let out = "";
  for (let i = 0; i < len; i++) {
    out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return out;
}

export function generateSyncCodeForKey(ownerKey: string): string {
  const existing = vault.records[ownerKey]?.syncCode;
  if (existing && CODE_PATTERN.test(existing)) {
    vault.codeToKey[existing] = ownerKey;
    return existing;
  }
  let code = `NF-${randomCodePart(4)}-${randomCodePart(4)}`;
  let guard = 0;
  while (vault.codeToKey[code] && guard < 10) {
    guard += 1;
    code = `NF-${randomCodePart(4)}-${randomCodePart(4)}`;
  }
  vault.codeToKey[code] = ownerKey;
  return code;
}

export function normalizeSyncCode(input: string): string {
  const clean = input.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (clean.length === 10 && clean.startsWith("NF")) {
    return `NF-${clean.slice(2, 6)}-${clean.slice(6, 10)}`;
  }
  return input.trim().toUpperCase();
}

export function saveProgressToVault(params: {
  ownerKey: string;
  snapshot: Record<string, unknown>;
  generateCode?: boolean;
}): { ok: boolean; syncCode?: string; updatedAt: number } {
  const key = params.ownerKey.trim();
  if (!KEY_PATTERN.test(key) || !params.snapshot || typeof params.snapshot !== "object") {
    return { ok: false, updatedAt: 0 };
  }

  let cleanSnapshot: Record<string, unknown>;
  try {
    const serialized = JSON.stringify(params.snapshot);
    if (serialized.length > MAX_SNAPSHOT_BYTES) {
      return { ok: false, updatedAt: 0 };
    }
    cleanSnapshot = JSON.parse(serialized) as Record<string, unknown>;
  } catch {
    return { ok: false, updatedAt: 0 };
  }

  const prev = vault.records[key];
  const syncCode = params.generateCode
    ? generateSyncCodeForKey(key)
    : prev?.syncCode;

  if (syncCode) {
    vault.codeToKey[syncCode] = key;
  }

  const updatedAt = Date.now();
  vault.records[key] = {
    key,
    ...(syncCode ? { syncCode } : {}),
    updatedAt,
    snapshot: cleanSnapshot,
  };
  schedulePersist();
  return { ok: true, syncCode, updatedAt };
}

export function loadProgressFromVault(keyOrCode: string): VaultRecord | null {
  const trimmed = keyOrCode.trim();
  if (!trimmed) return null;

  const normalizedCode = normalizeSyncCode(trimmed);
  if (CODE_PATTERN.test(normalizedCode)) {
    const mappedKey = vault.codeToKey[normalizedCode];
    if (mappedKey && vault.records[mappedKey]) {
      return vault.records[mappedKey];
    }
  }

  if (KEY_PATTERN.test(trimmed) && vault.records[trimmed]) {
    return vault.records[trimmed];
  }

  return null;
}

export function listAllVaultRecords(): VaultRecord[] {
  return Object.values(vault.records).sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
}
