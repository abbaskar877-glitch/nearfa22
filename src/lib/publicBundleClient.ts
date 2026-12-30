import { auth } from "./firebase";

export interface PublicAppConfigBundlePayload {
  ok: boolean;
  syncSignals: Record<string, unknown> | null;
  nirPass: Record<string, unknown> | null;
  dailyMissions: Record<string, unknown> | null;
  fetchedAtMs: number;
}

const BUNDLE_MEMORY_TTL_MS = 10 * 60 * 1000;
let cachedBundle: { at: number; data: PublicAppConfigBundlePayload } | null = null;
let inFlightBundle: Promise<PublicAppConfigBundlePayload | null> | null = null;

export async function getPublicAppConfigBundle(
  force = false,
): Promise<PublicAppConfigBundlePayload | null> {
  if (typeof window === "undefined") return null;
  if (!force && cachedBundle && Date.now() - cachedBundle.at < BUNDLE_MEMORY_TTL_MS) {
    return cachedBundle.data;
  }
  if (!force && inFlightBundle) return inFlightBundle;

  const task = (async (): Promise<PublicAppConfigBundlePayload | null> => {
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), 3200);
    try {
      const res = await fetch("/api/app-config/public-bundle", {
        signal: ctrl.signal,
        cache: force ? "no-store" : "default",
      });
      const ct = res.headers.get("content-type") || "";
      if (!res.ok || !ct.includes("application/json")) return null;
      const json = (await res.json()) as Partial<PublicAppConfigBundlePayload>;
      if (!json?.ok) return null;
      const payload: PublicAppConfigBundlePayload = {
        ok: true,
        syncSignals: json.syncSignals ?? null,
        nirPass: json.nirPass ?? null,
        dailyMissions: json.dailyMissions ?? null,
        fetchedAtMs: Number(json.fetchedAtMs) || Date.now(),
      };
      cachedBundle = { at: Date.now(), data: payload };
      return payload;
    } catch {
      return null;
    } finally {
      window.clearTimeout(timer);
    }
  })().finally(() => {
    if (inFlightBundle === task) {
      inFlightBundle = null;
    }
  });

  if (!force) {
    inFlightBundle = task;
  }
  return task;
}

export async function invalidateServerPublicBundleCache(): Promise<void> {
  cachedBundle = null;
  if (typeof window === "undefined") return;
  try {
    const fb = auth?.currentUser;
    if (!fb) return;
    const token = await fb.getIdToken();
    if (!token) return;
    await fetch("/api/admin/app-config/invalidate", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      keepalive: true,
    }).catch(() => {});
  } catch {
    // ignore
  }
}
