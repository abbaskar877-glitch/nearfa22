import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function runWithViewTransition(update: () => void): void {
  if (typeof document !== "undefined") {
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => unknown;
    };
    if (typeof doc.startViewTransition === "function") {
      try {
        doc.startViewTransition(update);
        return;
      } catch {
        // fallback below
      }
    }
  }
  update();
}

