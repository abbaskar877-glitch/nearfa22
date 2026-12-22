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
    /loading chunk .* failed/i.test(msg) ||
    /loading css chunk .* failed/i.test(msg) ||
    /outdated optimize dep/i.test(msg)
  );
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
    window.location.reload();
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
  const delays = [350, 900];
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
    // Keep Suspense pending briefly while browser reloads cleanly
    return new Promise<T>(() => {});
  }

  throw lastError;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyWithRetry<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>,
): LazyExoticComponent<T> {
  return lazy(() => retryDynamicImport(importer, { autoReload: true }));
}
