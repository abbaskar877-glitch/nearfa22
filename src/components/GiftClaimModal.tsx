import { useEffect, useRef, useState } from "react";
import { Crown, Gift, LoaderCircle, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { assetUrl } from "../lib/assetUrl";
import { useAuth } from "../lib/auth";
import { notifyLessonOrMilestoneCompleted } from "../lib/cloudSync";
import { unlockCustomRewards } from "../lib/companionAppearance";
import {
  claimDeveloperGift,
  fetchPendingDeveloperGifts,
  formatGiftProLabelAr,
  type DeveloperGiftRecord,
} from "../lib/developerGifts";
import { addAccountBonusXp } from "../lib/levelSystem";
import { REWARD_ASSETS } from "../lib/rewardAssets";
import { addBonusNormalKeys, addGems, addGoldenKeys } from "../lib/stageKeys";

const CHECK_COOLDOWN_MS = 3 * 60 * 1000;
const checkedAtByUid = new Map<string, number>();

export function GiftClaimModal({ blocked }: { blocked?: boolean }) {
  const { user, profile, ready } = useAuth();
  const [queue, setQueue] = useState<DeveloperGiftRecord[]>([]);
  const [claiming, setClaiming] = useState(false);
  const inFlightRef = useRef(false);

  useEffect(() => {
    if (!ready || !user || user.id === "guest") {
      setQueue([]);
      return;
    }

    const runCheck = (force = false) => {
      if (inFlightRef.current) return;
      const lastAt = checkedAtByUid.get(user.id) ?? 0;
      if (!force && Date.now() - lastAt < CHECK_COOLDOWN_MS) return;

      inFlightRef.current = true;
      checkedAtByUid.set(user.id, Date.now());
      void fetchPendingDeveloperGifts(user, profile?.name)
        .then((pending) => {
          setQueue(pending);
        })
        .catch(() => {
          // ignore transient network errors
        })
        .finally(() => {
          inFlightRef.current = false;
        });
    };

    runCheck(false);
    const onFocus = () => runCheck(false);
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [ready, user, profile?.name]);

  const currentGift = !blocked ? queue[0] ?? null : null;
  if (!currentGift) return null;

  const handleClaim = async () => {
    if (claiming || !user) return;
    setClaiming(true);
    try {
      const { gift, subscriptionGranted } = await claimDeveloperGift(
        currentGift.giftId,
        user,
        profile?.name,
      );
      if (gift.bonusXp > 0) addAccountBonusXp(gift.bonusXp);
      if (gift.bonusKeys > 0) addBonusNormalKeys(gift.bonusKeys);
      if (gift.bonusGoldenKeys > 0) addGoldenKeys(gift.bonusGoldenKeys);
      if (gift.bonusGems > 0) addGems(gift.bonusGems);
      if (gift.cosmeticIds && gift.cosmeticIds.length > 0) {
        unlockCustomRewards(gift.cosmeticIds);
      }
      if (subscriptionGranted || gift.proPlan !== "none") {
        window.dispatchEvent(new Event("nearfa-subscription-updated"));
      }
      notifyLessonOrMilestoneCompleted();
      toast.success("تمت إضافة الهدية إلى حسابك!");
      setQueue((prev) => prev.filter((item) => item.giftId !== currentGift.giftId));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر استلام الهدية الآن.");
    } finally {
      setClaiming(false);
    }
  };

  const rewardCount =
    (currentGift.bonusXp > 0 ? 1 : 0) +
    (currentGift.bonusKeys > 0 ? 1 : 0) +
    (currentGift.bonusGoldenKeys > 0 ? 1 : 0) +
    (currentGift.bonusGems > 0 ? 1 : 0) +
    (currentGift.proPlan !== "none" ? 1 : 0) +
    (currentGift.cosmeticIds && currentGift.cosmeticIds.length > 0 ? 1 : 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="dev-gift-modal-title"
      className="fixed inset-0 z-[125] flex items-center justify-center bg-[#2A1B12]/55 p-4 backdrop-blur-[2px]"
    >
      <div className="keep-cream-ink w-full max-w-sm animate-pop rounded-[28px] border border-[#C99B63]/55 bg-[#FAF6EE] p-6 text-center text-[#3B2518] shadow-[0_24px_60px_-20px_rgba(35,20,10,0.55)]">
        <div className="mx-auto mb-3 grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-[#B67A28] to-[#5B3A1F] text-[#FAF6EE] shadow-md">
          <Gift className="size-7 text-[#FAF6EE]" />
        </div>
        <h2 id="dev-gift-modal-title" className="font-display text-xl font-extrabold text-[#3B2518]">
          {currentGift.title}
        </h2>
        <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-[#755B4A]">
          {currentGift.message}
        </p>

        <div className={rewardCount > 1 ? "mt-4 grid grid-cols-2 gap-2.5" : "mt-4 grid grid-cols-1 gap-2.5"}>
          {currentGift.bonusXp > 0 && (
            <div className="rounded-2xl border border-[#9E6E46]/30 bg-[#F7F1E3] p-3">
              <img src={REWARD_ASSETS.xpBadge} alt="XP" className="mx-auto size-10 object-contain" />
              <p className="font-display mt-1 text-2xl font-extrabold tabular-nums text-[#3B2518]">
                +{currentGift.bonusXp.toLocaleString("en-US")}
              </p>
              <p className="text-[11px] font-bold text-[#755B4A]">نقاط خبرة XP</p>
            </div>
          )}
          {currentGift.bonusKeys > 0 && (
            <div className="rounded-2xl border border-[#9E6E46]/30 bg-[#F7F1E3] p-3">
              <img src={REWARD_ASSETS.keyNormal} alt="مفاتيح عادية" className="mx-auto size-10 object-contain" />
              <p className="font-display mt-1 text-2xl font-extrabold tabular-nums text-[#3B2518]">
                +{currentGift.bonusKeys}
              </p>
              <p className="text-[11px] font-bold text-[#755B4A]">مفاتيح عادية</p>
            </div>
          )}
          {currentGift.bonusGoldenKeys > 0 && (
            <div className="rounded-2xl border border-[#C99B63]/50 bg-[#F6E9CE] p-3">
              <img src={REWARD_ASSETS.keyGolden} alt="مفاتيح ذهبية" className="mx-auto size-10 object-contain" />
              <p className="font-display mt-1 text-2xl font-extrabold tabular-nums text-[#3B2518]">
                +{currentGift.bonusGoldenKeys}
              </p>
              <p className="text-[11px] font-bold text-[#755B4A]">مفاتيح ذهبية</p>
            </div>
          )}
          {currentGift.bonusGems > 0 && (
            <div className="rounded-2xl border border-[#0E5A8A]/25 bg-[#EFF7FC] p-3">
              <img
                src={assetUrl("/assets/aistudio/1798115625759_cd0aa159.png")}
                alt="جواهر"
                className="mx-auto size-8 object-contain"
              />
              <p className="font-display mt-1 text-2xl font-extrabold tabular-nums text-[#0E5A8A]">
                +{currentGift.bonusGems.toLocaleString("en-US")}
              </p>
              <p className="text-[11px] font-bold text-[#0E5A8A]">جواهر</p>
            </div>
          )}
          {currentGift.proPlan !== "none" && (
            <div className="rounded-2xl border border-[#C99B63]/50 bg-[#F6E9CE] p-3">
              <Crown className="mx-auto size-6 text-[#B67A28]" />
              <p className="mt-2 text-sm font-extrabold text-[#3B2518]">
                {formatGiftProLabelAr(currentGift.proPlan)}
              </p>
              <p className="mt-0.5 text-[11px] font-bold text-[#755B4A]">اشتراك مميّز</p>
            </div>
          )}
          {currentGift.cosmeticIds && currentGift.cosmeticIds.length > 0 && (
            <div className={rewardCount > 1 ? "col-span-2 rounded-2xl border border-[#E6B3C0] bg-[#FDF1F4] p-3" : "rounded-2xl border border-[#E6B3C0] bg-[#FDF1F4] p-3"}>
              <Sparkles className="mx-auto size-5 text-[#C2416A]" />
              <p className="mt-1 text-xs font-extrabold text-[#7D1D3F]">
                هدايا مظهر نا وني ({currentGift.cosmeticIds.length})
              </p>
              <div className="mt-2 flex flex-wrap justify-center gap-1.5">
                {(currentGift.cosmeticLabels ?? currentGift.cosmeticIds).map((label, idx) => (
                  <span
                    key={idx}
                    className="rounded-lg bg-white/85 px-2 py-0.5 text-[10.5px] font-bold text-[#7D1D3F]"
                  >
                    {label}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          disabled={claiming}
          onClick={() => void handleClaim()}
          className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#4A3222] text-sm font-bold text-[#FAF6EE] shadow-md transition hover:bg-[#3B2518] active:scale-[0.98] disabled:opacity-60"
        >
          {claiming ? <LoaderCircle className="size-4 animate-spin" /> : <Gift className="size-4" />}
          <span>استلام الهدية</span>
        </button>
      </div>
    </div>
  );
}

