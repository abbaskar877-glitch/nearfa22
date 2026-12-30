import { useEffect, useState } from "react";
import { ChevronLeft, Crown, LoaderCircle, Trophy } from "lucide-react";
import { Link } from "react-router-dom";
import { usePrefs } from "../lib/prefs";
import {
  formatLeaderboardHours,
  subscribeTodayTop300,
  type LeaderboardEntry,
} from "../lib/realStudyTracker";
import { prefetchRoute } from "../lib/routePrefetch";
import { cn } from "../lib/utils";
import { UserAvatar } from "./UserAvatar";

interface TopLeaderboardHomeCardProps {
  className?: string;
  limit?: number;
}

/**
 * Clean, classic standalone leaderboard ("التوب اليومي") replacing the curved
 * tasbih gauge on the Home page.
 */
export function TopLeaderboardHomeCard({
  className,
  limit = 10,
}: TopLeaderboardHomeCardProps) {
  const [prefs] = usePrefs();
  const isAr = (prefs.uiLang || "ar").split("-")[0] === "ar";
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [myEntry, setMyEntry] = useState<LeaderboardEntry | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const unsubscribe = subscribeTodayTop300((res) => {
      setEntries(res.entries.slice(0, limit));
      setMyEntry(res.myEntry);
      setLoaded(true);
    });
    return () => unsubscribe();
  }, [limit]);

  return (
    <section
      aria-label={isAr ? "التوب اليومي" : "Today's Leaderboard"}
      className={cn(
        "glass-panel relative overflow-hidden rounded-[24px] border border-[#9E6E46]/35 bg-[#FAF6EE] shadow-[0_14px_30px_-20px_rgba(59,37,24,0.28)]",
        className,
      )}
    >
      {/* Frosted Espresso Header Band */}
      <div className="glass-dark-panel flex items-center justify-between gap-3 bg-gradient-to-l from-[#362014] via-[#482C1C] to-[#5E3A23] px-4 py-3.5 text-[#FAF6EE]">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid size-10 shrink-0 place-items-center rounded-[13px] border border-[#F3C37A]/25 bg-[#F3C37A]/16 text-[#F3C37A]">
            <Crown className="size-5" strokeWidth={2} />
          </span>
          <div className="min-w-0">
            <h2 className="truncate font-display text-[15.5px] font-extrabold leading-tight text-[#FFF8EC]">
              {isAr ? "التوب اليومي" : "Top Learners Today"}
            </h2>
            <p className="mt-0.5 truncate text-[11px] font-medium text-[#EBD8C0]/90 tabular-nums">
              {myEntry
                ? isAr
                  ? `مركزك اليوم #${myEntry.rank} · ${formatLeaderboardHours(myEntry.activeSeconds)}`
                  : `Your rank #${myEntry.rank} · ${formatLeaderboardHours(myEntry.activeSeconds)}`
                : isAr
                  ? "أكثر المتعلّمين نشاطاً اليوم"
                  : "Most active learners today"}
            </p>
          </div>
        </div>

        <Link
          to="/top-300"
          onMouseEnter={() => prefetchRoute("/top-300")}
          onTouchStart={() => prefetchRoute("/top-300")}
          className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-xl border border-[#F3C37A]/35 bg-[#F3C37A]/20 px-3 text-[11px] font-extrabold text-[#FFF3D6] transition hover:bg-[#F3C37A]/30 active:scale-95 whitespace-nowrap"
        >
          <span>{isAr ? "عرض الكل" : "All"}</span>
          <ChevronLeft className="size-3.5" strokeWidth={2.4} />
        </Link>
      </div>

      {/* Classic Ranked List */}
      <div className="px-3 py-2.5 sm:px-4">
        {!loaded ? (
          <div className="flex items-center justify-center gap-2 py-8 text-[12px] font-bold text-[#755B4A] dark:text-[#E2D4BD]">
            <LoaderCircle className="size-4 animate-spin text-[#9E6E46] dark:text-[#F5C978]" />
            <span>{isAr ? "جارٍ تحميل الترتيب..." : "Loading leaderboard..."}</span>
          </div>
        ) : entries.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-1.5 py-7 text-center">
            <Trophy className="size-6 text-[#B48148] dark:text-[#F5C978]" strokeWidth={1.8} />
            <p className="font-display text-[13px] font-extrabold text-[#3B2518] dark:text-[#FFF6E5]">
              {isAr ? "لا توجد مشاركات مسجّلة اليوم بعد" : "No entries yet today"}
            </p>
            <p className="text-[11px] text-[#755B4A] dark:text-[#D8CBB8]">
              {isAr ? "ابدأ درساً الآن لتظهر في صدارة اليوم" : "Start a lesson to appear on today's board"}
            </p>
          </div>
        ) : (
          <ol className="divide-y divide-[#9E6E46]/15 dark:divide-white/10">
            {entries.map((entry) => {
              const isMe = Boolean(myEntry && entry.userId === myEntry.userId);
              const rankBadgeClass =
                entry.rank === 1
                  ? "bg-[#E6B44C] text-[#2A190C]"
                  : entry.rank === 2
                    ? "bg-[#D8D6D0] text-[#2A190C]"
                    : entry.rank === 3
                      ? "bg-[#C88854] text-[#FAF6EE]"
                      : "bg-[#EFE4D0] text-[#5E3B22] dark:bg-white/12 dark:text-[#FFF6E5]";

              return (
                <li key={`${entry.userId}-${entry.rank}`}>
                  <Link
                    to="/top-300"
                    onMouseEnter={() => prefetchRoute("/top-300")}
                    onTouchStart={() => prefetchRoute("/top-300")}
                    className={cn(
                      "flex min-h-[54px] items-center gap-2.5 rounded-xl px-2 py-2 transition hover:bg-[#F3EBDC] active:scale-[0.99] dark:hover:bg-white/10",
                      isMe &&
                        "glass-soft-panel border border-[#D4A359]/45 bg-[#F1E5CE] dark:border-[#F5C978]/35 dark:bg-[#F3C37A]/16",
                    )}
                  >
                    <span
                      dir="ltr"
                      className={cn(
                        "grid size-7 shrink-0 place-items-center rounded-full font-mono text-[10.5px] font-black tabular-nums",
                        rankBadgeClass,
                      )}
                    >
                      {entry.rank}
                    </span>

                    <UserAvatar
                      src={entry.avatarUrl}
                      name={entry.displayName}
                      className="size-9 shrink-0"
                    />

                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-[13px] font-extrabold text-[#3B2518] dark:text-[#FFF6E5]">
                        {entry.displayName}
                        {isMe && (
                          <span className="ms-1.5 text-[10.5px] font-bold text-[#9E6E46] dark:text-[#F5C978]">
                            · {isAr ? "أنت" : "You"}
                          </span>
                        )}
                      </p>
                    </div>

                    <span
                      dir="ltr"
                      className="shrink-0 font-mono text-[11.5px] font-extrabold text-[#5E3B22] tabular-nums dark:text-[#F5D78E]"
                    >
                      {formatLeaderboardHours(entry.activeSeconds)}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      {/* Footer Action */}
      <div className="flex items-center justify-between gap-2 border-t border-[#9E6E46]/18 px-4 py-2.5 dark:border-white/12">
        <Link
          to="/top-300"
          onMouseEnter={() => prefetchRoute("/top-300")}
          onTouchStart={() => prefetchRoute("/top-300")}
          className="inline-flex min-h-[34px] items-center gap-1 text-[11.5px] font-extrabold text-[#3B2518] transition hover:text-[#9E6E46] dark:text-[#FFF6E5] dark:hover:text-[#F5C978]"
        >
          <span>{isAr ? "فتح قائمة التوب الكاملة" : "Open full leaderboard"}</span>
          <ChevronLeft className="size-3.5 text-[#9E6E46] dark:text-[#F5C978]" strokeWidth={2.4} />
        </Link>
        {entries.length > 0 && (
          <span className="text-[11px] font-medium text-[#755B4A] tabular-nums dark:text-[#D8CBB8]">
            {isAr ? `أفضل ${entries.length}` : `Top ${entries.length}`}
          </span>
        )}
      </div>
    </section>
  );
}
