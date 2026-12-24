import crypto from "node:crypto";
import { once } from "node:events";
import fs from "node:fs";
import path from "node:path";
import type { Request, Response } from "express";
import { assertSafeExternalUrl, safeExternalFetch } from "./security.ts";

const BLOCK_SIZE = 512 * 1024; // 512 KB aligned blocks = 2x faster first byte & instant seeking
const MAX_RESPONSE_WINDOW = 3 * 1024 * 1024; // 3 MB per 206 response for snappy seeking
const PREFETCH_AHEAD_BLOCKS = 10; // Keep ~5 MB hot ahead of playhead
const MAX_PARALLEL_PREFETCH = 6; // 6 concurrent range fetches for much higher Archive.org throughput
const MAX_RAM_BLOCKS = 56; // ~28 MB max hot RAM cache (safe on 4GB container)
const MAX_DISK_BYTES = 280 * 1024 * 1024; // ~280 MB ephemeral SSD LRU cache in /tmp
const META_TTL_MS = 30 * 60 * 1000;
const DISK_CACHE_DIR = "/tmp/cartoon-stream-blocks";

const UPSTREAM_HEADERS: Record<string, string> = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  Referer: "https://archive.org/",
};

interface ResolvedVideoMeta {
  baseUrl: string;
  finalUrl: string;
  hash: string;
  totalSize: number;
  contentType: string;
  exp: number;
}

const metaCache = new Map<string, ResolvedVideoMeta>();
const inFlightMeta = new Map<string, Promise<ResolvedVideoMeta | null>>();
const ramBlockCache = new Map<string, Buffer>();
const inFlightBlocks = new Map<string, Promise<Buffer | null>>();

let diskUsageBytes = 0;
const diskEntries = new Map<string, { filePath: string; size: number; atime: number }>();

function ensureDiskDir(): void {
  try {
    if (!fs.existsSync(DISK_CACHE_DIR)) {
      fs.mkdirSync(DISK_CACHE_DIR, { recursive: true });
    }
  } catch {
    // ignore
  }
}

ensureDiskDir();

function hashUrl(url: string): string {
  return crypto.createHash("sha1").update(url).digest("hex").slice(0, 16);
}

function blockCacheKey(hash: string, blockIdx: number): string {
  return `${hash}_${blockIdx}`;
}

function putRamBlock(key: string, buf: Buffer): void {
  if (ramBlockCache.has(key)) {
    ramBlockCache.delete(key);
  } else if (ramBlockCache.size >= MAX_RAM_BLOCKS) {
    const oldest = ramBlockCache.keys().next().value;
    if (oldest) ramBlockCache.delete(oldest);
  }
  ramBlockCache.set(key, buf);
}

function getRamBlock(key: string): Buffer | null {
  const buf = ramBlockCache.get(key);
  if (!buf) return null;
  ramBlockCache.delete(key);
  ramBlockCache.set(key, buf);
  return buf;
}

function evictDiskIfNeeded(): void {
  if (diskUsageBytes <= MAX_DISK_BYTES) return;
  const sorted = [...diskEntries.entries()].sort((a, b) => a[1].atime - b[1].atime);
  for (const [k, entry] of sorted) {
    if (diskUsageBytes <= MAX_DISK_BYTES * 0.8) break;
    try {
      fs.unlinkSync(entry.filePath);
    } catch {
      // ignore
    }
    diskUsageBytes = Math.max(0, diskUsageBytes - entry.size);
    diskEntries.delete(k);
  }
}

function writeDiskBlock(key: string, buf: Buffer): void {
  try {
    ensureDiskDir();
    const filePath = path.join(DISK_CACHE_DIR, `${key}.bin`);
    fs.writeFile(filePath, buf, () => {
      const prev = diskEntries.get(key);
      if (prev) diskUsageBytes = Math.max(0, diskUsageBytes - prev.size);
      diskEntries.set(key, { filePath, size: buf.length, atime: Date.now() });
      diskUsageBytes += buf.length;
      evictDiskIfNeeded();
    });
  } catch {
    // ignore disk errors
  }
}

async function readDiskBlock(key: string): Promise<Buffer | null> {
  const filePath = path.join(DISK_CACHE_DIR, `${key}.bin`);
  try {
    const buf = await fs.promises.readFile(filePath);
    if (buf.length > 0) {
      const existing = diskEntries.get(key);
      if (existing) {
        existing.atime = Date.now();
      } else {
        diskEntries.set(key, { filePath, size: buf.length, atime: Date.now() });
        diskUsageBytes += buf.length;
      }
      return buf;
    }
  } catch {
    // cache miss
  }
  return null;
}

async function resolveVideoMeta(baseUrl: string, forceRefresh = false): Promise<ResolvedVideoMeta | null> {
  if (!forceRefresh) {
    const cached = metaCache.get(baseUrl);
    if (cached && cached.exp > Date.now() && cached.totalSize > 0) {
      return cached;
    }
  }

  const pending = inFlightMeta.get(baseUrl);
  if (pending && !forceRefresh) return pending;

  const job = (async (): Promise<ResolvedVideoMeta | null> => {
    try {
      await assertSafeExternalUrl(baseUrl);
      // Use a tiny 1-byte Range GET rather than HEAD so Archive.org always returns exact Content-Range total size & final CDN URL
      const { response: r, finalUrl } = await safeExternalFetch(baseUrl, {
        method: "GET",
        headers: {
          ...UPSTREAM_HEADERS,
          Range: "bytes=0-0",
        },
        signal: AbortSignal.timeout(15_000),
      });

      if (!r.ok && r.status !== 206) {
        return null;
      }
      // Drain tiny 1-byte body to free socket
      try {
        await r.arrayBuffer();
      } catch {
        // ignore
      }

      let totalSize = 0;
      const contentRange = r.headers.get("content-range") ?? "";
      const slashMatch = contentRange.match(/\/(\d+)$/);
      if (slashMatch) {
        totalSize = Number(slashMatch[1]);
      } else {
        totalSize = Number(r.headers.get("content-length") ?? 0);
      }

      if (!Number.isFinite(totalSize) || totalSize <= 0) {
        return null;
      }

      const meta: ResolvedVideoMeta = {
        baseUrl,
        finalUrl: finalUrl || baseUrl,
        hash: hashUrl(baseUrl),
        totalSize,
        contentType: r.headers.get("content-type") || "video/mp4",
        exp: Date.now() + META_TTL_MS,
      };
      metaCache.set(baseUrl, meta);
      return meta;
    } catch {
      return null;
    }
  })();

  inFlightMeta.set(baseUrl, job);
  try {
    return await job;
  } finally {
    inFlightMeta.delete(baseUrl);
  }
}

async function fetchBlockFromUpstream(
  meta: ResolvedVideoMeta,
  blockIdx: number,
  allowRetry = true,
): Promise<Buffer | null> {
  const start = blockIdx * BLOCK_SIZE;
  if (start >= meta.totalSize) return null;
  const end = Math.min(meta.totalSize - 1, start + BLOCK_SIZE - 1);

  try {
    const { response: r, finalUrl } = await safeExternalFetch(meta.finalUrl, {
      method: "GET",
      headers: {
        ...UPSTREAM_HEADERS,
        Range: `bytes=${start}-${end}`,
      },
      signal: AbortSignal.timeout(22_000),
    });

    if ((r.status === 403 || r.status === 404 || r.status >= 500) && allowRetry) {
      const refreshed = await resolveVideoMeta(meta.baseUrl, true);
      if (refreshed) {
        return fetchBlockFromUpstream(refreshed, blockIdx, false);
      }
      return null;
    }

    if (!r.ok && r.status !== 206) {
      return null;
    }

    if (finalUrl && finalUrl !== meta.finalUrl) {
      meta.finalUrl = finalUrl;
      meta.exp = Date.now() + META_TTL_MS;
    }

    const ab = await r.arrayBuffer();
    const buf = Buffer.from(ab);
    if (buf.length === 0) return null;
    return buf;
  } catch {
    if (allowRetry) {
      const refreshed = await resolveVideoMeta(meta.baseUrl, true);
      if (refreshed) {
        return fetchBlockFromUpstream(refreshed, blockIdx, false);
      }
    }
    return null;
  }
}

async function getBlock(meta: ResolvedVideoMeta, blockIdx: number): Promise<Buffer | null> {
  if (blockIdx < 0 || blockIdx * BLOCK_SIZE >= meta.totalSize) return null;
  const key = blockCacheKey(meta.hash, blockIdx);

  const inRam = getRamBlock(key);
  if (inRam) return inRam;

  const inDisk = await readDiskBlock(key);
  if (inDisk) {
    putRamBlock(key, inDisk);
    return inDisk;
  }

  const pending = inFlightBlocks.get(key);
  if (pending) return pending;

  const job = (async (): Promise<Buffer | null> => {
    const buf = await fetchBlockFromUpstream(meta, blockIdx, true);
    if (buf) {
      putRamBlock(key, buf);
      writeDiskBlock(key, buf);
    }
    return buf;
  })();

  inFlightBlocks.set(key, job);
  try {
    return await job;
  } finally {
    inFlightBlocks.delete(key);
  }
}

// Track active prefetch count globally so background prefetches stay smooth & bounded
let activePrefetches = 0;

function prefetchBlocksInBackground(meta: ResolvedVideoMeta, blockIndices: number[]): void {
  const maxBlock = Math.floor((meta.totalSize - 1) / BLOCK_SIZE);
  const targets = blockIndices.filter((idx) => {
    if (idx < 0 || idx > maxBlock) return false;
    const key = blockCacheKey(meta.hash, idx);
    if (ramBlockCache.has(key) || diskEntries.has(key) || inFlightBlocks.has(key)) return false;
    return true;
  });

  if (targets.length === 0) return;

  for (const idx of targets) {
    if (activePrefetches >= MAX_PARALLEL_PREFETCH * 2) break;
    activePrefetches++;
    void getBlock(meta, idx).finally(() => {
      activePrefetches = Math.max(0, activePrefetches - 1);
    });
  }
}

/**
 * Non-blocking warm-up triggered when a user opens an episode page.
 * Pre-resolves the Archive.org redirect and prefetches the header blocks,
 * tail block (late moov atom), and estimated clip start blocks in parallel!
 */
export function warmCartoonVideoStream(
  baseUrl: string,
  opts?: { startSec?: number; fullDurationSec?: number },
): void {
  if (!baseUrl) return;
  void (async () => {
    const meta = await resolveVideoMeta(baseUrl, false);
    if (!meta) return;
    const maxBlock = Math.floor((meta.totalSize - 1) / BLOCK_SIZE);
    const toWarm = new Set<number>([0, 1, 2, maxBlock]);
    if (maxBlock > 1) toWarm.add(maxBlock - 1);

    const startSec = Number(opts?.startSec ?? 0);
    const fullDur = Number(opts?.fullDurationSec ?? 0);
    if (startSec > 15 && fullDur > startSec + 10) {
      const ratio = Math.max(0, Math.min(0.95, startSec / fullDur));
      const estBlock = Math.floor((ratio * meta.totalSize) / BLOCK_SIZE);
      toWarm.add(Math.max(0, estBlock - 1));
      toWarm.add(estBlock);
      toWarm.add(Math.min(maxBlock, estBlock + 1));
      toWarm.add(Math.min(maxBlock, estBlock + 2));
    }

    prefetchBlocksInBackground(meta, [...toWarm]);
  })();
}

function parseByteRange(
  rangeHeader: string | undefined,
  totalSize: number,
): { start: number; end: number; isPartial: boolean } | null {
  if (!rangeHeader) {
    const end = Math.min(totalSize - 1, MAX_RESPONSE_WINDOW - 1);
    return { start: 0, end, isPartial: false };
  }
  const m = rangeHeader.match(/bytes=(\d*)-(\d*)/i);
  if (!m) return null;

  let start = m[1] ? Number(m[1]) : 0;
  let end = m[2] ? Number(m[2]) : totalSize - 1;

  if (!m[1] && m[2]) {
    // suffix range: bytes=-50000
    const suffix = Number(m[2]);
    start = Math.max(0, totalSize - suffix);
    end = totalSize - 1;
  }

  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= totalSize) {
    return null;
  }

  // Cap open-ended Range requests to 4MB windows so every seek snaps immediately and never clogs the socket
  if (!m[2]) {
    end = Math.min(totalSize - 1, start + MAX_RESPONSE_WINDOW - 1);
  } else {
    end = Math.min(totalSize - 1, Math.max(start, end), start + MAX_RESPONSE_WINDOW * 2 - 1);
  }

  return { start, end, isPartial: true };
}

export async function handleAcceleratedCartoonStream(
  req: Request,
  res: Response,
  baseVideoUrl: string,
): Promise<void> {
  const meta = await resolveVideoMeta(baseVideoUrl, false);
  if (!meta) {
    res.status(502).end();
    return;
  }

  res.setHeader("Content-Type", meta.contentType);
  res.setHeader("Accept-Ranges", "bytes");
  res.setHeader("Cache-Control", "public, max-age=86400");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");

  if (req.method === "HEAD") {
    res.setHeader("Content-Length", String(meta.totalSize));
    res.status(200).end();
    return;
  }

  const rangeHeader = typeof req.headers.range === "string" ? req.headers.range : undefined;
  const parsed = parseByteRange(rangeHeader, meta.totalSize);
  if (!parsed) {
    res.setHeader("Content-Range", `bytes */${meta.totalSize}`);
    res.status(416).end();
    return;
  }

  const { start, end, isPartial } = parsed;
  const contentLength = end - start + 1;

  let clientClosed = false;
  res.on("close", () => {
    if (!res.writableEnded) {
      clientClosed = true;
    }
  });

  const firstBlock = Math.floor(start / BLOCK_SIZE);
  const lastBlock = Math.floor(end / BLOCK_SIZE);

  // Kick off parallel read-ahead BEFORE waiting so blocks 1..6 arrive at 6x throughput!
  const aheadList: number[] = [];
  for (let b = firstBlock + 1; b <= lastBlock + PREFETCH_AHEAD_BLOCKS; b++) {
    aheadList.push(b);
  }
  prefetchBlocksInBackground(meta, aheadList);

  // Fetch the first block before committing status headers so we can still return 502 cleanly on error
  const firstBuf = await getBlock(meta, firstBlock);
  if (clientClosed) return;
  if (!firstBuf) {
    if (!res.headersSent) res.status(502).end();
    return;
  }

  if (isPartial) {
    res.status(206);
    res.setHeader("Content-Range", `bytes ${start}-${end}/${meta.totalSize}`);
    res.setHeader("Content-Length", String(contentLength));
  } else {
    res.status(206);
    res.setHeader("Content-Range", `bytes ${start}-${end}/${meta.totalSize}`);
    res.setHeader("Content-Length", String(contentLength));
  }

  let cursor = start;
  let currentBlockIdx = firstBlock;
  let currentBuf: Buffer | null = firstBuf;

  try {
    while (cursor <= end && !clientClosed) {
      if (!currentBuf) {
        currentBuf = await getBlock(meta, currentBlockIdx);
        if (clientClosed || !currentBuf) break;
      }

      const blockStartByte = currentBlockIdx * BLOCK_SIZE;
      const sliceStart = Math.max(0, cursor - blockStartByte);
      const remaining = end - cursor + 1;
      const sliceEnd = Math.min(currentBuf.length, sliceStart + remaining);

      if (sliceEnd <= sliceStart) break;
      const chunk = currentBuf.subarray(sliceStart, sliceEnd);
      const canContinue = res.write(chunk);
      cursor += chunk.length;

      if (!canContinue && !clientClosed) {
        await once(res, "drain");
      }

      currentBlockIdx++;
      currentBuf = null;

      // Continuously keep the prefetch pipeline full ahead of the stream
      if (cursor <= end) {
        prefetchBlocksInBackground(meta, [
          currentBlockIdx + 1,
          currentBlockIdx + 2,
          currentBlockIdx + 3,
          currentBlockIdx + 4,
        ]);
      }
    }
  } catch {
    // client disconnected or write error
  } finally {
    if (!res.writableEnded) {
      res.end();
    }
  }
}
