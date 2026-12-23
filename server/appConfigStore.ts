import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "../data");
const CONFIG_FILE = path.join(DATA_DIR, "app-feature-flags.json");

export interface AppFeatureFlags {
  nirPassPublishedForAll: boolean;
  updatedAt: number;
  updatedByUid?: string;
}

const DEFAULT_FLAGS: AppFeatureFlags = {
  nirPassPublishedForAll: false,
  updatedAt: 0,
};

function loadFlags(): AppFeatureFlags {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(CONFIG_FILE, "utf8")) as Partial<AppFeatureFlags>;
      if (parsed && typeof parsed === "object") {
        return {
          nirPassPublishedForAll: parsed.nirPassPublishedForAll === true,
          updatedAt:
            typeof parsed.updatedAt === "number" && Number.isFinite(parsed.updatedAt)
              ? parsed.updatedAt
              : 0,
          ...(typeof parsed.updatedByUid === "string" && parsed.updatedByUid
            ? { updatedByUid: parsed.updatedByUid }
            : {}),
        };
      }
    }
  } catch {
    // ignore corrupt config file
  }
  return { ...DEFAULT_FLAGS };
}

let cachedFlags: AppFeatureFlags = loadFlags();

function saveFlags(next: AppFeatureFlags): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmp = `${CONFIG_FILE}.tmp.${process.pid}.${Date.now()}`;
    fs.writeFileSync(tmp, JSON.stringify(next, null, 2), { encoding: "utf8", mode: 0o600 });
    fs.renameSync(tmp, CONFIG_FILE);
  } catch {
    // ignore disk errors
  }
}

export function getAppFeatureFlags(): AppFeatureFlags {
  return { ...cachedFlags };
}

export function setNirPassPublishedForAll(
  published: boolean,
  adminUid: string,
): AppFeatureFlags {
  cachedFlags = {
    nirPassPublishedForAll: Boolean(published),
    updatedAt: Date.now(),
    updatedByUid: adminUid.slice(0, 128),
  };
  saveFlags(cachedFlags);
  return { ...cachedFlags };
}
