import appletFirebaseConfig from "../../firebase-applet-config.json";
import canonicalFirebaseConfig from "../config/permanent-firebase.json";

export interface ResolvedFirebaseConfig {
  projectId: string;
  appId: string;
  apiKey: string;
  authDomain: string;
  firestoreDatabaseId: string;
  storageBucket: string;
  messagingSenderId: string;
  measurementId: string;
  oAuthClientId: string;
  recaptchaSiteKey: string;
}

export const CANONICAL_PROJECT_ID = canonicalFirebaseConfig.projectId;
export const CANONICAL_DATABASE_ID = canonicalFirebaseConfig.firestoreDatabaseId;

function isPlaceholderConfig(cfg: Partial<ResolvedFirebaseConfig> | null | undefined): boolean {
  if (!cfg) return true;
  const pid = (cfg.projectId ?? "").trim();
  const key = (cfg.apiKey ?? "").trim();
  if (!pid || !key) return true;
  if (pid === "remixed-project-id" || pid.startsWith("remixed-")) return true;
  if (key.startsWith("YOUR_") || key === "MY_FIREBASE_API_KEY") return true;
  return false;
}

/**
 * Resolves the single permanent cloud backend configuration.
 * Priority:
 *  1) Explicit VITE_FIREBASE_* environment overrides (for custom external deployments)
 *  2) Canonical permanent project config (locks all remixes onto one unified backend hub)
 *  3) Active firebase-applet-config.json if valid and matching
 */
export function resolvePermanentFirebaseConfig(): ResolvedFirebaseConfig {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
  const envProjectId = env.VITE_FIREBASE_PROJECT_ID?.trim();
  const envApiKey = env.VITE_FIREBASE_API_KEY?.trim();

  if (envProjectId && envApiKey && envProjectId !== "remixed-project-id") {
    return {
      projectId: envProjectId,
      appId: env.VITE_FIREBASE_APP_ID?.trim() || canonicalFirebaseConfig.appId,
      apiKey: envApiKey,
      authDomain:
        env.VITE_FIREBASE_AUTH_DOMAIN?.trim() || `${envProjectId}.firebaseapp.com`,
      firestoreDatabaseId:
        env.VITE_FIREBASE_DATABASE_ID?.trim() || canonicalFirebaseConfig.firestoreDatabaseId,
      storageBucket:
        env.VITE_FIREBASE_STORAGE_BUCKET?.trim() || `${envProjectId}.firebasestorage.app`,
      messagingSenderId:
        env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() ||
        canonicalFirebaseConfig.messagingSenderId,
      measurementId: env.VITE_FIREBASE_MEASUREMENT_ID?.trim() || "",
      oAuthClientId:
        env.VITE_FIREBASE_OAUTH_CLIENT_ID?.trim() || canonicalFirebaseConfig.oAuthClientId,
      recaptchaSiteKey: env.VITE_FIREBASE_RECAPTCHA_SITE_KEY?.trim() || "",
    };
  }

  // Always prefer the canonical permanent backend when remixed or pointing to a different temp project
  const appletCfg = appletFirebaseConfig as Partial<ResolvedFirebaseConfig>;
  if (
    !isPlaceholderConfig(appletCfg) &&
    appletCfg.projectId === CANONICAL_PROJECT_ID &&
    appletCfg.firestoreDatabaseId === CANONICAL_DATABASE_ID
  ) {
    return {
      projectId: appletCfg.projectId!,
      appId: appletCfg.appId || canonicalFirebaseConfig.appId,
      apiKey: appletCfg.apiKey!,
      authDomain: appletCfg.authDomain || canonicalFirebaseConfig.authDomain,
      firestoreDatabaseId: appletCfg.firestoreDatabaseId || CANONICAL_DATABASE_ID,
      storageBucket: appletCfg.storageBucket || canonicalFirebaseConfig.storageBucket,
      messagingSenderId:
        appletCfg.messagingSenderId || canonicalFirebaseConfig.messagingSenderId,
      measurementId: appletCfg.measurementId || "",
      oAuthClientId: appletCfg.oAuthClientId || canonicalFirebaseConfig.oAuthClientId,
      recaptchaSiteKey: appletCfg.recaptchaSiteKey || "",
    };
  }

  return {
    projectId: canonicalFirebaseConfig.projectId,
    appId: canonicalFirebaseConfig.appId,
    apiKey: canonicalFirebaseConfig.apiKey,
    authDomain: canonicalFirebaseConfig.authDomain,
    firestoreDatabaseId: canonicalFirebaseConfig.firestoreDatabaseId,
    storageBucket: canonicalFirebaseConfig.storageBucket,
    messagingSenderId: canonicalFirebaseConfig.messagingSenderId,
    measurementId: canonicalFirebaseConfig.measurementId || "",
    oAuthClientId: canonicalFirebaseConfig.oAuthClientId,
    recaptchaSiteKey: canonicalFirebaseConfig.recaptchaSiteKey || "",
  };
}

export const ACTIVE_FIREBASE_CONFIG: ResolvedFirebaseConfig =
  resolvePermanentFirebaseConfig();
