import { CORE_UI_TRANSLATIONS, lookupCoreUiTranslation } from "./uiCoreTranslations";

const PACK_STORAGE_PREFIX = "nearfa-ui-pack-v2::";
const MANIFEST_STORAGE_KEY = "nearfa-ui-pack-manifest-v2";

// Languages pre-compiled as built-in static JSON packs under /ui-i18n/{code}.json
export const DEFAULT_BUILTIN_UI_LANGS = new Set<string>([
  "en",
  "de",
  "fr",
  "es",
  "tr",
  "fa",
  "ru",
  "ja",
  "ko",
  "zh",
  "zh-tw",
  "it",
  "pt",
  "ur",
  "ckb",
  "hi",
  "id",
  "nl",
  "pl",
  "uk",
  "sv",
]);

interface LoadedPackEntry {
  dict: Record<string, string>;
  valuesSet: Set<string>;
  version: string;
  isBuiltin: boolean;
  fullLoaded: boolean;
}

interface PackManifest {
  version: string;
  langs: Record<string, { count: number; bytes: number; file: string }>;
}

const memoryPacks = new Map<string, LoadedPackEntry>();
const inflightLoads = new Map<string, Promise<LoadedPackEntry | null>>();
let manifestCache: PackManifest | null = null;
let manifestPromise: Promise<PackManifest | null> | null = null;

function cleanLang(raw: string): string {
  return (raw || "ar").trim().toLowerCase().replace(/[^a-z0-9-]/g, "") || "ar";
}

function normalizeLookupText(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function buildValuesSet(dict: Record<string, string>): Set<string> {
  const set = new Set<string>();
  for (const val of Object.values(dict)) {
    if (val) set.add(val.trim());
  }
  return set;
}

function readCachedManifest(): PackManifest | null {
  if (manifestCache) return manifestCache;
  try {
    const raw = localStorage.getItem(MANIFEST_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PackManifest;
      if (parsed && parsed.langs && typeof parsed.langs === "object") {
        manifestCache = parsed;
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export function fetchPackManifest(): Promise<PackManifest | null> {
  if (manifestPromise) return manifestPromise;
  const baseUrl = import.meta.env.BASE_URL || "./";
  manifestPromise = fetch(`${baseUrl}ui-i18n/manifest.json`, { cache: "no-cache" })
    .then((r) => (r.ok ? (r.json() as Promise<PackManifest>) : null))
    .then((data) => {
      if (data && data.langs && typeof data.langs === "object") {
        manifestCache = data;
        try {
          localStorage.setItem(MANIFEST_STORAGE_KEY, JSON.stringify(data));
        } catch {
          // ignore quota errors
        }
        return data;
      }
      return manifestCache;
    })
    .catch(() => manifestCache);
  return manifestPromise;
}

export function isBuiltinUiLang(lang: string): boolean {
  const code = cleanLang(lang);
  if (code === "ar") return true;
  const manifest = readCachedManifest();
  if (manifest?.langs?.[code] || manifest?.langs?.[code.split("-")[0]]) {
    return true;
  }
  return DEFAULT_BUILTIN_UI_LANGS.has(code) || DEFAULT_BUILTIN_UI_LANGS.has(code.split("-")[0]);
}

function resolveStaticPackFile(code: string, manifest: PackManifest | null): string | null {
  const baseUrl = import.meta.env.BASE_URL || "./";
  const normalize = (p: string) =>
    p.startsWith("/ui-i18n/") ? `${baseUrl}${p.slice(1)}` : p.startsWith("ui-i18n/") ? `${baseUrl}${p}` : p;
  if (manifest?.langs?.[code]?.file) return normalize(manifest.langs[code].file);
  const base = code.split("-")[0];
  if (manifest?.langs?.[base]?.file) return normalize(manifest.langs[base].file);
  if (DEFAULT_BUILTIN_UI_LANGS.has(code)) return `${baseUrl}ui-i18n/${code}.json`;
  if (DEFAULT_BUILTIN_UI_LANGS.has(base)) return `${baseUrl}ui-i18n/${base}.json`;
  return null;
}

function hydrateSyncFromStorage(code: string): LoadedPackEntry {
  const existing = memoryPacks.get(code);
  if (existing) return existing;

  const base = code.split("-")[0];
  const core: Record<string, string> = {
    ...(CORE_UI_TRANSLATIONS[base] ?? {}),
    ...(CORE_UI_TRANSLATIONS[code] ?? {}),
  };

  let storedDict: Record<string, string> | null = null;
  let storedVersion = "";
  let storedFull = false;

  try {
    const raw = localStorage.getItem(`${PACK_STORAGE_PREFIX}${code}`);
    if (raw) {
      const parsed = JSON.parse(raw) as {
        v?: string;
        full?: boolean;
        d?: Record<string, string>;
      };
      if (parsed && parsed.d && typeof parsed.d === "object") {
        storedDict = parsed.d;
        storedVersion = parsed.v || "";
        storedFull = Boolean(parsed.full);
      }
    }
  } catch {
    // ignore storage errors
  }

  const merged: Record<string, string> = storedDict ? { ...storedDict, ...core } : { ...core };
  const entry: LoadedPackEntry = {
    dict: merged,
    valuesSet: buildValuesSet(merged),
    version: storedVersion,
    isBuiltin: isBuiltinUiLang(code),
    fullLoaded: storedFull || Object.keys(storedDict ?? {}).length >= 1500,
  };
  memoryPacks.set(code, entry);
  return entry;
}

function persistPackToStorage(code: string, entry: LoadedPackEntry) {
  try {
    const payload = JSON.stringify({
      v: entry.version,
      full: entry.fullLoaded,
      d: entry.dict,
    });
    // Only persist if reasonably sized for localStorage (~2.5 MB limit per language)
    if (payload.length <= 2_500_000) {
      localStorage.setItem(`${PACK_STORAGE_PREFIX}${code}`, payload);
    }
  } catch {
    // ignore quota errors; full pack stays in RAM for this session
  }
}

export function getUiPackEntrySync(lang: string): LoadedPackEntry | null {
  const code = cleanLang(lang);
  if (code === "ar") return null;
  return hydrateSyncFromStorage(code);
}

export function isUiPackReadySync(lang: string): boolean {
  const code = cleanLang(lang);
  if (code === "ar") return true;
  const entry = hydrateSyncFromStorage(code);
  return entry.fullLoaded;
}

export function mergeRuntimeTranslationsIntoPack(
  lang: string,
  incoming: Record<string, string>,
): boolean {
  const code = cleanLang(lang);
  if (code === "ar") return false;
  const entry = hydrateSyncFromStorage(code);
  let changed = false;
  for (const [k, v] of Object.entries(incoming)) {
    const cleanKey = normalizeLookupText(k);
    const cleanVal = typeof v === "string" ? v.trim() : "";
    if (!cleanKey || !cleanVal) continue;
    if (entry.dict[cleanKey] !== cleanVal) {
      entry.dict[cleanKey] = cleanVal;
      entry.valuesSet.add(cleanVal);
      changed = true;
    }
  }
  if (changed) {
    persistPackToStorage(code, entry);
  }
  return changed;
}

/**
 * Loads the complete pre-built static UI language pack (/ui-i18n/{lang}.json)
 * in a single fast request — zero live word-by-word translation lag.
 */
export function loadUiLanguagePack(lang: string): Promise<LoadedPackEntry | null> {
  const code = cleanLang(lang);
  if (code === "ar") return Promise.resolve(null);

  const cached = hydrateSyncFromStorage(code);
  const manifest = readCachedManifest();
  const desiredVersion = manifest?.version || "";

  if (cached.fullLoaded && (!desiredVersion || cached.version === desiredVersion)) {
    return Promise.resolve(cached);
  }

  const inflight = inflightLoads.get(code);
  if (inflight) return inflight;

  const task = (async () => {
    try {
      const freshManifest = manifest ?? (await fetchPackManifest());
      const staticFile = resolveStaticPackFile(code, freshManifest);
      let loadedDict: Record<string, string> | null = null;
      let isBuiltin = false;

      if (staticFile) {
        const verParam = freshManifest?.version ? `?v=${encodeURIComponent(freshManifest.version)}` : "";
        const res = await fetch(`${staticFile}${verParam}`);
        if (res.ok) {
          const parsed = (await res.json()) as Record<string, string>;
          if (parsed && typeof parsed === "object" && Object.keys(parsed).length > 0) {
            loadedDict = parsed;
            isBuiltin = true;
          }
        }
      }

      // Fallback for rare languages without a pre-built static pack yet
      if (!loadedDict) {
        const res = await fetch(`/api/ui-translate/bundle?lang=${encodeURIComponent(code)}`);
        if (res.ok) {
          const payload = (await res.json()) as { translations?: Record<string, string> };
          if (payload?.translations && typeof payload.translations === "object") {
            loadedDict = payload.translations;
          }
        }
      }

      if (loadedDict) {
        const base = code.split("-")[0];
        const core: Record<string, string> = {
          ...(CORE_UI_TRANSLATIONS[base] ?? {}),
          ...(CORE_UI_TRANSLATIONS[code] ?? {}),
        };
        const merged = { ...cached.dict, ...loadedDict, ...core };
        const nextEntry: LoadedPackEntry = {
          dict: merged,
          valuesSet: buildValuesSet(merged),
          version: freshManifest?.version || cached.version || "1",
          isBuiltin: isBuiltin || cached.isBuiltin,
          fullLoaded: true,
        };
        memoryPacks.set(code, nextEntry);
        persistPackToStorage(code, nextEntry);
        return nextEntry;
      }

      // Mark attempted so we don't loop fetches on 404/offline
      cached.fullLoaded = isBuiltin;
      return cached;
    } catch {
      return cached;
    } finally {
      inflightLoads.delete(code);
    }
  })();

  inflightLoads.set(code, task);
  return task;
}

const TRAILING_PUNCT_RE = /^([\s\S]*?)([:：…\.!؟\?·]+)$/;

/**
 * O(1) dictionary lookup against the loaded static language pack, core dictionary,
 * whitespace-normalized variant, trailing punctuation variant, and pattern templates.
 */
export function lookupUiTranslation(
  lang: string,
  text: string,
  entry?: LoadedPackEntry | null,
): string | undefined {
  const code = cleanLang(lang);
  if (code === "ar") return undefined;

  const trimmed = text.trim();
  if (!trimmed) return undefined;

  const pack = entry ?? hydrateSyncFromStorage(code);
  const dict = pack.dict;

  // 1. Direct O(1) hit
  const direct = dict[trimmed];
  if (direct) return direct;

  // 2. Whitespace-collapsed hit
  const normalized = normalizeLookupText(trimmed);
  if (normalized !== trimmed && dict[normalized]) {
    return dict[normalized];
  }

  // 2b. Bullet separator normalization (· vs •)
  const bulletSwapped = normalized.includes("•")
    ? normalized.replace(/\s*•\s*/g, " · ")
    : normalized.includes("·")
      ? normalized.replace(/\s*·\s*/g, " • ")
      : "";
  if (bulletSwapped && dict[bulletSwapped]) {
    return dict[bulletSwapped];
  }

  // 3. Core static dictionary & numeric pattern templates
  const coreHit =
    lookupCoreUiTranslation(code, normalized, dict) ??
    (bulletSwapped ? lookupCoreUiTranslation(code, bulletSwapped, dict) : undefined);
  if (coreHit) return coreHit;

  // 4. Trailing punctuation fallback (e.g. "اللغة النشطة:" -> "App Language:")
  const pm = TRAILING_PUNCT_RE.exec(normalized);
  if (pm) {
    const stem = pm[1].trim();
    const punct = pm[2];
    if (stem) {
      const stemHit = dict[stem] ?? lookupCoreUiTranslation(code, stem, dict);
      if (stemHit) {
        return `${stemHit}${punct}`;
      }
    }
  }

  return undefined;
}
