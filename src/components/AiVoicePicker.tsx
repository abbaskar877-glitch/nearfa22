import { useEffect } from "react";
import { Check, LoaderCircle, Square, Volume2, X } from "lucide-react";
import {
  getCurrentUiLang,
  getLocalizedLangName,
  type TtsVoiceId,
  usePrefs,
} from "../lib/prefs";
import { cn } from "../lib/utils";
import {
  previewVoiceSample,
  stopAudio,
  TTS_SPEED_OPTIONS,
  useAudioEngine,
  useTtsSpeed,
  type TtsSpeedOption,
} from "../utils/audioEngine";

const VOICE_OPTIONS: Array<{
  id: TtsVoiceId;
  labelAr: string;
  labelEn: string;
  descAr: string;
  descEn: string;
}> = [
  {
    id: "m1",
    labelAr: "صوت واضح (رجل)",
    labelEn: "Clear Voice (Male)",
    descAr: "بث صوتي بشري طبيعي عبر الإنترنت",
    descEn: "Natural online human voice",
  },
  {
    id: "f1",
    labelAr: "صوت واضح (امرأة)",
    labelEn: "Clear Voice (Female)",
    descAr: "بث صوتي بشري طبيعي عبر الإنترنت",
    descEn: "Natural online human voice",
  },
];

export function AiVoicePickerSheet({
  open,
  onClose,
  sampleText,
}: {
  open: boolean;
  onClose: () => void;
  sampleText?: string;
}) {
  const [prefs, updatePrefs] = usePrefs();
  const [speed, setSpeed] = useTtsSpeed();
  const audio = useAudioEngine();
  const isAr = (prefs.uiLang || "ar").split("-")[0] === "ar";
  const activeLangName = getLocalizedLangName(prefs.active, prefs.uiLang);
  const selectedId: TtsVoiceId = prefs.ttsVoice.startsWith("f") ? "f1" : "m1";
  const isPreviewActive =
    Boolean(audio.activeKey && audio.activeKey.startsWith("voice-preview-")) &&
    (audio.isPlaying || audio.isBuffering);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSelectVoice = (voiceId: TtsVoiceId) => {
    updatePrefs({ ttsVoice: voiceId });
    previewVoiceSample(prefs.active, voiceId, sampleText);
  };

  const handleTogglePreview = () => {
    if (isPreviewActive) {
      stopAudio();
    } else {
      previewVoiceSample(prefs.active, selectedId, sampleText);
    }
  };

  const handleSelectSpeed = (next: TtsSpeedOption) => {
    setSpeed(next);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isAr ? "إعدادات الصوت والنطق" : "Voice & Audio Settings"}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="surface w-full max-w-md animate-rise overflow-hidden rounded-t-3xl border border-border/70 bg-card shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-center justify-between border-b border-border/60 px-5 py-4">
          <div>
            <h2 className="text-base font-bold">
              {isAr ? "إعدادات الصوت والنطق" : "Voice & Audio Settings"}
            </h2>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {isAr
                ? `صوت بشري واضح عبر الإنترنت · ${activeLangName}`
                : `Clear online human voice · ${activeLangName}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isAr ? "إغلاق" : "Close"}
            className="grid size-9 place-items-center rounded-full bg-muted text-muted-foreground transition hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="max-h-[75dvh] space-y-5 overflow-y-auto px-5 py-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          {/* Real Voice Preview */}
          <div>
            <button
              type="button"
              onClick={handleTogglePreview}
              className={cn(
                "flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-2xl px-4 py-3 text-sm font-bold transition active:scale-[0.99]",
                isPreviewActive
                  ? "bg-muted text-foreground ring-1 ring-primary/40"
                  : "bg-primary text-primary-foreground shadow-sm hover:opacity-95",
              )}
            >
              {audio.isBuffering && isPreviewActive ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : isPreviewActive ? (
                <Square className="size-4 fill-current" />
              ) : (
                <Volume2 className="size-4" />
              )}
              <span>
                {audio.isBuffering && isPreviewActive
                  ? isAr
                    ? "جارٍ تحميل الصوت..."
                    : "Loading audio..."
                  : isPreviewActive
                    ? isAr
                      ? "إيقاف المعاينة"
                      : "Stop preview"
                    : isAr
                      ? `معاينة الصوت الحقيقي (${activeLangName})`
                      : `Preview Clear Voice (${activeLangName})`}
              </span>
            </button>
          </div>

          {/* Playback Speed Toggle */}
          <div>
            <p className="mb-2 text-xs font-semibold text-muted-foreground">
              {isAr ? "سرعة القراءة" : "Playback Speed"}
            </p>
            <div
              role="group"
              aria-label={isAr ? "سرعة القراءة" : "Playback Speed"}
              className="grid grid-cols-3 gap-1.5 rounded-2xl border border-border bg-muted/60 p-1"
            >
              {TTS_SPEED_OPTIONS.map((opt) => {
                const active = speed === opt;
                const label = opt === 1.0 ? "1.0x" : `${opt}x`;
                return (
                  <button
                    key={opt}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSelectSpeed(opt)}
                    className={cn(
                      "inline-flex h-10 items-center justify-center rounded-xl text-sm font-bold tabular-nums transition active:scale-[0.98]",
                      active
                        ? "bg-primary text-primary-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Simple Real Voice Tone Switch */}
          <div>
            <p className="mb-2 text-xs font-semibold text-muted-foreground">
              {isAr ? "نبرة الصوت" : "Voice Tone"}
            </p>
            <div className="grid grid-cols-1 gap-2">
              {VOICE_OPTIONS.map((opt) => {
                const active = selectedId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSelectVoice(opt.id)}
                    className={cn(
                      "flex w-full items-center justify-between gap-3 rounded-2xl border px-3.5 py-3 text-start transition active:scale-[0.99]",
                      active
                        ? "border-primary bg-primary/10 text-foreground"
                        : "border-border bg-background/60 hover:bg-muted/60",
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={cn(
                          "grid size-9 shrink-0 place-items-center rounded-xl",
                          active
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground",
                        )}
                      >
                        <Volume2 className="size-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold">{isAr ? opt.labelAr : opt.labelEn}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {isAr ? opt.descAr : opt.descEn}
                        </p>
                      </div>
                    </div>
                    {active && <Check className="size-4 shrink-0 text-primary" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function getVoiceTriggerLabel(ttsVoiceId?: string): string {
  const isAr = (getCurrentUiLang() || "ar").split("-")[0] === "ar";
  const isFemale = typeof ttsVoiceId === "string" && ttsVoiceId.startsWith("f");
  if (isAr) return isFemale ? "صوت واضح (امرأة)" : "صوت واضح (رجل)";
  return isFemale ? "Clear (Female)" : "Clear (Male)";
}
