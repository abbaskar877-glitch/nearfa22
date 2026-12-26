import { Lock } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { useDevUserPreview } from "../lib/communityStories";
import { useCustomization } from "../lib/customization";
import { useLevelProgress } from "../lib/levelSystem";
import {
  getFeatureRuleForPath,
  isRuleUnlockedWithOverrides,
  useUserFeatureOverrides,
} from "../lib/levelUnlocks";
import { prefetchRoute } from "../lib/routePrefetch";
import { cn } from "../lib/utils";
import { NavIcon3D } from "./Icon3D";

type NavKind = "home" | "stories" | "path" | "vocab" | "account";

const NAV_ITEMS: Array<{
  id: NavKind;
  to: string;
  label: string;
  match: (p: string) => boolean;
}> = [
  { id: "home", to: "/", label: "الرئيسية", match: (p) => p === "/" },
  {
    id: "stories",
    to: "/stories",
    label: "القصص",
    match: (p) => p.startsWith("/stories") || p.startsWith("/illustrated-stories"),
  },
  {
    id: "path",
    to: "/oxford-path",
    label: "المسار",
    match: (p) =>
      p.startsWith("/oxford-path") ||
      p === "/learn" ||
      p === "/learn/" ||
      p.startsWith("/sign-language"),
  },
  { id: "vocab", to: "/words", label: "المفردات", match: (p) => p.startsWith("/words") },
  { id: "account", to: "/settings", label: "الإعدادات", match: (p) => p.startsWith("/settings") },
];

export const hasBottomNav = (pathname: string) =>
  !pathname.startsWith("/lesson") &&
  !pathname.startsWith("/oxford/lesson/") &&
  !pathname.startsWith("/oxford/review/") &&
  !pathname.startsWith("/oxford/story/") &&
  !pathname.startsWith("/sign-language/lesson/") &&
  !pathname.startsWith("/level-zero/lesson/") &&
  !pathname.startsWith("/story/") &&
  !pathname.startsWith("/illustrated-stories/") &&
  !pathname.startsWith("/path-story/") &&
  !pathname.startsWith("/stories/write") &&
  !pathname.startsWith("/stories/community/") &&
  !pathname.startsWith("/listening") &&
  !pathname.startsWith("/podcasts/") &&
  !pathname.startsWith("/cartoons") &&
  !pathname.startsWith("/cartoon/") &&
  !pathname.startsWith("/real-cartoon/") &&
  !pathname.startsWith("/school/lesson/") &&
  !pathname.startsWith("/ai-coach") &&
  !pathname.startsWith("/ni-na-call") &&
  !pathname.startsWith("/placement") &&
  !pathname.startsWith("/anatomy") &&
  !pathname.startsWith("/kids") &&
  !pathname.startsWith("/courses/") &&
  !/^\/(medical|specialties)\/[^/]+\/lesson/.test(pathname);

function NavIcon({ kind, active, locked }: { kind: NavKind; active: boolean; locked?: boolean }) {
  const map: Record<NavKind, "home" | "stories" | "path" | "vocab" | "settings"> = {
    home: "home",
    stories: "stories",
    path: "path",
    vocab: "vocab",
    account: "settings",
  };
  return (
    <span className="relative inline-flex">
      <NavIcon3D name={map[kind]} active={active} />
      {locked && (
        <span
          aria-hidden="true"
          className="absolute -top-1 -left-1.5 grid size-3.5 place-items-center rounded-full bg-amber-950/90 text-amber-200 ring-1 ring-white/45"
        >
          <Lock className="size-2" strokeWidth={2.5} />
        </span>
      )}
    </span>
  );
}

export function BottomNav() {
  const { pathname } = useLocation();
  const { customization } = useCustomization();
  const { user } = useAuth();
  const { isDev } = useDevUserPreview(user);
  const { level } = useLevelProgress();
  const featureOverrides = useUserFeatureOverrides();
  if (!hasBottomNav(pathname)) return null;

  const isNavLocked = (to: string) => {
    if (isDev) return false;
    const rule = getFeatureRuleForPath(to);
    return !isRuleUnlockedWithOverrides(rule?.id ?? null, level, rule?.requiredLevel ?? 1, featureOverrides);
  };
  const designId = customization.homeLayout.designId;

  // 0. WARM CREAM & ESPRESSO FLAGSHIP DOCK
  if (designId === "nova") {
    return (
      <nav
        aria-label="التنقل الرئيسي"
        className="navbar fixed inset-x-0 bottom-0 z-40 border-t border-[#9E6E46]/30 bg-[#F7F1E3]/98 pb-[env(safe-area-inset-bottom)] shadow-[0_-10px_24px_-16px_rgba(59,37,24,0.22)] backdrop-blur-md"
      >
        <ul className="mx-auto grid max-w-3xl grid-cols-5 px-2 py-1.5">
          {NAV_ITEMS.map(({ id, to, label, match }) => {
            const active = match(pathname);
            return (
              <li key={to}>
                <Link
                  to={to}
                  onMouseEnter={() => prefetchRoute(to)}
                  onTouchStart={() => prefetchRoute(to)}
                  onPointerDown={() => prefetchRoute(to)}
                  onFocus={() => prefetchRoute(to)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group relative flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl py-1 text-[10.5px] transition-all duration-150 active:scale-95",
                    active
                      ? "text-[#3B2518]"
                      : "text-[#755B4A] hover:text-[#3B2518]",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-8 place-items-center rounded-[11px] transition-all duration-150 group-active:scale-90",
                      active
                        ? "border border-[#9E6E46]/45 bg-[#4A3222] text-[#FAF6EE] shadow-[0_6px_14px_-8px_rgba(59,37,24,0.55)]"
                        : "",
                    )}
                  >
                    <NavIcon kind={id} active={active} locked={isNavLocked(to)} />
                  </span>
                  <span className={cn("leading-none", active ? "font-extrabold text-[#3B2518]" : "font-medium")}>
                    {label}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    );
  }

  // A. RAYCAST PRO (Smoky obsidian command dock with coral glowing accent bar)
  if (designId === "raycast") {
    return (
      <nav
        aria-label="التنقل الرئيسي"
        className="navbar fixed inset-x-3 bottom-[calc(0.55rem+env(safe-area-inset-bottom))] z-40 mx-auto max-w-md rounded-2xl border border-border bg-card/98 shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_18px_36px_-14px_rgba(0,0,0,0.8)]"
      >
        <ul className="grid grid-cols-5 px-1.5 py-1">
          {NAV_ITEMS.map(({ id, to, label, match }) => {
            const active = match(pathname);
            return (
              <li key={to}>
                <Link
                  to={to}
                  onMouseEnter={() => prefetchRoute(to)}
                  onTouchStart={() => prefetchRoute(to)}
                  onPointerDown={() => prefetchRoute(to)}
                  onFocus={() => prefetchRoute(to)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group relative flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl py-1 text-[10.5px] transition-all duration-150 active:scale-95",
                    active
                      ? "bg-primary/14 text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute top-0 h-[2px] w-7 rounded-full bg-primary shadow-[0_2px_8px_rgba(255,99,99,0.65)]"
                    />
                  )}
                  <span className="transition-transform duration-150 group-active:scale-90">
                    <NavIcon kind={id} active={active} locked={isNavLocked(to)} />
                  </span>
                  <span className={cn("leading-none", active ? "font-bold text-primary" : "font-medium")}>
                    {label}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    );
  }

  // B. STRIPE PRECISION (Crisp white architectural dock with indigo active underline)
  if (designId === "stripe") {
    return (
      <nav
        aria-label="التنقل الرئيسي"
        className="navbar fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/98 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_-10px_rgba(10,37,64,0.08)]"
      >
        <ul className="mx-auto grid max-w-3xl grid-cols-5 px-2 py-1">
          {NAV_ITEMS.map(({ id, to, label, match }) => {
            const active = match(pathname);
            return (
              <li key={to}>
                <Link
                  to={to}
                  onMouseEnter={() => prefetchRoute(to)}
                  onTouchStart={() => prefetchRoute(to)}
                  onPointerDown={() => prefetchRoute(to)}
                  onFocus={() => prefetchRoute(to)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group relative flex min-h-[50px] flex-col items-center justify-center gap-1 rounded-xl py-1 text-[10.5px] transition-all duration-150 active:scale-95",
                    active ? "text-primary" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0.5 h-[2.5px] w-7 rounded-full bg-primary"
                    />
                  )}
                  <span className="transition-transform duration-150 group-hover:-translate-y-0.5 group-active:scale-90">
                    <NavIcon kind={id} active={active} locked={isNavLocked(to)} />
                  </span>
                  <span className={cn("leading-none", active ? "font-bold" : "font-medium")}>
                    {label}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    );
  }

  // 1. CUPERTINO (Apple frosted floating glass dock)
  if (designId === "cupertino") {
    return (
      <nav
        aria-label="التنقل الرئيسي"
        className="navbar fixed inset-x-3 bottom-[calc(0.55rem+env(safe-area-inset-bottom))] z-40 mx-auto max-w-md rounded-[26px] border border-border/90 bg-card/98 shadow-[0_12px_28px_-12px_rgba(0,0,0,0.2)]"
      >
        <ul className="grid grid-cols-5 px-1.5 py-1">
          {NAV_ITEMS.map(({ id, to, label, match }) => {
            const active = match(pathname);
            return (
              <li key={to}>
                <Link
                  to={to}
                  onMouseEnter={() => prefetchRoute(to)}
                  onTouchStart={() => prefetchRoute(to)}
                  onPointerDown={() => prefetchRoute(to)}
                  onFocus={() => prefetchRoute(to)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-[20px] py-1 text-[10.5px] transition-all duration-150",
                    active
                      ? "bg-primary/12 text-primary"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <NavIcon kind={id} active={active} locked={isNavLocked(to)} />
                  <span className={cn("leading-none", active ? "font-semibold" : "font-medium")}>
                    {label}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    );
  }

  // 2. DUOLINGO (Chunky tactile framed active tab)
  if (designId === "duolingo") {
    return (
      <nav
        aria-label="التنقل الرئيسي"
        className="navbar fixed inset-x-0 bottom-0 z-40 border-t-2 border-border pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="mx-auto grid max-w-3xl grid-cols-5 gap-1 px-2.5 py-1.5">
          {NAV_ITEMS.map(({ id, to, label, match }) => {
            const active = match(pathname);
            return (
              <li key={to}>
                <Link
                  to={to}
                  onMouseEnter={() => prefetchRoute(to)}
                  onTouchStart={() => prefetchRoute(to)}
                  onPointerDown={() => prefetchRoute(to)}
                  onFocus={() => prefetchRoute(to)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-2xl border-2 py-1 text-[10.5px] transition-all duration-150 active:scale-95",
                    active
                      ? "border-primary bg-primary/12 text-primary"
                      : "border-transparent text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                  )}
                >
                  <NavIcon kind={id} active={active} locked={isNavLocked(to)} />
                  <span className={cn("leading-none", active ? "font-extrabold" : "font-bold")}>
                    {label}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    );
  }

  // 3. LINEAR (Floating dark precision command dock with hairline top indicator)
  if (designId === "linear") {
    return (
      <nav
        aria-label="التنقل الرئيسي"
        className="navbar fixed inset-x-3 bottom-[calc(0.55rem+env(safe-area-inset-bottom))] z-40 mx-auto max-w-md rounded-2xl border border-border bg-card/98 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_18px_36px_-14px_rgba(0,0,0,0.8)]"
      >
        <ul className="grid grid-cols-5 px-2 py-1">
          {NAV_ITEMS.map(({ id, to, label, match }) => {
            const active = match(pathname);
            return (
              <li key={to}>
                <Link
                  to={to}
                  onMouseEnter={() => prefetchRoute(to)}
                  onTouchStart={() => prefetchRoute(to)}
                  onPointerDown={() => prefetchRoute(to)}
                  onFocus={() => prefetchRoute(to)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group relative flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl py-1 text-[10.5px] transition-colors",
                    active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute top-0.5 h-[2px] w-6 rounded-full bg-primary"
                    />
                  )}
                  <NavIcon kind={id} active={active} locked={isNavLocked(to)} />
                  <span className={cn("leading-none", active ? "font-semibold" : "font-medium")}>
                    {label}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    );
  }

  // 4. NOTION (Flat archival paper bar with quiet editorial underline)
  if (designId === "notion") {
    return (
      <nav
        aria-label="التنقل الرئيسي"
        className="navbar fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/98 pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="mx-auto grid max-w-3xl grid-cols-5 px-2">
          {NAV_ITEMS.map(({ id, to, label, match }) => {
            const active = match(pathname);
            return (
              <li key={to}>
                <Link
                  to={to}
                  onMouseEnter={() => prefetchRoute(to)}
                  onTouchStart={() => prefetchRoute(to)}
                  onPointerDown={() => prefetchRoute(to)}
                  onFocus={() => prefetchRoute(to)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group relative flex min-h-[52px] flex-col items-center justify-center gap-1 py-1.5 text-[11px] transition-colors",
                    active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute top-0 h-[2px] w-9 bg-foreground"
                    />
                  )}
                  <NavIcon kind={id} active={active} locked={isNavLocked(to)} />
                  <span className={cn("leading-none", active ? "font-bold" : "font-medium")}>
                    {label}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    );
  }

  // 5. SPOTIFY (Sleek dark studio audio dock — unboxed crisp icon & label)
  if (designId === "spotify") {
    return (
      <nav
        aria-label="التنقل الرئيسي"
        className="navbar fixed inset-x-0 bottom-0 z-40 border-t border-border/60 bg-card/98 pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="mx-auto grid max-w-3xl grid-cols-5 px-2 py-1">
          {NAV_ITEMS.map(({ id, to, label, match }) => {
            const active = match(pathname);
            return (
              <li key={to}>
                <Link
                  to={to}
                  onMouseEnter={() => prefetchRoute(to)}
                  onTouchStart={() => prefetchRoute(to)}
                  onPointerDown={() => prefetchRoute(to)}
                  onFocus={() => prefetchRoute(to)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group flex min-h-[50px] flex-col items-center justify-center gap-1 py-1 text-[10.5px] transition-colors",
                    active ? "text-primary" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <NavIcon kind={id} active={active} locked={isNavLocked(to)} />
                  <span
                    className={cn(
                      "leading-none",
                      active ? "font-bold text-foreground" : "font-medium",
                    )}
                  >
                    {label}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    );
  }

  // 6. AIRBNB (Clean gallery white bar with crisp Coral active tint)
  if (designId === "airbnb") {
    return (
      <nav
        aria-label="التنقل الرئيسي"
        className="navbar fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/98 pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="mx-auto grid max-w-3xl grid-cols-5 px-2 py-1">
          {NAV_ITEMS.map(({ id, to, label, match }) => {
            const active = match(pathname);
            return (
              <li key={to}>
                <Link
                  to={to}
                  onMouseEnter={() => prefetchRoute(to)}
                  onTouchStart={() => prefetchRoute(to)}
                  onPointerDown={() => prefetchRoute(to)}
                  onFocus={() => prefetchRoute(to)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group flex min-h-[50px] flex-col items-center justify-center gap-1 py-1 text-[10.5px] transition-colors",
                    active ? "text-primary" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <NavIcon kind={id} active={active} locked={isNavLocked(to)} />
                  <span className={cn("leading-none", active ? "font-bold" : "font-medium")}>
                    {label}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    );
  }

  return (
    <nav
      aria-label="التنقل الرئيسي"
      className="fixed inset-x-0 bottom-0 z-40 rounded-t-[26px] border-t-[1.5px] border-foreground bg-[#1D1C2B] pb-[env(safe-area-inset-bottom)] text-white"
    >
      <ul className="mx-auto grid max-w-3xl grid-cols-5 gap-1 px-2.5 py-2">
        {NAV_ITEMS.map(({ id, to, label, match }) => {
          const active = match(pathname);
          return (
            <li key={to}>
              <Link
                to={to}
                onMouseEnter={() => prefetchRoute(to)}
                onTouchStart={() => prefetchRoute(to)}
                onPointerDown={() => prefetchRoute(to)}
                onFocus={() => prefetchRoute(to)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group relative flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-[18px] py-1 text-[10.5px] transition-all duration-150 active:scale-95",
                  active
                    ? "bg-[#F7B986] text-[#1D1C2B]"
                    : "text-white/65 hover:text-white",
                )}
              >
                <span className="transition-transform duration-150 group-active:scale-90">
                  <NavIcon kind={id} active={active} locked={isNavLocked(to)} />
                </span>
                <span className={cn("leading-none tracking-tight", active ? "font-extrabold" : "font-medium")}>
                  {label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
