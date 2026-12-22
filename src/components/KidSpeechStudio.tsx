import React, { useEffect, useRef, useState } from "react";
import { Mic, MicOff, Snail, Sparkles, Volume2 } from "lucide-react";
import { playPopSound, playStarFanfare } from "../lib/kidSounds";
import { speak, stopAllSpeech } from "../lib/prefs";
import { cn } from "../lib/utils";
import { KidIllustration } from "./KidIllustration";

interface KidSpeechStudioProps {
  targetAr: string;
  targetEn: string;
  artId: string;
  langMode: "both" | "ar" | "en";
  onSuccess?: () => void;
}

export function KidSpeechStudio({
  targetAr,
  targetEn,
  artId,
  langMode,
  onSuccess,
}: KidSpeechStudioProps) {
  const [isListening, setIsListening] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [spokenText, setSpokenText] = useState<string>("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const recRef = useRef<{ stop?: () => void } | null>(null);
  const peakDetectedRef = useRef(false);

  const stopListening = (awardIfVoiceHeard = false) => {
    setIsListening(false);
    setMicLevel(0);
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (recRef.current?.stop) {
      try {
        recRef.current.stop();
      } catch {
        // ignore
      }
      recRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (awardIfVoiceHeard && peakDetectedRef.current && !feedback) {
      playStarFanfare();
      setFeedback("صوتك جميل وواضح! بطل النطق");
      onSuccess?.();
    }
  };

  useEffect(() => {
    return () => stopListening(false);
  }, []);

  useEffect(() => {
    setSpokenText("");
    setFeedback(null);
  }, [targetAr, targetEn]);

  const speakTarget = (slow = false) => {
    stopAllSpeech();
    const rate = slow ? 0.62 : 0.88;
    if (langMode === "en") {
      speak(targetEn, "en", rate);
    } else if (langMode === "ar") {
      speak(targetAr, "ar", rate);
    } else {
      speak(targetAr, "ar", rate);
      window.setTimeout(() => {
        speak(targetEn, "en", rate);
      }, slow ? 1700 : 1200);
    }
  };

  const startListening = async () => {
    if (isListening) {
      stopListening(true);
      return;
    }
    playPopSound();
    setFeedback(null);
    setSpokenText("");
    peakDetectedRef.current = false;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      setIsListening(true);

      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctx) {
        const ctx = new Ctx();
        audioCtxRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        source.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);
        let framesLoud = 0;

        const tick = () => {
          if (!streamRef.current) return;
          analyser.getByteFrequencyData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i++) sum += data[i];
          const avg = sum / data.length;
          setMicLevel(Math.min(100, Math.round(avg * 1.6)));
          if (avg > 18) {
            framesLoud += 1;
            if (framesLoud > 14 && !peakDetectedRef.current) {
              peakDetectedRef.current = true;
            }
          }
          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      }

      const SpeechRec =
        (window as unknown as { SpeechRecognition?: new () => unknown }).SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: new () => unknown })
          .webkitSpeechRecognition;
      if (SpeechRec) {
        const rec = new SpeechRec() as {
          lang: string;
          interimResults: boolean;
          continuous: boolean;
          onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
          onerror: (() => void) | null;
          onend: (() => void) | null;
          start: () => void;
          stop: () => void;
        };
        rec.lang = langMode === "en" ? "en-US" : "ar-IQ";
        rec.interimResults = true;
        rec.continuous = false;
        rec.onresult = (ev) => {
          const lastIdx = ev.results.length - 1;
          const transcript = ev.results[lastIdx]?.[0]?.transcript?.trim() || "";
          if (transcript) {
            setSpokenText(transcript);
            peakDetectedRef.current = true;
          }
        };
        rec.onerror = () => {};
        rec.onend = () => {
          if (peakDetectedRef.current) {
            playStarFanfare();
            setFeedback("أحسنت يا بطل! سمعت صوتك الجميل");
            onSuccess?.();
          }
          stopListening(false);
        };
        recRef.current = rec;
        rec.start();
      } else {
        window.setTimeout(() => {
          if (streamRef.current) {
            stopListening(true);
          }
        }, 3200);
      }
    } catch {
      setFeedback("اسمح بتشغيل المايكروفون أو اضغط استماع وكرر بصوتك");
      setIsListening(false);
    }
  };

  return (
    <div className="surface rounded-2xl border border-border p-4 sm:p-5">
      <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
        <div className="grid size-24 shrink-0 place-items-center rounded-2xl bg-secondary/70 p-2">
          <KidIllustration artId={artId} size={74} />
        </div>

        <div className="min-w-0 flex-1 text-center sm:text-right">
          <p className="text-xs font-semibold text-muted-foreground">تدريب النطق بصوت الطفل</p>
          <h4 className="mt-1 text-xl font-extrabold text-foreground">
            {langMode !== "en" ? targetAr : targetEn}
          </h4>
          {langMode === "both" && (
            <p dir="ltr" className="font-display text-sm font-bold text-primary">
              {targetEn}
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <button
              type="button"
              onClick={() => speakTarget(false)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground transition active:scale-95 whitespace-nowrap"
            >
              <Volume2 className="size-4" />
              <span>استمع</span>
            </button>
            <button
              type="button"
              onClick={() => speakTarget(true)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 text-xs font-semibold text-foreground transition hover:bg-secondary active:scale-95 whitespace-nowrap"
            >
              <Snail className="size-4" />
              <span>نطق بطيء</span>
            </button>
            <button
              type="button"
              onClick={() => void startListening()}
              className={cn(
                "inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-xs font-bold transition active:scale-95 whitespace-nowrap",
                isListening
                  ? "bg-destructive text-destructive-foreground"
                  : "border border-primary/40 bg-primary/10 text-primary hover:bg-primary/15",
              )}
            >
              {isListening ? <MicOff className="size-4" /> : <Mic className="size-4" />}
              <span>{isListening ? "إيقاف المايك" : "ردّد بالمايك"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Live audio wave meter */}
      {isListening && (
        <div className="mt-4 rounded-xl border border-border bg-muted/50 p-3">
          <div className="flex h-10 items-end justify-center gap-1.5">
            {[0.4, 0.7, 1, 0.85, 0.6, 0.95, 0.5].map((mult, idx) => (
              <span
                key={idx}
                className="w-2.5 rounded-full bg-primary transition-all duration-100"
                style={{
                  height: `${Math.max(18, Math.min(100, micLevel * mult))}%`,
                }}
              />
            ))}
          </div>
          <p className="mt-2 text-center text-xs font-medium text-muted-foreground">
            تكلّم الآن... أنا أسمعك!
          </p>
        </div>
      )}

      {(spokenText || feedback) && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-success/30 bg-success/10 px-3.5 py-2.5 text-xs font-bold text-success">
          <div className="flex items-center gap-2">
            <Sparkles className="size-4 shrink-0" />
            <span>{feedback || `قلت: "${spokenText}" — أحسنت!`}</span>
          </div>
        </div>
      )}
    </div>
  );
}
