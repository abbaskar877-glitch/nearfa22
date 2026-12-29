import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { assetUrl } from "../lib/assetUrl";
import { prefetchRoute } from "../lib/routePrefetch";
import { cn } from "../lib/utils";

export interface CartoonsHeroArtworkProps {
  isAr?: boolean;
  className?: string;
}

/**
 * Exact user-supplied Cartoon Clips hero artwork (cropped cleanly from the
 * original HomePage banner with zero modification to the illustration itself).
 */
export function CartoonsHeroArtwork({
  isAr = true,
  className,
}: CartoonsHeroArtworkProps) {
  return (
    <Link
      to="/cartoons"
      onMouseEnter={() => prefetchRoute("/cartoons")}
      onTouchStart={() => prefetchRoute("/cartoons")}
      onFocus={() => prefetchRoute("/cartoons")}
      aria-label={isAr ? "المقاطع الكرتونية - شاهد الآن" : "Cartoon Clips - Watch now"}
      className={cn(
        "group relative block w-full overflow-hidden rounded-[22px] border border-[#4A3222]/55 bg-[#F7F1E3] shadow-[0_14px_30px_-18px_rgba(59,37,24,0.34)] transition duration-200 hover:-translate-y-0.5 hover:border-[#9E6E46] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E6E46]",
        className,
      )}
    >
      <svg
        viewBox="118 176 2064 930"
        className="block h-auto w-full transition-transform duration-300 group-hover:scale-[1.012]"
        role="img"
        aria-label={
          isAr
            ? "المقاطع الكرتونية - تعلّم اللغة من خلال الرسوم المتحركة والقصص المصورة"
            : "Cartoon Clips - Learn through animated stories and dialogues"
        }
      >
        <image
          href={assetUrl("/assets/aistudio/1797782260611_9653e829.jpg")}
          x="0"
          y="0"
          width="2304"
          height="1728"
          preserveAspectRatio="none"
        />
      </svg>
      {!isAr && (
        <div
          dir="ltr"
          className="pointer-events-none absolute inset-y-0 right-0 flex w-[47%] flex-col items-start justify-center bg-gradient-to-l from-[#F7F1E3] via-[#F7F1E3] to-[#F7F1E3]/92 px-3.5 py-2 text-left sm:px-6"
        >
          <span className="rounded-full border border-[#9E6E46]/35 bg-[#EFE6D3] px-2 py-0.5 text-[8.5px] font-bold tracking-wide text-[#755B4A] sm:text-[10px]">
            Visual Path · Cartoons
          </span>
          <h3 className="mt-1 font-display text-[17px] font-black leading-tight text-[#3B2518] sm:text-[24px]">
            Cartoon Clips
          </h3>
          <p className="mt-1 text-[10px] font-medium leading-snug text-[#6F5544] sm:text-[12.5px]">
            Learn through animated scenes &amp; dialogues
          </p>
          <span className="mt-2.5 inline-flex items-center gap-1 rounded-full bg-[#4A3222] px-3 py-1 text-[10px] font-extrabold text-[#FAF6EE] shadow-xs sm:px-4 sm:py-1.5 sm:text-[12px]">
            <span>Watch now</span>
            <ArrowRight className="size-3" />
          </span>
        </div>
      )}
    </Link>
  );
}
