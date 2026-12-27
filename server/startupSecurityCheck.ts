import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..");

export interface SecurityCheckFinding {
  key: string;
  level: "ok" | "warn";
  message: string;
}

export interface SecurityReadinessReport {
  ready: boolean;
  warningsCount: number;
  findings: SecurityCheckFinding[];
  gitignoreOk: boolean;
  missingGitignoreEntries: string[];
}

function checkGitignoreCoverage(gitignorePath: string): {
  ok: boolean;
  missing: string[];
} {
  const required = [".env", "data/", "backups/"];
  try {
    if (!fs.existsSync(gitignorePath)) {
      return { ok: false, missing: required };
    }
    const lines = fs
      .readFileSync(gitignorePath, "utf8")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith("#"));

    const missing: string[] = [];
    for (const entry of required) {
      const bare = entry.replace(/\/$/, "");
      const covered = lines.some((line) => {
        if (line === entry || line === bare || line === `/${entry}` || line === `/${bare}`) {
          return true;
        }
        if (entry === "data/" && (line === "data/*" || line === "/data/*")) {
          return true;
        }
        return false;
      });
      if (!covered) missing.push(entry);
    }
    return { ok: missing.length === 0, missing };
  } catch {
    return { ok: false, missing: required };
  }
}

/**
 * Evaluates production security readiness strictly from env presence/strength
 * and .gitignore coverage without EVER returning or logging any secret values.
 */
export function inspectProductionSecurityReadiness(
  env: Record<string, string | undefined> = process.env,
  gitignorePath = path.join(PROJECT_ROOT, ".gitignore"),
): SecurityReadinessReport {
  const findings: SecurityCheckFinding[] = [];

  const sessionSecret = env.SESSION_SECRET?.trim() ?? "";
  if (sessionSecret.length < 32) {
    findings.push({
      key: "SESSION_SECRET",
      level: "warn",
      message: "Missing or shorter than 32 characters (using fallback local key).",
    });
  } else {
    findings.push({ key: "SESSION_SECRET", level: "ok", message: "Configured." });
  }

  const allowedOrigins = env.ALLOWED_ORIGINS?.trim() ?? "";
  if (!allowedOrigins) {
    findings.push({
      key: "ALLOWED_ORIGINS",
      level: "warn",
      message: "Not set (only same-origin and APP_URL will be accepted in production).",
    });
  } else if (allowedOrigins.split(",").some((o) => o.trim() === "*")) {
    findings.push({
      key: "ALLOWED_ORIGINS",
      level: "warn",
      message: "Contains wildcard '*' (ignored by CORS guard; list explicit origins instead).",
    });
  } else {
    findings.push({ key: "ALLOWED_ORIGINS", level: "ok", message: "Configured." });
  }

  const videoSigningSecret = env.COURSE_VIDEO_SIGNING_SECRET?.trim() ?? "";
  if (videoSigningSecret.length < 16) {
    findings.push({
      key: "COURSE_VIDEO_SIGNING_SECRET",
      level: "warn",
      message: "Missing or shorter than 16 characters (deriving from SESSION_SECRET).",
    });
  } else {
    findings.push({ key: "COURSE_VIDEO_SIGNING_SECRET", level: "ok", message: "Configured." });
  }

  const playbackVerifySecret = env.COURSE_PLAYBACK_VERIFY_SECRET?.trim() ?? "";
  if (playbackVerifySecret.length < 16) {
    findings.push({
      key: "COURSE_PLAYBACK_VERIFY_SECRET",
      level: "warn",
      message: "Missing or shorter than 16 characters (playback-verify endpoint returns 503).",
    });
  } else {
    findings.push({ key: "COURSE_PLAYBACK_VERIFY_SECRET", level: "ok", message: "Configured." });
  }

  const cspReportOnly = String(env.CSP_REPORT_ONLY ?? "true").trim().toLowerCase();
  if (cspReportOnly !== "false") {
    findings.push({
      key: "CSP_REPORT_ONLY",
      level: "warn",
      message: "Still in report-only mode; set CSP_REPORT_ONLY=false after monitoring.",
    });
  } else {
    findings.push({ key: "CSP_REPORT_ONLY", level: "ok", message: "Enforced (false)." });
  }

  const appCheckEnforce = String(env.APP_CHECK_ENFORCE ?? "false").trim().toLowerCase();
  if (appCheckEnforce !== "true") {
    findings.push({
      key: "APP_CHECK_ENFORCE",
      level: "warn",
      message: "Disabled; configure reCAPTCHA Enterprise key then set APP_CHECK_ENFORCE=true.",
    });
  } else {
    findings.push({ key: "APP_CHECK_ENFORCE", level: "ok", message: "Enforced (true)." });
  }

  const gitignore = checkGitignoreCoverage(gitignorePath);
  if (!gitignore.ok) {
    findings.push({
      key: ".gitignore",
      level: "warn",
      message: `Missing ignore rules for: ${gitignore.missing.join(", ")}`,
    });
  } else {
    findings.push({ key: ".gitignore", level: "ok", message: "Covers .env, data/, and backups/." });
  }

  const warningsCount = findings.filter((f) => f.level === "warn").length;
  return {
    ready: warningsCount === 0,
    warningsCount,
    findings,
    gitignoreOk: gitignore.ok,
    missingGitignoreEntries: gitignore.missing,
  };
}

/**
 * Logs concise, non-sensitive production readiness warnings at server startup.
 * Strictly skips printing in non-production environments.
 */
export function runStartupSecurityCheck(): SecurityReadinessReport | null {
  if (process.env.NODE_ENV !== "production") {
    return null;
  }
  const report = inspectProductionSecurityReadiness();
  if (!report.ready) {
    console.warn(`[security-check] Production readiness warnings (${report.warningsCount}):`);
    for (const item of report.findings) {
      if (item.level === "warn") {
        console.warn(`  - ${item.key}: ${item.message}`);
      }
    }
  } else {
    console.info("[security-check] All production security checks passed.");
  }
  return report;
}
