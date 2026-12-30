import type { NavigateFunction, NavigationType } from "react-router-dom";

const HISTORY_STORAGE_KEY = "nearfa-nav-history-v1";
const MAX_HISTORY_ENTRIES = 60;

let historyStack: string[] = [];
let initialized = false;
let pendingPopTarget: string | null = null;

function loadStack(): string[] {
  if (initialized) return historyStack;
  initialized = true;
  try {
    const raw = sessionStorage.getItem(HISTORY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        historyStack = parsed
          .filter((item): item is string => typeof item === "string" && item.startsWith("/"))
          .slice(-MAX_HISTORY_ENTRIES);
      }
    }
  } catch {
    historyStack = [];
  }
  return historyStack;
}

function saveStack(stack: string[]): void {
  historyStack = stack.slice(-MAX_HISTORY_ENTRIES);
  try {
    sessionStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(historyStack));
  } catch {
    // ignore storage errors
  }
}

export function normalizeRouteKey(pathname: string, search = ""): string {
  const cleanPath = pathname || "/";
  return `${cleanPath}${search || ""}`;
}

export function recordRouteVisit(
  fullPath: string,
  navType: NavigationType,
): void {
  const stack = loadStack();
  const next = fullPath || "/";

  if (pendingPopTarget && pendingPopTarget === next) {
    pendingPopTarget = null;
    if (stack[stack.length - 1] !== next) {
      // Collapse back to the last occurrence if present, otherwise replace top
      const lastIdx = stack.lastIndexOf(next);
      if (lastIdx >= 0) {
        saveStack(stack.slice(0, lastIdx + 1));
      } else {
        const copy = stack.slice();
        if (copy.length > 0) copy[copy.length - 1] = next;
        else copy.push(next);
        saveStack(copy);
      }
    }
    return;
  }

  pendingPopTarget = null;

  if (stack.length === 0) {
    saveStack([next]);
    return;
  }

  const top = stack[stack.length - 1];
  if (top === next) return;

  if (navType === "REPLACE") {
    const copy = stack.slice();
    copy[copy.length - 1] = next;
    saveStack(copy);
    return;
  }

  if (navType === "POP") {
    const lastIdx = stack.lastIndexOf(next);
    if (lastIdx >= 0) {
      saveStack(stack.slice(0, lastIdx + 1));
      return;
    }
  }

  // Forward push: avoid immediate ping-pong if top-1 equals next
  if (stack.length >= 2 && stack[stack.length - 2] === next) {
    saveStack(stack.slice(0, -1));
    return;
  }

  saveStack([...stack, next]);
}

export function getPreviousRoute(currentFullPath?: string): string | null {
  const stack = loadStack();
  const cur = currentFullPath || stack[stack.length - 1] || "/";
  for (let i = stack.length - 1; i >= 0; i--) {
    const candidate = stack[i];
    if (candidate && candidate !== cur) {
      return candidate;
    }
  }
  return null;
}

export function goSmartBack(
  navigate: NavigateFunction,
  currentFullPath: string,
  fallback = "/",
): boolean {
  const stack = loadStack();
  let targetIndex = -1;
  for (let i = stack.length - 1; i >= 0; i--) {
    if (stack[i] && stack[i] !== currentFullPath) {
      targetIndex = i;
      break;
    }
  }

  if (targetIndex >= 0) {
    const target = stack[targetIndex];
    pendingPopTarget = target;
    saveStack(stack.slice(0, targetIndex + 1));
    navigate(target, { replace: true });
    return true;
  }

  pendingPopTarget = fallback;
  navigate(fallback, { replace: true });
  return false;
}

const BACK_LINK_EXACT_LABELS = new Set([
  "رجوع",
  "رجوع للرئيسية",
  "العودة",
  "العودة للرئيسية",
  "العودة إلى الرئيسية",
  "رجوع للمسار",
  "رجوع إلى المسار",
  "رجوع إلى القصص",
  "رجوع للتخصصات",
  "رجوع للتخصصات الطبية",
  "رجوع للأفلام",
  "رجوع إلى مسار القصص",
  "رجوع للقائمة",
  "Back",
]);

export function isInterceptableBackAnchor(anchor: HTMLAnchorElement): boolean {
  if (anchor.dataset.forceHome === "true" || anchor.dataset.smartBack === "off") {
    return false;
  }
  if (anchor.target && anchor.target !== "_self") {
    return false;
  }
  const aria = (anchor.getAttribute("aria-label") || "").trim();
  if (!aria) return false;
  return BACK_LINK_EXACT_LABELS.has(aria);
}
