/**
 * Standalone Cloudflare Worker for Private Course Video Delivery (R2 Presigned URLs).
 *
 * Ready to copy & deploy directly with Wrangler (zero npm dependencies, zero hardcoded secrets):
 *   wrangler deploy worker/r2-signed-url.ts
 *
 * Required Cloudflare Secrets (`wrangler secret put <NAME>`):
 *   - R2_ACCOUNT_ID           (Cloudflare Account ID hosting the private R2 bucket)
 *   - R2_ACCESS_KEY_ID        (R2 S3-compatible Access Key ID with Object Read-Only permission)
 *   - R2_SECRET_ACCESS_KEY    (R2 S3-compatible Secret Access Key)
 *   - R2_BUCKET_NAME          (Private R2 bucket name, e.g. "nearfa-courses-private")
 *
 * Required Cloudflare Vars (`[vars]` in wrangler.toml or Dashboard -> Settings -> Variables):
 *   - ALLOWED_ORIGIN          (Comma-separated exact origins, e.g. "https://your-domain.com")
 *   - FIREBASE_PROJECT_ID     (Firebase project ID used to validate ID tokens & Firestore paths)
 *
 * Optional Cloudflare Vars / Secrets:
 *   - FIRESTORE_DATABASE_ID   (Defaults to "(default)"; set custom DB ID if used)
 *   - ADMIN_EMAILS            (Comma-separated verified admin emails)
 *   - R2_OBJECT_PREFIX        (Defaults to "courses")
 *   - VIDEO_URL_TTL_SEC       (Clamped to 900..1800 seconds = 15..30 minutes; defaults to 900)
 */

export interface WorkerEnv {
  R2_ACCOUNT_ID: string;
  R2_ACCESS_KEY_ID: string;
  R2_SECRET_ACCESS_KEY: string;
  R2_BUCKET_NAME: string;
  ALLOWED_ORIGIN: string;
  FIREBASE_PROJECT_ID: string;
  FIRESTORE_DATABASE_ID?: string;
  ADMIN_EMAILS?: string;
  R2_OBJECT_PREFIX?: string;
  VIDEO_URL_TTL_SEC?: string;
}

interface JwkKey {
  kid?: string;
  kty?: string;
  alg?: string;
  n?: string;
  e?: string;
}

interface VerifiedFirebaseUser {
  uid: string;
  email?: string;
  emailVerified: boolean;
  isAdminClaim: boolean;
}

interface FirestoreFieldValue {
  stringValue?: string;
  booleanValue?: boolean;
  integerValue?: string;
  doubleValue?: number;
  timestampValue?: string;
}

interface FirestoreDocument {
  fields?: Record<string, FirestoreFieldValue>;
}

const FIREBASE_JWKS_URL =
  "https://www.googleapis.com/service_account/v1/jwk/securetoken@system.gserviceaccount.com";
const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,96}$/;
const SAFE_DEVICE_ID_RE = /^[a-zA-Z0-9_-]{12,64}$/;
const MIN_TTL_SEC = 900; // 15 minutes
const MAX_TTL_SEC = 1800; // 30 minutes
const JWKS_CACHE_MS = 60 * 60 * 1000;

let jwksCache: { keys: JwkKey[]; fetchedAt: number } | null = null;

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  corsOrigin?: string,
): Response {
  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    Vary: "Origin",
  });
  if (corsOrigin) {
    headers.set("Access-Control-Allow-Origin", corsOrigin);
    headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
    headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Firebase-AppCheck");
    headers.set("Access-Control-Max-Age", "86400");
  }
  return new Response(JSON.stringify(body), { status, headers });
}

function resolveAllowedOrigin(request: Request, env: WorkerEnv): string | null {
  const origin = request.headers.get("Origin")?.trim();
  if (!origin || origin === "null") return null;

  let parsed: URL;
  try {
    parsed = new URL(origin);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;

  const normalized = parsed.origin.toLowerCase();
  const entries = (env.ALLOWED_ORIGIN || "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter((item) => item && item !== "*");

  for (const entry of entries) {
    try {
      const candidate = entry.startsWith("http://") || entry.startsWith("https://")
        ? new URL(entry).origin.toLowerCase()
        : "";
      if (candidate && normalized === candidate) {
        return parsed.origin;
      }
    } catch {
      // skip malformed allowlist entry
    }
  }
  return null;
}

function base64UrlToBytes(input: string): Uint8Array {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/") +
    "=".repeat((4 - (input.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

function decodeJwtJson<T>(segment: string): T {
  const text = new TextDecoder().decode(base64UrlToBytes(segment));
  return JSON.parse(text) as T;
}

async function fetchFirebaseJwks(forceRefresh = false): Promise<JwkKey[]> {
  const now = Date.now();
  if (!forceRefresh && jwksCache && now - jwksCache.fetchedAt < JWKS_CACHE_MS) {
    return jwksCache.keys;
  }
  const res = await fetch(FIREBASE_JWKS_URL);
  if (!res.ok) {
    throw new Error("failed-to-fetch-firebase-jwks");
  }
  const data = (await res.json()) as { keys?: JwkKey[] };
  const keys = Array.isArray(data.keys) ? data.keys : [];
  jwksCache = { keys, fetchedAt: now };
  return keys;
}

async function verifyFirebaseIdToken(
  token: string,
  projectId: string,
): Promise<VerifiedFirebaseUser | null> {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, sigB64] = parts;
  if (!headerB64 || !payloadB64 || !sigB64) return null;

  try {
    const header = decodeJwtJson<{ alg?: string; kid?: string }>(headerB64);
    if (header.alg !== "RS256" || !header.kid) return null;

    let jwks = await fetchFirebaseJwks(false);
    let jwk = jwks.find((k) => k.kid === header.kid && k.kty === "RSA");
    if (!jwk) {
      jwks = await fetchFirebaseJwks(true);
      jwk = jwks.find((k) => k.kid === header.kid && k.kty === "RSA");
    }
    if (!jwk || !jwk.n || !jwk.e) return null;

    const publicKey = await crypto.subtle.importKey(
      "jwk",
      { kty: "RSA", n: jwk.n, e: jwk.e, alg: "RS256", ext: true },
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["verify"],
    );

    const signingInput = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
    const signature = base64UrlToBytes(sigB64);
    const sigValid = await crypto.subtle.verify(
      "RSASSA-PKCS1-v1_5",
      publicKey,
      toArrayBuffer(signature),
      toArrayBuffer(signingInput),
    );
    if (!sigValid) return null;

    const payload = decodeJwtJson<{
      iss?: string;
      aud?: string;
      sub?: string;
      exp?: number;
      iat?: number;
      email?: string;
      email_verified?: boolean;
      admin?: boolean;
    }>(payloadB64);

    const nowSec = Math.floor(Date.now() / 1000);
    const expectedIss = `https://securetoken.google.com/${projectId}`;
    if (payload.iss !== expectedIss || payload.aud !== projectId) return null;
    if (typeof payload.sub !== "string" || !payload.sub || payload.sub.length > 128) return null;
    if (typeof payload.exp !== "number" || payload.exp <= nowSec) return null;
    if (typeof payload.iat !== "number" || payload.iat > nowSec + 60) return null;

    return {
      uid: payload.sub,
      email: typeof payload.email === "string" ? payload.email.toLowerCase() : undefined,
      emailVerified: payload.email_verified === true,
      isAdminClaim: payload.admin === true,
    };
  } catch {
    return null;
  }
}

function readFirestoreEpochMs(val?: FirestoreFieldValue): number {
  if (!val) return 0;
  if (val.timestampValue) {
    const parsed = Date.parse(val.timestampValue);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  if (val.integerValue !== undefined) {
    const parsed = Number(val.integerValue);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  if (typeof val.doubleValue === "number" && Number.isFinite(val.doubleValue)) {
    return Math.floor(val.doubleValue);
  }
  return 0;
}

async function fetchFirestoreDoc(
  env: WorkerEnv,
  docPath: string,
  bearerToken: string,
): Promise<FirestoreDocument | null> {
  const dbId = env.FIRESTORE_DATABASE_ID?.trim() || "(default)";
  const encodedDb = encodeURIComponent(dbId);
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(env.FIREBASE_PROJECT_ID)}/databases/${encodedDb}/documents/${docPath}`;

  try {
    const res = await fetch(url, {
      method: "GET",
      headers: { Authorization: `Bearer ${bearerToken}` },
    });
    if (!res.ok) return null;
    return (await res.json()) as FirestoreDocument;
  } catch {
    return null;
  }
}

async function isAuthorizedForLesson(
  env: WorkerEnv,
  user: VerifiedFirebaseUser,
  bearerToken: string,
  courseId: string,
  lessonId: string,
): Promise<{ allowed: boolean; objectKey?: string; reason: string }> {
  const adminEmails = new Set(
    (env.ADMIN_EMAILS || "")
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
  );
  const isAdmin =
    user.isAdminClaim || (user.emailVerified && Boolean(user.email) && adminEmails.has(user.email!));

  const courseDoc = await fetchFirestoreDoc(env, `courses/${courseId}`, bearerToken);
  const lessonDoc = await fetchFirestoreDoc(
    env,
    `courses/${courseId}/lessons/${lessonId}`,
    bearerToken,
  );
  const privateDoc = await fetchFirestoreDoc(
    env,
    `courses/${courseId}/lessons_private/${lessonId}`,
    bearerToken,
  );

  const courseFields = courseDoc?.fields ?? {};
  const lessonFields = lessonDoc?.fields ?? {};
  const privateFields = privateDoc?.fields ?? {};

  const ownerUid =
    courseFields.ownerUid?.stringValue || courseFields.instructorId?.stringValue || "";
  const isOwner = Boolean(ownerUid) && ownerUid === user.uid;
  const isFreeCourse = courseFields.isFree?.booleanValue === true;
  const isFreePreview = lessonFields.isFreePreview?.booleanValue === true;

  let hasActiveSub = false;
  if (!isAdmin && !isOwner && !isFreeCourse && !isFreePreview) {
    const subDoc = await fetchFirestoreDoc(
      env,
      `users/${user.uid}/course_subscriptions/${courseId}`,
      bearerToken,
    );
    const subFields = subDoc?.fields;
    if (subFields) {
      const status = subFields.status?.stringValue || "";
      const expiresAtMs = readFirestoreEpochMs(subFields.expiresAt);
      hasActiveSub = status === "active" && (expiresAtMs === 0 || expiresAtMs > Date.now());
    }
  }

  if (!isAdmin && !isOwner && !isFreeCourse && !isFreePreview && !hasActiveSub) {
    return { allowed: false, reason: "subscription-required" };
  }

  const rawConfiguredKey =
    privateFields.r2ObjectKey?.stringValue ||
    privateFields.hlsPath?.stringValue ||
    "";
  const prefix = (env.R2_OBJECT_PREFIX || "courses").replace(/^\/+|\/+$/g, "");
  const fallbackKey = `${prefix}/${courseId}/${lessonId}.mp4`;
  const candidateKey = (rawConfiguredKey || fallbackKey).trim().replace(/^\/+/, "");

  // Strict path-traversal protection on object key
  if (
    !candidateKey ||
    candidateKey.includes("..") ||
    candidateKey.includes("\\") ||
    candidateKey.includes("\0") ||
    /%2e|%2f|%5c/i.test(candidateKey) ||
    !candidateKey.startsWith(`${prefix}/`)
  ) {
    return { allowed: false, reason: "invalid-object-key" };
  }

  return { allowed: true, objectKey: candidateKey, reason: "ok" };
}

function toHex(bytes: ArrayBuffer | Uint8Array): string {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let out = "";
  for (let i = 0; i < arr.length; i += 1) {
    out += arr[i].toString(16).padStart(2, "0");
  }
  return out;
}

async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  return toHex(await crypto.subtle.digest("SHA-256", toArrayBuffer(data)));
}

async function hmacSha256(key: ArrayBuffer | Uint8Array, message: string): Promise<Uint8Array> {
  const keyBytes = key instanceof Uint8Array ? key : new Uint8Array(key);
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    toArrayBuffer(keyBytes),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign(
    "HMAC",
    cryptoKey,
    toArrayBuffer(new TextEncoder().encode(message)),
  );
  return new Uint8Array(sig);
}

function awsEncode(value: string): string {
  return encodeURIComponent(value).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
}

/**
 * Generates an AWS Signature Version 4 Presigned GET URL for Cloudflare R2.
 */
async function signR2PresignedGetUrl(params: {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
  objectKey: string;
  expiresSec: number;
}): Promise<string> {
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, ""); // YYYYMMDDTHHMMSSZ
  const dateStamp = amzDate.slice(0, 8); // YYYYMMDD
  const region = "auto";
  const service = "s3";
  const host = `${params.accountId}.r2.cloudflarestorage.com`;
  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;

  const encodedPath = `/${awsEncode(params.bucketName)}/${params.objectKey
    .split("/")
    .map(awsEncode)
    .join("/")}`;

  const queryEntries: Array<[string, string]> = [
    ["X-Amz-Algorithm", "AWS4-HMAC-SHA256"],
    ["X-Amz-Credential", `${params.accessKeyId}/${credentialScope}`],
    ["X-Amz-Date", amzDate],
    ["X-Amz-Expires", String(params.expiresSec)],
    ["X-Amz-SignedHeaders", "host"],
  ];
  queryEntries.sort(([a], [b]) => a.localeCompare(b));

  const canonicalQueryString = queryEntries
    .map(([k, v]) => `${awsEncode(k)}=${awsEncode(v)}`)
    .join("&");

  const canonicalRequest = [
    "GET",
    encodedPath,
    canonicalQueryString,
    `host:${host}\n`,
    "host",
    "UNSIGNED-PAYLOAD",
  ].join("\n");

  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    await sha256Hex(canonicalRequest),
  ].join("\n");

  const kDate = await hmacSha256(new TextEncoder().encode(`AWS4${params.secretAccessKey}`), dateStamp);
  const kRegion = await hmacSha256(kDate, region);
  const kService = await hmacSha256(kRegion, service);
  const kSigning = await hmacSha256(kService, "aws4_request");
  const signature = toHex(await hmacSha256(kSigning, stringToSign));

  return `https://${host}${encodedPath}?${canonicalQueryString}&X-Amz-Signature=${signature}`;
}

function getSafeTtlSec(env: WorkerEnv): number {
  const raw = Number(env.VIDEO_URL_TTL_SEC ?? MIN_TTL_SEC);
  if (!Number.isFinite(raw)) return MIN_TTL_SEC;
  return Math.min(MAX_TTL_SEC, Math.max(MIN_TTL_SEC, Math.floor(raw)));
}

function isValidWorkerId(val: unknown): val is string {
  return (
    typeof val === "string" &&
    SAFE_ID_RE.test(val.trim()) &&
    !val.includes("..") &&
    !val.includes("/") &&
    !val.includes("\\")
  );
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const corsOrigin = resolveAllowedOrigin(request, env);

    if (request.headers.get("Origin") && !corsOrigin) {
      return jsonResponse({ error: "Origin not allowed." }, 403);
    }

    if (request.method === "OPTIONS") {
      if (!corsOrigin) {
        return new Response(null, { status: 403 });
      }
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": corsOrigin,
          "Access-Control-Allow-Methods": "POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Firebase-AppCheck",
          "Access-Control-Max-Age": "86400",
          Vary: "Origin",
        },
      });
    }

    if (url.pathname !== "/video-url" || request.method !== "POST") {
      return jsonResponse({ error: "Not found." }, 404, corsOrigin ?? undefined);
    }

    if (
      !env.R2_ACCOUNT_ID ||
      !env.R2_ACCESS_KEY_ID ||
      !env.R2_SECRET_ACCESS_KEY ||
      !env.R2_BUCKET_NAME ||
      !env.FIREBASE_PROJECT_ID ||
      !env.ALLOWED_ORIGIN
    ) {
      return jsonResponse(
        { error: "Worker secrets or configuration variables are incomplete." },
        503,
        corsOrigin ?? undefined,
      );
    }

    const authHeader = request.headers.get("Authorization")?.trim() ?? "";
    if (!authHeader.startsWith("Bearer ")) {
      return jsonResponse({ error: "Missing Bearer token." }, 401, corsOrigin ?? undefined);
    }
    const idToken = authHeader.slice(7).trim();
    const user = await verifyFirebaseIdToken(idToken, env.FIREBASE_PROJECT_ID.trim());
    if (!user) {
      return jsonResponse({ error: "Invalid or expired Firebase ID token." }, 401, corsOrigin ?? undefined);
    }

    let body: { courseId?: unknown; lessonId?: unknown; deviceId?: unknown };
    try {
      body = (await request.json()) as { courseId?: unknown; lessonId?: unknown; deviceId?: unknown };
    } catch {
      return jsonResponse({ error: "Invalid JSON payload." }, 400, corsOrigin ?? undefined);
    }

    if (!isValidWorkerId(body.courseId) || !isValidWorkerId(body.lessonId)) {
      return jsonResponse({ error: "Invalid courseId or lessonId." }, 400, corsOrigin ?? undefined);
    }
    const deviceId = typeof body.deviceId === "string" ? body.deviceId.trim() : "";
    if (!SAFE_DEVICE_ID_RE.test(deviceId)) {
      return jsonResponse({ error: "Invalid deviceId." }, 400, corsOrigin ?? undefined);
    }

    const courseId = body.courseId.trim();
    const lessonId = body.lessonId.trim();
    const access = await isAuthorizedForLesson(env, user, idToken, courseId, lessonId);
    if (!access.allowed || !access.objectKey) {
      return jsonResponse(
        {
          code: access.reason === "invalid-object-key" ? "INVALID_SOURCE" : "SUBSCRIPTION_REQUIRED",
          error: "Access denied for this lesson.",
        },
        403,
        corsOrigin ?? undefined,
      );
    }

    const expiresSec = getSafeTtlSec(env);
    const playbackUrl = await signR2PresignedGetUrl({
      accountId: env.R2_ACCOUNT_ID.trim(),
      accessKeyId: env.R2_ACCESS_KEY_ID.trim(),
      secretAccessKey: env.R2_SECRET_ACCESS_KEY.trim(),
      bucketName: env.R2_BUCKET_NAME.trim(),
      objectKey: access.objectKey,
      expiresSec,
    });

    return jsonResponse(
      {
        ok: true,
        playbackUrl,
        expiresAtMs: Date.now() + expiresSec * 1000,
        ttlSec: expiresSec,
        courseId,
        lessonId,
      },
      200,
      corsOrigin ?? undefined,
    );
  },
};
