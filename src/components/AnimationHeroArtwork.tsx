import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import animationHeroImg from "../assets/images/animation_hero_vivid_1798805474650.jpg";
import { prefetchRoute } from "../lib/routePrefetch";
import { cn } from "../lib/utils";

export interface AnimationHeroArtworkProps {
  isAr?: boolean;
  className?: string;
}

/**
 * Developer-only Animation Learning hero banner matching the exact CartoonsHeroArtwork design
 * with a distinct vivid 3D animation artwork (panda, dragon, superhero).
 */
export function AnimationHeroArtwork({
  isAr = true,
  className,
}: AnimationHeroArtworkProps) {
  return (
    <Link
      to="/animation"
      dir={isAr ? "rtl" : "ltr"}
      onMouseEnter={() => prefetchRoute("/animation")}
      onTouchStart={() => prefetchRoute("/animation")}
      onFocus={() => prefetchRoute("/animation")}
      aria-label={isAr ? "تعلم عن طريق الانميشن - شاهد الآن" : "Learn with Animation - Watch now"}
      className={cn(
        "glass-panel group relative block aspect-[720/301] w-full overflow-hidden rounded-[22px] border border-[#9E6E46]/45 bg-[#FBF7EE] p-1 shadow-[0_14px_30px_-18px_rgba(59,37,24,0.34)] transition duration-200 hover:-translate-y-0.5 hover:border-[#9E6E46] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E6E46]",
        className,
      )}
    >
      <div className="relative size-full overflow-hidden rounded-[18px]">
        <img
          src={animationHeroImg}
          alt={
            isAr
              ? "تعلم عن طريق الانميشن - أفلام ومسلسلات أنميشن بحوارات حقيقية"
              : "Learn with Animation - Animated movies and series with real dialogue"
          }
          decoding="async"
          className="block size-full scale-[1.015] object-cover object-center transition-transform duration-300 group-hover:scale-[1.035]"
        />

        {/* Crisp HTML Arabic/English copy positioned cleanly over the empty right parchment side */}
        <div
          className={cn(
            "pointer-events-none absolute inset-y-0 right-0 flex w-[54%] flex-col items-start justify-center px-3 py-2 text-right sm:w-[50%] sm:px-6",
          )}
          dir={isAr ? "rtl" : "ltr"}
        >
          <span className="mb-1 inline-flex items-center rounded-full bg-[#EFE2CB]/90 px-2 py-0.5 text-[9px] font-bold text-[#6B4A31] sm:mb-1.5 sm:px-2.5 sm:text-[10.5px]">
            {isAr ? "خاص بالمطوّر • حوارات حقيقية" : "Dev Only • Real Dialogue"}
          </span>
          <h3 className="font-display text-[15px] font-black leading-tight text-[#3E2718] sm:text-[24px]">
            {isAr ? "تعلّم بالأنميشن" : "Learn with Animation"}
          </h3>
          <p className="mt-0.5 line-clamp-2 text-[9.5px] font-medium leading-snug text-[#664B37] sm:mt-1 sm:text-[12.5px]">
            {isAr
              ? "أفلام ومسلسلات أنميشن مشهورة مع ترجمة متزامنة"
              : "Animated movies and series with synced dialogue"}
          </p>
          <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[#4A301F] px-3 py-1 text-[10px] font-bold text-[#FFF7E8] shadow-xs transition group-hover:bg-[#3A2416] sm:mt-2.5 sm:px-4 sm:py-1.5 sm:text-[12px]">
            <span>{isAr ? "شاهد الآن" : "Watch now"}</span>
            <ArrowLeft className={cn("size-3 sm:size-3.5", !isAr && "rotate-180")} />
          </span>
        </div>

        <span
          aria-hidden="true"
          className="glass-banner-sheen pointer-events-none absolute inset-0"
        />
      </div>
    </Link>
  );
}
