import crypto from "node:crypto";
import { validateUploadedFileSecurity } from "./uploadSecurity.ts";
import fs from "node:fs";
import fsp from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  MAX_TRANSLATE_FILE_BYTES,
  mapTranslateError,
  translateFromUrl,
  translatePlainText,
  translateUploadedFile,
  translateUploadedFilePath,
  type TranslateProgressEvent,
  type TranslationResult,
  type TranslationSegment,
} from "./mediaTranslateService.ts";

export type TranslateJobStatus =
  | "uploading"
  | "queued"
  | "extracting"
  | "translating"
  | "completed"
  | "failed"
  | "cancelled";

export type TranslateJobMode = "file" | "url" | "text";

export interface TranslateJobSnapshot {
  id: string;
  mode: TranslateJobMode;
  status: TranslateJobStatus;
  percent: number;
  label: string;
  fileName?: string;
  sourceLang: string;
  targetLang: string;
  fileSizeBytes?: number;
  bytesReceived?: number;
  pageStart?: number;
  pageEnd?: number;
  totalChunks?: number;
  completedChunks?: number;
  mediaDurationSec?: number;
  elapsedMs: number;
  estimatedRemainingMs?: number;
  partialSegments?: TranslationSegment[];
  result?: TranslationResult;
  error?: string;
  createdAt: number;
  startedAt?: number;
  completedAt?: number;
}

interface InternalJob extends TranslateJobSnapshot {
  jobDir: string;
  accessToken: string;
  ownerUid?: string;
  clientIp?: string;
  inputPath?: string;
  totalUploadChunks?: number;
  receivedUploadChunks?: Set<number>;
  url?: string;
  text?: string;
  mimeType?: string;
  hasUploadPhase?: boolean;
  abortController: AbortController;
  listeners: Set<(snap: TranslateJobSnapshot) => void>;
}

const JOBS_ROOT_DIR = path.join(os.tmpdir(), "nearfa-translate-jobs");
const JOB_RETENTION_MS = 2 * 60 * 60 * 1000;
const VALID_JOB_ID_RE = /^tr_[a-f0-9]{16}$/;
const MAX_UPLOAD_CHUNKS = 2000;
const MAX_ACTIVE_JOBS_TOTAL = 50;
const MAX_ACTIVE_JOBS_PER_IP = 6;
const jobs = new Map<string, InternalJob>();

function constantTimeStrMatch(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, "utf8"), Buffer.from(b, "utf8"));
}

function readJobMetaFromDisk(jobId: string): { accessToken?: string; ownerUid?: string } | null {
  const metaPath = path.join(JOBS_ROOT_DIR, jobId, "meta.json");
  try {
    if (!fs.existsSync(metaPath)) return null;
    const raw = JSON.parse(fs.readFileSync(metaPath, "utf8")) as {
      accessToken?: unknown;
      ownerUid?: unknown;
    };
    return {
      accessToken: typeof raw.accessToken === "string" ? raw.accessToken : undefined,
      ownerUid: typeof raw.ownerUid === "string" ? raw.ownerUid : undefined,
    };
  } catch {
    return null;
  }
}

export function authorizeTranslateJobAccess(
  jobId: string,
  opts: { verifiedUid?: string; jobToken?: string },
): { ok: true } | { ok: false; status: number; error: string } {
  const cleanId = jobId.trim();
  if (!VALID_JOB_ID_RE.test(cleanId)) {
    return { ok: false, status: 400, error: "معرّف المهمة غير صالح." };
  }

  const job = jobs.get(cleanId);
  let ownerUid: string | undefined = job?.ownerUid;
  let accessToken: string | undefined = job?.accessToken;

  if (!job) {
    const diskMeta = readJobMetaFromDisk(cleanId);
    if (!diskMeta) {
      const statusExists = fs.existsSync(path.join(JOBS_ROOT_DIR, cleanId, "status.json"));
      if (!statusExists) {
        return { ok: false, status: 404, error: "المهمة غير موجودة أو انتهت صلاحيتها." };
      }
      return { ok: false, status: 403, error: "لا تملك صلاحية الوصول إلى هذه المهمة." };
    }
    ownerUid = diskMeta.ownerUid;
    accessToken = diskMeta.accessToken;
  }

  if (opts.verifiedUid && ownerUid && opts.verifiedUid === ownerUid) {
    return { ok: true };
  }
  if (opts.jobToken && accessToken && constantTimeStrMatch(opts.jobToken.trim(), accessToken)) {
    return { ok: true };
  }
  if (!opts.verifiedUid && !opts.jobToken) {
    return { ok: false, status: 401, error: "يلزم رمز تحقق أو رمز المهمة للوصول." };
  }
  return { ok: false, status: 403, error: "لا تملك صلاحية الوصول إلى مهمة الترجمة هذه." };
}

function toPublicSnapshot(job: InternalJob, includeResult = true): TranslateJobSnapshot {
  const now = Date.now();
  const baseStart = job.startedAt ?? job.createdAt;
  const elapsedMs =
    job.status === "completed" || job.status === "failed" || job.status === "cancelled"
      ? Math.max(0, (job.completedAt ?? now) - baseStart)
      : Math.max(0, now - baseStart);

  let estimatedRemainingMs: number | undefined;
  if (
    (job.status === "extracting" || job.status === "translating") &&
    job.startedAt &&
    elapsedMs > 2500
  ) {
    if (
      typeof job.totalChunks === "number" &&
      job.totalChunks > 1 &&
      typeof job.completedChunks === "number" &&
      job.completedChunks >= 1
    ) {
      const done = job.completedChunks;
      const left = Math.max(0, job.totalChunks - done);
      estimatedRemainingMs = Math.round((elapsedMs / done) * left);
    } else if (job.percent > 15 && job.percent < 99) {
      const procPct = job.hasUploadPhase
        ? Math.max(5, ((job.percent - 20) / 80) * 100)
        : job.percent;
      if (procPct > 8 && procPct < 99) {
        estimatedRemainingMs = Math.round((elapsedMs / procPct) * (100 - procPct));
      }
    }
  }

  return {
    id: job.id,
    mode: job.mode,
    status: job.status,
    percent: job.percent,
    label: job.label,
    fileName: job.fileName,
    sourceLang: job.sourceLang,
    targetLang: job.targetLang,
    fileSizeBytes: job.fileSizeBytes,
    bytesReceived: job.bytesReceived,
    pageStart: job.pageStart,
    pageEnd: job.pageEnd,
    totalChunks: job.totalChunks,
    completedChunks: job.completedChunks,
    mediaDurationSec: job.mediaDurationSec,
    elapsedMs,
    estimatedRemainingMs,
    partialSegments: job.partialSegments,
    result: includeResult ? job.result : undefined,
    error: job.error,
    createdAt: job.createdAt,
    startedAt: job.startedAt,
    completedAt: job.completedAt,
  };
}

function notifyListeners(job: InternalJob) {
  const snap = toPublicSnapshot(job, true);
  for (const listener of job.listeners) {
    try {
      listener(snap);
    } catch {
      // ignore closed subscriber errors
    }
  }
  const metaPath = path.join(job.jobDir, "status.json");
  void fsp.writeFile(metaPath, JSON.stringify(snap)).catch(() => {});
}

function pruneOldJobs() {
  const cutoff = Date.now() - JOB_RETENTION_MS;
  for (const [id, job] of jobs.entries()) {
    const isTerminal =
      job.status === "completed" || job.status === "failed" || job.status === "cancelled";
    if (isTerminal && (job.completedAt ?? job.createdAt) < cutoff) {
      jobs.delete(id);
      void fsp.rm(job.jobDir, { recursive: true, force: true }).catch(() => {});
    }
  }
}

function cleanupUploadArtifacts(job: InternalJob) {
  if (job.inputPath) {
    void fsp.rm(job.inputPath, { force: true }).catch(() => {});
    job.inputPath = undefined;
  }
  const partsDir = path.join(job.jobDir, "parts");
  void fsp.rm(partsDir, { recursive: true, force: true }).catch(() => {});
}

async function createJobBase(params: {
  mode: TranslateJobMode;
  fileName?: string;
  mimeType?: string;
  fileSizeBytes?: number;
  pageStart?: number;
  pageEnd?: number;
  sourceLang: string;
  targetLang: string;
  status: TranslateJobStatus;
  label: string;
  percent: number;
  hasUploadPhase?: boolean;
  ownerUid?: string;
  clientIp?: string;
}): Promise<InternalJob> {
  pruneOldJobs();

  let activeTotal = 0;
  let activeForIp = 0;
  for (const existing of jobs.values()) {
    const isActive =
      existing.status !== "completed" &&
      existing.status !== "failed" &&
      existing.status !== "cancelled";
    if (!isActive) continue;
    activeTotal += 1;
    if (params.clientIp && existing.clientIp === params.clientIp) {
      activeForIp += 1;
    }
  }
  if (activeTotal >= MAX_ACTIVE_JOBS_TOTAL) {
    const err = new Error("الخادم مشغول حالياً بمعالجة مهام أخرى، حاول بعد لحظات.") as Error & {
      status?: number;
    };
    err.status = 429;
    throw err;
  }
  if (params.clientIp && activeForIp >= MAX_ACTIVE_JOBS_PER_IP) {
    const err = new Error("لديك عدد كبير من مهام الترجمة النشطة حالياً، انتظر اكتمال إحداها.") as Error & {
      status?: number;
    };
    err.status = 429;
    throw err;
  }

  await fsp.mkdir(JOBS_ROOT_DIR, { recursive: true });
  const id = `tr_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
  const accessToken = crypto.randomBytes(16).toString("hex");
  const jobDir = path.join(JOBS_ROOT_DIR, id);
  await fsp.mkdir(jobDir, { recursive: true });

  await fsp.writeFile(
    path.join(jobDir, "meta.json"),
    JSON.stringify({
      accessToken,
      ...(params.ownerUid ? { ownerUid: params.ownerUid } : {}),
    }),
    { encoding: "utf8", mode: 0o600 },
  );

  const job: InternalJob = {
    id,
    mode: params.mode,
    status: params.status,
    percent: params.percent,
    label: params.label,
    fileName: params.fileName,
    mimeType: params.mimeType,
    fileSizeBytes: params.fileSizeBytes,
    bytesReceived: 0,
    pageStart: params.pageStart,
    pageEnd: params.pageEnd,
    sourceLang: params.sourceLang,
    targetLang: params.targetLang,
    elapsedMs: 0,
    createdAt: Date.now(),
    hasUploadPhase: params.hasUploadPhase,
    jobDir,
    accessToken,
    ownerUid: params.ownerUid,
    clientIp: params.clientIp,
    abortController: new AbortController(),
    listeners: new Set(),
  };

  jobs.set(id, job);
  return job;
}

function applyProgress(job: InternalJob, ev: TranslateProgressEvent) {
  if (job.status === "cancelled") return;
  const scaledPercent = job.hasUploadPhase
    ? Math.min(99, 20 + Math.round((Math.max(0, Math.min(100, ev.percent)) / 100) * 79))
    : Math.min(99, Math.max(job.percent, ev.percent));

  job.percent = Math.max(job.percent, scaledPercent);
  job.label = ev.label || job.label;
  if (typeof ev.totalChunks === "number") job.totalChunks = ev.totalChunks;
  if (typeof ev.completedChunks === "number") job.completedChunks = ev.completedChunks;
  if (typeof ev.mediaDurationSec === "number") job.mediaDurationSec = ev.mediaDurationSec;
  if (Array.isArray(ev.partialSegments) && ev.partialSegments.length > 0) {
    job.partialSegments = ev.partialSegments;
  }
  job.status =
    ev.percent < 22 && (job.mode === "file" || job.mode === "url")
      ? "extracting"
      : "translating";
  notifyListeners(job);
}

async function runJobExecution(
  job: InternalJob,
  runner: () => Promise<TranslationResult>,
): Promise<void> {
  if (job.status === "cancelled" || job.abortController.signal.aborted) return;
  job.startedAt = Date.now();
  job.status = "extracting";
  if (!job.hasUploadPhase) {
    job.percent = Math.max(job.percent, 5);
  } else {
    job.percent = Math.max(job.percent, 20);
  }
  notifyListeners(job);

  try {
    const result = await runner();
    if (job.abortController.signal.aborted || (job.status as TranslateJobStatus) === "cancelled") {
      return;
    }
    job.result = result;
    job.partialSegments = undefined;
    job.status = "completed";
    job.percent = 100;
    job.label = "اكتملت الترجمة بنجاح";
    job.completedAt = Date.now();
    notifyListeners(job);
  } catch (err) {
    const isAbort =
      job.abortController.signal.aborted ||
      (err as { name?: string })?.name === "AbortError";
    if (isAbort) {
      job.status = "cancelled";
      job.label = "تم إلغاء المعالجة";
      job.completedAt = Date.now();
      notifyListeners(job);
    } else {
      const mapped = mapTranslateError(err);
      job.status = "failed";
      job.error = mapped.message;
      job.label = mapped.message;
      job.completedAt = Date.now();
      notifyListeners(job);
    }
  } finally {
    cleanupUploadArtifacts(job);
  }
}

export async function initChunkedUploadJob(params: {
  fileName: string;
  mimeType?: string;
  fileSizeBytes: number;
  totalChunks: number;
  sourceLang?: string;
  targetLang?: string;
  pageStart?: number;
  pageEnd?: number;
  ownerUid?: string;
  clientIp?: string;
}): Promise<TranslateJobSnapshot & { jobToken: string }> {
  if (!params.fileSizeBytes || params.fileSizeBytes <= 0) {
    const err = new Error("حجم الملف غير صالح.") as Error & { status?: number };
    err.status = 400;
    throw err;
  }
  if (params.fileSizeBytes > MAX_TRANSLATE_FILE_BYTES) {
    const err = new Error("حجم الملف أكبر من 1.5 جيجابايت.") as Error & { status?: number };
    err.status = 413;
    throw err;
  }

  if (!Number.isInteger(params.totalChunks) || params.totalChunks < 1 || params.totalChunks > MAX_UPLOAD_CHUNKS) {
    const err = new Error("عدد أجزاء الملف غير صالح.") as Error & { status?: number };
    err.status = 400;
    throw err;
  }

  const uploadCheck = validateUploadedFileSecurity({
    fileName: params.fileName || "file",
    mimeType: params.mimeType,
    fileSizeBytes: params.fileSizeBytes,
    ip: params.clientIp,
    uid: params.ownerUid,
    path: "/api/translate-media/jobs/init",
  });
  if (!uploadCheck.ok) {
    const err = new Error(uploadCheck.error) as Error & { status?: number };
    err.status = uploadCheck.status;
    throw err;
  }

  const job = await createJobBase({
    mode: "file",
    fileName: params.fileName || "file",
    mimeType: params.mimeType || "application/octet-stream",
    fileSizeBytes: params.fileSizeBytes,
    pageStart: params.pageStart,
    pageEnd: params.pageEnd,
    sourceLang: (params.sourceLang || "auto").trim().toLowerCase(),
    targetLang: (params.targetLang || "ar").trim().toLowerCase(),
    status: "uploading",
    percent: 2,
    label: "جارِ رفع الملف للمعالجة في الخلفية...",
    hasUploadPhase: true,
    ownerUid: params.ownerUid,
    clientIp: params.clientIp,
  });

  job.totalUploadChunks = params.totalChunks;
  job.receivedUploadChunks = new Set<number>();
  await fsp.mkdir(path.join(job.jobDir, "parts"), { recursive: true });
  notifyListeners(job);
  return { ...toPublicSnapshot(job, false), jobToken: job.accessToken };
}

export async function appendUploadChunk(params: {
  jobId: string;
  chunkIndex: number;
  buffer: Buffer;
}): Promise<TranslateJobSnapshot> {
  if (!VALID_JOB_ID_RE.test(params.jobId)) {
    const err = new Error("معرّف مهمة الرفع غير صالح.") as Error & { status?: number };
    err.status = 400;
    throw err;
  }
  const job = jobs.get(params.jobId);
  if (!job) {
    const err = new Error("لم يتم العثور على مهمة الرفع.") as Error & { status?: number };
    err.status = 404;
    throw err;
  }
  if (job.status === "cancelled") {
    const err = new Error("تم إلغاء هذه المهمة.") as Error & { status?: number };
    err.status = 499;
    throw err;
  }
  if (job.status !== "uploading") {
    const err = new Error("تم إنهاء مرحلة الرفع لهذه المهمة بالفعل.") as Error & { status?: number };
    err.status = 400;
    throw err;
  }

  const totalUploadChunks = job.totalUploadChunks ?? 1;
  if (params.chunkIndex < 0 || params.chunkIndex >= totalUploadChunks) {
    const err = new Error("رقم الجزء المرفوع غير صالح.") as Error & { status?: number };
    err.status = 400;
    throw err;
  }

  const partPath = path.join(job.jobDir, "parts", `part_${String(params.chunkIndex).padStart(6, "0")}`);
  await fsp.writeFile(partPath, params.buffer);

  if (!job.receivedUploadChunks) job.receivedUploadChunks = new Set<number>();
  if (!job.receivedUploadChunks.has(params.chunkIndex)) {
    job.receivedUploadChunks.add(params.chunkIndex);
    job.bytesReceived = (job.bytesReceived ?? 0) + params.buffer.length;
  }

  if ((job.bytesReceived ?? 0) > MAX_TRANSLATE_FILE_BYTES) {
    job.status = "failed";
    job.error = "حجم الملف أكبر من 1.5 جيجابايت.";
    cleanupUploadArtifacts(job);
    notifyListeners(job);
    const err = new Error(job.error) as Error & { status?: number };
    err.status = 413;
    throw err;
  }

  const uploadRatio = job.receivedUploadChunks.size / totalUploadChunks;
  job.percent = Math.min(20, Math.max(2, Math.round(uploadRatio * 18) + 2));
  job.label = `جارِ رفع الملف (${job.receivedUploadChunks.size}/${totalUploadChunks})...`;
  notifyListeners(job);

  return toPublicSnapshot(job, false);
}

export async function startChunkedUploadJob(jobId: string): Promise<TranslateJobSnapshot> {
  if (!VALID_JOB_ID_RE.test(jobId)) {
    const err = new Error("معرّف المهمة غير صالح.") as Error & { status?: number };
    err.status = 400;
    throw err;
  }
  const job = jobs.get(jobId);
  if (!job) {
    const err = new Error("لم يتم العثور على المهمة.") as Error & { status?: number };
    err.status = 404;
    throw err;
  }
  if (job.status !== "uploading") {
    return toPublicSnapshot(job, false);
  }

  const totalParts = job.totalUploadChunks ?? 1;
  const partsDir = path.join(job.jobDir, "parts");
  const rawExt = path.extname(path.basename(job.fileName || "")).toLowerCase();
  const cleanExt = /^\.[a-z0-9]{1,10}$/.test(rawExt) ? rawExt : ".bin";
  const assembledPath = path.join(job.jobDir, `input${cleanExt}`);
  job.inputPath = assembledPath;

  job.status = "queued";
  job.percent = 20;
  job.label = "تم رفع الملف — جارِ بدء المعالجة في الخلفية...";
  notifyListeners(job);

  // Assemble parts cleanly on disk and execute in background
  void (async () => {
    try {
      const writeStream = fs.createWriteStream(assembledPath);
      for (let idx = 0; idx < totalParts; idx += 1) {
        if (job.abortController.signal.aborted) break;
        const partPath = path.join(partsDir, `part_${String(idx).padStart(6, "0")}`);
        if (!fs.existsSync(partPath)) {
          throw new Error(`الجزء رقم ${idx + 1} مفقود أثناء تجميع الملف.`);
        }
        await new Promise<void>((resolve, reject) => {
          const rs = fs.createReadStream(partPath);
          rs.on("error", reject);
          rs.on("end", () => resolve());
          rs.pipe(writeStream, { end: false });
        });
        await fsp.rm(partPath, { force: true }).catch(() => {});
      }
      await new Promise<void>((resolve, reject) => {
        writeStream.on("error", reject);
        writeStream.end(() => resolve());
      });

      await runJobExecution(job, () =>
        translateUploadedFilePath({
          filePath: assembledPath,
          fileSizeBytes: job.fileSizeBytes,
          fileName: job.fileName || "file",
          mimeType: job.mimeType,
          sourceLang: job.sourceLang,
          targetLang: job.targetLang,
          pageRange:
            job.pageStart || job.pageEnd
              ? { pageStart: job.pageStart, pageEnd: job.pageEnd }
              : undefined,
          onProgress: (ev) => applyProgress(job, ev),
          signal: job.abortController.signal,
        }),
      );
    } catch (err) {
      if (job.status !== "failed" && job.status !== "cancelled") {
        const mapped = mapTranslateError(err);
        job.status = "failed";
        job.error = mapped.message;
        job.label = mapped.message;
        job.completedAt = Date.now();
        notifyListeners(job);
      }
      cleanupUploadArtifacts(job);
    }
  })();

  return toPublicSnapshot(job, false);
}

export async function startDirectBackgroundJob(params: {
  mode: TranslateJobMode;
  text?: string;
  url?: string;
  fileBuffer?: Buffer;
  fileName?: string;
  mimeType?: string;
  sourceLang?: string;
  targetLang?: string;
  pageStart?: number;
  pageEnd?: number;
  ownerUid?: string;
  clientIp?: string;
}): Promise<TranslateJobSnapshot & { jobToken: string }> {
  const sourceLang = (params.sourceLang || "auto").trim().toLowerCase();
  const targetLang = (params.targetLang || "ar").trim().toLowerCase();

  if (params.mode === "file" && params.fileBuffer) {
    const uploadCheck = validateUploadedFileSecurity({
      fileName: params.fileName || "file",
      mimeType: params.mimeType,
      buffer: params.fileBuffer,
      ip: params.clientIp,
      uid: params.ownerUid,
      path: "/api/translate-media/jobs",
    });
    if (!uploadCheck.ok) {
      const err = new Error(uploadCheck.error) as Error & { status?: number };
      err.status = uploadCheck.status;
      throw err;
    }
  }

  const initialLabel =
    params.mode === "url"
      ? "جارِ فتح الرابط وفحص المحتوى في الخلفية..."
      : params.mode === "file"
        ? "جارِ تجهيز الملف في الخلفية..."
        : "جارِ تجهيز النص للترجمة في الخلفية...";

  const job = await createJobBase({
    mode: params.mode,
    fileName: params.fileName,
    mimeType: params.mimeType,
    fileSizeBytes: params.fileBuffer?.length,
    pageStart: params.pageStart,
    pageEnd: params.pageEnd,
    sourceLang,
    targetLang,
    status: "queued",
    percent: 4,
    label: initialLabel,
    hasUploadPhase: false,
    ownerUid: params.ownerUid,
    clientIp: params.clientIp,
  });

  job.url = params.url;
  job.text = params.text;
  notifyListeners(job);

  void runJobExecution(job, async () => {
    if (params.mode === "url") {
      return await translateFromUrl({
        url: params.url || "",
        sourceLang,
        targetLang,
        onProgress: (ev) => applyProgress(job, ev),
        signal: job.abortController.signal,
      });
    }
    if (params.mode === "file" && params.fileBuffer) {
      return await translateUploadedFile({
        buffer: params.fileBuffer,
        fileName: params.fileName || "file",
        mimeType: params.mimeType,
        sourceLang,
        targetLang,
        pageRange:
          params.pageStart || params.pageEnd
            ? { pageStart: params.pageStart, pageEnd: params.pageEnd }
            : undefined,
        onProgress: (ev) => applyProgress(job, ev),
        signal: job.abortController.signal,
      });
    }
    return await translatePlainText({
      text: params.text || "",
      sourceLang,
      targetLang,
      onProgress: (ev) => applyProgress(job, ev),
      signal: job.abortController.signal,
    });
  });

  return { ...toPublicSnapshot(job, false), jobToken: job.accessToken };
}

export function getTranslateJobSnapshot(
  jobId: string,
  includeResult = true,
): TranslateJobSnapshot | null {
  if (!VALID_JOB_ID_RE.test(jobId)) return null;
  const job = jobs.get(jobId);
  if (job) return toPublicSnapshot(job, includeResult);

  // Check disk fallback if server restarted after completion
  const statusFile = path.join(JOBS_ROOT_DIR, jobId, "status.json");
  try {
    if (fs.existsSync(statusFile)) {
      const parsed = JSON.parse(fs.readFileSync(statusFile, "utf8")) as TranslateJobSnapshot;
      if (!includeResult) parsed.result = undefined;
      return parsed;
    }
  } catch {
    // ignore corrupt snapshot
  }
  return null;
}

export function listAuthorizedTranslateJobSnapshots(
  ids: string[],
  opts: { verifiedUid?: string; tokensById?: Record<string, string> },
): TranslateJobSnapshot[] {
  const out: TranslateJobSnapshot[] = [];
  for (const id of ids.slice(0, 12)) {
    const cleanId = id.trim();
    if (!VALID_JOB_ID_RE.test(cleanId)) continue;
    const token = opts.tokensById?.[cleanId];
    const auth = authorizeTranslateJobAccess(cleanId, {
      verifiedUid: opts.verifiedUid,
      jobToken: typeof token === "string" ? token : undefined,
    });
    if (!auth.ok) continue;
    const snap = getTranslateJobSnapshot(cleanId, true);
    if (snap) out.push(snap);
  }
  return out;
}

export function cancelTranslateJob(jobId: string): TranslateJobSnapshot | null {
  if (!VALID_JOB_ID_RE.test(jobId)) return null;
  const job = jobs.get(jobId);
  if (!job) return null;
  if (job.status === "completed" || job.status === "failed" || job.status === "cancelled") {
    return toPublicSnapshot(job, true);
  }
  job.status = "cancelled";
  job.label = "تم إلغاء الترجمة";
  job.completedAt = Date.now();
  job.abortController.abort();
  cleanupUploadArtifacts(job);
  notifyListeners(job);
  return toPublicSnapshot(job, false);
}

export function subscribeTranslateJob(
  jobId: string,
  listener: (snap: TranslateJobSnapshot) => void,
): (() => void) | null {
  if (!VALID_JOB_ID_RE.test(jobId)) return null;
  const job = jobs.get(jobId);
  if (!job) return null;
  job.listeners.add(listener);
  return () => {
    job.listeners.delete(listener);
  };
}
