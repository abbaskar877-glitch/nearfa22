import React, { useEffect, useState } from "react";
import { AlertTriangle, Clock, Lock } from "lucide-react";
import { REWARD_ASSETS } from "../lib/rewardAssets";
import {
  FREE_KEYS_CAP,
  MAX_KEYS,
  MAX_UNPLAYED_UNLOCKED_STAGES,
  STAGE_UNLOCK_COST,
  formatCountdownMmSs,
  getMsUntilNextFreeKey,
  readAndSyncStageKeys,
} from "../lib/stageKeys";
import { cn } from "../lib/utils";
import { Button } from "./ui/button";

function LiveFreeKeyCountdown({
  active,
  initialText,
  freeKeysCap,
}: {
  active: boolean;
  initialText: string;
  freeKeysCap: number;
}) {
  const [text, setText] = useState(initialText);

  useEffect(() => {
    setText(initialText);
    if (!active) return;
    const update = () => {
      const state = readAndSyncStageKeys(Date.now());
      if (state.keys >= freeKeysCap) {
        setText(`حد ${freeKeysCap}`);
        return;
      }
      setText(formatCountdownMmSs(getMsUntilNextFreeKey(state, Date.now())));
    };
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [active, initialText, freeKeysCap]);

  return <>{active ? text : `حد ${freeKeysCap}`}</>;
}

interface KeysHeaderStripProps {
  keys: number;
  goldenKeys: number;
  isFull: boolean;
  isFreeCapReached?: boolean;
  freeKeysCap?: number;
  countdownText: string;
  unplayedCount?: number;
  maxUnplayed?: number;
  className?: string;
}

export const KeysHeaderStrip = React.memo(function KeysHeaderStrip({
  keys,
  goldenKeys,
  isFreeCapReached,
  freeKeysCap = FREE_KEYS_CAP,
  countdownText,
  unplayedCount = 0,
  maxUnplayed = MAX_UNPLAYED_UNLOCKED_STAGES,
  className,
}: KeysHeaderStripProps) {
  const freeStopped = isFreeCapReached ?? keys >= freeKeysCap;
  const displayCap = keys > MAX_KEYS ? keys : keys > freeKeysCap ? MAX_KEYS : freeKeysCap;
  const limitReached = unplayedCount >= maxUnplayed;

  return (
    <div
      className={cn(
        "mt-2 rounded-2xl border border-border/80 bg-card/90 px-3 py-2 text-xs",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2.5 sm:gap-3.5">
          <div
            className="flex items-center gap-1.5 font-bold text-foreground"
            title={`المفاتيح العادية (${keys} · الحد المجاني ${freeKeysCap})`}
          >
            <img src={REWARD_ASSETS.keyNormal} alt="مفاتيح" className="size-4 shrink-0 object-contain" />
            <span className="font-display tabular-nums">
              {keys}/{displayCap}
            </span>
          </div>

          <div
            className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground"
            title={`مفتاح مجاني كل 15 دقيقة حتى ${freeKeysCap} مفاتيح`}
          >
            <Clock className="size-3 shrink-0" />
            <span className="font-display tabular-nums">
              <LiveFreeKeyCountdown
                active={!freeStopped}
                initialText={countdownText}
                freeKeysCap={freeKeysCap}
              />
            </span>
          </div>

          <div
            className={cn(
              "flex items-center gap-1 text-[11px] font-bold",
              goldenKeys > 0 ? "text-reward" : "text-muted-foreground",
            )}
            title="المفاتيح الذهبية (كل مفتاح يفتح مرحلة مباشرة)"
          >
            <img src={REWARD_ASSETS.keyGolden} alt="مفتاح ذهبي" className="size-4 shrink-0 object-contain" />
            <span>ذهبي</span>
            <span className="font-display tabular-nums">{goldenKeys}</span>
          </div>
        </div>

        {unplayedCount > 0 && (
          <div
            className={cn(
              "inline-flex shrink-0 items-center gap-1 rounded-xl px-2 py-0.5 text-[10.5px] font-bold whitespace-nowrap",
              limitReached
                ? "bg-destructive/12 text-destructive"
                : "bg-muted text-muted-foreground",
            )}
            title={`المراحل المفتوحة التي لم تُلعب بعد (${unplayedCount}/${maxUnplayed})`}
          >
            {limitReached && <AlertTriangle className="size-3 shrink-0" />}
            <span>
              غير مُنجزة {unplayedCount}/{maxUnplayed}
            </span>
          </div>
        )}
      </div>
    </div>
  );
});

interface UnlockStagePanelProps {
  keys: number;
  goldenKeys: number;
  isFull: boolean;
  isFreeCapReached?: boolean;
  freeKeysCap?: number;
  countdownText: string;
  unplayedCount?: number;
  maxUnplayed?: number;
  onUnlockNormal: () => void;
  onUnlockGolden: () => void;
}

export function UnlockStagePanel({
  keys,
  goldenKeys,
  isFreeCapReached,
  freeKeysCap = FREE_KEYS_CAP,
  countdownText,
  unplayedCount = 0,
  maxUnplayed = MAX_UNPLAYED_UNLOCKED_STAGES,
  onUnlockNormal,
  onUnlockGolden,
}: UnlockStagePanelProps) {
  const hasEnoughKeys = keys >= STAGE_UNLOCK_COST;
  const freeStopped = isFreeCapReached ?? keys >= freeKeysCap;
  const displayCap = keys > MAX_KEYS ? keys : keys > freeKeysCap ? MAX_KEYS : freeKeysCap;
  const unplayedLimitReached = unplayedCount >= maxUnplayed;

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

      {unplayedLimitReached && (
        <div
          role="alert"
          className="rounded-2xl border border-destructive/35 bg-destructive/10 px-4 py-3 text-right"
        >
          <p className="flex items-center gap-1.5 text-xs font-bold text-destructive">
            <AlertTriangle className="size-4 shrink-0" />
            <span>عندك مرحلتين مفتوحتين وما كملتهن!</span>
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-foreground/85">
            كمّل وحدة منهن على الأقل حتى تقدر تفتح مرحلة ثالثة (المسموح {maxUnplayed} مراحل
            مفتوحة غير مُنجزة فقط).
          </p>
        </div>
      )}

      {!unplayedLimitReached && !hasEnoughKeys && (
        <div
          role="alert"
          className="rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-right"
        >
          <p className="text-xs font-bold text-destructive">
            ما عندك مفاتيح كافية لفتح هذه المرحلة
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-foreground/85">
            تحتاج إلى <b className="font-display">{STAGE_UNLOCK_COST}</b> مفاتيح، ورصيدك الحالي{" "}
            <b className="font-display">{keys}</b> فقط. انتظر المفتاح المجاني كل 15 دقيقة (القادم
            خلال{" "}
            <b className="font-display tabular-nums" dir="ltr">
              <LiveFreeKeyCountdown
                active={!freeStopped}
                initialText={countdownText}
                freeKeysCap={freeKeysCap}
              />
            </b>
            ) أو افتح بمفتاح ذهبي.
          </p>
        </div>
      )}

      <div className="grid gap-2.5">
        {hasEnoughKeys && (
          <Button
            type="button"
            disabled={unplayedLimitReached}
            onClick={onUnlockNormal}
            className="h-12 w-full rounded-2xl text-sm font-bold"
          >
            <img src={REWARD_ASSETS.keyNormal} alt="مفتاح" className="size-5 object-contain" />
            افتح المرحلة ({STAGE_UNLOCK_COST} مفاتيح)
          </Button>
        )}

        {goldenKeys > 0 && (
          <Button
            type="button"
            disabled={unplayedLimitReached}
            variant={hasEnoughKeys ? "secondary" : "default"}
            onClick={onUnlockGolden}
            className={cn(
              "h-12 w-full rounded-2xl text-sm font-bold",
              !hasEnoughKeys && "bg-reward text-white hover:bg-reward/90",
            )}
          >
            <img src={REWARD_ASSETS.keyGolden} alt="مفتاح ذهبي" className="size-5 object-contain" />
            افتح بمفتاح ذهبي (1 من {goldenKeys})
          </Button>
        )}
      </div>

      {!freeStopped ? (
        <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
          <Clock className="size-3.5" />
          <span>مفتاح مجاني كل 15 دقيقة (الحد {freeKeysCap}) · القادم خلال</span>
          <span className="font-display font-bold tabular-nums text-foreground" dir="ltr">
            <LiveFreeKeyCountdown
              active={!freeStopped}
              initialText={countdownText}
              freeKeysCap={freeKeysCap}
            />
          </span>
        </p>
      ) : (
        <p className="text-center text-[11px] text-muted-foreground">
          مفاتيحك المجانية ممتلئة (الحد المجاني {freeKeysCap})
        </p>
      )}
    </div>
  );
}
