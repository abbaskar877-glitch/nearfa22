import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, BellRing, Check, LoaderCircle, X } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "../lib/auth";
import {
  BROADCASTS_UPDATED_EVENT,
  dismissBroadcast,
  getCachedActiveBroadcasts,
  syncActiveBroadcastsIfSignaled,
  voteOnBroadcast,
  type PublicBroadcastItem,
} from "../lib/broadcasts";
import { sanitizeUserFacingErrorAr } from "../lib/firebase";
import { usePrefs } from "../lib/prefs";
import { SYNC_SIGNALS_UPDATED_EVENT } from "../lib/syncSignals";
import { getUiLangInfo } from "../lib/uiLanguages";
import { cn } from "../lib/utils";
import { AppleEmojiText } from "./AppleEmojiText";

export function BroadcastNoticeBanner({ className }: { className?: string }) {
  const { user } = useAuth();
  const [prefs] = usePrefs();
  const uiLang = prefs.uiLang || "ar";
  const uiLangInfo = getUiLangInfo(uiLang);
  const isAr = uiLang.split("-")[0] === "ar";

  const [items, setItems] = useState<PublicBroadcastItem[]>(() =>
    getCachedActiveBroadcasts(false),
  );
  const [votingKey, setVotingKey] = useState<string | null>(null);

  const load = useCallback(async () => {
    const next = await syncActiveBroadcastsIfSignaled({
      user,
      uiLang,
      uiLangName: uiLangInfo.nameEn || uiLangInfo.native,
      includeDismissed: false,
      force: false,
    });
    setItems(next);
  }, [user, uiLang, uiLangInfo.nameEn, uiLangInfo.native]);

  useEffect(() => {
    void load();
    const onUpdated = () => void load();
    window.addEventListener(BROADCASTS_UPDATED_EVENT, onUpdated);
    window.addEventListener(SYNC_SIGNALS_UPDATED_EVENT, onUpdated);
    return () => {
      window.removeEventListener(BROADCASTS_UPDATED_EVENT, onUpdated);
      window.removeEventListener(SYNC_SIGNALS_UPDATED_EVENT, onUpdated);
    };
  }, [load]);

  if (items.length === 0) return null;

  const handleDismiss = async (id: string) => {
    setItems((prev) => prev.filter((x) => x.id !== id));
    await dismissBroadcast(user, id);
  };

  const handleVote = async (broadcastId: string, optionId: string) => {
    if (votingKey) return;
    setVotingKey(`${broadcastId}:${optionId}`);
    try {
      const updated = await voteOnBroadcast({ user, broadcastId, optionId, uiLang });
      setItems((prev) => prev.map((x) => (x.id === broadcastId ? updated : x)));
      toast.success(isAr ? "تم تسجيل تصويتك!" : "Vote recorded!");
    } catch (err) {
      toast.error(sanitizeUserFacingErrorAr(err, isAr ? "تعذّر التصويت" : "Vote failed"));
    } finally {
      setVotingKey(null);
    }
  };

  return (
    <div className={cn("mb-3 space-y-2.5", className)}>
      {items.map((item) => {
        const hasVoted = Boolean(item.myVote);
        return (
          <div
            key={item.id}
            role="status"
            aria-live="polite"
            className="relative overflow-hidden rounded-[22px] border border-[#9E6E46]/40 bg-gradient-to-br from-[#FFFDF8] via-[#F7EFE0] to-[#F1E5CF] p-3.5 text-[#3B2518] shadow-[0_10px_24px_-16px_rgba(59,37,24,0.34)]"
          >
            <div className="flex items-start justify-between gap-2.5">
              <div className="flex min-w-0 items-start gap-2.5">
                <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl bg-[#4A3222] text-[#F1CFA0]">
                  <BellRing className="size-4" strokeWidth={2.2} />
                </span>
                <div className="min-w-0">
                  <h3 className="font-display text-[13.5px] font-black leading-snug text-[#3B2518]">
                    {item.title}
                  </h3>
                  {item.body && (
                    <p className="mt-0.5 whitespace-pre-wrap break-words text-[12px] font-medium leading-relaxed text-[#6E523F]">
                      <AppleEmojiText text={item.body} emojiSize={16} />
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => void handleDismiss(item.id)}
                aria-label={isAr ? "إغلاق الإشعار" : "Dismiss notification"}
                className="grid size-7 shrink-0 place-items-center rounded-full bg-[#4A3222]/10 text-[#4A3222] transition hover:bg-[#4A3222]/18 active:scale-90"
              >
                <X className="size-3.5" strokeWidth={2.4} />
              </button>
            </div>

            {item.imageDataUrl && (
              <div className="mt-2.5 overflow-hidden rounded-2xl border border-[#C99B63]/40">
                <img
                  src={item.imageDataUrl}
                  alt={item.title || ""}
                  className="max-h-56 w-full object-cover"
                />
              </div>
            )}

            {item.actionLabel && item.actionUrl && (
              <div className="mt-2.5">
                <Link
                  to={item.actionUrl}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#4A3222] px-4 text-xs font-extrabold text-[#FAF6EE] shadow-xs transition hover:bg-[#3B2518] active:scale-95"
                >
                  <span>{item.actionLabel}</span>
                  <ArrowLeft className="size-3.5" />
                </Link>
              </div>
            )}

            {item.pollOptions.length >= 2 && (
              <div className="mt-3 space-y-1.5 border-t border-[#9E6E46]/20 pt-2.5">
                {item.pollQuestion && (
                  <p className="text-[11.5px] font-extrabold text-[#3B2518]">
                    {item.pollQuestion}
                  </p>
                )}
                <div className="space-y-1.5">
                  {item.pollOptions.map((opt) => {
                    const isMine = item.myVote === opt.id;
                    const pct =
                      item.totalVotes > 0 ? Math.round((opt.votes / item.totalVotes) * 100) : 0;
                    const isBusy = votingKey === `${item.id}:${opt.id}`;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={Boolean(votingKey)}
                        onClick={() => void handleVote(item.id, opt.id)}
                        className={cn(
                          "relative flex w-full items-center justify-between gap-2 overflow-hidden rounded-xl border px-3 py-2 text-start text-[12px] font-bold transition active:scale-[0.99]",
                          isMine
                            ? "border-[#4A3222] bg-[#FAF6EE] text-[#3B2518]"
                            : "border-[#9E6E46]/30 bg-white/60 text-[#4A3222] hover:border-[#9E6E46]/60",
                        )}
                      >
                        {hasVoted && (
                          <span
                            aria-hidden="true"
                            className={cn(
                              "pointer-events-none absolute inset-y-0 start-0 transition-all duration-500",
                              isMine ? "bg-[#9E6E46]/24" : "bg-[#9E6E46]/12",
                            )}
                            style={{ width: `${pct}%` }}
                          />
                        )}
                        <span className="relative z-10 flex min-w-0 items-center gap-1.5">
                          {isBusy ? (
                            <LoaderCircle className="size-3.5 shrink-0 animate-spin" />
                          ) : isMine ? (
                            <Check className="size-3.5 shrink-0 text-[#4A3222]" strokeWidth={2.8} />
                          ) : null}
                          <span className="truncate">{opt.label}</span>
                        </span>
                        {hasVoted && (
                          <span className="relative z-10 shrink-0 font-mono text-[10.5px] font-extrabold tabular-nums text-[#6E523F]">
                            {pct}%
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                {hasVoted && (
                  <p className="text-[10px] font-semibold text-[#755B4A] tabular-nums">
                    {isAr
                      ? `إجمالي الأصوات: ${item.totalVotes}`
                      : `Total votes: ${item.totalVotes}`}
                  </p>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
