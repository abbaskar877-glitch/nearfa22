import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "../data");
const STORE_FILE = path.join(DATA_DIR, "story-reports.json");

const MAX_REPORTS = 800;
const VALID_KINDS = new Set(["community", "novel", "illustrated", "path", "oxford"]);
const VALID_REASONS = new Set(["inappropriate", "offensive", "text_error", "technical", "other"]);

export type ServerStoryReportKind = "community" | "novel" | "illustrated" | "path" | "oxford";
export type ServerStoryReportReason =
  | "inappropriate"
  | "offensive"
  | "text_error"
  | "technical"
  | "other";

export interface ServerStoryReport {
  reportId: string;
  storyKey: string;
  storyId: string;
  storyKind: ServerStoryReportKind;
  storyTitle: string;
  storyUrl: string;
  authorName?: string;
  reporterId: string;
  reporterName: string;
  reason: ServerStoryReportReason;
  details: string;
  status: "open" | "resolved";
  createdAt: number;
  updatedAt: number;
}

interface PersistedReportsStore {
  reports: Record<string, ServerStoryReport>;
}

function loadStore(): PersistedReportsStore {
  try {
    if (fs.existsSync(STORE_FILE)) {
      const parsed = JSON.parse(
        fs.readFileSync(STORE_FILE, "utf8"),
      ) as Partial<PersistedReportsStore>;
      if (parsed.reports && typeof parsed.reports === "object") {
        return { reports: parsed.reports };
      }
    }
  } catch {
    // ignore corrupt/empty store
  }
  return { reports: {} };
}

const store: PersistedReportsStore = loadStore();

function flushPersistNow(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const items = Object.values(store.reports);
    if (items.length > MAX_REPORTS) {
      items.sort((a, b) => b.createdAt - a.createdAt);
      const keep = new Set(items.slice(0, MAX_REPORTS).map((r) => r.reportId));
      for (const id of Object.keys(store.reports)) {
        if (!keep.has(id)) delete store.reports[id];
      }
    }
    fs.writeFileSync(STORE_FILE, JSON.stringify(store), "utf8");
  } catch {
    // ignore ephemeral FS errors
  }
}

function makeReportId(): string {
  return `rep_${Date.now().toString(36)}_${crypto.randomBytes(5).toString("hex")}`;
}

export function createServerStoryReport(input: {
  reportId?: string;
  storyKey: string;
  storyId: string;
  storyKind: string;
  storyTitle: string;
  storyUrl: string;
  authorName?: string;
  reporterId: string;
  reporterName: string;
  reason: string;
  details: string;
}):
  | { ok: true; report: ServerStoryReport }
  | { ok: false; status: number; error: string } {
  const storyKey = String(input.storyKey ?? "").trim().slice(0, 120);
  const storyId = String(input.storyId ?? "").trim().slice(0, 100);
  const storyTitle = String(input.storyTitle ?? "").trim().slice(0, 140);
  const storyUrl = String(input.storyUrl ?? "").trim().slice(0, 220);
  const details = String(input.details ?? "").trim().slice(0, 1000);

  if (!storyKey || !storyId || !storyTitle || !storyUrl.startsWith("/")) {
    return { ok: false, status: 400, error: "بيانات القصة غير مكتملة." };
  }
  if (details.length < 3) {
    return { ok: false, status: 400, error: "اكتب وصفاً مختصراً للمشكلة قبل إرسال البلاغ." };
  }

  const storyKind: ServerStoryReportKind = VALID_KINDS.has(input.storyKind)
    ? (input.storyKind as ServerStoryReportKind)
    : "community";
  const reason: ServerStoryReportReason = VALID_REASONS.has(input.reason)
    ? (input.reason as ServerStoryReportReason)
    : "other";

  const reporterId = String(input.reporterId ?? "guest")
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, "")
    .slice(0, 128) || "guest";
  const reporterName =
    String(input.reporterName ?? "")
      .replace(/@.*/g, "")
      .trim()
      .slice(0, 40) || "مستخدم nearfa";
  const authorName =
    typeof input.authorName === "string" && input.authorName.trim()
      ? input.authorName.replace(/@.*/g, "").trim().slice(0, 60)
      : undefined;

  const reportId =
    input.reportId && /^[a-zA-Z0-9_-]{8,80}$/.test(input.reportId)
      ? input.reportId
      : makeReportId();

  const now = Date.now();
  const report: ServerStoryReport = {
    reportId,
    storyKey,
    storyId,
    storyKind,
    storyTitle,
    storyUrl,
    ...(authorName ? { authorName } : {}),
    reporterId,
    reporterName,
    reason,
    details,
    status: "open",
    createdAt: now,
    updatedAt: now,
  };

  store.reports[reportId] = report;
  flushPersistNow();
  return { ok: true, report };
}

export function listAllServerStoryReports(): ServerStoryReport[] {
  return Object.values(store.reports).sort((a, b) => b.createdAt - a.createdAt);
}

export function updateServerStoryReportStatus(
  reportId: string,
  status: "open" | "resolved",
): ServerStoryReport | null {
  const cleanId = reportId.trim();
  const existing = store.reports[cleanId];
  if (!existing) return null;
  const next: ServerStoryReport = {
    ...existing,
    status,
    updatedAt: Date.now(),
  };
  store.reports[cleanId] = next;
  flushPersistNow();
  return next;
}

export function deleteServerStoryReport(reportId: string): boolean {
  const cleanId = reportId.trim();
  const existed = Boolean(store.reports[cleanId]);
  delete store.reports[cleanId];
  if (existed) flushPersistNow();
  return existed;
}
