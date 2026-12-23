import { lazy, type ComponentType, type LazyExoticComponent } from "react";

const RELOAD_COOLDOWN_KEY = "nearfa-chunk-reload-ts";
const RELOAD_COOLDOWN_MS = 15_000;

export function isDynamicImportError(error: unknown): boolean {
  const msg =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : String(error || "");
  return (
    /failed to fetch dynamically imported module/i.test(msg) ||
    /importing a module script failed/i.test(msg) ||
    /error loading dynamically imported module/i.test(msg) ||
    /failed to load module script/i.test(msg) ||
    /loading chunk .* failed/i.test(msg) ||
    /loading css chunk .* failed/i.test(msg) ||
    /unable to preload css/i.test(msg) ||
    /mime type/i.test(msg) ||
    /unexpected token ['<]/i.test(msg) ||
    /load failed/i.test(msg) ||
    /outdated optimize dep/i.test(msg)
  );
}

export async function clearAppCachesSafely(): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    if ("caches" in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
  } catch {
    // ignore cache cleanup failures
  }
  try {
    if ("serviceWorker" in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.update().catch(() => {})));
    }
  } catch {
    // ignore SW update failures
  }
}

export function tryAutoReloadOnModuleError(error: unknown): boolean {
  if (typeof window === "undefined" || !isDynamicImportError(error)) {
    return false;
  }
  try {
    const now = Date.now();
    const last = Number(sessionStorage.getItem(RELOAD_COOLDOWN_KEY) || "0");
    if (Number.isFinite(last) && now - last < RELOAD_COOLDOWN_MS) {
      return false;
    }
    sessionStorage.setItem(RELOAD_COOLDOWN_KEY, String(now));
    void clearAppCachesSafely().finally(() => {
      window.location.reload();
    });
    return true;
  } catch {
    return false;
  }
}

function waitMs(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export async function retryDynamicImport<T>(
  importer: () => Promise<T>,
  options?: { autoReload?: boolean },
): Promise<T> {
  const delays = [150, 450];
  let lastError: unknown;

  for (let attempt = 0; attempt <= delays.length; attempt += 1) {
    try {
      return await importer();
    } catch (err) {
      lastError = err;
      if (attempt < delays.length && typeof window !== "undefined") {
        await waitMs(delays[attempt]);
        continue;
      }
    }
  }

  if (options?.autoReload && tryAutoReloadOnModuleError(lastError)) {
    // Wait briefly for reload, but NEVER hang Suspense forever if browser/webview blocks reload
    await waitMs(1800);
  }

  throw lastError;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyWithRetry<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>,
): LazyExoticComponent<T> {
  return lazy(() => retryDynamicImport(importer, { autoReload: true }));
}
