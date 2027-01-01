import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  Compass,
  Gamepad2,
  Hand,
  Headphones,
  Home,
  Lock,
  MapPin,
  PenTool,
  SpellCheck,
  Star,
  Tv,
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import kidsHeroImg from "../assets/images/kids_academy_hero_1796395895329.jpg";
import kidsParkImg from "../assets/images/kids_scene_park_1796395895982.jpg";
import kidsAnimalsImg from "../assets/images/kids_world_animals_1798709995835.jpg";
import kidsCartoonsImg from "../assets/images/cartoons_masha_tom_banner_1798574660284.jpg";
import kidsStoriesImg from "../assets/images/kids_story_moon_1796395896418.jpg";
import kidsFarmImg from "../assets/images/kids_scene_farm_1796395895682.jpg";
import kidsColorsImg from "../assets/images/kids_world_colors_1798709996215.jpg";
import kidsSpellingImg from "../assets/images/icon3d_spelling_1798469714757.jpg";
import kidsFamilyImg from "../assets/images/kids_world_family_1798709997811.jpg";
import kidsPlacesImg from "../assets/images/icon3d_places_1798531322603.jpg";
import { hasKidsBottomNav, useKidsMode } from "../lib/kidsMode";
import { playPopSound } from "../lib/kidSounds";
import { prefetchRoute } from "../lib/routePrefetch";
import { cn } from "../lib/utils";
import { NiRobot } from "./NiRobot";

const STORAGE_STARS_KEY = "nearfa-kids-stars";
const KIDS_SYNC_EVENT = "nearfa-kids-sync";

function readKidsStars(): number {
  try {
    const raw = Number(localStorage.getItem(STORAGE_STARS_KEY) || "15");
    return Number.isFinite(raw) && raw >= 0 ? Math.floor(raw) : 15;
  } catch {
    return 15;
  }
}

interface KidsCardItem {
  to: string;
  title: string;
  subtitle: string;
  image: string;
  imageAlt: string;
  fallbackGradient: string;
  accentText: string;
  Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

const DAILY_ADVENTURE: KidsCardItem[] = [
  {
    to: "/kids-path",
    title: "مسار الأطفال",
    subtitle: "مراحل تفاعلية سهلة خطوة بخطوة",
    image: kidsParkImg,
    imageAlt: "مسار الأطفال التعليمي في الحديقة",
    fallbackGradient: "from-emerald-300 to-teal-500",
    accentText: "text-emerald-700 dark:text-emerald-300",
    Icon: Compass,
  },
  {
    to: "/kids",
    title: "الحروف والألعاب",
    subtitle: "حروف وأرقام وذاكرة وبيانو ورسم",
    image: kidsAnimalsImg,
    imageAlt: "ألعاب الحروف والكلمات والحيوانات",
    fallbackGradient: "from-amber-300 to-orange-500",
    accentText: "text-amber-700 dark:text-amber-300",
    Icon: Gamepad2,
  },
];

const WATCH_AND_READ: KidsCardItem[] = [
  {
    to: "/cartoons",
    title: "المقاطع الكرتونية",
    subtitle: "شاهد الكرتون وتعلّم الكلمات",
    image: kidsCartoonsImg,
    imageAlt: "مقاطع كرتونية تعليمية للأطفال",
    fallbackGradient: "from-sky-300 to-blue-500",
    accentText: "text-sky-700 dark:text-sky-300",
    Icon: Tv,
  },
  {
    to: "/stories",
    title: "قصص الأطفال",
    subtitle: "قصص مصوّرة وممتعة للقراءة",
    image: kidsStoriesImg,
    imageAlt: "قصص الأطفال المصوّرة",
    fallbackGradient: "from-rose-300 to-pink-500",
    accentText: "text-rose-700 dark:text-rose-300",
    Icon: BookOpen,
  },
  {
    to: "/listening",
    title: "الاستماع الممتع",
    subtitle: "استمع جيداً وردّد النطق",
    image: kidsFarmImg,
    imageAlt: "تمارين الاستماع للأطفال",
    fallbackGradient: "from-teal-300 to-cyan-500",
    accentText: "text-teal-700 dark:text-teal-300",
    Icon: Headphones,
  },
];

const WRITE_AND_EXPLORE: KidsCardItem[] = [
  {
    to: "/tracing",
    title: "التتبّع والخط",
    subtitle: "تعلّم كتابة الحروف بالرسم",
    image: kidsColorsImg,
    imageAlt: "تدريب التتبع وكتابة الحروف",
    fallbackGradient: "from-orange-300 to-amber-500",
    accentText: "text-orange-700 dark:text-orange-300",
    Icon: PenTool,
  },
  {
    to: "/spelling",
    title: "الإملاء الممتع",
    subtitle: "رتّب الحروف واكتب الكلمة",
    image: kidsSpellingImg,
    imageAlt: "لعبة الإملاء وتركيب الكلمات",
    fallbackGradient: "from-indigo-300 to-sky-500",
    accentText: "text-indigo-700 dark:text-indigo-300",
    Icon: SpellCheck,
  },
  {
    to: "/sign-language",
    title: "لغة الإشارة",
    subtitle: "تعلّم الإشارات بطريقة سهلة",
    image: kidsFamilyImg,
    imageAlt: "تعلّم لغة الإشارة للأطفال",
    fallbackGradient: "from-emerald-300 to-sky-500",
    accentText: "text-emerald-700 dark:text-emerald-300",
    Icon: Hand,
  },
  {
    to: "/places",
    title: "الأماكن والكلمات",
    subtitle: "اكتشف أسماء الأشياء حولك",
    image: kidsPlacesImg,
    imageAlt: "الأماكن والكلمات اليومية",
    fallbackGradient: "from-sky-300 to-indigo-500",
    accentText: "text-sky-700 dark:text-sky-300",
    Icon: MapPin,
  },
];

function KidsIllustratedCard({
  item,
  featured = false,
}: {
  item: KidsCardItem;
  featured?: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const { Icon } = item;

  return (
    <Link
      to={item.to}
      onClick={() => playPopSound()}
      onMouseEnter={() => prefetchRoute(item.to)}
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-[24px] border border-amber-200/80 bg-white shadow-[0_6px_0_rgba(217,185,128,0.38)] transition duration-150 hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-[0_2px_0_rgba(217,185,128,0.38)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:border-white/15 dark:bg-[#1E2738] dark:shadow-[0_6px_0_rgba(0,0,0,0.45)]",
      )}
    >
      <div
        className={cn(
          "relative w-full overflow-hidden bg-gradient-to-br",
          item.fallbackGradient,
          featured ? "aspect-[16/9]" : "aspect-[4/3]",
        )}
      >
        {!imgFailed ? (
          <img
            src={item.image}
            alt={item.imageAlt}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            loading={featured ? "eager" : "lazy"}
            className="size-full object-cover transition duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="grid size-full place-items-center text-white">
            <Icon className="size-10 drop-shadow-sm" strokeWidth={2} />
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between p-3.5 sm:p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h3
              className={cn(
                "font-display font-extrabold leading-snug text-slate-900 dark:text-[#FFF6E5]",
                featured ? "text-lg sm:text-xl" : "text-[15px] sm:text-base",
              )}
            >
              {item.title}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-[13px] dark:text-slate-300">
              {item.subtitle}
            </p>
          </div>
          <span
            className={cn(
              "grid shrink-0 place-items-center rounded-2xl bg-amber-50 dark:bg-white/10",
              featured ? "size-11" : "size-9",
              item.accentText,
            )}
          >
            <Icon className={featured ? "size-5.5" : "size-4.5"} strokeWidth={2.2} />
          </span>
        </div>
      </div>
    </Link>
  );
}

/**
 * Full-screen cheerful Kids Mode home replacing the adult HomePage while active.
 * Strictly reuses existing kid-safe routes and assets with zero adult clutter.
 */
export function KidsModeHome() {
  const { openExitGate } = useKidsMode();
  const [stars, setStars] = useState<number>(() => readKidsStars());
  const [heroFailed, setHeroFailed] = useState(false);

  useEffect(() => {
    const refresh = () => setStars(readKidsStars());
    window.addEventListener("storage", refresh);
    window.addEventListener(KIDS_SYNC_EVENT, refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener(KIDS_SYNC_EVENT, refresh);
    };
  }, []);

  return (
    <div
      dir="rtl"
      className="min-h-[100dvh] w-full bg-[#FFFBF2] text-slate-900 dark:bg-[#131926] dark:text-[#FFF6E5]"
    >
      {/* Top Bar: mascot greeting + stars + parent exit button */}
      <header className="sticky top-0 z-30 border-b border-amber-200/70 bg-[#FFFBF2]/95 backdrop-blur-md dark:border-white/10 dark:bg-[#131926]/95">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="shrink-0">
              <NiRobot size={42} mood="happy" />
            </div>
            <div className="min-w-0">
              <span className="block truncate font-display text-lg font-extrabold leading-tight whitespace-nowrap text-slate-900 dark:text-[#FFF6E5]">
                أهلاً يا بطل
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 tabular-nums whitespace-nowrap dark:text-amber-300">
                <Star className="size-3.5 fill-amber-400 text-amber-500" />
                {stars.toLocaleString("en-US")} نجمة
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={openExitGate}
            className="inline-flex h-11 shrink-0 items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3.5 text-xs font-extrabold whitespace-nowrap text-slate-800 shadow-sm transition hover:bg-slate-50 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 sm:px-4 sm:text-sm dark:border-white/15 dark:bg-[#1E2738] dark:text-[#FFF6E5] dark:hover:bg-[#273248]"
          >
            <Lock className="size-4 text-sky-600 dark:text-sky-300" strokeWidth={2.2} />
            <span>خروج الوالدين</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-8 px-4 pb-10 pt-5 sm:space-y-10 sm:px-6 sm:pt-7">
        {/* Dominant Hero Anchor */}
        <section className="relative overflow-hidden rounded-[30px] border border-amber-200/80 bg-gradient-to-br from-sky-400 to-emerald-500 shadow-[0_10px_28px_-12px_rgba(14,116,144,0.35)] dark:border-white/15">
          <div className="relative aspect-[16/10] w-full sm:aspect-[21/9]">
            {!heroFailed && (
              <img
                src={kidsHeroImg}
                alt="عالم التعلّم والمرح للأطفال"
                referrerPolicy="no-referrer"
                onError={() => setHeroFailed(true)}
                className="size-full object-cover object-center"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/40 to-transparent sm:bg-gradient-to-l sm:from-slate-950/80 sm:via-slate-950/40 sm:to-transparent" />
            <div className="absolute inset-0 flex flex-col justify-end p-5 text-white sm:justify-center sm:p-8 lg:p-10">
              <div className="max-w-lg">
                <h1 className="font-display text-2xl font-black leading-tight text-balance sm:text-4xl">
                  العب وتعلّم واجمع النجوم
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-white/90 sm:text-base">
                  مساحة آمنة وممتعة فيها الحروف، القصص، الكرتون، والألعاب التعليمية فقط.
                </p>
                <div className="mt-4 sm:mt-5">
                  <Link
                    to="/kids-path"
                    onClick={() => playPopSound()}
                    onMouseEnter={() => prefetchRoute("/kids-path")}
                    className="inline-flex h-12 items-center gap-2.5 rounded-2xl bg-amber-400 px-6 text-sm font-black whitespace-nowrap text-slate-950 shadow-[0_4px_0_#B45309] transition hover:bg-amber-300 active:translate-y-0.5 active:shadow-[0_1px_0_#B45309]"
                  >
                    <span>ابدأ مسار الأطفال</span>
                    <ArrowLeft className="size-4.5" strokeWidth={2.5} />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 1: Daily Adventure (2 Featured Cards) */}
        <section aria-labelledby="kids-sec-daily">
          <div className="mb-4 flex items-baseline justify-between gap-2">
            <h2
              id="kids-sec-daily"
              className="font-display text-xl font-extrabold text-slate-900 dark:text-[#FFF6E5]"
            >
              ابدأ من هنا
            </h2>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              مسار وألعاب يومية
            </span>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
            {DAILY_ADVENTURE.map((item) => (
              <KidsIllustratedCard key={item.to} item={item} featured />
            ))}
          </div>
        </section>

        {/* Section 2: Watch, Read & Listen */}
        <section aria-labelledby="kids-sec-watch">
          <div className="mb-4 flex items-baseline justify-between gap-2">
            <h2
              id="kids-sec-watch"
              className="font-display text-xl font-extrabold text-slate-900 dark:text-[#FFF6E5]"
            >
              شاهد واستمع واقرأ
            </h2>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              كرتون · قصص · استماع
            </span>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {WATCH_AND_READ.map((item) => (
              <KidsIllustratedCard key={item.to} item={item} />
            ))}
          </div>
        </section>

        {/* Section 3: Write & Explore */}
        <section aria-labelledby="kids-sec-explore">
          <div className="mb-4 flex items-baseline justify-between gap-2">
            <h2
              id="kids-sec-explore"
              className="font-display text-xl font-extrabold text-slate-900 dark:text-[#FFF6E5]"
            >
              اكتب وتحدّث واستكشف
            </h2>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              تتبّع · إملاء · إشارة · أماكن
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
            {WRITE_AND_EXPLORE.map((item) => (
              <KidsIllustratedCard key={item.to} item={item} />
            ))}
          </div>
        </section>

        {/* Quiet Footer */}
        <footer className="flex flex-col items-center justify-between gap-3 border-t border-amber-200/70 pt-6 text-center text-xs text-slate-500 sm:flex-row sm:text-start dark:border-white/10 dark:text-slate-400">
          <p>يعود التطبيق إلى الوضع العادي تلقائياً عند إغلاقه وإعادة فتحه.</p>
          <button
            type="button"
            onClick={openExitGate}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 font-bold whitespace-nowrap text-sky-700 transition hover:bg-sky-50 dark:text-sky-300 dark:hover:bg-white/5"
          >
            <Lock className="size-3.5" />
            <span>العودة إلى الوضع العادي</span>
          </button>
        </footer>
      </main>
    </div>
  );
}

const KIDS_NAV_ITEMS: Array<{
  to: string;
  label: string;
  Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  match: (p: string) => boolean;
}> = [
  { to: "/", label: "البيت", Icon: Home, match: (p) => p === "/" },
  {
    to: "/kids",
    label: "الألعاب",
    Icon: Gamepad2,
    match: (p) => p.startsWith("/kids") || p.startsWith("/tracing") || p.startsWith("/spelling") || p.startsWith("/places") || p.startsWith("/sign-language"),
  },
  {
    to: "/cartoons",
    label: "الكرتون",
    Icon: Tv,
    match: (p) => p.startsWith("/cartoons") || p.startsWith("/cartoon") || p.startsWith("/real-cartoon") || p.startsWith("/listening"),
  },
  {
    to: "/stories",
    label: "القصص",
    Icon: BookOpen,
    match: (p) => p.startsWith("/stories") || p.startsWith("/story") || p.startsWith("/illustrated-stories"),
  },
];

/**
 * Simplified 4-tab Kids bottom navigation plus a compact parent-exit lock button
 * so adults can return to Normal Mode from any Kids tab page without floating overlays.
 */
export function KidsModeBottomNav() {
  const { pathname } = useLocation();
  const { openExitGate } = useKidsMode();

  if (!hasKidsBottomNav(pathname)) return null;

  return (
    <nav
      dir="rtl"
      aria-label="تنقل وضع الأطفال"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-amber-200/80 bg-[#FFFBF2]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md dark:border-white/10 dark:bg-[#131926]/95"
    >
      <div className="mx-auto flex h-16 max-w-xl items-center gap-1 px-2">
        {KIDS_NAV_ITEMS.map((item) => {
          const active = item.match(pathname);
          const { Icon } = item;
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => playPopSound()}
              onMouseEnter={() => prefetchRoute(item.to)}
              className={cn(
                "flex h-12 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                active
                  ? "bg-amber-400/25 text-amber-900 dark:bg-amber-400/20 dark:text-amber-200"
                  : "text-slate-600 hover:bg-amber-100/50 dark:text-slate-300 dark:hover:bg-white/5",
              )}
            >
              <Icon className="size-5" strokeWidth={active ? 2.4 : 2} />
              <span className="truncate text-[11px] font-extrabold leading-none whitespace-nowrap">
                {item.label}
              </span>
            </Link>
          );
        })}

        <div className="mx-1 h-8 w-px bg-amber-200/90 dark:bg-white/15" aria-hidden="true" />

        <button
          type="button"
          onClick={openExitGate}
          aria-label="خروج الوالدين"
          title="خروج الوالدين"
          className="flex h-12 w-14 shrink-0 flex-col items-center justify-center gap-0.5 rounded-2xl text-sky-700 transition hover:bg-sky-50 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:text-sky-300 dark:hover:bg-white/5"
        >
          <Lock className="size-4.5" strokeWidth={2.2} />
          <span className="text-[10.5px] font-extrabold leading-none whitespace-nowrap">
            خروج
          </span>
        </button>
      </div>
    </nav>
  );
}
