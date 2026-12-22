import React from "react";
import { Clapperboard, Clock, Crown, KeyRound, Lock } from "lucide-react";
import {
  AD_REWARD_KEYS,
  FREE_KEYS_CAP,
  MAX_DAILY_REWARDED_ADS,
  MAX_KEYS,
  STAGE_UNLOCK_COST,
} from "../lib/stageKeys";
import { cn } from "../lib/utils";
import { Button } from "./ui/button";

interface KeysHeaderStripProps {
  keys: number;
  goldenKeys: number;
  isFull: boolean;
  isFreeCapReached?: boolean;
  freeKeysCap?: number;
  countdownText: string;
  adsWatchedToday?: number;
  maxDailyAds?: number;
  isDailyAdLimitReached?: boolean;
  onWatchAd: () => void;
  className?: string;
}

export function KeysHeaderStrip({
  keys,
  goldenKeys,
  isFreeCapReached,
  freeKeysCap = FREE_KEYS_CAP,
  countdownText,
  adsWatchedToday = 0,
  maxDailyAds = MAX_DAILY_REWARDED_ADS,
  isDailyAdLimitReached = false,
  onWatchAd,
  className,
}: KeysHeaderStripProps) {
  const freeStopped = isFreeCapReached ?? keys >= freeKeysCap;
  const displayCap = keys > MAX_KEYS ? keys : keys > freeKeysCap ? MAX_KEYS : freeKeysCap;

  return (
    <div
      className={cn(
        "mt-2 rounded-2xl border border-border/80 bg-card/90 px-2.5 py-1.5 text-xs",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2 sm:gap-3">
          <div
            className="flex items-center gap-1.5 font-bold text-foreground"
            title={`المفاتيح العادية (${keys} · الحد المجاني ${freeKeysCap} والحد الأقصى بالإعلانات ${MAX_KEYS})`}
          >
            <KeyRound className="size-3.5 shrink-0 text-primary" />
            <span className="font-display tabular-nums">
              {keys}/{displayCap}
            </span>
          </div>

          <div
            className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground"
            title={`مفتاح مجاني كل 15 دقيقة حتى ${freeKeysCap} مفاتيح (وتصل بالإعلانات إلى ${MAX_KEYS})`}
          >
            <Clock className="size-3 shrink-0" />
            <span className="font-display tabular-nums">
              {freeStopped ? `حد ${freeKeysCap}` : countdownText}
            </span>
          </div>

          <div
            className={cn(
              "flex items-center gap-1 text-[11px] font-bold",
              goldenKeys > 0 ? "text-reward" : "text-muted-foreground",
            )}
            title="المفاتيح الذهبية (كل مفتاح يفتح مرحلة مباشرة)"
          >
            <Crown className="size-3.5 shrink-0" />
            <span>ذهبي</span>
            <span className="font-display tabular-nums">{goldenKeys}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onWatchAd}
          title={
            isDailyAdLimitReached
              ? `انتهى حد الإعلانات اليوم (${adsWatchedToday}/${maxDailyAds})`
              : `شاهد إعلان (+${AD_REWARD_KEYS} مفتاح) · ${adsWatchedToday}/${maxDailyAds} اليوم`
          }
          className={cn(
            "inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-1 text-[11px] font-bold transition active:scale-95 whitespace-nowrap",
            isDailyAdLimitReached
              ? "bg-muted text-muted-foreground hover:bg-muted/80"
              : "bg-primary/12 text-primary hover:bg-primary/20",
          )}
        >
          <Clapperboard className="size-3.5 shrink-0" />
          <span>
            {isDailyAdLimitReached
              ? `حد اليوم (${maxDailyAds}/${maxDailyAds})`
              : `شاهد إعلان +${AD_REWARD_KEYS}`}
          </span>
        </button>
      </div>
      <p className="mt-1 text-end text-[10px] leading-tight text-muted-foreground">
        لا تدخل رقم هاتفك بأي صفحة إعلان
      </p>
    </div>
  );
}

interface UnlockStagePanelProps {
  keys: number;
  goldenKeys: number;
  isFull: boolean;
  isFreeCapReached?: boolean;
  freeKeysCap?: number;
  countdownText: string;
  adsWatchedToday?: number;
  maxDailyAds?: number;
  isDailyAdLimitReached?: boolean;
  onUnlockNormal: () => void;
  onUnlockGolden: () => void;
  onWatchAd: () => void;
}

export function UnlockStagePanel({
  keys,
  goldenKeys,
  isFull,
  isFreeCapReached,
  freeKeysCap = FREE_KEYS_CAP,
  countdownText,
  adsWatchedToday = 0,
  maxDailyAds = MAX_DAILY_REWARDED_ADS,
  isDailyAdLimitReached = false,
  onUnlockNormal,
  onUnlockGolden,
  onWatchAd,
}: UnlockStagePanelProps) {
  const hasEnoughKeys = keys >= STAGE_UNLOCK_COST;
  const freeStopped = isFreeCapReached ?? keys >= freeKeysCap;
  const displayCap = keys > MAX_KEYS ? keys : keys > freeKeysCap ? MAX_KEYS : freeKeysCap;

  return (
    <div className="mt-5 space-y-3">
      <div className="flex items-center justify-between rounded-2xl border border-border bg-muted/50 px-3.5 py-2.5 text-xs">
        <div className="flex items-center gap-2 font-semibold text-foreground">
          <Lock className="size-4 text-muted-foreground" />
          <span>فتح المرحلة يكلف {STAGE_UNLOCK_COST} مفاتيح</span>
        </div>
        <span className="font-display font-bold tabular-nums text-muted-foreground">
          رصيدك: {keys}/{displayCap}
        </span>
      </div>

      {!hasEnoughKeys && (
        <div
          role="alert"
          className="rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-right"
        >
          <p className="text-xs font-bold text-destructive">
            ما عندك مفاتيح كافية لفتح هذه المرحلة
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-foreground/85">
            تحتاج إلى{" "}
            <b className="font-display">{STAGE_UNLOCK_COST}</b> مفاتيح، ورصيدك الحالي{" "}
            <b className="font-display">{keys}</b> فقط. شاهد إعلاناً لتحصل على{" "}
            <b className="font-display">+{AD_REWARD_KEYS}</b> مفتاح أو انتظر المفتاح المجاني خلال{" "}
            <b className="font-display tabular-nums" dir="ltr">
              {countdownText}
            </b>
            .
          </p>
        </div>
      )}

      {isDailyAdLimitReached && (
        <div
          role="status"
          className="rounded-2xl border border-border bg-muted/60 px-4 py-2.5 text-right text-[11px] leading-relaxed text-muted-foreground"
        >
          <b className="text-foreground">
            وصلت للحد الأقصى للإعلانات اليوم ({maxDailyAds}/{maxDailyAds}).
          </b>{" "}
          حاول غداً أو انتظر المفتاح المجاني كل 15 دقيقة (الحد {freeKeysCap}).
        </div>
      )}

      <div className="grid gap-2.5">
        {hasEnoughKeys && (
          <Button
            type="button"
            onClick={onUnlockNormal}
            className="h-12 w-full rounded-2xl text-sm font-bold"
          >
            <KeyRound className="size-4" />
            افتح المرحلة ({STAGE_UNLOCK_COST} مفاتيح)
          </Button>
        )}

        {goldenKeys > 0 && (
          <Button
            type="button"
            variant={hasEnoughKeys ? "secondary" : "default"}
            onClick={onUnlockGolden}
            className={cn(
              "h-12 w-full rounded-2xl text-sm font-bold",
              !hasEnoughKeys && "bg-reward text-white hover:bg-reward/90",
            )}
          >
            <Crown className="size-4" />
            افتح بمفتاح ذهبي (1 من {goldenKeys})
          </Button>
        )}

        <div>
          <Button
            type="button"
            variant="outline"
            onClick={onWatchAd}
            disabled={isFull && !isDailyAdLimitReached}
            className="h-12 w-full rounded-2xl text-sm font-bold"
          >
            <Clapperboard className="size-4" />
            {isDailyAdLimitReached
              ? `انتهى حد الإعلانات اليوم (${adsWatchedToday}/${maxDailyAds})`
              : isFull
                ? `رصيد المفاتيح ممتلئ (${MAX_KEYS}/${MAX_KEYS})`
                : `شاهد إعلان واحصل على +${AD_REWARD_KEYS} مفتاح (${adsWatchedToday}/${maxDailyAds})`}
          </Button>
          <p className="mt-1.5 text-center text-[11px] text-muted-foreground">
            لا تدخل رقم هاتفك بأي صفحة إعلان
          </p>
        </div>
      </div>

      {!freeStopped ? (
        <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
          <Clock className="size-3.5" />
          <span>مفتاح مجاني كل 15 دقيقة (الحد {freeKeysCap}) · القادم خلال</span>
          <span className="font-display font-bold tabular-nums text-foreground" dir="ltr">
            {countdownText}
          </span>
        </p>
      ) : (
        !isFull && (
          <p className="text-center text-[11px] text-muted-foreground">
            الحد المجاني {freeKeysCap} مفاتيح — تقدر تشاهد إعلانات وتوصّلها إلى {MAX_KEYS}
          </p>
        )
      )}
    </div>
  );
}
