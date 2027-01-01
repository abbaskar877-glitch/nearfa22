import { Suspense, useEffect, useRef, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HashRouter, Link, Navigate, Route, Routes, useLocation, useNavigate, useNavigationType } from "react-router-dom";
import { X } from "lucide-react";
import { Toaster, toast } from "sonner";
import { BottomNav, hasBottomNav } from "./components/BottomNav";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { FeatureLockGate } from "./components/FeatureLockGate";
import { GiftClaimModal } from "./components/GiftClaimModal";
import { IntroSplash } from "./components/IntroSplash";
import { IosHomeScreenAutoPrompt } from "./components/IosHomeScreenGuide";
import { KidsModeBottomNav, KidsModeHome } from "./components/KidsModeShell";
import {
  hasKidsBottomNav,
  KidsModeProvider,
  KidsModeRouteGuard,
  KidsParentExitModal,
  useKidsMode,
} from "./lib/kidsMode";
import { MandatoryAuthScreen } from "./components/MandatoryAuthScreen";
import { SupportLiveAlertBanner } from "./components/SupportLiveAlertBanner";
import { UiTranslator } from "./components/UiTranslator";
import { recordStudyActivity } from "./lib/achievements";
import { getTodayDateKey, recordUserVisit, startUsageTimeTracking } from "./lib/analytics";
import { AuthProvider, useAuth } from "./lib/auth";
import { PROGRESS_RESTORED_EVENT, startAutoCloudSync } from "./lib/cloudSync";
import { useDevUserPreview, syncNirPassPublicVisibility } from "./lib/communityStories";
import { syncNirPassConfigFromCloud } from "./lib/nirPassConfig";
import { syncDailyMissionsConfigFromCloud } from "./lib/goalsRewards";
import { useCustomization } from "./lib/customization";
import { lazyWithRetry } from "./lib/lazyRetry";
import { syncMyUserOverrides } from "./lib/levelUnlocks";
import { useLivePresenceTracker } from "./lib/locationPresence";
import { applyGlassModeAttribute, canUseGlassMode, usePrefs } from "./lib/prefs";
import {
  fetchTop300ForDate,
  flushRealStudyTime,
  getPreviousDateKey,
  startRealStudyTracking,
} from "./lib/realStudyTracker";
import { REWARD_ASSETS } from "./lib/rewardAssets";
import { LazyPages, prewarmCoreRoutes } from "./lib/routePrefetch";
import {
  grantCompensationGiftIfEligible,
  syncTop300RankRewards,
  type CompensationGiftResult,
} from "./lib/stageKeys";
import {
  applyAppPalette,
  applyIphonePreview,
  isUserPaletteSelectionAllowed,
  useAppPalette,
  useIphonePreview,
  useTheme,
} from "./lib/themes";
import { HomePage } from "./pages/HomePage";
import {
  getPreviousRoute,
  goSmartBack,
  isInterceptableBackAnchor,
  normalizeRouteKey,
  recordRouteVisit,
} from "./lib/routeHistory";
import { stopAudio } from "./utils/audioEngine";

// Heavy overlays & companion are strictly lazy-loaded so first paint is ultra-fast!
const LazyFirstTimeOnboarding = lazyWithRetry(() =>
  import("./components/FirstTimeOnboarding").then((m) => ({ default: m.FirstTimeOnboarding })),
);
const LazyLocationPermissionPrompt = lazyWithRetry(() =>
  import("./components/LocationPermissionPrompt").then((m) => ({
    default: m.LocationPermissionPrompt,
  })),
);
const LazyNiCompanion = lazyWithRetry(() =>
  import("./components/NiCompanion").then((m) => ({ default: m.NiCompanion })),
);
const LazyDevCloudPosterModal = lazyWithRetry(() =>
  import("./components/DevCloudPosterStudio").then((m) => ({ default: m.DevCloudPosterModal })),
);

function hasCompletedOnboardingFast(uid: string): boolean {
  if (uid === "guest") return true;
  try {
    const raw = localStorage.getItem(`nearfa-onboarding-v1:${uid}`);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { completed?: boolean };
    return Boolean(parsed?.completed);
  } catch {
    return false;
  }
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      gcTime: 25 * 60 * 1000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function RouteLoadingBar() {
  return (
    <div className="min-h-[100dvh] w-full bg-background px-4 pt-5 pb-24">
      <div className="fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden bg-primary/15">
        <div className="h-full w-2/5 animate-pulse bg-primary" />
      </div>
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="size-10 animate-pulse rounded-full bg-muted" />
            <div className="h-5 w-28 animate-pulse rounded-lg bg-muted" />
          </div>
          <div className="h-9 w-20 animate-pulse rounded-xl bg-muted" />
        </div>
        <div className="h-28 w-full animate-pulse rounded-2xl border border-border/50 bg-card" />
        <div className="grid grid-cols-2 gap-3">
          <div className="h-24 animate-pulse rounded-2xl border border-border/50 bg-card" />
          <div className="h-24 animate-pulse rounded-2xl border border-border/50 bg-card" />
        </div>
        <div className="space-y-2.5 pt-1">
          <div className="h-16 w-full animate-pulse rounded-2xl border border-border/50 bg-card" />
          <div className="h-16 w-full animate-pulse rounded-2xl border border-border/50 bg-card" />
          <div className="h-16 w-full animate-pulse rounded-2xl border border-border/50 bg-card" />
        </div>
      </div>
    </div>
  );
}

const SCROLL_POS_SESSION_KEY = "nearfa-route-scroll-v1";
const routeScrollMemory = new Map<string, number>();

const HUB_LIST_ROUTES = new Set<string>([
  "/",
  "/paths",
  "/reading-listening",
  "/vocab-sentences",
  "/learn",
  "/words",
  "/sentences",
  "/stories",
  "/listening",
  "/podcasts",
  "/cartoons",
  "/movies",
  "/speaking-videos",
  "/specialties",
  "/medical",
  "/school",
  "/places",
  "/listen-analyze",
  "/settings",
  "/profile",
  "/review",
  "/oxford-path",
  "/grammar",
  "/sign-language",
  "/exams",
  "/kids-path",
  "/guide",
]);

function saveRouteScroll(path: string, y: number) {
  const cleanY = Math.max(0, Math.round(y));
  routeScrollMemory.set(path, cleanY);
  try {
    const obj: Record<string, number> = {};
    routeScrollMemory.forEach((val, key) => {
      obj[key] = val;
    });
    sessionStorage.setItem(SCROLL_POS_SESSION_KEY, JSON.stringify(obj));
  } catch {
    // ignore storage errors
  }
}

function readRouteScroll(path: string): number {
  const mem = routeScrollMemory.get(path);
  if (typeof mem === "number") return mem;
  try {
    const raw = sessionStorage.getItem(SCROLL_POS_SESSION_KEY);
    if (!raw) return 0;
    const obj = JSON.parse(raw) as Record<string, unknown>;
    const val = Number(obj?.[path]);
    if (Number.isFinite(val) && val > 0) {
      routeScrollMemory.set(path, val);
      return val;
    }
  } catch {
    // ignore
  }
  return 0;
}

function ScrollToTop() {
  const { pathname } = useLocation();
  const prevPathRef = useRef<string | null>(null);

  useEffect(() => {
    const onScroll = () => {
      saveRouteScroll(pathname, window.scrollY);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      saveRouteScroll(pathname, window.scrollY);
      window.removeEventListener("scroll", onScroll);
    };
  }, [pathname]);

  useEffect(() => {
    const prev = prevPathRef.current;
    prevPathRef.current = pathname;

    const isReturningToHub = HUB_LIST_ROUTES.has(pathname) && prev !== null && prev !== pathname;
    const savedY = isReturningToHub ? readRouteScroll(pathname) : 0;

    if (savedY > 0) {
      window.scrollTo({ top: savedY, behavior: "instant" as ScrollBehavior });
      let tries = 0;
      const retryRestore = () => {
        tries += 1;
        if (Math.abs(window.scrollY - savedY) > 12) {
          window.scrollTo({ top: savedY, behavior: "instant" as ScrollBehavior });
        }
        if (tries < 6) {
          retryTimer = window.setTimeout(retryRestore, 60);
        }
      };
      let retryTimer = window.setTimeout(retryRestore, 35);
      const tStudy = window.setTimeout(() => {
        void flushRealStudyTime(2).catch(() => {});
      }, 300);
      return () => {
        window.clearTimeout(retryTimer);
        window.clearTimeout(tStudy);
      };
    }

    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    const t = window.setTimeout(() => {
      void flushRealStudyTime(2).catch(() => {});
    }, 300);
    return () => window.clearTimeout(t);
  }, [pathname]);
  return null;
}

function SmartNavigationController() {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const navType = useNavigationType();
  const fullPath = normalizeRouteKey(pathname, search);

  useEffect(() => {
    recordRouteVisit(fullPath, navType);
  }, [fullPath, navType]);

  useEffect(() => {
    const onCaptureClick = (ev: MouseEvent) => {
      if (ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) {
        return;
      }
      const target = ev.target as HTMLElement | null;
      if (!target) return;
      const anchor = target.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor || !isInterceptableBackAnchor(anchor)) return;

      const prev = getPreviousRoute(fullPath);
      if (!prev) return;

      const rawHref = anchor.getAttribute("href") || "/";
      const fallback = rawHref.startsWith("#") ? rawHref.slice(1) || "/" : rawHref;
      ev.preventDefault();
      goSmartBack(navigate, fullPath, fallback);
    };

    window.addEventListener("click", onCaptureClick, true);
    return () => window.removeEventListener("click", onCaptureClick, true);
  }, [fullPath, navigate]);

  return null;
}

function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 text-center">
      <div>
        <p className="text-sm font-medium text-muted-foreground">404</p>
        <h1 className="mt-2 text-2xl font-bold">الصفحة غير موجودة</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          الرابط الذي فتحته غير متاح أو تم نقله.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            العودة للرئيسية
          </Link>
          <Link
            to="/guide"
            className="inline-flex items-center justify-center rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
          >
            دلّيني · دليل التائهين
          </Link>
        </div>
      </div>
    </div>
  );
}

function AppShell() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { isKidsMode } = useKidsMode();
  const { user, profile, ready: authReady } = useAuth();
  const [showSplash, setShowSplash] = useState(true);
  const [onboardingVersion, setOnboardingVersion] = useState(0);
  const [prefs, updatePrefs] = usePrefs();
  const { customization } = useCustomization();
  const [theme, setTheme] = useTheme();
  const { paletteId: activePaletteId, flipped: activePaletteFlipped } = useAppPalette();
  const [iphonePreview, setIphonePreview] = useIphonePreview();
  const { isRealDev, previewingAsUser, isDev: isDevUser, setPreview } = useDevUserPreview(user);
  const isDevIphonePreview = isDevUser && iphonePreview;
  useLivePresenceTracker(authReady ? user : null, profile, pathname);
  const prevLangPairRef = useRef<string | null>(null);
  const prevAuthUidRef = useRef<string | null | undefined>(undefined);
  const coldLaunchCheckedRef = useRef(false);

  // On cold launch of the app/tab, avoid dropping users straight into stale /stories or /settings
  useEffect(() => {
    if (coldLaunchCheckedRef.current) return;
    coldLaunchCheckedRef.current = true;
    try {
      const hasTabSession = sessionStorage.getItem("nearfa-tab-session-v1") === "1";
      sessionStorage.setItem("nearfa-tab-session-v1", "1");
      if (!hasTabSession && (pathname === "/stories" || pathname === "/settings")) {
        navigate("/", { replace: true });
      }
    } catch {
      if (pathname === "/stories" || pathname === "/settings") {
        navigate("/", { replace: true });
      }
    }
  }, [navigate, pathname]);

  // Reset route to Home (/) whenever a user signs in or signs out so they never land on stale /settings
  useEffect(() => {
    if (!authReady) return;
    const currentUid = user?.id ?? null;
    if (prevAuthUidRef.current === undefined) {
      prevAuthUidRef.current = currentUid;
      return;
    }
    if (prevAuthUidRef.current !== currentUid) {
      prevAuthUidRef.current = currentUid;
      if (pathname !== "/") {
        navigate("/", { replace: true });
      }
    }
  }, [authReady, user?.id, pathname, navigate]);

  useEffect(() => {
    applyIphonePreview(isDevIphonePreview);
  }, [isDevIphonePreview]);

  useEffect(() => {
    if (!authReady) return;
    const hasGlassAccess = canUseGlassMode(user?.id, isDevUser);
    const hasPersistentGlassAccess = canUseGlassMode(user?.id, isRealDev);
    applyGlassModeAttribute(
      hasGlassAccess ? prefs.glassMode : false,
      prefs.glassClarity,
      prefs.glassShine,
    );
    if (!hasPersistentGlassAccess && prefs.glassMode) {
      updatePrefs({ glassMode: false });
    }
  }, [authReady, user?.id, isDevUser, isRealDev, prefs.glassMode, prefs.glassClarity, prefs.glassShine, updatePrefs]);

  useEffect(() => {
    if (!authReady || isRealDev) return;
    if (!isUserPaletteSelectionAllowed(activePaletteId, activePaletteFlipped)) {
      applyAppPalette("brown-cream", false);
      return;
    }
    if (
      theme !== "blobs-ink" &&
      theme !== "white" &&
      theme !== "night" &&
      theme !== "obsidian" &&
      !(activePaletteId === "oled-black" && theme === "custom")
    ) {
      setTheme("blobs-ink");
    }
  }, [authReady, isRealDev, activePaletteId, activePaletteFlipped, theme, setTheme]);

  const onboardingDone = user ? onboardingVersion >= 0 && hasCompletedOnboardingFast(user.id) : true;
  const [mountCompanion, setMountCompanion] = useState(false);
  const [compGift, setCompGift] = useState<CompensationGiftResult | null>(null);
  const [launchNoticeOpen, setLaunchNoticeOpen] = useState<boolean>(() => {
    try {
      return localStorage.getItem("nearfa-launch-nir-events-popup-202612-v1") !== "1";
    } catch {
      return false;
    }
  });
  const dismissLaunchNotice = () => {
    setLaunchNoticeOpen(false);
    try {
      localStorage.setItem("nearfa-launch-nir-events-popup-202612-v1", "1");
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    const gift = grantCompensationGiftIfEligible();
    if (gift.granted) {
      setCompGift(gift);
    }
  }, []);

  useEffect(() => {
    if (!authReady || !user) return;
    void syncNirPassPublicVisibility(false);
    void syncNirPassConfigFromCloud(false);
    void syncDailyMissionsConfigFromCloud(false);
    void syncMyUserOverrides(user.id);
  }, [authReady, user]);

  useEffect(() => {
    prewarmCoreRoutes();
    // Defer mounting heavy 3D Ni/Na companion slightly after first paint so app opens instantaneously
    const t = window.setTimeout(() => setMountCompanion(true), 450);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    const curPair = `${prefs.active || "en"}::${prefs.uiLang || "ar"}`;
    if (prevLangPairRef.current !== null && prevLangPairRef.current !== curPair) {
      stopAudio();
      queryClient.removeQueries({
        predicate: (q) => {
          const root = String(q.queryKey[0] ?? "");
          return (
            root === "stories" ||
            root === "story" ||
            root === "illustrated-stories" ||
            root === "illustrated-story" ||
            root === "path-stories" ||
            root === "path-story" ||
            root === "oxford-stories" ||
            root === "oxford-story" ||
            root === "words" ||
            root === "sentences" ||
            root === "path-stage" ||
            root === "word-lookup" ||
            root === "specialties" ||
            root === "specialties-items" ||
            root === "specialties-stage" ||
            root === "specialties-lab" ||
            root === "real-cartoons" ||
            root === "real-cartoon-episode" ||
            root === "listening-list" ||
            root === "listening-episode" ||
            root === "podcasts-list" ||
            root === "podcast-episode"
          );
        },
      });
      void queryClient.invalidateQueries({ type: "active" });
    }
    prevLangPairRef.current = curPair;
  }, [prefs.active, prefs.uiLang]);

  useEffect(() => {
    if (!authReady || !user) return;
    void recordUserVisit();
    recordStudyActivity(prefs.active);
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        void recordUserVisit();
        recordStudyActivity(prefs.active);
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [authReady, user, prefs.active]);

  useEffect(() => {
    if (!authReady || !user) return;
    const stopUsage = startUsageTimeTracking();
    const stopRealStudy = startRealStudyTracking();
    const stopCloudSync = startAutoCloudSync();

    const checkRankRewards = () => {
      const todayKey = getTodayDateKey();
      const settledDateKey = getPreviousDateKey(todayKey);
      try {
        if (localStorage.getItem("nearfa-top300-checked-date") === settledDateKey) {
          return;
        }
      } catch {
        // ignore storage errors
      }
      void fetchTop300ForDate(settledDateKey)
        .then((res) => {
          try {
            localStorage.setItem("nearfa-top300-checked-date", settledDateKey);
          } catch {
            // ignore storage errors
          }
          const reward = syncTop300RankRewards(res.dateKey, res.myEntry?.rank, todayKey);
          if (!reward) return;
          if (reward.goldenGranted > 0) {
            toast.success(
              `مبروك المركز #${reward.rank} في توب ٣٠٠ أمس! حصلت على +${reward.goldenGranted} مفتاح ذهبي`,
            );
          } else if (reward.normalGranted > 0) {
            toast.success(
              `مبروك المركز #${reward.rank} في توب ٣٠٠ أمس! حصلت على +${reward.normalGranted} مفاتيح`,
            );
          }
        })
        .catch(() => {});
    };

    const timer = window.setTimeout(checkRankRewards, 2500);
    const midnightPoll = window.setInterval(checkRankRewards, 5 * 60_000);
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        checkRankRewards();
      }
    };
    const onProgressRestored = (ev: Event) => {
      const detail = (ev as CustomEvent<{ completedStages?: number; xp?: number; reviewCount?: number }>)
        .detail;
      const stages = detail?.completedStages ?? 0;
      const xp = detail?.xp ?? 0;
      if (stages > 0 || xp > 0) {
        toast.success(`تم استرجاع تقدّمك المحفوظ تلقائياً (${stages} مرحلة · ${xp} XP)`);
      } else {
        toast.success("تم استرجاع مفرداتك ومراجعاتك تلقائياً");
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener(PROGRESS_RESTORED_EVENT, onProgressRestored);

    return () => {
      window.clearTimeout(timer);
      window.clearInterval(midnightPoll);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener(PROGRESS_RESTORED_EVENT, onProgressRestored);
      stopUsage();
      stopRealStudy();
      stopCloudSync();
    };
  }, [authReady, user]);

  useEffect(() => {
    if (!compGift || showSplash) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") {
        setCompGift(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [compGift, showSplash]);

  const wallpaper = customization.wallpaper;

  // Mandatory Sign-In Gate: block app access until user authenticates
  if (!authReady) {
    return (
      <div
        dir="rtl"
        className="flex min-h-[100dvh] w-full flex-col items-center justify-center gap-4 bg-background text-foreground"
      >
        <div className="size-16 overflow-hidden rounded-full ring-2 ring-primary/25 shadow-md">
          <img
            src="./app-logo.webp"
            alt="nearfa"
            className="block size-full object-cover"
          />
        </div>
        <div className="h-1 w-24 overflow-hidden rounded-full bg-primary/15">
          <div className="h-full w-1/2 animate-pulse rounded-full bg-primary/70" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <UiTranslator />
        <MandatoryAuthScreen />
        <Toaster
          position="top-center"
          toastOptions={{
            style: {
              background: "#F7F1E3",
              color: "#3B2518",
              border: "1px solid rgba(158, 110, 70, 0.4)",
            },
          }}
        />
      </>
    );
  }

  if (!onboardingDone) {
    return (
      <>
        <UiTranslator />
        <Suspense fallback={<RouteLoadingBar />}>
          <LazyFirstTimeOnboarding
            user={user}
            profile={profile}
            onComplete={() => {
              setShowSplash(false);
              setOnboardingVersion((v) => v + 1);
              navigate("/", { replace: true });
            }}
          />
        </Suspense>
        <Toaster
          position="top-center"
          toastOptions={{
            style: {
              background: "#F7F1E3",
              color: "#3B2518",
              border: "1px solid rgba(158, 110, 70, 0.4)",
            },
          }}
        />
      </>
    );
  }

  return (
    <>
      {wallpaper.dataUrl && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
        >
          <img
            src={wallpaper.dataUrl}
            alt=""
            className={
              wallpaper.blur
                ? "size-full scale-105 object-cover blur-[6px]"
                : "size-full object-cover"
            }
          />
          <div
            className="absolute inset-0 bg-background"
            style={{ opacity: wallpaper.dim }}
          />
        </div>
      )}
      <UiTranslator />
      {showSplash && <IntroSplash onDone={() => setShowSplash(false)} />}
      {!isKidsMode && (
        <Suspense fallback={null}>
          <LazyLocationPermissionPrompt user={user} />
        </Suspense>
      )}
      <SmartNavigationController />
      <ScrollToTop />
      <KidsModeRouteGuard />
      {!isKidsMode && isDevIphonePreview && (
        <button
          type="button"
          onClick={() => {
            setIphonePreview(false);
            toast.success("تم إنهاء معاينة الآيفون");
          }}
          className="fixed left-3 top-[calc(0.5rem+env(safe-area-inset-top))] z-[110] rounded-full border border-border bg-card/90 px-2.5 py-1 text-[10px] font-bold text-foreground shadow-sm backdrop-blur-md transition active:scale-95 md:left-4 md:top-4"
        >
          إنهاء معاينة الآيفون
        </button>
      )}
      {!isKidsMode && isRealDev && previewingAsUser && (
        <button
          type="button"
          onClick={() => {
            setPreview(false);
            toast.success("تم الرجوع إلى وضع المطوّر");
          }}
          className="fixed bottom-[calc(4.9rem+env(safe-area-inset-bottom))] left-3 z-[108] inline-flex items-center gap-1.5 rounded-full border border-[#C99B63]/70 bg-[#3B2518]/95 px-3 py-1.5 text-[11px] font-extrabold text-[#FAF6EE] shadow-lg backdrop-blur-md transition hover:bg-[#4A3222] active:scale-95"
        >
          <span>رجوع لوضع المطوّر</span>
        </button>
      )}
      <div
        className={
          [
            "w-full overflow-x-clip pt-[env(safe-area-inset-top)]",
            isKidsMode
              ? hasKidsBottomNav(pathname)
                ? "pb-[calc(4.5rem+env(safe-area-inset-bottom))]"
                : ""
              : hasBottomNav(pathname)
                ? prefs.deviceMode === "tablet"
                  ? "pb-[calc(5.5rem+env(safe-area-inset-bottom))]"
                  : "pb-[calc(4.5rem+env(safe-area-inset-bottom))]"
                : "",
            !isKidsMode && isDevIphonePreview
              ? "md:pt-4 md:mx-auto md:my-5 md:min-h-[calc(100dvh-2.5rem)] md:max-w-[430px] md:overflow-x-clip md:rounded-[50px] md:border-[8px] md:border-[#2C2C2E] md:shadow-[0_30px_80px_-20px_rgba(0,0,0,0.65)] md:ring-1 md:ring-white/15"
              : "",
          ]
            .filter(Boolean)
            .join(" ")
        }
      >
        <IosHomeScreenAutoPrompt blocked={isKidsMode || showSplash || Boolean(compGift)} />
        <Suspense fallback={<RouteLoadingBar />}>
          <FeatureLockGate>
            <Routes>
            <Route path="/" element={isKidsMode ? <KidsModeHome /> : <HomePage />} />
            <Route path="/paths" element={<LazyPages.PathsHubPage />} />
            <Route path="/reading-listening" element={<LazyPages.ReadingListeningPage />} />
            <Route path="/vocab-sentences" element={<LazyPages.VocabSentencesHubPage />} />
            <Route path="/learn" element={<LazyPages.LearnPage />} />
            <Route path="/learn/vocab" element={<LazyPages.LearnVocabPage />} />
            <Route path="/level-zero" element={<LazyPages.LevelZeroPage />} />
            <Route path="/level-zero/lesson/:lessonId" element={<LazyPages.LevelZeroLessonPage />} />
            <Route path="/lesson/:node" element={<LazyPages.LessonPage />} />
            <Route path="/words" element={<LazyPages.WordsPage />} />
            <Route path="/sentences" element={<LazyPages.SentencesPage />} />
            <Route path="/specialties" element={<LazyPages.MedicalHubPage />} />
            <Route path="/specialties/:specialty" element={<LazyPages.MedicalSpecialtyPage />} />
            <Route path="/specialties/:specialty/lesson/:unit" element={<LazyPages.MedicalLessonPage />} />
            <Route path="/medical" element={<LazyPages.MedicalHubPage />} />
            <Route path="/medical/:specialty" element={<LazyPages.MedicalSpecialtyPage />} />
            <Route path="/medical/:specialty/lesson/:unit" element={<LazyPages.MedicalLessonPage />} />
            <Route path="/stories" element={<LazyPages.StoriesPage />} />
            <Route path="/stories-path" element={<LazyPages.StoryPathPage />} />
            <Route path="/stories-path/:id/quiz" element={<LazyPages.StoryQuizPage />} />
            <Route path="/stories/write" element={<LazyPages.UserStoryComposerPage />} />
            <Route path="/stories/write/:storyId" element={<LazyPages.UserStoryComposerPage />} />
            <Route path="/stories/community/:id" element={<LazyPages.CommunityStoryReaderPage />} />
            <Route path="/illustrated-stories" element={<Navigate to="/stories" replace />} />
            <Route path="/illustrated-stories/:id" element={<LazyPages.IllustratedStoryReaderPage />} />
            <Route path="/story/:id" element={<LazyPages.StoryReaderPage />} />
            <Route path="/path-story/:unitId" element={<LazyPages.PathStoryReaderPage />} />
            <Route path="/listening" element={<LazyPages.ListeningPage />} />
            <Route path="/listening/:id" element={<LazyPages.ListeningPlayerPage />} />
            <Route path="/podcasts" element={<LazyPages.PodcastsPage />} />
            <Route path="/podcasts/:id" element={<LazyPages.PodcastPlayerPage />} />
            <Route path="/cartoons" element={<LazyPages.CartoonsPage />} />
            <Route path="/cartoon/*" element={<Navigate to="/cartoons" replace />} />
            <Route path="/real-cartoon/:id" element={<LazyPages.RealCartoonPlayerPage />} />
            <Route path="/animation" element={<LazyPages.AnimationPage />} />
            <Route path="/animation/:id" element={<LazyPages.AnimationPlayerPage />} />
            <Route path="/school" element={<LazyPages.SchoolHubPage />} />
            <Route path="/school/grade/:gradeId" element={<LazyPages.SchoolGradePage />} />
            <Route path="/school/lesson/:lessonId" element={<LazyPages.SchoolLessonPage />} />
            <Route path="/review" element={<LazyPages.ReviewPage />} />
            <Route path="/ai-coach" element={<LazyPages.AiStoryCoachPage />} />
            <Route path="/ni-na-call" element={<LazyPages.NiNaDialoguePage />} />
            <Route path="/duel" element={<LazyPages.DuelArenaPage />} />
            <Route path="/top-300" element={<LazyPages.Top300Page />} />
            <Route path="/placement" element={<LazyPages.PlacementTestPage />} />
            <Route path="/oxford-path" element={<LazyPages.OxfordPathPage />} />
            <Route path="/oxford/lesson/:levelId/:unitId" element={<LazyPages.OxfordLessonPage />} />
            <Route path="/oxford/review/:levelId/:groupIdx" element={<LazyPages.OxfordLessonPage />} />
            <Route path="/oxford/story/:levelId/:groupIdx" element={<LazyPages.OxfordStoryReaderPage />} />
            <Route path="/sign-language" element={<LazyPages.SignLanguagePage />} />
            <Route path="/sign-language/lesson/:moduleId" element={<LazyPages.SignLessonPage />} />
            <Route path="/tracing" element={<LazyPages.TracingPracticePage />} />
            <Route path="/spelling" element={<LazyPages.SpellingPracticePage />} />
            <Route path="/translate" element={<LazyPages.TranslatePage />} />
            <Route path="/vision-vocab" element={<Navigate to="/specialties" replace />} />
            <Route path="/anatomy" element={<LazyPages.Anatomy3DPage />} />
            <Route path="/grammar" element={<LazyPages.GrammarPage />} />
            <Route path="/kids" element={<LazyPages.KidsLearningPage />} />
            <Route path="/kids-path" element={<LazyPages.KidsPathPage />} />
            <Route path="/kids-path/:stageNumber" element={<LazyPages.KidsPathStagePage />} />
            <Route path="/notebook" element={<LazyPages.NotebookPage />} />
            <Route path="/survival" element={<LazyPages.SurvivalPhrasebookPage />} />
            <Route path="/verbs-lab" element={<LazyPages.VerbsMasterLabPage />} />
            <Route path="/confusables" element={<LazyPages.ConfusablesPage />} />
            <Route path="/dictation" element={<LazyPages.QuickDictationPage />} />
            <Route path="/places" element={<LazyPages.PlacesHubPage />} />
            <Route path="/places/:placeId" element={<LazyPages.PlaceDetailPage />} />
            <Route path="/roleplay" element={<LazyPages.RoleplayPage />} />
            <Route path="/idioms" element={<LazyPages.IdiomsPage />} />
            <Route path="/sentence-builder" element={<LazyPages.SentenceBuilderPage />} />
            <Route path="/profile" element={<LazyPages.ProfilePage />} />
            <Route path="/settings" element={<LazyPages.SettingsPage />} />
            <Route path="/guide" element={<LazyPages.DaliniGuidePage />} />
            <Route path="/nir-pass" element={<LazyPages.NirPassPage />} />
            <Route path="/events" element={<LazyPages.EventsPage />} />
            <Route path="/events/:eventId" element={<LazyPages.EventsPage />} />
            <Route path="/goals" element={<LazyPages.GoalsPage />} />
            <Route path="/movies" element={<LazyPages.MoviesPage />} />
            <Route path="/movies/:id" element={<LazyPages.MoviePlayerPage />} />
            <Route path="/speaking-videos" element={<LazyPages.SpeakingVideosPage />} />
            <Route path="/speaking-videos/:videoId" element={<LazyPages.SpeakingVideoPlayerPage />} />
            <Route path="/dev" element={<LazyPages.DevEventsPage />} />
            <Route path="/dev/events" element={<LazyPages.DevEventsPage />} />
            <Route path="/dev/nir-pass" element={<LazyPages.DevNirPassPage />} />
            <Route path="/courses" element={<LazyPages.CoursesPage />} />
            <Route path="/courses/:courseId" element={<LazyPages.CourseDetailPage />} />
            <Route path="/youtube-videos" element={<LazyPages.YoutubeVideosPage />} />
            <Route path="/youtube-videos/:videoId" element={<LazyPages.YoutubeVideoPlayerPage />} />
            <Route path="/store" element={<LazyPages.DevStorePage />} />
            <Route path="/ielts-mastery" element={<LazyPages.IeltsMasteryPage />} />
            <Route path="/ielts-mastery/:stageNumber" element={<LazyPages.IeltsStagePage />} />
            <Route path="/exams" element={<LazyPages.ExamsHubPage />} />
            <Route path="/exam-mastery/:examId" element={<LazyPages.ExamMasteryPage />} />
            <Route path="/exam-mastery/:examId/:stageNumber" element={<LazyPages.ExamStagePage />} />
            <Route path="/listen-analyze" element={<LazyPages.ListenAnalyzePage />} />
            <Route path="/listen-analyze/:lang/:sessionId" element={<LazyPages.ListenAnalyzeSessionPage />} />
            <Route path="/room-builder" element={<LazyPages.RoomBuilderPage />} />
            <Route path="/channels/:adId" element={<LazyPages.ChannelDetailPage />} />
            <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </FeatureLockGate>
        </Suspense>
      </div>
      {isKidsMode ? <KidsModeBottomNav /> : <BottomNav />}
      {!isKidsMode && mountCompanion && (
        <Suspense fallback={null}>
          <LazyNiCompanion />
        </Suspense>
      )}
      {!isKidsMode && isDevIphonePreview && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 bottom-1.5 z-[105] flex justify-center"
        >
          <div className="h-[5px] w-32 rounded-full bg-foreground/35" />
        </div>
      )}
      <KidsParentExitModal />
      {!isKidsMode && compGift && !showSplash && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="comp-gift-title"
          onClick={(ev) => {
            if (ev.target === ev.currentTarget) setCompGift(null);
          }}
          className="fixed inset-0 z-[120] flex items-center justify-center bg-[#2A1B12]/55 p-4 backdrop-blur-[2px]"
        >
          <div className="relative w-full max-w-sm rounded-[28px] border border-[#C99B63]/55 bg-[#FAF6EE] p-6 text-center text-[#3B2518] shadow-[0_24px_60px_-20px_rgba(35,20,10,0.55)] animate-pop">
            <button
              type="button"
              onClick={() => setCompGift(null)}
              aria-label="إغلاق"
              className="absolute left-3.5 top-3.5 grid size-8 place-items-center rounded-full border border-[#C99B63]/40 bg-[#F2E9DA] text-[#5B3A1F] transition hover:bg-[#E8DBC5] active:scale-95"
            >
              <X className="size-4" />
            </button>
            <div className="mx-auto mb-3 grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-[#6B462B] to-[#362014] text-[#F1CFA0] shadow-md">
              <img src={REWARD_ASSETS.keyNormal} alt="مفتاح" className="size-9 object-contain drop-shadow" />
            </div>
            <h2 id="comp-gift-title" className="font-display text-xl font-extrabold">
              هدية التحديث الجديد!
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#755B4A]">
              مبروك! لأنك دخلت خلال أول ٣ أيام من هذا التحديث، أضفنا إلى رصيدك الآن:
            </p>
            <div
              className={
                compGift.goldenAdded > 0 ? "mt-4 grid grid-cols-2 gap-2.5" : "mt-4 grid grid-cols-1"
              }
            >
              <div className="rounded-2xl border border-[#9E6E46]/30 bg-[#F7F1E3] p-4">
                <img src={REWARD_ASSETS.keyNormal} alt="مفتاح عادي" className="mx-auto size-9 object-contain" />
                <p className="font-display mt-1.5 text-3xl font-extrabold tabular-nums text-[#3B2518]">
                  +{compGift.normalAdded}
                </p>
                <p className="text-xs font-bold text-[#755B4A]">مفتاح عادي</p>
              </div>
              {compGift.goldenAdded > 0 && (
                <div className="rounded-2xl border border-[#C99B63]/50 bg-[#F6E9CE] p-4">
                  <img src={REWARD_ASSETS.keyGolden} alt="مفتاح ذهبي" className="mx-auto size-9 object-contain" />
                  <p className="font-display mt-1.5 text-3xl font-extrabold tabular-nums text-[#3B2518]">
                    +{compGift.goldenAdded}
                  </p>
                  <p className="text-xs font-bold text-[#755B4A]">مفاتيح ذهبية</p>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setCompGift(null)}
              className="mt-5 h-12 w-full rounded-2xl bg-[#4A3222] text-sm font-bold text-[#FAF6EE] shadow-md transition hover:bg-[#3B2518] active:scale-[0.98]"
            >
              شكراً! ابدأ التعلّم
            </button>
          </div>
        </div>
      )}
      {!isKidsMode && launchNoticeOpen && !showSplash && !compGift && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="launch-nir-events-title"
          dir="rtl"
          className="fixed inset-0 z-[118] flex items-center justify-center bg-[#2A1B12]/55 p-4 backdrop-blur-[2px]"
          onClick={dismissLaunchNotice}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-[28px] border border-[#C99B63]/60 bg-[#FAF6EE] p-6 text-center text-[#3B2518] shadow-[0_24px_60px_-20px_rgba(35,20,10,0.55)] animate-pop"
          >
            <span className="inline-flex items-center gap-1 rounded-full border border-[#C99B63]/60 bg-[#F3E6CE] px-3 py-1 text-[11px] font-extrabold text-[#6E4427]">
              إطلاق جديد للجميع 🎉
            </span>
            <h2 id="launch-nir-events-title" className="font-display mt-3 text-xl font-black text-[#3B2518]">
              انطلاق النير باس والأحداث!
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#755B4A]">
              أصبح الآن متاحاً للجميع: موسم نير باس المجاني حتى تاريخ <strong className="text-[#3B2518]">2/1</strong> مع 30 محطة جوائز، وقسم الأحداث والمهام اليومية بمفاتيح وصناديق جديدة!
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2.5 text-right">
              <button
                type="button"
                onClick={() => {
                  dismissLaunchNotice();
                  navigate("/nir-pass");
                }}
                className="flex flex-col justify-between rounded-2xl border border-[#C99B63]/55 bg-[#F6E9CE] p-3.5 text-right transition hover:border-[#9E6E46] active:scale-[0.98]"
              >
                <span className="font-display text-xs font-black text-[#3B2518]">نير باس المجاني</span>
                <span className="mt-1 text-[10.5px] font-semibold text-[#755B4A]">
                  30 محطة جوائز · حتى 2/1
                </span>
                <span className="mt-2.5 inline-flex items-center text-[11px] font-extrabold text-[#4A3222]">
                  افتح الآن ←
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  dismissLaunchNotice();
                  navigate("/events");
                }}
                className="flex flex-col justify-between rounded-2xl border border-[#9E6E46]/35 bg-[#F7F1E3] p-3.5 text-right transition hover:border-[#9E6E46] active:scale-[0.98]"
              >
                <span className="font-display text-xs font-black text-[#3B2518]">الأحداث والفعاليات</span>
                <span className="mt-1 text-[10.5px] font-semibold text-[#755B4A]">
                  مهام يومية ومفاتيح وهدايا
                </span>
                <span className="mt-2.5 inline-flex items-center text-[11px] font-extrabold text-[#4A3222]">
                  استكشف ←
                </span>
              </button>
            </div>
            <button
              type="button"
              onClick={dismissLaunchNotice}
              className="mt-4 h-11 w-full rounded-2xl bg-[#4A3222] text-sm font-bold text-[#FAF6EE] shadow-md transition hover:bg-[#3B2518] active:scale-[0.98]"
            >
              رائع، لنبدأ!
            </button>
          </div>
        </div>
      )}
      <GiftClaimModal blocked={isKidsMode || showSplash || Boolean(compGift) || launchNoticeOpen} />
      <SupportLiveAlertBanner blocked={isKidsMode || showSplash} />
      {!isKidsMode && isDevUser && (
        <Suspense fallback={null}>
          <LazyDevCloudPosterModal />
        </Suspense>
      )}
      <Toaster
        position="top-center"
        offset="calc(0.75rem + env(safe-area-inset-top))"
        mobileOffset="calc(0.75rem + env(safe-area-inset-top))"
        toastOptions={{
          style: {
            background: "#F7F1E3",
            color: "#3B2518",
            border: "1px solid rgba(158, 110, 70, 0.4)",
          },
        }}
      />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <HashRouter>
            <KidsModeProvider>
              <AppShell />
            </KidsModeProvider>
          </HashRouter>
        </AuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
