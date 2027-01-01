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
import { useSpecialFullLearningAccess } from "../lib/userHandle";
import { cn } from "../lib/utils";

type NavKind = "home" | "reading" | "path" | "vocab" | "account";

const NAV_ITEMS: Array<{
  id: NavKind;
  to: string;
  label: string;
  match: (p: string) => boolean;
}> = [
  { id: "home", to: "/", label: "الرئيسية", match: (p) => p === "/" },
  {
    id: "reading",
    to: "/reading-listening",
    label: "قراءة واستماع",
    match: (p) =>
      p.startsWith("/reading-listening") ||
      p.startsWith("/stories") ||
      p.startsWith("/illustrated-stories") ||
      p.startsWith("/podcasts") ||
      p.startsWith("/cartoons") ||
      p.startsWith("/listening"),
  },
  {
    id: "path",
    to: "/paths",
    label: "المسارات",
    match: (p) =>
      p.startsWith("/paths") ||
      p.startsWith("/oxford-path") ||
      p === "/learn" ||
      p === "/learn/" ||
      p.startsWith("/stories-path") ||
      p.startsWith("/specialties") ||
      p.startsWith("/medical") ||
      p.startsWith("/sign-language") ||
      p.startsWith("/listen-analyze") ||
      p.startsWith("/exams") ||
      p.startsWith("/ielts-mastery") ||
      p.startsWith("/exam-mastery") ||
      p.startsWith("/kids-path"),
  },
  {
    id: "vocab",
    to: "/vocab-sentences",
    label: "المفردات والجمل",
    match: (p) =>
      p.startsWith("/vocab-sentences") ||
      p.startsWith("/words") ||
      p.startsWith("/sentences") ||
      p.startsWith("/review") ||
      p.startsWith("/notebook") ||
      p.startsWith("/roleplay") ||
      p.startsWith("/idioms") ||
      p.startsWith("/dictation") ||
      p.startsWith("/sentence-builder") ||
      p.startsWith("/grammar") ||
      p.startsWith("/spelling") ||
      p.startsWith("/verbs-lab") ||
      p.startsWith("/confusables") ||
      p.startsWith("/places"),
  },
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
  !pathname.startsWith("/animation") &&
  !pathname.startsWith("/school/lesson/") &&
  !pathname.startsWith("/ai-coach") &&
  !pathname.startsWith("/ni-na-call") &&
  !pathname.startsWith("/placement") &&
  !pathname.startsWith("/anatomy") &&
  !pathname.startsWith("/kids") &&
  !pathname.startsWith("/courses/") &&
  !pathname.startsWith("/youtube-videos/") &&
  !pathname.startsWith("/room-builder") &&
  !/^\/(medical|specialties)\/[^/]+\/lesson/.test(pathname) &&
  !/^\/ielts-mastery\/\d+/.test(pathname) &&
  !/^\/exam-mastery\/[^/]+\/\d+/.test(pathname) &&
  !/^\/listen-analyze\/[^/]+\/\d+/.test(pathname);

/**
 * Refined, bespoke minimal editorial icon set replacing the old 3D dock icons.
 * Uses balanced geometric curves and crisp dual-tone fills on the active tab.
 */
function NavIconModern({ kind, active }: { kind: NavKind; active: boolean }) {
  const sw = active ? 2 : 1.75;

  switch (kind) {
    case "home":
      return (
        <svg viewBox="0 0 24 24" className="size-[21px]" fill="none" aria-hidden="true">
          {active ? (
            <>
              <path
                d="M3.75 10.65a2 2 0 0 1 .74-1.56l6.25-5.05a2 2 0 0 1 2.52 0l6.25 5.05a2 2 0 0 1 .74 1.56V18.5a2.5 2.5 0 0 1-2.5 2.5h-2.9a1 1 0 0 1-1-1v-4.25a1.85 1.85 0 0 0-3.7 0V20a1 1 0 0 1-1 1h-2.9a2.5 2.5 0 0 1-2.5-2.5v-7.85Z"
                fill="currentColor"
              />
              <rect
                x="10.25"
                y="14.25"
                width="3.5"
                height="6.75"
                rx="1.5"
                className="fill-[#E6C58D]"
                opacity="0.85"
              />
            </>
          ) : (
            <path
              d="M4.2 10.6 10.8 5.2a1.9 1.9 0 0 1 2.4 0l6.6 5.4a1.8 1.8 0 0 1 .65 1.38V18.2a2.3 2.3 0 0 1-2.3 2.3H15a1 1 0 0 1-1-1v-3.85a2 2 0 0 0-4 0V19.5a1 1 0 0 1-1 1H5.85a2.3 2.3 0 0 1-2.3-2.3v-6.22a1.8 1.8 0 0 1 .65-1.38Z"
              stroke="currentColor"
              strokeWidth={sw}
              strokeLinejoin="round"
            />
          )}
        </svg>
      );

    case "reading":
      return (
        <svg viewBox="0 0 24 24" className="size-[21px]" fill="none" aria-hidden="true">
          {active ? (
            <>
              <path
                d="M4 6.75A2.25 2.25 0 0 1 6.25 4.5H10a2.75 2.75 0 0 1 2 0.87A2.75 2.75 0 0 1 14 4.5h3.75A2.25 2.25 0 0 1 20 6.75v9.5a1.75 1.75 0 0 1-1.75 1.75H14.1a2.1 2.1 0 0 0-1.57.71l-.2.22a.45.45 0 0 1-.66 0l-.2-.22A2.1 2.1 0 0 0 9.9 18H5.75A1.75 1.75 0 0 1 4 16.25v-9.5Z"
                fill="currentColor"
              />
              <path
                d="M12 5.4v12.8"
                stroke="#E6C58D"
                strokeWidth="1.5"
                strokeLinecap="round"
                opacity="0.9"
              />
              <circle cx="17.25" cy="8.25" r="2.2" fill="#E6C58D" />
              <path d="M16.55 7.4v1.7l1.35-.85-1.35-.85Z" fill="#3D2314" />
            </>
          ) : (
            <>
              <path
                d="M3.75 6.8A2.1 2.1 0 0 1 5.85 4.7H9.9a2.5 2.5 0 0 1 2.1 1.15A2.5 2.5 0 0 1 14.1 4.7h4.05a2.1 2.1 0 0 1 2.1 2.1v9.45a1.65 1.65 0 0 1-1.65 1.65h-4.3a2.2 2.2 0 0 0-1.85 1l-.45.65-.45-.65a2.2 2.2 0 0 0-1.85-1H5.4a1.65 1.65 0 0 1-1.65-1.65V6.8Z"
                stroke="currentColor"
                strokeWidth={sw}
                strokeLinejoin="round"
              />
              <path
                d="M12 6v12.1M7 9.2h2.6M14.4 9.2H17M14.4 12.6H17"
                stroke="currentColor"
                strokeWidth={1.6}
                strokeLinecap="round"
              />
            </>
          )}
        </svg>
      );

    case "path":
      return (
        <svg viewBox="0 0 24 24" className="size-[21px]" fill="none" aria-hidden="true">
          {active ? (
            <>
              <circle cx="12" cy="12" r="9.1" fill="currentColor" />
              <ellipse
                cx="12"
                cy="12"
                rx="10.2"
                ry="3.6"
                transform="rotate(-24 12 12)"
                stroke="#E6C58D"
                strokeWidth="1.9"
                fill="none"
              />
              <circle cx="12" cy="12" r="3.2" fill="#E6C58D" />
              <circle cx="18.3" cy="6.2" r="1.4" fill="#FAF5EB" />
            </>
          ) : (
            <>
              <circle cx="12" cy="12" r="5.3" stroke="currentColor" strokeWidth={sw} />
              <ellipse
                cx="12"
                cy="12"
                rx="9.8"
                ry="3.6"
                transform="rotate(-24 12 12)"
                stroke="currentColor"
                strokeWidth={sw}
              />
              <circle cx="17.8" cy="5.8" r="1.25" fill="currentColor" />
            </>
          )}
        </svg>
      );

    case "vocab":
      return (
        <svg viewBox="0 0 24 24" className="size-[21px]" fill="none" aria-hidden="true">
          {active ? (
            <>
              <rect
                x="4.5"
                y="6"
                width="11.5"
                height="14.2"
                rx="2.6"
                transform="rotate(-8 4.5 6)"
                fill="currentColor"
                opacity="0.45"
              />
              <rect x="7.5" y="4.2" width="12.2" height="15.2" rx="2.8" fill="currentColor" />
              <path
                d="M11 9.5h5.2M11 13h3.6"
                stroke="#E6C58D"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </>
          ) : (
            <>
              <rect
                x="4"
                y="6.2"
                width="11"
                height="13.5"
                rx="2.3"
                transform="rotate(-9 4 6.2)"
                stroke="currentColor"
                strokeWidth={sw}
                opacity="0.65"
              />
              <rect
                x="8.2"
                y="4.2"
                width="11.6"
                height="14.8"
                rx="2.5"
                stroke="currentColor"
                strokeWidth={sw}
                fill="var(--card, #FAF6EE)"
              />
              <path
                d="M11.3 9.4h5.4M11.3 13h3.6"
                stroke="currentColor"
                strokeWidth={1.65}
                strokeLinecap="round"
              />
            </>
          )}
        </svg>
      );

    case "account":
      return (
        <svg viewBox="0 0 24 24" className="size-[21px]" fill="none" aria-hidden="true">
          {active ? (
            <>
              <path
                d="M10.4 3.4c.38-1.1 1.94-1.1 2.32 0l.4 1.15a1.2 1.2 0 0 0 1.63.72l1.1-.52c1.05-.49 2.15.61 1.66 1.66l-.52 1.1a1.2 1.2 0 0 0 .72 1.63l1.15.4c1.1.38 1.1 1.94 0 2.32l-1.15.4a1.2 1.2 0 0 0-.72 1.63l.52 1.1c.49 1.05-.61 2.15-1.66 1.66l-1.1-.52a1.2 1.2 0 0 0-1.63.72l-.4 1.15c-.38 1.1-1.94 1.1-2.32 0l-.4-1.15a1.2 1.2 0 0 0-1.63-.72l-1.1.52c-1.05.49-2.15-.61-1.66-1.66l.52-1.1a1.2 1.2 0 0 0-.72-1.63l-1.15-.4c-1.1-.38-1.1-1.94 0-2.32l1.15-.4a1.2 1.2 0 0 0 .72-1.63l-.52-1.1c-.49-1.05.61-2.15 1.66-1.66l1.1.52a1.2 1.2 0 0 0 1.63-.72l.4-1.15Z"
                fill="currentColor"
              />
              <circle cx="11.56" cy="11.7" r="3.1" fill="#E6C58D" />
            </>
          ) : (
            <>
              <path
                d="M12 15.1a3.1 3.1 0 1 0 0-6.2 3.1 3.1 0 0 0 0 6.2Z"
                stroke="currentColor"
                strokeWidth={sw}
              />
              <path
                d="M19.4 13.1c.07-.36.1-.73.1-1.1s-.03-.74-.1-1.1l1.7-1.32a.8.8 0 0 0 .2-.99l-1.6-2.77a.8.8 0 0 0-.96-.35l-2 .8a7.4 7.4 0 0 0-1.9-1.1l-.3-2.13a.8.8 0 0 0-.79-.67h-3.2a.8.8 0 0 0-.79.67l-.3 2.13a7.4 7.4 0 0 0-1.9 1.1l-2-.8a.8.8 0 0 0-.96.35l-1.6 2.77a.8.8 0 0 0 .2.99l1.7 1.32c-.07.36-.1.73-.1 1.1s.03.74.1 1.1l-1.7 1.32a.8.8 0 0 0-.2.99l1.6 2.77a.8.8 0 0 0 .96.35l2-.8c.58.45 1.22.83 1.9 1.1l.3 2.13a.8.8 0 0 0 .79.67h3.2a.8.8 0 0 0 .79-.67l.3-2.13c.68-.27 1.32-.65 1.9-1.1l2 .8a.8.8 0 0 0 .96-.35l1.6-2.77a.8.8 0 0 0-.2-.99L19.4 13.1Z"
                stroke="currentColor"
                strokeWidth={sw}
                strokeLinejoin="round"
              />
            </>
          )}
        </svg>
      );
  }
}

function NavIcon({ kind, active, locked }: { kind: NavKind; active: boolean; locked?: boolean }) {
  return (
    <span className="relative inline-flex items-center justify-center">
      <NavIconModern kind={kind} active={active} />
      {locked && (
        <span
          aria-hidden="true"
          className="absolute -top-1.5 -left-2 grid size-3.5 place-items-center rounded-full bg-[#3D2314] text-[#F7DC9F] ring-1 ring-white/60"
        >
          <Lock className="size-2" strokeWidth={2.6} />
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
  const hasFullLearningAccess = useSpecialFullLearningAccess(user);
  const { level } = useLevelProgress();
  const featureOverrides = useUserFeatureOverrides();
  if (!hasBottomNav(pathname)) return null;

  const isNavLocked = (to: string) => {
    if (isDev || hasFullLearningAccess) return false;
    if (to === "/paths" || to === "/reading-listening" || to === "/vocab-sentences") return false;
    const rule = getFeatureRuleForPath(to);
    return !isRuleUnlockedWithOverrides(rule?.id ?? null, level, rule?.requiredLevel ?? 1, featureOverrides);
  };
  const designId = customization.homeLayout.designId;

  // 0. WARM CREAM & ESPRESSO FLAGSHIP DOCK
  if (designId === "nova") {
    return (
      <nav
        aria-label="التنقل الرئيسي"
        className="navbar fixed inset-x-0 bottom-0 z-40 border-t border-[#9E6E46]/25 bg-[#FAF5E9]/96 pb-[env(safe-area-inset-bottom)] shadow-[0_-12px_30px_-18px_rgba(59,37,24,0.28)] backdrop-blur-lg"
      >
        <ul className="mx-auto grid max-w-3xl grid-cols-5 px-1.5 py-1.5">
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
                    "group relative flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-2xl px-0.5 py-1 text-[8.5px] transition-all duration-150 active:scale-95 sm:text-[10px]",
                    active
                      ? "text-[#3A2213]"
                      : "text-[#7A614F] hover:text-[#3A2213]",
                  )}
                >
                  <span
                    className={cn(
                      "grid h-8 w-11 place-items-center rounded-xl transition-all duration-200 group-active:scale-90",
                      active
                        ? "glass-nav-pill bg-[#3D2314] text-[#FAF5EB] shadow-[0_6px_14px_-8px_rgba(40,20,8,0.65)]"
                        : "bg-transparent",
                    )}
                  >
                    <NavIcon kind={id} active={active} locked={isNavLocked(to)} />
                  </span>
                  <span
                    className={cn(
                      "whitespace-nowrap leading-none tracking-tight",
                      active ? "font-extrabold text-[#3A2213]" : "font-semibold",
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

  // A. RAYCAST PRO
  if (designId === "raycast") {
    return (
      <nav
        aria-label="التنقل الرئيسي"
        className="navbar fixed inset-x-3 bottom-[calc(0.55rem+env(safe-area-inset-bottom))] z-40 mx-auto max-w-md rounded-2xl border border-border bg-card/98 shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_18px_36px_-14px_rgba(0,0,0,0.8)]"
      >
        <ul className="grid grid-cols-5 px-1 py-1">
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
                    "group relative flex min-h-[50px] flex-col items-center justify-center gap-1 rounded-xl py-1 text-[8.5px] transition-all duration-150 active:scale-95 sm:text-[10px]",
                    active
                      ? "bg-primary/14 text-primary"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute top-0 h-[2px] w-7 rounded-full bg-primary shadow-[0_2px_8px_rgba(255,99,99,0.65)]"
                    />
                  )}
                  <NavIcon kind={id} active={active} locked={isNavLocked(to)} />
                  <span className={cn("whitespace-nowrap leading-none", active ? "font-bold" : "font-medium")}>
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

  // B. STRIPE / NOTION / SPOTIFY / AIRBNB / CUPERTINO / DUOLINGO / LINEAR / DEFAULT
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
                    "group flex min-h-[50px] flex-col items-center justify-center gap-0.5 rounded-[20px] py-1 text-[8.5px] transition-all duration-150 sm:text-[10px]",
                    active ? "bg-primary/12 text-primary" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <NavIcon kind={id} active={active} locked={isNavLocked(to)} />
                  <span className={cn("whitespace-nowrap leading-none", active ? "font-semibold" : "font-medium")}>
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

  if (designId === "duolingo") {
    return (
      <nav
        aria-label="التنقل الرئيسي"
        className="navbar fixed inset-x-0 bottom-0 z-40 border-t-2 border-border bg-card/98 pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="mx-auto grid max-w-3xl grid-cols-5 gap-1 px-2 py-1.5">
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
                    "group flex min-h-[50px] flex-col items-center justify-center gap-0.5 rounded-2xl border-2 py-1 text-[8.5px] transition-all duration-150 active:scale-95 sm:text-[10px]",
                    active
                      ? "border-primary bg-primary/12 text-primary"
                      : "border-transparent text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                  )}
                >
                  <NavIcon kind={id} active={active} locked={isNavLocked(to)} />
                  <span className={cn("whitespace-nowrap leading-none", active ? "font-extrabold" : "font-bold")}>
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

  if (designId === "linear" || designId === "stripe" || designId === "notion" || designId === "spotify" || designId === "airbnb") {
    return (
      <nav
        aria-label="التنقل الرئيسي"
        className="navbar fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/98 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_-10px_rgba(10,37,64,0.08)]"
      >
        <ul className="mx-auto grid max-w-3xl grid-cols-5 px-1.5 py-1">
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
                    "group relative flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-xl py-1 text-[8.5px] transition-all duration-150 active:scale-95 sm:text-[10px]",
                    active ? "text-primary" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute top-0 h-[2.5px] w-7 rounded-full bg-primary"
                    />
                  )}
                  <NavIcon kind={id} active={active} locked={isNavLocked(to)} />
                  <span className={cn("whitespace-nowrap leading-none", active ? "font-bold" : "font-medium")}>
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
      className="fixed inset-x-0 bottom-0 z-40 rounded-t-[26px] border-t border-[#C7A873]/30 bg-[#231914] pb-[env(safe-area-inset-bottom)] text-white shadow-[0_-10px_28px_-14px_rgba(0,0,0,0.45)]"
    >
      <ul className="mx-auto grid max-w-3xl grid-cols-5 gap-1 px-2 py-2">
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
                  "group relative flex min-h-[50px] flex-col items-center justify-center gap-1 rounded-[16px] py-1 text-[8.5px] transition-all duration-150 active:scale-95 sm:text-[10px]",
                  active
                    ? "glass-nav-pill bg-[#E6C58D] text-[#2A180D]"
                    : "text-white/65 hover:text-white",
                )}
              >
                <NavIcon kind={id} active={active} locked={isNavLocked(to)} />
                <span className={cn("whitespace-nowrap leading-none tracking-tight", active ? "font-extrabold" : "font-medium")}>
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
