import { Check, Crown, Flame, Gem, KeyRound, Ticket, X } from "lucide-react";
import { toast } from "sonner";
import {
  getRewardForDay,
  useDailyCheckIn,
  type DailyRewardSpec,
  type DailyRewardType,
} from "../lib/dailyCheckIn";
import { usePrefs } from "../lib/prefs";
import { cn } from "../lib/utils";

interface DailyCheckInModalProps {
  open: boolean;
  onClose: () => void;
}

function RewardGlyph({ type, className }: { type: DailyRewardType; className?: string }) {
  if (type === "goldenKey") return <Crown className={className} strokeWidth={2} />;
  if (type === "gem") return <Gem className={className} strokeWidth={2} />;
  if (type === "voucher") return <Ticket className={className} strokeWidth={2} />;
  return <KeyRound className={className} strokeWidth={2} />;
}

function rewardAccentClass(type: DailyRewardType): string {
  if (type === "goldenKey") return "text-[#B67A28]";
  if (type === "gem") return "text-[#1E6C93]";
  if (type === "voucher") return "text-[#8A5630]";
  return "text-[#9E6E46]";
}

function rewardBgStyle(type: DailyRewardType): string {
  if (type === "goldenKey") {
    return "bg-[radial-gradient(circle_at_35%_28%,#FFFDF4_0%,#F8E8C2_65%,#EBD095_100%)] border-[#C99B63]/70";
  }
  if (type === "gem") {
    return "bg-[radial-gradient(circle_at_35%_28%,#F7FCFF_0%,#E3F1F8_68%,#CBE3EF_100%)] border-[#1E6C93]/35";
  }
  return "bg-[radial-gradient(circle_at_35%_28%,#FFFDF7_0%,#F5E8D0_68%,#E8D2AE_100%)] border-[#9E6E46]/45";
}

function shortRewardWord(reward: DailyRewardSpec, isAr: boolean): string {
  if (reward.type === "goldenKey") return isAr ? "ذهبي" : "Gold";
  if (reward.type === "gem") return isAr ? "جوهرة" : "Gem";
  if (reward.type === "voucher") return isAr ? "قسيمة" : "Pass";
  return isAr ? "مفتاح" : "Key";
}

export function DailyCheckInModal({ open, onClose }: DailyCheckInModalProps) {
  const [prefs] = usePrefs();
  const isAr = (prefs.uiLang || "ar").split("-")[0] === "ar";
  const checkIn = useDailyCheckIn();

  if (!open) return null;

  const displayDay = checkIn.claimedToday ? checkIn.effectiveStreak : checkIn.nextClaimDay;
  const cycleSlot = ((displayDay - 1) % 7) + 1;
  const tomorrowReward = getRewardForDay(displayDay + 1);
  const todayReward = checkIn.todayReward;

  const rRing = 42;
  const circumference = 2 * Math.PI * rRing;
  const segGap = 4.5;
  const segLen = circumference / 7 - segGap;

  const handleClaim = () => {
    const res = checkIn.claim();
    if (!res.ok || !res.reward) return;
    const rewardLabel = isAr ? res.reward.labelAr : res.reward.labelEn;
    toast.success(
      isAr
        ? `تمت إضافة +${rewardLabel}`
        : `Added +${rewardLabel}`,
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="daily-checkin-title"
      onClick={onClose}
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[#2A1B12]/52 p-4 backdrop-blur-[3px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[348px] overflow-hidden rounded-[30px] border border-[#9E6E46]/45 bg-[#F9F2E2] p-6 text-center text-[#3B2518] shadow-[0_28px_64px_-22px_rgba(35,20,10,0.58)] animate-pop"
      >
        {/* Subtle inner sculpted frame matching Home Path card */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[7px] rounded-[23px] border border-[#9E6E46]/25"
        />

        {/* Quiet minimal close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label={isAr ? "إغلاق" : "Close"}
          className="relative z-20 grid size-8 place-items-center rounded-full text-[#755B4A] transition hover:bg-[#9E6E46]/12 hover:text-[#3B2518] active:scale-95"
          style={{ position: "absolute", top: 14, insetInlineEnd: 14 }}
        >
          <X className="size-4" strokeWidth={2.2} />
        </button>

        {/* Minimal Header Label */}
        <p
          id="daily-checkin-title"
          className="relative z-10 text-[11px] font-bold tracking-wide text-[#9E6E46]"
        >
          {isAr ? "التسجيل اليومي" : "Daily Check-In"}
        </p>

        {/* Centerpiece Medallion echoing the Home Card Notch Circle */}
        <div className="relative z-10 mx-auto mt-3.5 grid size-[100px] place-items-center">
          <svg
            aria-hidden="true"
            viewBox="0 0 100 100"
            className="pointer-events-none absolute inset-0 size-full -rotate-90"
          >
            {Array.from({ length: 7 }).map((_, idx) => {
              const isFilled = checkIn.claimedToday ? idx < cycleSlot : idx < cycleSlot - 1;
              const isCurrent = !checkIn.claimedToday && idx === cycleSlot - 1;
              return (
                <circle
                  key={idx}
                  cx="50"
                  cy="50"
                  r={rRing}
                  fill="none"
                  stroke={isFilled ? "#4A3222" : isCurrent ? "#C05A1C" : "#9E6E46"}
                  strokeOpacity={isFilled ? 0.8 : isCurrent ? 0.95 : 0.2}
                  strokeWidth={isCurrent ? 3.2 : 2.5}
                  strokeLinecap="round"
                  strokeDasharray={`${segLen} ${circumference - segLen}`}
                  strokeDashoffset={-idx * (circumference / 7)}
                />
              );
            })}
          </svg>

          <div
            className={cn(
              "grid size-[74px] place-items-center rounded-full border shadow-[0_10px_22px_-12px_rgba(59,37,24,0.45),inset_0_2px_4px_rgba(255,255,255,0.7)]",
              rewardBgStyle(todayReward.type),
            )}
          >
            <div className="flex flex-col items-center">
              <RewardGlyph
                type={todayReward.type}
                className={cn("size-7", rewardAccentClass(todayReward.type))}
              />
              <span className="mt-0.5 font-display text-[11px] font-black tabular-nums leading-none text-[#3B2518]">
                +{todayReward.amount}
              </span>
            </div>
          </div>
        </div>

        {/* Pure Editorial Typography — Zero Box Clutter */}
        <h3 className="relative z-10 mt-3 font-display text-[22px] font-black leading-tight text-[#3B2518]">
          {isAr ? todayReward.labelAr : todayReward.labelEn}
        </h3>

        <div className="relative z-10 mt-1.5 inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#755B4A]">
          <Flame className="size-3.5 text-[#C05A1C]" strokeWidth={2.2} />
          <span className="tabular-nums">
            {isAr ? `اليوم ${displayDay}` : `Day ${displayDay}`}
          </span>
          <span aria-hidden="true">·</span>
          <span>{isAr ? "مكافآت مستمرة" : "Endless streak"}</span>
        </div>

        {/* Single-Row Minimal Connected 7-Node Timeline */}
        <div className="relative z-10 mt-6 px-0.5">
          {/* Thin horizontal track behind nodes */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-4 top-[15px] h-[1.5px] bg-[#9E6E46]/25"
          />

          <div className="relative grid grid-cols-7 gap-0.5">
            {checkIn.upcomingDays.map((d) => {
              const isClaimed = d.status === "claimed";
              const isToday = d.status === "today";
              return (
                <div key={d.day} className="flex flex-col items-center">
                  <div
                    className={cn(
                      "grid size-[30px] place-items-center rounded-full border transition",
                      isClaimed
                        ? "border-[#4A3222] bg-[#4A3222] text-[#FAF6EE]"
                        : isToday
                          ? "scale-110 border-[#C05A1C] bg-[#FFF8E8] text-[#C05A1C] shadow-[0_6px_14px_-6px_rgba(192,90,28,0.55)] ring-2 ring-[#C99B63]/30"
                          : d.isMilestone
                            ? "border-[#C99B63] bg-[#FBF0D6] text-[#B67A28]"
                            : "border-[#9E6E46]/30 bg-[#FAF6EE] text-[#9E6E46]",
                    )}
                  >
                    {isClaimed ? (
                      <Check className="size-3.5" strokeWidth={2.8} />
                    ) : (
                      <RewardGlyph type={d.type} className="size-3.5" />
                    )}
                  </div>

                  <span
                    className={cn(
                      "mt-1.5 font-display text-[10px] font-extrabold leading-none tabular-nums",
                      isToday
                        ? "text-[#3B2518]"
                        : isClaimed
                          ? "text-[#755B4A]"
                          : "text-[#9E6E46]/80",
                    )}
                  >
                    {d.day}
                  </span>

                  <span
                    className={cn(
                      "mt-0.5 text-[8.5px] font-semibold leading-none",
                      isToday
                        ? "text-[#8A5630]"
                        : d.isMilestone
                          ? "text-[#B67A28]"
                          : "text-[#755B4A]/75",
                    )}
                  >
                    {shortRewardWord(d, isAr)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Sculpted Full-Width Espresso CTA Pill */}
        <button
          type="button"
          disabled={checkIn.claimedToday}
          onClick={handleClaim}
          className={cn(
            "relative z-10 mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-full text-[13.5px] font-extrabold transition",
            checkIn.claimedToday
              ? "cursor-default border border-[#9E6E46]/30 bg-[#EFE3CC]/75 text-[#6B462B]"
              : "bg-[#4A3222] text-[#FAF6EE] shadow-[0_12px_24px_-10px_rgba(59,37,24,0.68),inset_0_1px_0_rgba(255,255,255,0.16)] hover:bg-[#3B2518] active:scale-[0.98]",
          )}
        >
          {checkIn.claimedToday ? (
            <>
              <Check className="size-4" strokeWidth={2.6} />
              <span>{isAr ? "تم الاستلام اليوم" : "Claimed today"}</span>
            </>
          ) : (
            <span>{isAr ? "استلام المكافأة" : "Claim reward"}</span>
          )}
        </button>

        {/* Quiet whisper preview for tomorrow */}
        <p className="relative z-10 mt-2.5 text-[10.5px] font-medium text-[#755B4A]/85">
          {isAr
            ? `غداً: ${tomorrowReward.labelAr}`
            : `Tomorrow: ${tomorrowReward.labelEn}`}
        </p>
      </div>
    </div>
  );
}
