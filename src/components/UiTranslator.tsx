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
const originalAttrMap = new WeakMap<Element, Partial<Record<(typeof ATTRS)[number], string>>>();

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

    const builtinLang = isBuiltinUiLang(uiLang);

    const applyTree = (root: Node, queueMissing: boolean) => {
      if (applyingRef.current) return;
      applyingRef.current = true;
      try {
        const pack = uiLang === "ar" ? null : getUiPackEntrySync(uiLang);
        const valuesSet = pack?.valuesSet ?? null;
        const isStaticHost =
          typeof window !== "undefined" && /(^|\.)github\.io$/i.test(window.location.hostname);
        // On static hosts (no backend), rely purely on the static pack + core dictionary.
        // On live backend hosts, allow queuing any newly added missing phrases for instant translation.
        const allowQueue = queueMissing && uiLang !== "ar" && (!builtinLang || !isStaticHost);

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
              return;
            }

            const currentTrimmed = currentVal.trim();
            // O(1) Set check replaces the old O(N^2) Object.values().includes() bottleneck!
            if (
              orig === undefined ||
              (ARABIC_CHAR_RE.test(currentVal) &&
                currentVal !== orig &&
                (!valuesSet || !valuesSet.has(currentTrimmed)))
            ) {
              const isTargetScript =
                (activeLearningLang === "fa" ||
                  activeLearningLang === "ur" ||
                  activeLearningLang === "ps") &&
                (PERSIAN_ONLY_RE.test(currentVal) || URDU_PASHTO_ONLY_RE.test(currentVal));
              if (ARABIC_CHAR_RE.test(currentVal) && !isTargetScript) {
                orig = currentVal;
                originalTextMap.set(textNode, orig);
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

              if (uiLang === "ar") {
                if (origAttr !== undefined && curAttr !== origAttr) {
                  el.setAttribute(attr, origAttr);
                }
                continue;
              }

              const curTrimmed = curAttr.trim();
              if (
                origAttr === undefined ||
                (ARABIC_CHAR_RE.test(curAttr) &&
                  curAttr !== origAttr &&
                  (!valuesSet || !valuesSet.has(curTrimmed)))
              ) {
                if (ARABIC_CHAR_RE.test(curAttr)) {
                  if (!store) {
                    store = {};
                    originalAttrMap.set(el, store);
                  }
                  store[attr] = curAttr;
                  origAttr = curAttr;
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

    const isStaticHost =
      typeof window !== "undefined" && /(^|\.)github\.io$/i.test(window.location.hostname);
    const canLiveFallback = uiLang !== "ar" && (!builtinLang || !isStaticHost);

    // Only used as silent fallback for rare custom languages or newly added phrases on live backend hosts
    const scheduleFallbackFlush = () => {
      if (!canLiveFallback || queuedRef.current.size === 0 || flushingRef.current) {
        return;
      }
      if (flushTimerRef.current !== null) return;
      flushTimerRef.current = window.setTimeout(() => {
        flushTimerRef.current = null;
        void flushFallbackQueue();
      }, 160);
    };

    const flushFallbackQueue = async () => {
      if (!canLiveFallback || flushingRef.current || queuedRef.current.size === 0) {
        return;
      }
      flushingRef.current = true;
      const batch = Array.from(queuedRef.current).slice(0, 60);
      for (const item of batch) queuedRef.current.delete(item);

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
          const incoming = data.translations ?? {};
          const changed = mergeRuntimeTranslationsIntoPack(uiLang, incoming);
          for (const src of batch) {
            if (!incoming[src]) failedRef.current.add(src);
          }
          if (changed && document.body) {
            applyTree(document.body, false);
          }
        } else {
          for (const src of batch) failedRef.current.add(src);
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
