const BASE = (import.meta.env.BASE_URL || "/").replace(/\/+$/, "");

/**
 * Resolves root-relative public/asset URLs cleanly under Vite `base`
 * (e.g. `/nearfa22/` on GitHub Pages) while leaving external, data,
 * blob, and already-prefixed URLs untouched.
 */
export function assetUrl(p: string): string {
  if (!p || /^(https?:|data:|blob:|#)/i.test(p)) return p;
  if (p.startsWith("./")) {
    const rel = p.slice(2);
    return BASE ? `${BASE}/${rel}` : `/${rel}`;
  }
  if (!p.startsWith("/")) return p;
  if (BASE && (p === BASE || p.startsWith(`${BASE}/`))) return p;
  return `${BASE}/${p.replace(/^\/+/, "")}`;
}
