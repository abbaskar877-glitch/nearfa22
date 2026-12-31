import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, Megaphone, Plus, Settings2 } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../lib/auth";
import {
  CHANNEL_ADS_CHANGE_EVENT,
  filterAdsForPlacement,
  getCachedChannelAds,
  listChannelAds,
  type ChannelAd,
} from "../lib/channelAdsStore";
import { isDeveloperAdmin } from "../lib/communityStories";
import { cn } from "../lib/utils";
import { ChannelAdsManagerModal } from "./ChannelAdsManagerModal";

interface ChannelAdsCarouselProps {
  placement: "home" | "school";
  className?: string;
}

const AUTO_ROTATE_MS = 4000;

function ChannelCover({
  ad,
  featured,
  isDev,
  onFixCover,
}: {
  ad: ChannelAd;
  featured: boolean;
  isDev?: boolean;
  onFixCover?: () => void;
}) {
  // 0 = try no-referrer, 1 = try default referrer, 2 = failed fallback
  const [attempt, setAttempt] = useState<0 | 1 | 2>(0);
  useEffect(() => {
    setAttempt(0);
  }, [ad.coverImage]);

  const initial = (ad.title || "ق").trim().charAt(0);
  if (ad.coverImage && attempt < 2) {
    return (
      <div
        className={cn(
          "w-full overflow-hidden bg-[#F7EFE1]",
          featured
            ? "aspect-[16/9] rounded-[16px]"
            : "aspect-[4/3] rounded-[14px]",
        )}
      >
        <img
          src={ad.coverImage}
          alt={ad.title}
          loading="lazy"
          decoding="async"
          referrerPolicy={attempt === 0 ? "no-referrer" : undefined}
          onError={() => setAttempt((prev) => (prev === 0 ? 1 : 2))}
          className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>
    );
  }
  return (
    <div
      className={cn(
        "relative grid w-full place-items-center bg-gradient-to-br from-[#F7EBD5] via-[#EFE0C3] to-[#E6CFA6] text-[#5B3A21]",
        featured
          ? "aspect-[16/9] rounded-[16px]"
          : "aspect-[4/3] rounded-[14px]",
      )}
    >
      <div className="flex flex-col items-center gap-1.5">
        <span
          className={cn(
            "grid place-items-center rounded-2xl bg-[#FFFCF6]/85 font-display font-black text-[#4A3222] shadow-xs",
            featured ? "size-12 text-xl" : "size-9 text-base",
          )}
        >
          {initial}
        </span>
        {featured && isDev && onFixCover && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onFixCover();
            }}
            className="rounded-full bg-[#3B2518]/85 px-2.5 py-0.5 text-[10px] font-bold text-white transition hover:bg-[#3B2518]"
          >
            {ad.coverImage ? "الرابط لا يفتح · ارفع صورة" : "أضف صورة غلاف"}
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * Peeking spotlight carousel for developer-managed channel ads.
 * Keeps the featured center card spacious and legible regardless of how many
 * channels exist, auto-rotates every 4 seconds, and opens the channel detail page.
 */
export function ChannelAdsCarousel({ placement, className }: ChannelAdsCarouselProps) {
  const { user } = useAuth();
  const isDev = isDeveloperAdmin(user);
  const [ads, setAds] = useState<ChannelAd[]>(() => getCachedChannelAds(placement, false));
  const [activeIndex, setActiveIndex] = useState(0);
  const [managerOpen, setManagerOpen] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    const syncLocal = () => {
      if (active) setAds(getCachedChannelAds(placement, false));
    };
    void listChannelAds(user, { adminMode: isDev }).then((res) => {
      if (active) setAds(filterAdsForPlacement(res.ads, placement, false));
    });
    window.addEventListener(CHANNEL_ADS_CHANGE_EVENT, syncLocal);
    return () => {
      active = false;
      window.removeEventListener(CHANNEL_ADS_CHANGE_EVENT, syncLocal);
    };
  }, [isDev, placement, user]);

  useEffect(() => {
    if (ads.length === 0) {
      setActiveIndex(0);
    } else if (activeIndex >= ads.length) {
      setActiveIndex(0);
    }
  }, [ads.length, activeIndex]);

  const count = ads.length;

  // Auto-advance every 4 seconds (resets timer cleanly whenever activeIndex changes)
  useEffect(() => {
    if (count < 2 || managerOpen || isPaused) return undefined;
    const timer = window.setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      setActiveIndex((i) => (i + 1) % count);
    }, AUTO_ROTATE_MS);
    return () => window.clearInterval(timer);
  }, [count, managerOpen, isPaused, activeIndex]);

  // If no published ads exist: stay invisible for regular learners; show sleek dev prompt for admins
  if (count === 0 && !isDev) {
    return null;
  }

  const goPrev = () => {
    if (count < 2) return;
    setActiveIndex((i) => (i - 1 + count) % count);
  };
  const goNext = () => {
    if (count < 2) return;
    setActiveIndex((i) => (i + 1) % count);
  };

  const centerAd = count > 0 ? ads[activeIndex % count] : null;
  const rightAd = count >= 2 ? ads[(activeIndex - 1 + count) % count] : null;
  const leftAd = count >= 3 ? ads[(activeIndex + 1) % count] : null;

  return (
    <section aria-label="إعلانات القنوات" className={cn("relative", className)}>
      {/* Section Heading */}
      <div className="mb-3 flex items-center justify-between gap-2 px-0.5">
        <h2 className="font-display text-[17.5px] font-black leading-tight text-[#3B2518]">
          إعلانات القنوات
        </h2>
        {isDev && (
          <button
            type="button"
            onClick={() => setManagerOpen(true)}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-[#D4A657]/60 bg-[#FAF3E6] px-3 text-[11px] font-extrabold text-[#5A391E] transition hover:border-[#C98A2E] hover:bg-[#F3E6CE] active:scale-95"
          >
            {count === 0 ? <Plus className="size-3.5" /> : <Settings2 className="size-3.5" />}
            <span>{count === 0 ? "أضف قناة" : "إدارة القنوات"}</span>
          </button>
        )}
      </div>

      {count === 0 ? (
        <button
          type="button"
          onClick={() => setManagerOpen(true)}
          className="flex w-full flex-col items-center justify-center gap-2 rounded-[24px] border-2 border-dashed border-[#D4A657]/70 bg-[#FFFCF6] px-5 py-7 text-center transition hover:border-[#C98A2E] hover:bg-[#FAF4E8]"
        >
          <span className="grid size-12 place-items-center rounded-2xl bg-[#F3E6CE] text-[#7A5124]">
            <Megaphone className="size-6" />
          </span>
          <p className="font-display text-[14px] font-black text-[#3B2518]">
            أضف أول إعلان قناة
          </p>
          <p className="max-w-xs text-[11.5px] font-medium text-[#755B4A]">
            اضغط هنا لنشر قناتك مع صورة الغلاف والوصف والصور التوضيحية ورابط القناة.
          </p>
        </button>
      ) : (
        <div
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onTouchStart={(e) => {
            setIsPaused(true);
            touchStartX.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            setIsPaused(false);
            if (touchStartX.current === null) return;
            const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
            const dx = endX - touchStartX.current;
            touchStartX.current = null;
            if (Math.abs(dx) < 36) return;
            // RTL natural swipe direction
            if (dx > 0) goPrev();
            else goNext();
          }}
          onTouchCancel={() => {
            setIsPaused(false);
            touchStartX.current = null;
          }}
        >
          {/* Peeking spotlight stage: center card ALWAYS stays large & spacious */}
          <div className="relative -mx-2 overflow-hidden px-2 py-1 sm:mx-0 sm:px-0">
            <div className="relative flex min-h-[252px] items-center justify-center sm:min-h-[268px]">
              {/* Right peeking card (in RTL: previous item) */}
              {count >= 2 && rightAd && (
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label={`عرض قناة ${rightAd.title}`}
                  className="group absolute -right-12 top-1/2 z-0 flex w-[132px] -translate-y-1/2 scale-[0.88] flex-col items-center rounded-[18px] border border-[#E2D6C3] bg-[#FAF6EE]/95 p-2 text-center opacity-70 shadow-[0_6px_16px_-12px_rgba(59,37,24,0.22)] transition duration-300 hover:opacity-95 sm:right-0 sm:w-[152px] sm:scale-90 sm:opacity-80"
                >
                  <ChannelCover ad={rightAd} featured={false} />
                  <p className="mt-1.5 w-full truncate text-[11px] font-extrabold text-[#3B2518]">
                    {rightAd.title}
                  </p>
                </button>
              )}

              {/* Center Featured Card — ALWAYS spacious (76% width on mobile, max 320px) */}
              {centerAd && (
                <article
                  key={centerAd.id}
                  className={cn(
                    "group relative z-10 flex min-w-0 flex-col items-center rounded-[24px] border-2 border-[#D4A657] bg-[#FFFCF6] p-3 text-center shadow-[0_14px_30px_-18px_rgba(140,98,38,0.4)] animate-fade-in sm:p-4",
                    count === 1
                      ? "w-full max-w-[330px]"
                      : "w-[78%] max-w-[310px] sm:w-[62%] sm:max-w-[330px]",
                  )}
                >
                  <ChannelCover
                    ad={centerAd}
                    featured
                    isDev={isDev}
                    onFixCover={() => setManagerOpen(true)}
                  />

                  <h3 className="mt-2.5 line-clamp-2 w-full font-display text-[15px] font-black leading-snug text-[#3B2518] sm:text-[16px]">
                    {centerAd.title}
                  </h3>

                  {centerAd.subtitle ? (
                    <p className="mt-0.5 line-clamp-2 w-full text-[11.5px] font-semibold leading-relaxed text-[#755B4A]">
                      {centerAd.subtitle}
                    </p>
                  ) : null}

                  {/* Warm golden accent bar */}
                  <span
                    aria-hidden="true"
                    className="mx-auto mt-2.5 block h-[5px] w-[62%] rounded-full bg-[#C98A2E]"
                  />

                  <Link
                    to={`/channels/${centerAd.id}`}
                    className="mt-2.5 inline-flex h-10 w-full max-w-[186px] items-center justify-center gap-1.5 rounded-[14px] border border-[#D9BB8E] bg-[#F3E7D4] px-4 text-[13px] font-extrabold text-[#3B2518] transition hover:border-[#C98A2E] hover:bg-[#ECE0C9] active:scale-[0.97]"
                  >
                    <span>إطلاع</span>
                    <ArrowLeft className="size-4 shrink-0" strokeWidth={2.4} />
                  </Link>
                </article>
              )}

              {/* Left peeking card (in RTL: next item) */}
              {count >= 3 && leftAd && (
                <button
                  type="button"
                  onClick={goNext}
                  aria-label={`عرض قناة ${leftAd.title}`}
                  className="group absolute -left-12 top-1/2 z-0 flex w-[132px] -translate-y-1/2 scale-[0.88] flex-col items-center rounded-[18px] border border-[#E2D6C3] bg-[#FAF6EE]/95 p-2 text-center opacity-70 shadow-[0_6px_16px_-12px_rgba(59,37,24,0.22)] transition duration-300 hover:opacity-95 sm:left-0 sm:w-[152px] sm:scale-90 sm:opacity-80"
                >
                  <ChannelCover ad={leftAd} featured={false} />
                  <p className="mt-1.5 w-full truncate text-[11px] font-extrabold text-[#3B2518]">
                    {leftAd.title}
                  </p>
                </button>
              )}
            </div>
          </div>

          {/* Pagination Dots & Subtle Arrows */}
          {count >= 2 && (
            <div className="mt-2.5 flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={goPrev}
                aria-label="القناة السابقة"
                className="grid size-7 place-items-center rounded-full border border-[#DFCEB1] bg-[#FFFCF6] text-[#5B3A21] transition hover:border-[#C98A2E] active:scale-90"
              >
                <ChevronRight className="size-3.5" />
              </button>

              <div className="flex items-center gap-2" role="tablist" aria-label="التنقّل بين القنوات">
                {ads.map((ad, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={ad.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-label={ad.title}
                      onClick={() => setActiveIndex(idx)}
                      className={cn(
                        "h-2 rounded-full transition-all duration-300",
                        isActive
                          ? "w-6 bg-[#C98A2E]"
                          : "w-2 border border-[#B98643] bg-transparent hover:bg-[#D4A657]/35",
                      )}
                    />
                  );
                })}
              </div>

              <button
                type="button"
                onClick={goNext}
                aria-label="القناة التالية"
                className="grid size-7 place-items-center rounded-full border border-[#DFCEB1] bg-[#FFFCF6] text-[#5B3A21] transition hover:border-[#C98A2E] active:scale-90"
              >
                <ChevronLeft className="size-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {isDev && (
        <ChannelAdsManagerModal
          open={managerOpen}
          onClose={() => setManagerOpen(false)}
          user={user}
          defaultPlacement={placement}
        />
      )}
    </section>
  );
}
