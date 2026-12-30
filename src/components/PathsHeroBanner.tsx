import { Crown, Heart, ShoppingBag } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { assetUrl } from "../lib/assetUrl";
import { useAuth } from "../lib/auth";
import { useDevUserPreview } from "../lib/communityStories";
import { prefetchRoute } from "../lib/routePrefetch";
import { cn } from "../lib/utils";
import { NotificationsBell } from "./NotificationsBell";
import { UserAvatar } from "./UserAvatar";

const ROBOT_GREETING_CUTOUT = assetUrl("/assets/aistudio/paths_robot_greeting_cutout.png");
const ROBOT_READING_CUTOUT = assetUrl("/assets/aistudio/paths_robot_reading_cutout.png");

interface PathsHeroBannerProps {
  variant?: "paths" | "reading";
  className?: string;
}

/**
 * Compact warm-cream companion header matching the app palette.
 * - `variant="paths"`: greeting robot cutout (chin on hands) for /paths
 * - `variant="reading"`: reading robot cutout (holding a book) for Reading & Listening
 */
export function PathsHeroBanner({
  variant = "paths",
  className,
}: PathsHeroBannerProps) {
  const { user, profile } = useAuth();
  const { isDev } = useDevUserPreview(user);

  const rawName =
    profile?.name?.trim() ||
    user?.email?.split("@")[0]?.trim() ||
    "متعلّم";
  const firstName = rawName.split(/\s+/)[0] || rawName;
  const headerName = rawName.length > 16 ? firstName : rawName;

  const isReading = variant === "reading";
  const robotImg = isReading ? ROBOT_READING_CUTOUT : ROBOT_GREETING_CUTOUT;
  const robotAlt = isReading ? "رفيق القراءة والاستماع" : "رفيق المسارات";

  return (
    <section
      aria-label={isReading ? "ترحيب القراءة والاستماع" : "ترحيب المسارات"}
      className={cn(
        "glass-panel relative overflow-hidden rounded-[22px] border border-[#C99B63]/45 bg-[linear-gradient(135deg,#FFFCF6_0%,#F6EEE0_100%)] px-3 pb-2.5 pt-2.5 text-[#3B2518] shadow-[0_12px_26px_-18px_rgba(59,37,24,0.28)] dark:text-[#FFF6E5] sm:px-4 sm:pb-3 sm:pt-3",
        className,
      )}
    >
      {/* Subtle warm golden glow in the corner (keeps the card light & harmonious with the app) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-8 -top-10 size-40 rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(232,197,136,0.24) 0%, transparent 72%)",
        }}
      />

      {/* Compact Top Bar: User Avatar + Name (Right) · Store + Notifications (Left) */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        <Link
          to="/profile"
          onMouseEnter={() => prefetchRoute("/profile")}
          onTouchStart={() => prefetchRoute("/profile")}
          aria-label="الملف الشخصي"
          className="group flex min-w-0 items-center gap-2 rounded-full transition active:scale-[0.97]"
        >
          <span className="relative shrink-0">
            <UserAvatar
              src={profile?.avatarSrc}
              name={rawName}
              className="size-8 rounded-full border border-[#D4A657]/70 bg-[#EFE3CC] text-[#4A3222] shadow-xs"
            />
            <span
              aria-hidden="true"
              className="absolute -bottom-0.5 -start-0.5 grid size-3.5 place-items-center rounded-full border border-white bg-[linear-gradient(180deg,#FFE27A_0%,#D99B26_100%)] text-[#4A2E05]"
            >
              <Crown className="size-2" strokeWidth={2.6} />
            </span>
          </span>
          <span className="max-w-[125px] truncate text-[12.5px] font-black text-[#3B2518] group-hover:underline dark:text-[#FFF6E5] sm:max-w-[165px]">
            {headerName}
          </span>
        </Link>

        <div className="flex shrink-0 items-center gap-1.5">
          {isDev ? (
            <Link
              to="/store"
              onMouseEnter={() => prefetchRoute("/store")}
              onTouchStart={() => prefetchRoute("/store")}
              aria-label="المتجر"
              className="glass-pill inline-flex h-8 items-center gap-1 rounded-full border border-[#9E6E46]/40 bg-[#FAF6EE] px-2.5 text-[11px] font-extrabold text-[#3B2518] shadow-xs transition hover:border-[#C98A2E] active:scale-95 whitespace-nowrap dark:text-[#FFF6E5]"
            >
              <ShoppingBag className="size-3.5 text-[#8D5B34] dark:text-[#F5D78E]" strokeWidth={2.2} />
              <span>المتجر</span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => toast.info("قريباً · سيتم إطلاق المتجر قريباً")}
              aria-label="المتجر (قريباً)"
              className="glass-pill inline-flex h-8 items-center gap-1 rounded-full border border-[#9E6E46]/35 bg-[#FAF6EE] px-2.5 text-[11px] font-extrabold text-[#3B2518] shadow-xs transition hover:border-[#C98A2E] active:scale-95 whitespace-nowrap dark:text-[#FFF6E5]"
            >
              <ShoppingBag className="size-3.5 text-[#8D5B34] dark:text-[#F5D78E]" strokeWidth={2.2} />
              <span>المتجر</span>
            </button>
          )}
          <NotificationsBell variant="cream" />
        </div>
      </div>

      {/* Compact Content Row: Floating Cutout Robot (Left) + Warm Cream Speech Bubble (Right) */}
      <div
        dir="ltr"
        className="relative z-10 mt-1.5 grid grid-cols-[88px_1fr] items-center gap-2.5 sm:grid-cols-[100px_1fr] sm:gap-3"
      >
        <div className="flex items-end justify-center">
          <img
            src={robotImg}
            alt={robotAlt}
            decoding="async"
            fetchPriority="high"
            className="pointer-events-none block h-[82px] w-auto select-none object-contain drop-shadow-[0_8px_14px_rgba(59,37,24,0.16)] sm:h-[92px]"
          />
        </div>

        <div dir="rtl" className="relative min-w-0">
          {/* Speech bubble pointer toward the robot on the left */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -left-1.5 top-1/2 size-3 -translate-y-1/2 rotate-45 border-b border-l border-[#DFCEB1] bg-white/90 dark:border-white/20 dark:bg-white/10"
          />

          <div className="glass-soft-panel relative rounded-[18px] border border-[#DFCEB1] bg-white/90 px-3 py-2 shadow-[0_6px_16px_-12px_rgba(59,37,24,0.22)] sm:px-3.5 sm:py-2.5">
            {isReading ? (
              <>
                <h1 className="flex items-center gap-1 font-display text-[13.5px] font-black leading-snug text-[#3B2518] dark:text-[#FFF6E5] sm:text-[15px]">
                  <span className="truncate">قراءة واستماع · {firstName}</span>
                  <Heart className="size-3.5 shrink-0 fill-[#D99B26]/25 text-[#B97B1E] dark:text-[#F5D78E]" />
                </h1>
                <p className="mt-0.5 line-clamp-2 text-[10.5px] font-semibold leading-relaxed text-[#6E533E] dark:text-[#E5D7C1] sm:text-[11.5px]">
                  استمتع بالقصص والمقاطع والبودكاست وطوّر فهمك كل يوم!
                </p>
              </>
            ) : (
              <>
                <h1 className="flex items-center gap-1 font-display text-[14px] font-black leading-snug text-[#3B2518] dark:text-[#FFF6E5] sm:text-[15.5px]">
                  <span className="truncate">مرحباً {firstName}</span>
                  <Heart className="size-3.5 shrink-0 fill-[#D99B26]/25 text-[#B97B1E] dark:text-[#F5D78E]" />
                </h1>
                <p className="mt-0.5 line-clamp-2 text-[10.5px] font-semibold leading-relaxed text-[#6E533E] dark:text-[#E5D7C1] sm:text-[11.5px]">
                  كل يوم خطوة جديدة نحو إتقان اللغة!
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
