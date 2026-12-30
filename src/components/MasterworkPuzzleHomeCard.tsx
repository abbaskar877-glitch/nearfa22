import { useEffect, useState } from "react";
import { ArrowLeft, Star } from "lucide-react";
import { Link } from "react-router-dom";
import {
  PUZZLE_PROGRESS_EVENT,
  canAccessRoomBuilder,
  getPuzzleTotals,
  loadPuzzleProgress,
} from "../data/roomBuilderData";
import { prefetchRoute } from "../lib/routePrefetch";

/**
 * Editorial museum puzzle card rendered directly below the Path Hero on Home.
 * Strictly gated to Developer Mode and allowlisted UID.
 */
export function MasterworkPuzzleHomeCard({
  uid,
  isDev,
}: {
  uid?: string | null;
  isDev: boolean;
}) {
  const allowed = canAccessRoomBuilder(uid, isDev);
  const [totals, setTotals] = useState(() =>
    allowed ? getPuzzleTotals(loadPuzzleProgress()) : null
  );

  useEffect(() => {
    if (!allowed) {
      setTotals(null);
      return;
    }
    const refresh = () => setTotals(getPuzzleTotals(loadPuzzleProgress()));
    refresh();
    window.addEventListener(PUZZLE_PROGRESS_EVENT, refresh);
    window.addEventListener("lugha-sync", refresh);
    return () => {
      window.removeEventListener(PUZZLE_PROGRESS_EVENT, refresh);
      window.removeEventListener("lugha-sync", refresh);
    };
  }, [allowed]);

  if (!allowed || !totals) return null;

  return (
    <Link
      to="/room-builder"
      onMouseEnter={() => prefetchRoute("/room-builder")}
      onTouchStart={() => prefetchRoute("/room-builder")}
      aria-label="متحف البازل - 25,000 لوحة عالمية"
      className="glass-panel group mt-3 flex items-center justify-between gap-3 overflow-hidden rounded-[22px] border border-[#C8B79E]/75 bg-[linear-gradient(135deg,#FCF8F0_0%,#F1E7D5_100%)] p-3 text-[#3A2618] shadow-[0_12px_26px_-16px_rgba(48,30,14,0.34)] transition-transform duration-150 active:scale-[0.985] dark:border-white/20 dark:bg-[linear-gradient(135deg,rgba(48,58,82,0.88)_0%,rgba(28,36,56,0.92)_100%)] dark:text-[#FFF6E5]"
    >
      {/* Fanned real museum masterwork mini-frames */}
      <div className="relative flex h-[62px] w-[96px] shrink-0 items-center justify-center">
        <img
          src="/assets/masterworks/02-great-wave.webp"
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute left-0 h-[50px] w-[42px] -rotate-12 rounded-[8px] border border-white/90 object-cover shadow-sm transition-transform duration-200 group-hover:-rotate-[15deg]"
        />
        <img
          src="/assets/masterworks/03-pearl-earring.webp"
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute right-0 h-[50px] w-[42px] rotate-12 rounded-[8px] border border-white/90 object-cover shadow-sm transition-transform duration-200 group-hover:rotate-[15deg]"
        />
        <img
          src="/assets/masterworks/01-starry-night.webp"
          alt=""
          loading="lazy"
          decoding="async"
          className="relative z-10 h-[58px] w-[48px] rounded-[9px] border-2 border-[#FFFDF8] object-cover shadow-md transition-transform duration-200 group-hover:scale-105"
        />
      </div>

      {/* Concise editorial plaque */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <h3 className="truncate font-display text-[15px] font-black leading-tight">
            متحف البازل
          </h3>
          <span className="inline-flex items-center gap-0.5 rounded-full bg-[#3A2618]/10 px-1.5 py-0.5 text-[10px] font-extrabold text-[#7E634C] tabular-nums dark:bg-white/15 dark:text-[#FDE8B0]">
            <Star className="size-2.5 fill-[#D4A455] text-[#B88435]" />
            {totals.totalStars.toLocaleString("en-US")}
          </span>
        </div>
        <p className="mt-0.5 truncate text-[11px] font-semibold text-[#7A624E] dark:text-[#CBD5E1]">
          25,000 لوحة عالمية · 100 كلمة لكل لوحة
        </p>
      </div>

      {/* Crisp minimal arrow pill */}
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#3A2618] text-[#FAF5EB] transition-transform duration-150 group-hover:-translate-x-0.5 dark:bg-[#E6C58D] dark:text-[#2A180D]">
        <ArrowLeft className="size-4" strokeWidth={2.2} />
      </span>
    </Link>
  );
}

