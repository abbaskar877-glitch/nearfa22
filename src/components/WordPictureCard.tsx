import { useState } from "react";
import { Lightbulb, Snail, Square, Volume2 } from "lucide-react";
import { playVocabularyAudio, stopAllSpeech, useSpeechPlayback } from "../lib/prefs";
import { cn } from "../lib/utils";
import { isRtlText, resolveVisualMeta } from "../lib/writingPracticeData";

interface WordPictureCardProps {
  word: string;
  meaningAr: string;
  lang: string;
  pron?: string;
  visualEmoji?: string;
  visualLabel?: string;
  visualBg?: string;
  revealed?: boolean;
}

export function WordPictureCard({
  word,
  meaningAr,
  lang,
  pron,
  visualEmoji,
  visualLabel,
  visualBg,
  revealed = false,
}: WordPictureCardProps) {
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2>(0);
  const speech = useSpeechPlayback();
  const normalKey = `spell-norm-${lang}-${word}`;
  const slowKey = `spell-slow-${lang}-${word}`;
  const isPlayingNormal = speech.isPlaying && speech.activeKey === normalKey;
  const isPlayingSlow = speech.isPlaying && speech.activeKey === slowKey;

  const resolved = resolveVisualMeta(meaningAr, word);
  const emoji = visualEmoji ?? resolved.emoji;
  const label = visualLabel ?? resolved.label;
  const bg = visualBg ?? resolved.bg;
  const chars = [...word.trim()];
  const rtl = isRtlText(word, lang);

  // Reset hint when word changes via key prop or effect-free derived key:
  // Parent passes key={currentWord.id} on WordPictureCard for clean reset.

  return (
    <div className="surface overflow-hidden rounded-2xl p-4 sm:p-5">
      <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-stretch">
        {/* Visual Picture Frame */}
        <div
          className={cn(
            "flex h-28 w-full shrink-0 flex-col items-center justify-center rounded-xl border border-border/60 bg-gradient-to-br sm:h-auto sm:w-36",
            bg,
          )}
        >
          <span className="text-5xl leading-none select-none" role="img" aria-label={label}>
            {emoji}
          </span>
          <span className="mt-2 text-[11px] font-medium text-muted-foreground">{label}</span>
        </div>

        {/* Meaning + Audio Pronunciation + Optional Hint */}
        <div className="flex min-w-0 flex-1 flex-col justify-between text-center sm:text-right">
          <div>
            <p className="text-xs font-medium text-muted-foreground">المعنى</p>
            <h2 className="mt-0.5 text-xl font-bold leading-snug text-foreground">{meaningAr}</h2>
            {revealed && (
              <p
                dir={rtl ? "rtl" : "ltr"}
                className="mt-1 font-display text-lg font-bold text-primary"
              >
                {word}
                {pron ? <span className="ms-2 text-xs font-normal text-muted-foreground">({pron})</span> : null}
              </p>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <button
              type="button"
              onClick={() =>
                isPlayingNormal
                  ? stopAllSpeech()
                  : playVocabularyAudio(word, lang, { key: normalKey })
              }
              className={cn(
                "inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-xs font-bold transition active:scale-95 whitespace-nowrap",
                isPlayingNormal
                  ? "bg-primary text-primary-foreground"
                  : "bg-primary text-primary-foreground hover:opacity-95",
              )}
            >
              {isPlayingNormal ? <Square className="size-3.5" /> : <Volume2 className="size-4" />}
              <span>{isPlayingNormal ? "إيقاف" : "استمع للنطق"}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                isPlayingSlow
                  ? stopAllSpeech()
                  : playVocabularyAudio(word, lang, { rate: 0.78, key: slowKey })
              }
              className={cn(
                "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border px-3.5 text-xs font-semibold transition active:scale-95 whitespace-nowrap",
                isPlayingSlow
                  ? "bg-secondary text-foreground"
                  : "bg-card text-foreground hover:bg-muted",
              )}
            >
              <Snail className="size-4" />
              <span>بطيء</span>
            </button>

            {!revealed && (
              <button
                type="button"
                onClick={() => setHintLevel((h) => (h < 2 ? ((h + 1) as 0 | 1 | 2) : 0))}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-xs font-medium text-muted-foreground transition hover:text-foreground whitespace-nowrap"
              >
                <Lightbulb className="size-3.5" />
                <span>
                  {hintLevel === 0 ? "تلميح" : hintLevel === 1 ? "تلميح إضافي" : "إخفاء التلميح"}
                </span>
              </button>
            )}
          </div>

          {!revealed && hintLevel > 0 && (
            <p className="mt-2.5 text-xs text-muted-foreground" dir="rtl">
              <span>عدد الحروف: {chars.length}</span>
              {hintLevel >= 2 && chars[0] && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span>
                    تبدأ بحرف:{" "}
                    <strong dir={rtl ? "rtl" : "ltr"} className="font-display text-foreground">
                      {chars[0]}
                    </strong>
                  </span>
                </>
              )}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
