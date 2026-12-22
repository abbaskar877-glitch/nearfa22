import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APPLET_CONFIG_FILE = path.resolve(__dirname, "../firebase-applet-config.json");
const CANONICAL_CONFIG_FILE = path.resolve(__dirname, "../src/config/permanent-firebase.json");

export interface ServerFirebaseConfig {
  projectId: string;
  appId?: string;
  apiKey: string;
  authDomain?: string;
  firestoreDatabaseId: string;
  storageBucket?: string;
  messagingSenderId?: string;
}

function readJsonConfig(filePath: string): Partial<ServerFirebaseConfig> | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = JSON.parse(fs.readFileSync(filePath, "utf8")) as Partial<ServerFirebaseConfig>;
    return raw && typeof raw === "object" ? raw : null;
  } catch {
    return null;
  }
}

function isUsable(cfg: Partial<ServerFirebaseConfig> | null): cfg is ServerFirebaseConfig {
  if (!cfg) return false;
  const pid = typeof cfg.projectId === "string" ? cfg.projectId.trim() : "";
  const key = typeof cfg.apiKey === "string" ? cfg.apiKey.trim() : "";
  return Boolean(pid && key && pid !== "remixed-project-id" && !pid.startsWith("remixed-"));
}

let cachedConfig: ServerFirebaseConfig | null = null;

export function getServerPermanentFirebaseConfig(): ServerFirebaseConfig | null {
  if (cachedConfig) return cachedConfig;

  const canonical = readJsonConfig(CANONICAL_CONFIG_FILE);
  const applet = readJsonConfig(APPLET_CONFIG_FILE);

  const envProjectId = process.env.FIREBASE_PROJECT_ID?.trim() || process.env.VITE_FIREBASE_PROJECT_ID?.trim();
  const envApiKey = process.env.FIREBASE_API_KEY?.trim() || process.env.VITE_FIREBASE_API_KEY?.trim();
  const envDbId =
    process.env.FIREBASE_DATABASE_ID?.trim() || process.env.VITE_FIREBASE_DATABASE_ID?.trim();

  if (envProjectId && envApiKey && envProjectId !== "remixed-project-id") {
    cachedConfig = {
      projectId: envProjectId,
      apiKey: envApiKey,
      firestoreDatabaseId: envDbId || canonical?.firestoreDatabaseId || "(default)",
      appId: process.env.FIREBASE_APP_ID?.trim() || canonical?.appId,
      authDomain: process.env.FIREBASE_AUTH_DOMAIN?.trim() || `${envProjectId}.firebaseapp.com`,
      storageBucket:
        process.env.FIREBASE_STORAGE_BUCKET?.trim() || `${envProjectId}.firebasestorage.app`,
      messagingSenderId:
        process.env.FIREBASE_MESSAGING_SENDER_ID?.trim() || canonical?.messagingSenderId,
    };
    return cachedConfig;
  }

  if (isUsable(canonical)) {
    cachedConfig = {
      ...canonical,
      firestoreDatabaseId: canonical.firestoreDatabaseId?.trim() || "(default)",
    };
    return cachedConfig;
  }

  if (isUsable(applet)) {
    cachedConfig = {
      ...applet,
      firestoreDatabaseId: applet.firestoreDatabaseId?.trim() || "(default)",
    };
    return cachedConfig;
  }

  return null;
}
