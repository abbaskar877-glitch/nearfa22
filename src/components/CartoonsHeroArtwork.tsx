import { Link } from "react-router-dom";
import { prefetchRoute } from "../lib/routePrefetch";
import { cn } from "../lib/utils";

export interface CartoonsHeroArtworkProps {
  isAr?: boolean;
  className?: string;
}

const CARTOONS_BANNER_SRC =
  "/assets/aistudio/Screenshot_2026-12-29-23-44-01-97_99c04817c0de5652397fc8b56c3b3817_3e54f271.jpg";

/**
 * Cartoon Clips hero banner card using the exact SpongeBob + Masha & Bear + Tom & Jerry artwork.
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
        "glass-panel group relative block aspect-[720/301] w-full overflow-hidden rounded-[22px] border border-[#9E6E46]/45 bg-[#FBF7EE] p-1 shadow-[0_14px_30px_-18px_rgba(59,37,24,0.34)] transition duration-200 hover:-translate-y-0.5 hover:border-[#9E6E46] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E6E46]",
        className,
      )}
    >
      <div className="relative size-full overflow-hidden rounded-[18px]">
        <img
          src={CARTOONS_BANNER_SRC}
          alt={
            isAr
              ? "المقاطع الكرتونية - تعلّم اللغة من خلال الرسوم المتحركة والقصص المصورة"
              : "Cartoon Clips - Learn through animated stories and dialogues"
          }
          decoding="async"
          fetchPriority="high"
          referrerPolicy="no-referrer"
          className="block size-full scale-[1.015] object-cover object-center transition-transform duration-300 group-hover:scale-[1.035]"
        />
        <span
          aria-hidden="true"
          className="glass-banner-sheen pointer-events-none absolute inset-0"
        />
      </div>
    </Link>
  );
}
