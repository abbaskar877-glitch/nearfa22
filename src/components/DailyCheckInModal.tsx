import { useEffect } from "react";
import { createPortal } from "react-dom";
import { Check, Crown, Flame, Gem, KeyRound, Lock, Sparkles, Ticket, X } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "../lib/auth";
import { isDeveloperAdmin } from "../lib/communityStories";
import {
  useDailyCheckIn,
  type DailyRewardSpec,
  type DailyRewardType,
} from "../lib/dailyCheckIn";
import { useLevelProgress } from "../lib/levelSystem";
import { usePrefs } from "../lib/prefs";
import { useStageKeys } from "../lib/stageKeys";
import { cn } from "../lib/utils";

interface DailyCheckInModalProps {
  open: boolean;
  onClose: () => void;
}

function RewardArtwork({ type, claimed }: { type: DailyRewardType; claimed?: boolean }) {
  if (type === "goldenKey") {
    return (
      <div
        className={cn(
          "relative grid size-11 shrink-0 place-items-center rounded-2xl border shadow-sm",
          claimed
            ? "border-[#9E6E46]/25 bg-[#EFE6D4] text-[#9E6E46]"
            : "border-[#C99B63] bg-gradient-to-br from-[#FBE8B8] via-[#E9BF6A] to-[#C0862D] text-[#3B2518]",
        )}
      >
        <Crown className="size-5.5" strokeWidth={2.2} />
      </div>
    );
  }
  if (type === "xp") {
    return (
      <div
        className={cn(
          "relative grid size-11 shrink-0 place-items-center rounded-2xl border shadow-sm",
          claimed
            ? "border-[#9E6E46]/20 bg-[#EFE6D4] text-[#8E6F55]"
            : "border-[#1E6B47]/40 bg-gradient-to-br from-[#E2F5EB] via-[#A9E0C4] to-[#5BB689] text-[#11422C]",
        )}
      >
        <Sparkles className="size-5.5" strokeWidth={2.2} />
      </div>
    );
  }
  if (type === "gem") {
    return (
      <div
        className={cn(
          "relative grid size-11 shrink-0 place-items-center rounded-2xl border shadow-sm",
          claimed
            ? "border-[#1E6C93]/20 bg-[#E6EFF3] text-[#5B879B]"
            : "border-[#2D88B5]/45 bg-gradient-to-br from-[#DDF3FF] via-[#8FD1EE] to-[#3A94BF] text-[#0D3C55]",
        )}
      >
        <Gem className="size-5.5" strokeWidth={2.2} />
      </div>
    );
  }
  if (type === "voucher") {
    return (
      <div
        className={cn(
          "relative grid size-11 shrink-0 place-items-center rounded-2xl border shadow-sm",
          claimed
            ? "border-[#9E6E46]/20 bg-[#EFE6D4] text-[#8E6F55]"
            : "border-[#9E6E46]/55 bg-gradient-to-br from-[#F5E3C8] via-[#E0BC8B] to-[#BA8752] text-[#3B2518]",
        )}
      >
        <Ticket className="size-5.5" strokeWidth={2.2} />
      </div>
    );
  }
  return (
    <div
      className={cn(
        "relative grid size-11 shrink-0 place-items-center rounded-2xl border shadow-sm",
        claimed
          ? "border-[#9E6E46]/20 bg-[#EFE6D4] text-[#8E6F55]"
          : "border-[#9E6E46]/50 bg-gradient-to-br from-[#FFF4DC] via-[#EED1A1] to-[#CCA066] text-[#3B2518]",
      )}
    >
      <KeyRound className="size-5.5" strokeWidth={2.2} />
    </div>
  );
}

function rewardDescription(reward: DailyRewardSpec, isAr: boolean): string {
  if (reward.type === "goldenKey") {
    return isAr ? "يفتح أي مرحلة فوراً" : "Unlocks any stage instantly";
  }
  if (reward.type === "xp") {
    return isAr ? "ترفع مستواك وتفتح المزايا" : "Boosts your level & unlocks";
  }
  if (reward.type === "gem") {
    return isAr ? "تُضاف إلى رصيد الجواهر" : "Added to your gems";
  }
  if (reward.type === "voucher") {
    return isAr ? "قسيمة محفوظة بحسابك" : "Saved voucher balance";
  }
  return isAr ? "لفتح المراحل المغلقة" : "For unlocking stages";
}

export function DailyCheckInModal({ open, onClose }: DailyCheckInModalProps) {
  const [prefs] = usePrefs();
  const { user } = useAuth();
  const isDev = isDeveloperAdmin(user);
  const { totalXp } = useLevelProgress();
  const isAr = (prefs.uiLang || "ar").split("-")[0] === "ar";
  const checkIn = useDailyCheckIn();
  const stageKeys = useStageKeys(prefs.active);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  const currentStreak = checkIn.claimedToday ? checkIn.effectiveStreak : checkIn.nextClaimDay;

  const handleClaim = () => {
    const res = checkIn.claim();
    if (!res.ok || !res.reward) return;
    const rewardLabel = isAr ? res.reward.labelAr : res.reward.labelEn;
    toast.success(isAr ? `استلمت +${rewardLabel}` : `Claimed +${rewardLabel}`);
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="daily-checkin-sheet-title"
      onClick={onClose}
      className="fixed inset-0 z-[120] flex items-end justify-center bg-[#2A1B12]/55 backdrop-blur-[3px] sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[86dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[30px] border-t border-[#9E6E46]/40 bg-[#FAF6EE] text-[#3B2518] shadow-[0_-18px_48px_-16px_rgba(35,20,10,0.42)] animate-rise sm:rounded-[30px] sm:border"
      >
        {/* Top drag handle (mobile) */}
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-[#9E6E46]/30 sm:hidden" />

        {/* Clean Crisp Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#9E6E46]/18 px-5 pb-3.5 pt-3 sm:pt-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-2xl bg-[#4A3222] text-[#F1CFA0]">
              <Flame className="size-5" strokeWidth={2.2} />
            </div>
            <div className="min-w-0 text-start">
              <h2
                id="daily-checkin-sheet-title"
                className="font-display text-base font-black leading-tight text-[#3B2518]"
              >
                {isAr ? "جوائز التسجيل اليومي" : "Daily Check-In Rewards"}
              </h2>
              <p className="mt-0.5 text-[11px] font-semibold text-[#755B4A] tabular-nums">
                {isAr
                  ? `اليوم ${currentStreak} · ستريك مستمر بلا حد`
                  : `Day ${currentStreak} · Endless streak`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isAr ? "إغلاق" : "Close"}
            className="grid size-9 shrink-0 place-items-center rounded-full bg-[#EFE6D4] text-[#4A3222] transition hover:bg-[#E4D5BA] active:scale-95"
          >
            <X className="size-4" strokeWidth={2.2} />
          </button>
        </div>

        {/* Scrollable Vertical Reward Rows — Clear, Airy, Tactile */}
        <div className="flex-1 space-y-2 overflow-y-auto px-4 py-3.5">
          {checkIn.upcomingDays.map((d) => {
            const isClaimed = d.status === "claimed";
            const isToday = d.status === "today";
            return (
              <div
                key={d.day}
                className={cn(
                  "flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-3 transition",
                  isToday
                    ? "border-[#9E6E46] bg-gradient-to-l from-[#FFF8E8] to-[#F4E3C2] shadow-[0_10px_24px_-16px_rgba(74,50,34,0.45)]"
                    : isClaimed
                      ? "border-[#9E6E46]/15 bg-[#F2ECDF]/75 opacity-80"
                      : d.isMilestone
                        ? "border-[#C99B63]/50 bg-[#FBF2DF]"
                        : "border-[#9E6E46]/20 bg-white/60",
                )}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <RewardArtwork type={d.type} claimed={isClaimed} />

                  <div className="min-w-0 text-start">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={cn(
                          "font-display text-[10px] font-black tabular-nums",
                          isToday
                            ? "text-[#B6531A]"
                            : d.isMilestone
                              ? "text-[#B67A28]"
                              : "text-[#9E6E46]",
                        )}
                      >
                        {isAr ? `اليوم ${d.day}` : `DAY ${d.day}`}
                      </span>
                      {d.isMilestone && !isClaimed && (
                        <span className="rounded-md bg-[#E9BF6A]/35 px-1.5 py-[1px] text-[9px] font-extrabold text-[#7B4F10]">
                          {isAr ? "جائزة كبرى" : "BONUS"}
                        </span>
                      )}
                    </div>
                    <p
                      className={cn(
                        "truncate font-display text-[14.5px] font-extrabold leading-tight",
                        isClaimed ? "text-[#755B4A]" : "text-[#3B2518]",
                      )}
                    >
                      +{isAr ? d.labelAr : d.labelEn}
                    </p>
                    <p className="mt-0.5 truncate text-[10.5px] font-medium text-[#755B4A]">
                      {rewardDescription(d, isAr)}
                    </p>
                  </div>
                </div>

                {isToday ? (
                  <button
                    type="button"
                    onClick={handleClaim}
                    className="h-9 shrink-0 rounded-xl bg-[#4A3222] px-4 text-xs font-extrabold text-[#FAF6EE] shadow-sm transition hover:bg-[#3B2518] active:scale-95 whitespace-nowrap"
                  >
                    {isAr ? "استلام" : "Claim"}
                  </button>
                ) : isClaimed ? (
                  <span className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl bg-[#E3F1E8] px-2.5 text-[11px] font-bold text-[#1E5C3E]">
                    <Check className="size-3.5" strokeWidth={2.8} />
                    <span>{isAr ? "تم" : "Done"}</span>
                  </span>
                ) : (
                  <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-[#EFE6D4]/70 text-[#9E6E46]/70">
                    <Lock className="size-3.5" />
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Live Compact Balance Strip at Bottom */}
        {isDev ? (
          <div className="grid grid-cols-4 gap-1 border-t border-[#9E6E46]/18 bg-[#F4ECDC] px-4 py-3 text-center">
            <div>
              <p className="inline-flex items-center justify-center gap-1 font-display text-sm font-black tabular-nums text-[#3B2518]">
                <KeyRound className="size-3.5 text-[#9E6E46]" />
                {stageKeys.keys}
              </p>
              <p className="text-[9.5px] font-bold text-[#755B4A]">
                {isAr ? "مفاتيح" : "Keys"}
              </p>
            </div>
            <div>
              <p className="inline-flex items-center justify-center gap-1 font-display text-sm font-black tabular-nums text-[#3B2518]">
                <Crown className="size-3.5 text-[#B67A28]" />
                {stageKeys.goldenKeys}
              </p>
              <p className="text-[9.5px] font-bold text-[#755B4A]">
                {isAr ? "ذهبية" : "Gold"}
              </p>
            </div>
            <div>
              <p className="inline-flex items-center justify-center gap-1 font-display text-sm font-black tabular-nums text-[#3B2518]">
                <Gem className="size-3.5 text-[#1E6C93]" />
                {stageKeys.gems}
              </p>
              <p className="text-[9.5px] font-bold text-[#755B4A]">
                {isAr ? "جواهر" : "Gems"}
              </p>
            </div>
            <div>
              <p className="inline-flex items-center justify-center gap-1 font-display text-sm font-black tabular-nums text-[#3B2518]">
                <Ticket className="size-3.5 text-[#8A5630]" />
                {stageKeys.vouchers ?? 0}
              </p>
              <p className="text-[9.5px] font-bold text-[#755B4A]">
                {isAr ? "قسائم" : "Passes"}
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-1 border-t border-[#9E6E46]/18 bg-[#F4ECDC] px-4 py-3 text-center">
            <div>
              <p className="inline-flex items-center justify-center gap-1 font-display text-sm font-black tabular-nums text-[#3B2518]">
                <Flame className="size-3.5 text-[#C05A1C]" />
                {checkIn.effectiveStreak}
              </p>
              <p className="text-[9.5px] font-bold text-[#755B4A]">
                {isAr ? "الستريك" : "Streak"}
              </p>
            </div>
            <div>
              <p className="inline-flex items-center justify-center gap-1 font-display text-sm font-black tabular-nums text-[#3B2518]">
                <Sparkles className="size-3.5 text-[#1E6B47]" />
                {totalXp.toLocaleString("en-US")}
              </p>
              <p className="text-[9.5px] font-bold text-[#755B4A]">XP</p>
            </div>
            <div>
              <p className="inline-flex items-center justify-center gap-1 font-display text-sm font-black tabular-nums text-[#3B2518]">
                <KeyRound className="size-3.5 text-[#9E6E46]" />
                {stageKeys.keys}
              </p>
              <p className="text-[9.5px] font-bold text-[#755B4A]">
                {isAr ? "مفاتيح" : "Keys"}
              </p>
            </div>
            <div>
              <p className="inline-flex items-center justify-center gap-1 font-display text-sm font-black tabular-nums text-[#3B2518]">
                <Crown className="size-3.5 text-[#B67A28]" />
                {stageKeys.goldenKeys}
              </p>
              <p className="text-[9.5px] font-bold text-[#755B4A]">
                {isAr ? "ذهبية" : "Gold"}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
