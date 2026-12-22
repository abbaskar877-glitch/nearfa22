import { useEffect } from "react";
import { Check, Volume2, X } from "lucide-react";
import {
  AI_VOICES,
  getCurrentUiLang,
  getLangInfo,
  getLocalizedAiVoiceInfo,
  getLocalizedLangName,
  speak,
  stopAllSpeech,
  type TtsVoiceId,
  usePrefs,
} from "../lib/prefs";
import { cn } from "../lib/utils";

const VOICE_SAMPLE_TEXT: Record<string, string> = {
  en: "Hello! Welcome to your daily lesson.",
  "en-gb": "Hello! Lovely to see you today.",
  es: "¡Hola! Bienvenido a tu lección diaria.",
  fr: "Bonjour ! Bienvenue dans votre leçon.",
  de: "Hallo! Willkommen zu deiner Lektion.",
  it: "Ciao! Benvenuto alla tua lezione.",
  ru: "Привет! Добро пожаловать на урок.",
  tr: "Merhaba! Dersine hoş geldin.",
  ja: "こんにちは！今日のレッスンを始めましょう。",
  ko: "안녕하세요! 오늘 수업을 시작해 볼까요?",
  zh: "你好！欢迎来到今天的课程。",
  fa: "سلام! به درس امروز خوش آمدید.",
  ar: "مرحباً! أهلاً بك في درسك اليوم.",
  pt: "Olá! Bem-vindo à sua aula.",
};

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
  const langInfo = getLangInfo(prefs.active);
  const activeLangName = getLocalizedLangName(prefs.active, prefs.uiLang);
  const maleVoices = AI_VOICES.filter((v) => v.gender === "male").map((v) =>
    getLocalizedAiVoiceInfo(v.id, prefs.uiLang),
  );
  const femaleVoices = AI_VOICES.filter((v) => v.gender === "female").map((v) =>
    getLocalizedAiVoiceInfo(v.id, prefs.uiLang),
  );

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
    stopAllSpeech();
    updatePrefs({ ttsVoice: voiceId });
    const text =
      (sampleText && sampleText.trim()) ||
      VOICE_SAMPLE_TEXT[prefs.active] ||
      VOICE_SAMPLE_TEXT.en;
    speak(text, prefs.active, 0.92, `voice-preview-${voiceId}-${prefs.active}`);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="اختيار صوت الذكاء الاصطناعي"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="surface w-full max-w-md animate-rise overflow-hidden rounded-t-3xl border border-border/70 bg-card shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-center justify-between border-b border-border/60 px-5 py-4">
          <div>
            <h2 className="text-base font-bold">صوت القارئ (الذكاء الاصطناعي)</h2>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              يُطبّق على التطبيق كله · معاينة بصوت {activeLangName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="grid size-9 place-items-center rounded-full bg-muted text-muted-foreground transition hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="max-h-[75dvh] space-y-4 overflow-y-auto px-5 py-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          <div>
            <p className="mb-2 text-xs font-semibold text-muted-foreground">أصوات الأولاد (٣ أصوات)</p>
            <div className="grid grid-cols-1 gap-2">
              {maleVoices.map((voice) => {
                const active = prefs.ttsVoice === voice.id;
                return (
                  <button
                    key={voice.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSelectVoice(voice.id)}
                    className={cn(
                      "flex w-full items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-right transition active:scale-[0.99]",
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
                        <p className="text-sm font-bold">
                          {voice.name}{" "}
                          <span className="text-[11px] font-medium text-muted-foreground">
                            · {voice.genderLabel}
                          </span>
                        </p>
                        <p className="text-[11px] text-muted-foreground">{voice.tag}</p>
                      </div>
                    </div>
                    {active && <Check className="size-4 shrink-0 text-primary" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-muted-foreground">أصوات البنات (٣ أصوات)</p>
            <div className="grid grid-cols-1 gap-2">
              {femaleVoices.map((voice) => {
                const active = prefs.ttsVoice === voice.id;
                return (
                  <button
                    key={voice.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSelectVoice(voice.id)}
                    className={cn(
                      "flex w-full items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-right transition active:scale-[0.99]",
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
                        <p className="text-sm font-bold">
                          {voice.name}{" "}
                          <span className="text-[11px] font-medium text-muted-foreground">
                            · {voice.genderLabel}
                          </span>
                        </p>
                        <p className="text-[11px] text-muted-foreground">{voice.tag}</p>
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
  const info = getLocalizedAiVoiceInfo(ttsVoiceId, getCurrentUiLang());
  return `${info.name} (${info.genderLabel})`;
}
