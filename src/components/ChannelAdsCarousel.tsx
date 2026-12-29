import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Megaphone, Plus, Settings2 } from "lucide-react";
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
            ? "aspect-[16/10] rounded-[16px] sm:aspect-[16/9]"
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
          ? "aspect-[16/10] rounded-[16px] sm:aspect-[16/9]"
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
 * 3-card spotlight carousel for developer-managed channel ads, styled to match
 * the warm cream & gold spotlight cards ("المحادثة والتطوير").
 */
export function ChannelAdsCarousel({ placement, className }: ChannelAdsCarouselProps) {
  const { user } = useAuth();
  const isDev = isDeveloperAdmin(user);
  const [ads, setAds] = useState<ChannelAd[]>(() => getCachedChannelAds(placement, false));
  const [activeIndex, setActiveIndex] = useState(0);
  const [managerOpen, setManagerOpen] = useState(false);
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

  // If no published ads exist: stay invisible for regular learners; show sleek dev prompt for admins
  if (ads.length === 0 && !isDev) {
    return null;
  }

  const count = ads.length;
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
            اضغط هنا لنشر قناتك مع صورة الغلاف والوصف ورابط القناة — يظهر للمتعلّمين مباشرة.
          </p>
        </button>
      ) : (
        <div
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            if (touchStartX.current === null) return;
            const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
            const dx = endX - touchStartX.current;
            touchStartX.current = null;
            if (Math.abs(dx) < 36) return;
            // RTL natural swipe direction
            if (dx > 0) goPrev();
            else goNext();
          }}
        >
          <div className="flex items-center justify-center gap-2 sm:gap-3">
            {/* Right side peeking card (in RTL: first visual item sits on right) */}
            {count >= 2 && rightAd && (
              <button
                type="button"
                onClick={goPrev}
                aria-label={`عرض قناة ${rightAd.title}`}
                className={cn(
                  "group flex min-w-0 flex-col items-center rounded-[18px] border border-[#E2D6C3] bg-[#FAF6EE] px-2 py-2.5 text-center shadow-[0_6px_16px_-12px_rgba(59,37,24,0.2)] transition duration-200 hover:border-[#D4A657]/75 active:scale-[0.98]",
                  count === 2 ? "w-[33%]" : "w-[25%] sm:w-[26%]",
                )}
              >
                <ChannelCover ad={rightAd} featured={false} />
                <p className="mt-2 w-full truncate text-[11px] font-extrabold text-[#3B2518] sm:text-[12px]">
                  {rightAd.title}
                </p>
              </button>
            )}

            {/* Center Featured Card */}
            {centerAd && (
              <article
                className={cn(
                  "group relative flex min-w-0 flex-col items-center rounded-[22px] border-2 border-[#D4A657] bg-[#FFFCF6] p-2.5 text-center shadow-[0_12px_26px_-18px_rgba(140,98,38,0.34)] transition duration-200 sm:p-3.5",
                  count === 1
                    ? "w-full max-w-[300px]"
                    : count === 2
                      ? "w-[62%] sm:w-[56%]"
                      : "w-[48%] sm:w-[44%]",
                )}
              >
                <ChannelCover
                  ad={centerAd}
                  featured
                  isDev={isDev}
                  onFixCover={() => setManagerOpen(true)}
                />

                <h3 className="mt-2 line-clamp-1 w-full font-display text-[13.5px] font-black leading-snug text-[#3B2518] sm:text-[14.5px]">
                  {centerAd.title}
                </h3>

                {centerAd.subtitle ? (
                  <p className="mt-0.5 line-clamp-2 w-full text-[10.5px] font-semibold leading-relaxed text-[#755B4A]">
                    {centerAd.subtitle}
                  </p>
                ) : null}

                {/* Warm golden accent bar */}
                <span
                  aria-hidden="true"
                  className="mx-auto mt-2 block h-[5px] w-[70%] rounded-full bg-[#C98A2E]"
                />

                <a
                  href={centerAd.channelUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2.5 inline-flex h-9 w-full max-w-[164px] items-center justify-center gap-1.5 rounded-[13px] border border-[#D9BB8E] bg-[#F3E7D4] px-3 text-[12px] font-extrabold text-[#3B2518] transition hover:border-[#C98A2E] hover:bg-[#ECE0C9] active:scale-[0.97]"
                >
                  <span className="truncate">{centerAd.ctaLabel || "انضم للقناة"}</span>
                  <ArrowLeft className="size-3.5 shrink-0" strokeWidth={2.4} />
                </a>
              </article>
            )}

            {/* Left side peeking card (in RTL: last visual item sits on left) */}
            {count >= 3 && leftAd && (
              <button
                type="button"
                onClick={goNext}
                aria-label={`عرض قناة ${leftAd.title}`}
                className="group flex w-[25%] min-w-0 flex-col items-center rounded-[18px] border border-[#E2D6C3] bg-[#FAF6EE] px-2 py-2.5 text-center shadow-[0_6px_16px_-12px_rgba(59,37,24,0.2)] transition duration-200 hover:border-[#D4A657]/75 active:scale-[0.98] sm:w-[26%]"
              >
                <ChannelCover ad={leftAd} featured={false} />
                <p className="mt-2 w-full truncate text-[11px] font-extrabold text-[#3B2518] sm:text-[12px]">
                  {leftAd.title}
                </p>
              </button>
            )}
          </div>

          {/* Pagination Dots */}
          {count >= 2 && (
            <div className="mt-3 flex items-center justify-center gap-2" role="tablist" aria-label="التنقّل بين القنوات">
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
                      "h-2 rounded-full transition-all duration-200",
                      isActive
                        ? "w-6 bg-[#C98A2E]"
                        : "w-2 border border-[#B98643] bg-transparent hover:bg-[#D4A657]/35",
                    )}
                  />
                );
              })}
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
