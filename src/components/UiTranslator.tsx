import { useEffect, useLayoutEffect, useRef } from "react";
import { usePrefs } from "../lib/prefs";
import { getUiLangInfo } from "../lib/uiLanguages";
import {
  getUiPackEntrySync,
  isBuiltinUiLang,
  loadUiLanguagePack,
  lookupUiTranslation,
  mergeRuntimeTranslationsIntoPack,
} from "../lib/uiPackLoader";

const DEFAULT_TITLE_AR = "nearfa — رحلتك في تعلّم اللغات";

const ARABIC_CHAR_RE = /[\u0600-\u06FF]/;
const PERSIAN_ONLY_RE = /[پچژگ]/;
const URDU_PASHTO_ONLY_RE = /[ٹڈڑںہھےټځڅډړږښګڼېۍ]/;
const ATTRS = ["placeholder", "title", "aria-label"] as const;

const originalTextMap = new WeakMap<Text, string>();
const lastAppliedTextMap = new WeakMap<Text, string>();
const originalAttrMap = new WeakMap<Element, Partial<Record<(typeof ATTRS)[number], string>>>();
const lastAppliedAttrMap = new WeakMap<Element, Partial<Record<(typeof ATTRS)[number], string>>>();

function normalizeClients5Target(lang: string): string {
  const clean = (lang || "").trim().toLowerCase().replace(/_/g, "-");
  if (!clean) return "en";
  if (clean === "zh" || clean === "zh-cn" || clean === "zh-hans") return "zh-CN";
  if (clean === "zh-tw" || clean === "zh-hant") return "zh-TW";
  if (clean === "nb" || clean === "nn") return "no";
  if (clean === "iw") return "he";
  if (clean === "in") return "id";
  if (clean === "fil") return "tl";
  return clean.split("-")[0] || clean;
}

async function fetchClients5UiChunk(
  chunk: string[],
  tl: string,
): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  if (chunk.length === 0) return out;
  const qs = chunk.map((t) => `q=${encodeURIComponent(t)}`).join("&");
  const url = `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=ar&tl=${encodeURIComponent(tl)}&${qs}`;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      referrerPolicy: "no-referrer",
      signal: controller.signal,
    });
    if (!res.ok) return out;
    const data = await res.json();
    if (chunk.length === 1) {
      const val =
        typeof data === "string"
          ? data
          : Array.isArray(data) && typeof data[0] === "string"
            ? data[0]
            : Array.isArray(data) && Array.isArray(data[0]) && typeof data[0][0] === "string"
              ? data[0][0]
              : "";
      const trimmed = val.trim();
      if (trimmed) out[chunk[0]] = trimmed;
      return out;
    }
    if (Array.isArray(data)) {
      for (let i = 0; i < chunk.length && i < data.length; i++) {
        const entry = data[i];
        const val =
          typeof entry === "string"
            ? entry
            : Array.isArray(entry) && typeof entry[0] === "string"
              ? entry[0]
              : "";
        const trimmed = val.trim();
        if (trimmed) out[chunk[i]] = trimmed;
      }
    }
  } catch {
    // Ignore transient network/CORS failures for individual UI phrases
  } finally {
    window.clearTimeout(timer);
  }
  return out;
}

async function translateViaClients5(
  texts: string[],
  targetLang: string,
): Promise<Record<string, string>> {
  const tl = normalizeClients5Target(targetLang);
  const result: Record<string, string> = {};
  const chunks: string[][] = [];
  let current: string[] = [];
  let currentLen = 0;

  for (const text of texts) {
    const encLen = encodeURIComponent(text).length + 3;
    if (current.length > 0 && (current.length >= 10 || currentLen + encLen > 1250)) {
      chunks.push(current);
      current = [];
      currentLen = 0;
    }
    current.push(text);
    currentLen += encLen;
  }
  if (current.length > 0) chunks.push(current);

  const concurrency = 3;
  let idx = 0;
  const workers = Array.from({ length: Math.min(concurrency, chunks.length) }, async () => {
    while (idx < chunks.length) {
      const myIdx = idx++;
      const partial = await fetchClients5UiChunk(chunks[myIdx], tl);
      Object.assign(result, partial);
    }
  });
  await Promise.all(workers);
  return result;
}

/**
 * Pre-loads the complete pre-built static UI language pack (/ui-i18n/{lang}.json)
 * into RAM + localStorage so switching happens synchronously in one frame (<1ms).
 */
export function prefetchUiLanguageBundle(lang: string): Promise<void> {
  return loadUiLanguagePack(lang).then(() => undefined);
}

function shouldSkipElement(el: Element | null, activeLearningLang: string): boolean {
  if (!el) return true;
  if (el.closest("[data-no-ui-translate='true']")) return true;
  const tag = el.tagName;
  if (tag === "SCRIPT" || tag === "STYLE" || tag === "NOSCRIPT" || tag === "CODE" || tag === "PRE") {
    return true;
  }
  if (el instanceof HTMLElement && el.isContentEditable) return true;
  if (
    (activeLearningLang === "fa" ||
      activeLearningLang === "ur" ||
      activeLearningLang === "ps" ||
      activeLearningLang === "ar") &&
    el.closest("[data-target-text='true']")
  ) {
    return true;
  }
  return false;
}

function splitOuterWhitespace(str: string): { lead: string; core: string; trail: string } {
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(str);
  if (!m) return { lead: "", core: str, trail: "" };
  return { lead: m[1], core: m[2], trail: m[3] };
}

export function UiTranslator() {
  const [prefs] = usePrefs();
  const uiLang = prefs.uiLang || "ar";
  const activeLearningLang = prefs.active || "en";
  const queuedRef = useRef<Set<string>>(new Set());
  const failedRef = useRef<Set<string>>(new Set());
  const flushingRef = useRef(false);
  const flushTimerRef = useRef<number | null>(null);
  const applyingRef = useRef(false);
  const hasTranslatedNonArRef = useRef(false);

  // Hydrate pack entry immediately on non-Arabic selection
  useEffect(() => {
    if (uiLang === "ar") return;
    void loadUiLanguagePack(uiLang);
  }, [uiLang]);

  // useLayoutEffect applies the entire built-in dictionary synchronously BEFORE browser paint!
  useLayoutEffect(() => {
    queuedRef.current.clear();
    failedRef.current.clear();
    if (flushTimerRef.current !== null) {
      window.clearTimeout(flushTimerRef.current);
      flushTimerRef.current = null;
    }

    if (uiLang === "ar") {
      if (document.title !== DEFAULT_TITLE_AR) document.title = DEFAULT_TITLE_AR;
      if (!hasTranslatedNonArRef.current) {
        return;
      }
    } else {
      hasTranslatedNonArRef.current = true;
    }

    const isStaticHost =
      typeof window !== "undefined" && /(^|\.)github\.io$/i.test(window.location.hostname);
    // Unused import guard: keep compatibility with pack loader
    void isBuiltinUiLang(uiLang);

    const applyTree = (root: Node, queueMissing: boolean) => {
      if (applyingRef.current) return;
      applyingRef.current = true;
      try {
        const pack = uiLang === "ar" ? null : getUiPackEntrySync(uiLang);
        const allowQueue = queueMissing && uiLang !== "ar";

        const walkNode = (node: Node) => {
          if (node.nodeType === Node.TEXT_NODE) {
            const textNode = node as Text;
            const parent = textNode.parentElement;
            if (shouldSkipElement(parent, activeLearningLang)) return;

            const currentVal = textNode.nodeValue ?? "";
            let orig = originalTextMap.get(textNode);

            if (uiLang === "ar") {
              if (orig !== undefined && currentVal !== orig) {
                textNode.nodeValue = orig;
              }
              lastAppliedTextMap.delete(textNode);
              return;
            }

            const lastApplied = lastAppliedTextMap.get(textNode);
            if (currentVal !== lastApplied) {
              if (ARABIC_CHAR_RE.test(currentVal)) {
                const isTargetScript =
                  (activeLearningLang === "fa" ||
                    activeLearningLang === "ur" ||
                    activeLearningLang === "ps") &&
                  (PERSIAN_ONLY_RE.test(currentVal) || URDU_PASHTO_ONLY_RE.test(currentVal));
                if (isTargetScript) {
                  originalTextMap.delete(textNode);
                  lastAppliedTextMap.delete(textNode);
                  return;
                }
                orig = currentVal;
                originalTextMap.set(textNode, orig);
              } else {
                // React updated this reused text node to a non-Arabic string (e.g. "Japanese").
                // Clear any stale cached Arabic original so we never clobber it back.
                if (orig !== undefined || lastApplied !== undefined) {
                  originalTextMap.delete(textNode);
                  lastAppliedTextMap.delete(textNode);
                }
                return;
              }
            }

            if (!orig || !ARABIC_CHAR_RE.test(orig)) return;
            const { lead, core, trail } = splitOuterWhitespace(orig);
            if (!core || core.length > 500) return;

            const translated = lookupUiTranslation(uiLang, core, pack);
            if (translated) {
              const formatted = `${lead}${translated}${trail}`;
              if (textNode.nodeValue !== formatted) {
                textNode.nodeValue = formatted;
              }
              lastAppliedTextMap.set(textNode, formatted);
            } else if (allowQueue && !failedRef.current.has(core)) {
              queuedRef.current.add(core);
            }
            return;
          }

          if (node.nodeType === Node.ELEMENT_NODE) {
            const el = node as Element;
            if (shouldSkipElement(el, activeLearningLang)) return;

            for (const attr of ATTRS) {
              const curAttr = el.getAttribute(attr);
              if (curAttr === null) continue;
              let store = originalAttrMap.get(el);
              let origAttr = store?.[attr];
              let lastAttrStore = lastAppliedAttrMap.get(el);
              const lastAttr = lastAttrStore?.[attr];

              if (uiLang === "ar") {
                if (origAttr !== undefined && curAttr !== origAttr) {
                  el.setAttribute(attr, origAttr);
                }
                if (lastAttrStore) delete lastAttrStore[attr];
                continue;
              }

              if (curAttr !== lastAttr) {
                if (ARABIC_CHAR_RE.test(curAttr)) {
                  if (!store) {
                    store = {};
                    originalAttrMap.set(el, store);
                  }
                  store[attr] = curAttr;
                  origAttr = curAttr;
                } else {
                  if (store) delete store[attr];
                  if (lastAttrStore) delete lastAttrStore[attr];
                  continue;
                }
              }

              if (!origAttr || !ARABIC_CHAR_RE.test(origAttr)) continue;
              const { core } = splitOuterWhitespace(origAttr);
              if (!core || core.length > 500) continue;
              const translated = lookupUiTranslation(uiLang, core, pack);
              if (translated) {
                if (el.getAttribute(attr) !== translated) {
                  el.setAttribute(attr, translated);
                }
                if (!lastAttrStore) {
                  lastAttrStore = {};
                  lastAppliedAttrMap.set(el, lastAttrStore);
                }
                lastAttrStore[attr] = translated;
              } else if (allowQueue && !failedRef.current.has(core)) {
                queuedRef.current.add(core);
              }
            }

            for (let i = 0; i < node.childNodes.length; i++) {
              walkNode(node.childNodes[i]);
            }
          }
        };

        walkNode(root);
      } finally {
        applyingRef.current = false;
      }
    };

    const canLiveFallback = uiLang !== "ar";

    // Translates missing Arabic UI phrases via backend (when available) + CORS-enabled clients5 fallback on all hosts
    const scheduleFallbackFlush = () => {
      if (!canLiveFallback || queuedRef.current.size === 0 || flushingRef.current) {
        return;
      }
      if (flushTimerRef.current !== null) return;
      flushTimerRef.current = window.setTimeout(() => {
        flushTimerRef.current = null;
        void flushFallbackQueue();
      }, 140);
    };

    const flushFallbackQueue = async () => {
      if (!canLiveFallback || flushingRef.current || queuedRef.current.size === 0) {
        return;
      }
      flushingRef.current = true;
      const batch = Array.from(queuedRef.current).slice(0, 60);
      for (const item of batch) queuedRef.current.delete(item);

      try {
        const incoming: Record<string, string> = {};

        if (!isStaticHost) {
          try {
            const langInfo = getUiLangInfo(uiLang);
            const res = await fetch("/api/ui-translate", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                targetLang: uiLang,
                targetLangName: langInfo.nameEn || langInfo.native,
                texts: batch,
              }),
            });
            if (res.ok) {
              const data = (await res.json()) as { translations?: Record<string, string> };
              const serverMap = data.translations ?? {};
              for (const [k, v] of Object.entries(serverMap)) {
                if (typeof v === "string" && v.trim()) {
                  incoming[k] = v.trim();
                }
              }
            }
          } catch {
            // Fall through to client-side translation
          }
        }

        const missing = batch.filter(
          (src) => !incoming[src] || !incoming[src].trim() || incoming[src].trim() === src.trim(),
        );
        if (missing.length > 0) {
          const clientMap = await translateViaClients5(missing, uiLang);
          for (const [k, v] of Object.entries(clientMap)) {
            if (typeof v === "string" && v.trim()) {
              incoming[k] = v.trim();
            }
          }
        }

        const changed = mergeRuntimeTranslationsIntoPack(uiLang, incoming);
        for (const src of batch) {
          if (!incoming[src] || !incoming[src].trim()) {
            failedRef.current.add(src);
          }
        }
        if (changed && document.body) {
          applyTree(document.body, false);
        }
      } catch {
        for (const src of batch) failedRef.current.add(src);
      } finally {
        flushingRef.current = false;
        if (queuedRef.current.size > 0) {
          scheduleFallbackFlush();
        }
      }
    };

    let cancelled = false;
    let packReady = uiLang === "ar" || Boolean(getUiPackEntrySync(uiLang)?.fullLoaded);

    if (uiLang !== "ar") {
      const nextTitle = lookupUiTranslation(uiLang, DEFAULT_TITLE_AR, getUiPackEntrySync(uiLang));
      if (nextTitle && document.title !== nextTitle) document.title = nextTitle;

      // Apply whatever is already in RAM/localStorage immediately before paint
      if (document.body) {
        applyTree(document.body, packReady && canLiveFallback);
        if (packReady && canLiveFallback) scheduleFallbackFlush();
      }

      if (!packReady) {
        // Load the full static pre-built pack in ONE fast request, then apply atomically
        void loadUiLanguagePack(uiLang).then(() => {
          if (cancelled || !document.body) return;
          packReady = true;
          const t = lookupUiTranslation(uiLang, DEFAULT_TITLE_AR, getUiPackEntrySync(uiLang));
          if (t && document.title !== t) document.title = t;
          applyTree(document.body, canLiveFallback);
          if (canLiveFallback) scheduleFallbackFlush();
        });
      }
    } else {
      if (document.body) applyTree(document.body, false);
      hasTranslatedNonArRef.current = false;
      return;
    }

    // Fast O(1) MutationObserver: translates newly rendered nodes synchronously before next paint
    const observer = new MutationObserver((mutations) => {
      if (applyingRef.current) return;
      const targets = new Set<Node>();
      for (const m of mutations) {
        if (m.type === "characterData" || m.type === "attributes") {
          targets.add(m.target);
        } else if (m.type === "childList") {
          m.addedNodes.forEach((n) => targets.add(n));
        }
      }
      if (targets.size === 0) return;
      targets.forEach((n) => {
        if (document.body?.contains(n)) applyTree(n, packReady && canLiveFallback);
      });
      if (packReady && canLiveFallback) scheduleFallbackFlush();
    });

    if (document.body) {
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: [...ATTRS],
      });
    }

    return () => {
      cancelled = true;
      if (flushTimerRef.current !== null) {
        window.clearTimeout(flushTimerRef.current);
        flushTimerRef.current = null;
      }
      observer.disconnect();
    };
  }, [uiLang, activeLearningLang]);

  return null;
}
