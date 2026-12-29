import { ArrowLeft, ArrowRight, Film } from "lucide-react";
import { Link } from "react-router-dom";
import cartoonsHeroBannerImg from "../assets/images/cartoons_masha_tom_banner_1798574660284.jpg";
import { prefetchRoute } from "../lib/routePrefetch";
import { cn } from "../lib/utils";

export interface CartoonsHeroArtworkProps {
  isAr?: boolean;
  className?: string;
}

/**
 * Cartoon Clips hero banner card with bundled Masha-style woodland cartoon illustration,
 * crisp localized copy, and reliable aspect ratio across mobile, tablet, and static builds.
 */
export function CartoonsHeroArtwork({
  isAr = true,
  className,
}: CartoonsHeroArtworkProps) {
  return (
    <Link
      to="/cartoons"
      dir={isAr ? "rtl" : "ltr"}
      onMouseEnter={() => prefetchRoute("/cartoons")}
      onTouchStart={() => prefetchRoute("/cartoons")}
      onFocus={() => prefetchRoute("/cartoons")}
      aria-label={isAr ? "المقاطع الكرتونية - شاهد الآن" : "Cartoon Clips - Watch now"}
      className={cn(
        "group relative block aspect-[16/9] w-full overflow-hidden rounded-[22px] border border-[#4A3222]/55 bg-[#FBF7EE] shadow-[0_14px_30px_-18px_rgba(59,37,24,0.34)] transition duration-200 hover:-translate-y-0.5 hover:border-[#9E6E46] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E6E46]",
        className,
      )}
    >
      <img
        src={cartoonsHeroBannerImg}
        alt={
          isAr
            ? "المقاطع الكرتونية - تعلّم اللغة من خلال الرسوم المتحركة والقصص المصورة"
            : "Cartoon Clips - Learn through animated stories and dialogues"
        }
        decoding="async"
        fetchPriority="high"
        className="pointer-events-none absolute inset-0 size-full object-cover object-right transition-transform duration-300 group-hover:scale-[1.02]"
      />

      {/* Soft parchment scrim on the left where the text sits so copy stays crisp */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-[60%] bg-gradient-to-r from-[#FBF7EE]/96 via-[#FBF7EE]/82 to-transparent"
      />

      {/* Localized Overlay Column (anchored physically on the left open parchment area) */}
      <div
        dir={isAr ? "rtl" : "ltr"}
        className="relative z-10 flex h-full w-full items-center"
      >
        <div
          className={cn(
            "absolute inset-y-0 left-0 flex w-[58%] flex-col justify-center px-3.5 py-3 sm:px-6",
            "items-start",
            isAr ? "text-right" : "text-left",
          )}
        >
        <span className="inline-flex items-center gap-1 rounded-full border border-[#9E6E46]/35 bg-[#EFE6D3]/95 px-2.5 py-0.5 text-[9px] font-bold tracking-wide text-[#755B4A] shadow-xs sm:text-[10.5px]">
          <Film className="size-3 text-[#9E6E46]" />
          <span>{isAr ? "مسار بصري · رسوم متحركة" : "Visual Path · Cartoons"}</span>
        </span>

        <h3 className="mt-1.5 font-display text-[17px] font-black leading-tight text-[#3B2518] sm:text-[24px]">
          {isAr ? "المقاطع الكرتونية" : "Cartoon Clips"}
        </h3>

        <p className="mt-1 line-clamp-2 text-[10.5px] font-semibold leading-snug text-[#6F5544] sm:text-[12.5px]">
          {isAr
            ? "تعلّم اللغة من خلال مشاهد وحوارات كرتونية ممتعة"
            : "Learn through animated scenes & dialogues"}
        </p>

        <span className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-[#4A3222] px-3.5 py-1.5 text-[10.5px] font-extrabold text-[#FAF6EE] shadow-xs transition group-hover:bg-[#3B2518] sm:px-4 sm:py-1.5 sm:text-[12px]">
          <span>{isAr ? "شاهد الآن" : "Watch now"}</span>
          {isAr ? <ArrowLeft className="size-3" /> : <ArrowRight className="size-3" />}
        </span>
        </div>
      </div>
    </Link>
  );
}
