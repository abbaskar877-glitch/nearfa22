import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Camera,
  CameraOff,
  Loader2,
  Mic,
  MicOff,
  Play,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Upload,
  Volume2,
  VolumeX,
  MessageCircle,
  Zap,
} from "lucide-react";
import { SignAvatar3D } from "./SignAvatar3D";
import { translateSpeechOrTextToSigns, type TranslatedSignStep } from "../lib/signTranslatorLocal";
import type { FullBodySignLanguageCurriculum } from "../lib/signLanguages/fullBodyCorpus";
import { speak } from "../lib/prefs";

interface SignConversationBridgeProps {
  activeLang: FullBodySignLanguageCurriculum;
}

interface InterpretResult {
  hasClearSign: boolean;
  recognizedSignNameAr: string;
  spokenTranslationAr: string;
  spokenTranslationTarget: string;
  glossSequence: string;
  confidence: "high" | "medium" | "low";
  handCueNoteAr: string;
  suggestedRepliesAr: string[];
}

interface ConversationLogEntry {
  id: string;
  who: "hearing" | "signer";
  textAr: string;
  gloss?: string;
  timestamp: string;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}
interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}
interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionInstanceLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const QUICK_PHRASES_AR = [
  "السلام عليكم شلونك",
  "أهلاً وسهلاً",
  "من فضلك أحتاج مساعدة",
  "أين المستشفى",
  "أريد ماء",
  "نعم أفهم شكراً",
  "ما اسمك",
];

function formatTimeNow(): string {
  try {
    return new Date().toLocaleTimeString("ar-IQ", { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

export const SignConversationBridge: React.FC<SignConversationBridgeProps> = ({ activeLang }) => {
  // -------------------------------------------------------------------------
  // PANEL A: SPEECH / TEXT -> 3D SIGN LANGUAGE (ZERO AI COST)
  // -------------------------------------------------------------------------
  const [inputText, setInputText] = useState("السلام عليكم شلونك");
  const [speechLocale, setSpeechLocale] = useState<"ar-IQ" | "ar-SA" | "en-US">("ar-IQ");
  const [isListening, setIsListening] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);

  const [stepIdx, setStepIdx] = useState(0);
  const [isPlayingSeq, setIsPlayingSeq] = useState(false);
  const [slowMode, setSlowMode] = useState(false);
  const [replayNonce, setReplayNonce] = useState(0);

  const [history, setHistory] = useState<ConversationLogEntry[]>([]);

  const translation = useMemo(
    () => translateSpeechOrTextToSigns(inputText, activeLang.id),
    [inputText, activeLang.id],
  );
  const steps: TranslatedSignStep[] = translation.steps;
  const safeStepIdx = Math.min(stepIdx, Math.max(0, steps.length - 1));
  const currentStep = steps[safeStepIdx] ?? null;

  // Auto-advance sign sequence when playing
  useEffect(() => {
    if (!isPlayingSeq || steps.length === 0 || !currentStep) return;
    const baseMs = currentStep.durationMs;
    const waitMs = slowMode ? Math.round(baseMs * 1.55) : baseMs;
    const timer = window.setTimeout(() => {
      if (safeStepIdx + 1 < steps.length) {
        setStepIdx((i) => i + 1);
        setReplayNonce((n) => n + 1);
      } else {
        setIsPlayingSeq(false);
      }
    }, waitMs);
    return () => window.clearTimeout(timer);
  }, [isPlayingSeq, safeStepIdx, steps.length, currentStep, slowMode]);

  const playSentenceText = useCallback(
    (textToSign: string, recordInHistory = true) => {
      const trimmed = textToSign.trim();
      if (!trimmed) return;
      setInputText(trimmed);
      setStepIdx(0);
      setIsPlayingSeq(true);
      setReplayNonce((n) => n + 1);
      if (recordInHistory) {
        const res = translateSpeechOrTextToSigns(trimmed, activeLang.id);
        const glossLine = res.steps.map((s) => s.gloss).join(" · ");
        setHistory((prev) => [
          {
            id: `h-${Date.now()}-${Math.random()}`,
            who: "hearing",
            textAr: trimmed,
            gloss: glossLine,
            timestamp: formatTimeNow(),
          },
          ...prev.slice(0, 11),
        ]);
      }
    },
    [activeLang.id],
  );

  // Stop speech recognition cleanly on unmount
  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
    };
  }, []);

  const toggleMicrophone = () => {
    setMicError(null);
    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstanceLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstanceLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setMicError("المتصفح لا يدعم الإملاء الصوتي المباشر هنا — يمكنك الكتابة وسنحوّلها للإشارة فوراً.");
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = speechLocale;
      rec.continuous = false;
      rec.interimResults = true;
      let latestTranscript = "";

      rec.onresult = (event) => {
        let combined = "";
        for (let i = 0; i < event.results.length; i++) {
          combined += event.results[i][0]?.transcript || "";
        }
        latestTranscript = combined.trim();
        if (latestTranscript) {
          setInputText(latestTranscript);
          setStepIdx(0);
        }
      };

      rec.onerror = (e) => {
        setIsListening(false);
        if (e.error === "not-allowed") {
          setMicError("يرجى السماح بصلاحية الميكروفون للتحدث.");
        } else if (e.error !== "aborted") {
          setMicError("لم يُلتقط صوت واضح — جرّب الاقتراب من الميكروفون أو اكتب النص.");
        }
      };

      rec.onend = () => {
        setIsListening(false);
        if (latestTranscript) {
          playSentenceText(latestTranscript, true);
        }
      };

      recognitionRef.current = rec;
      rec.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
      setMicError("تعذر تشغيل الميكروفون — استخدم حقل الكتابة لإدخال كلامك.");
    }
  };

  // -------------------------------------------------------------------------
  // PANEL B: CAMERA SIGN READER (ULTRA QUOTA-EFFICIENT AI)
  // -------------------------------------------------------------------------
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState<"environment" | "user">("user");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [capturePhaseText, setCapturePhaseText] = useState<string | null>(null);
  const [analyzingSign, setAnalyzingSign] = useState(false);
  const [autoSpeakResult, setAutoSpeakResult] = useState(true);
  const [smartMotionWatch, setSmartMotionWatch] = useState(false);
  const [apiCallsCount, setApiCallsCount] = useState(0);
  const [lastResult, setLastResult] = useState<InterpretResult | null>(null);

  // Refs for local 0-AI-cost pixel motion detection & cooldown guard
  const prevSmallFrameRef = useRef<Uint8Array | null>(null);
  const motionBusyRef = useRef(false);
  const lastApiCallAtRef = useRef<number>(0);

  const stopCamera = useCallback(() => {
    setSmartMotionWatch(false);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, []);

  const startCamera = useCallback(
    async (targetFacing: "environment" | "user" = facingMode) => {
      setCameraError(null);
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError("الكاميرا الحية غير متاحة هنا — يمكنك التقاط صورة/رفع ملف بالزر المجاور.");
        return;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: targetFacing },
            width: { ideal: 960 },
            height: { ideal: 720 },
          },
          audio: false,
        });
        streamRef.current = stream;
        setCameraActive(true);
        requestAnimationFrame(() => {
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            void videoRef.current.play().catch(() => {});
          }
        });
      } catch {
        setCameraActive(false);
        setCameraError("تعذر فتح الكاميرا — تأكد من منح الإذن أو استخدم زر رفع/التقاط الصورة.");
      }
    },
    [facingMode],
  );

  const sendToSignInterpreter = useCallback(
    async (dataUrl: string, captureKind: "sequence-grid" | "single") => {
      setAnalyzingSign(true);
      setCameraError(null);
      lastApiCallAtRef.current = Date.now();
      try {
        const res = await fetch("/api/sign-language/interpret", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageBase64: dataUrl,
            mimeType: "image/jpeg",
            captureKind,
            signSystemCode: activeLang.shortCode,
            signSystemName: activeLang.nameAr,
            spokenLang: "ar",
          }),
        });
        const data = (await res.json()) as InterpretResult & { error?: string };
        if (!res.ok) {
          throw new Error(data.error || "تعذرت قراءة الإشارة الآن");
        }
        setApiCallsCount((c) => c + 1);
        setLastResult(data);
        if (data.hasClearSign && data.spokenTranslationAr) {
          setHistory((prev) => [
            {
              id: `s-${Date.now()}-${Math.random()}`,
              who: "signer",
              textAr: data.spokenTranslationAr,
              gloss: data.glossSequence,
              timestamp: formatTimeNow(),
            },
            ...prev.slice(0, 11),
          ]);
          if (autoSpeakResult) {
            speak(data.spokenTranslationAr, "ar");
          }
        }
      } catch (err) {
        setCameraError(err instanceof Error ? err.message : "حدث خطأ أثناء تفسير الإشارة");
      } finally {
        setAnalyzingSign(false);
        setCapturePhaseText(null);
      }
    },
    [activeLang.nameAr, activeLang.shortCode, autoSpeakResult],
  );

  /**
   * Captures 4 keyframes over ~1.5s into ONE single 768x576 JPEG contact sheet -> only 1 API call!
   */
  const captureGestureBurst = useCallback(async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;
    if (analyzingSign || motionBusyRef.current) return;

    motionBusyRef.current = true;
    try {
      const tileW = 384;
      const tileH = 288;
      const gridCanvas = document.createElement("canvas");
      gridCanvas.width = tileW * 2;
      gridCanvas.height = tileH * 2;
      const ctx = gridCanvas.getContext("2d");
      if (!ctx) return;

      const positions: [number, number][] = [
        [0, 0],
        [tileW, 0],
        [0, tileH],
        [tileW, tileH],
      ];

      for (let i = 0; i < 4; i++) {
        setCapturePhaseText(`جاري التقاط حركة الإشارة (${i + 1}/4)...`);
        const [ox, oy] = positions[i];
        ctx.drawImage(video, ox, oy, tileW, tileH);
        // Subtle crisp corner step number so sequence direction 1->4 is unambiguous
        ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
        ctx.fillRect(ox + 8, oy + 8, 26, 24);
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 14px sans-serif";
        ctx.fillText(String(i + 1), ox + 17, oy + 25);

        if (i < 3) {
          await new Promise((r) => setTimeout(r, 420));
        }
      }

      setCapturePhaseText("جاري قراءة المعنى (طلب واحد موفّر للرصيد)...");
      const dataUrl = gridCanvas.toDataURL("image/jpeg", 0.76);
      await sendToSignInterpreter(dataUrl, "sequence-grid");
    } finally {
      motionBusyRef.current = false;
    }
  }, [analyzingSign, sendToSignInterpreter]);

  const captureSingleSnapshot = useCallback(async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight || analyzingSign || motionBusyRef.current) return;
    motionBusyRef.current = true;
    try {
      const maxDim = 720;
      const scale = Math.min(1, maxDim / Math.max(video.videoWidth, video.videoHeight));
      const c = document.createElement("canvas");
      c.width = Math.round(video.videoWidth * scale);
      c.height = Math.round(video.videoHeight * scale);
      const ctx = c.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, c.width, c.height);
      setCapturePhaseText("جاري قراءة اللقطة...");
      const dataUrl = c.toDataURL("image/jpeg", 0.78);
      await sendToSignInterpreter(dataUrl, "single");
    } finally {
      motionBusyRef.current = false;
    }
  }, [analyzingSign, sendToSignInterpreter]);

  const handleUploadImageFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 800;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(img.width * scale));
        c.height = Math.max(1, Math.round(img.height * scale));
        const ctx = c.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, c.width, c.height);
        void sendToSignInterpreter(c.toDataURL("image/jpeg", 0.8), "single");
      };
      if (typeof reader.result === "string") {
        img.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
  };

  // Optional Smart Motion-Gated Auto Trigger (0 AI calls while idle, strict 5.5s cooldown)
  useEffect(() => {
    if (!cameraActive || !smartMotionWatch) {
      prevSmallFrameRef.current = null;
      return;
    }
    const probeCanvas = document.createElement("canvas");
    probeCanvas.width = 32;
    probeCanvas.height = 24;
    const pCtx = probeCanvas.getContext("2d", { willReadFrequently: true });
    if (!pCtx) return;

    const timer = window.setInterval(() => {
      const video = videoRef.current;
      if (!video || !video.videoWidth || analyzingSign || motionBusyRef.current) return;
      if (Date.now() - lastApiCallAtRef.current < 5500) return;

      pCtx.drawImage(video, 0, 0, 32, 24);
      const pixels = pCtx.getImageData(0, 0, 32, 24).data;
      const luma = new Uint8Array(32 * 24);
      for (let i = 0, j = 0; i < pixels.length; i += 4, j++) {
        luma[j] = (pixels[i] * 3 + pixels[i + 1] * 6 + pixels[i + 2]) / 10;
      }

      const prev = prevSmallFrameRef.current;
      prevSmallFrameRef.current = luma;
      if (!prev) return;

      let diffSum = 0;
      for (let i = 0; i < luma.length; i++) {
        diffSum += Math.abs(luma[i] - prev[i]);
      }
      const avgDiff = diffSum / luma.length;

      // Clear intentional hand/arm signing motion threshold (ignores minor sensor noise)
      if (avgDiff > 16) {
        void captureGestureBurst();
      }
    }, 450);

    return () => window.clearInterval(timer);
  }, [cameraActive, smartMotionWatch, analyzingSign, captureGestureBurst]);

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="rounded-2xl border border-primary/25 bg-primary/5 p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-1.5 text-sm font-extrabold text-foreground">
            <MessageCircle className="h-4 w-4 text-primary" />
            <span>جسر التخاطب المباشر مع الصم والبكم ({activeLang.shortCode})</span>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            تحدّث أو اكتب ليؤدّي الشخص 3D الإشارة أمامه مجاناً (بدون ذكاء اصطناعي) — أو افتح الكاميرا
            لتفهم إشارات المقابل بطلب واحد ذكي موفّر للرصيد.
          </p>
        </div>
        <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 rounded-xl px-2.5 py-1">
          تحويل صوتك ونصك للإشارة: 0% استهلاك AI
        </div>
      </div>

      {/* Main Split Two-Way Studio */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* =================================================================
            LEFT COLUMN (7 cols): SPEECH / TEXT -> 3D SOFT HUMAN SIGNER
           ================================================================= */}
        <div className="lg:col-span-7 space-y-3 rounded-2xl border border-border bg-card p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-extrabold text-foreground">
              1. أنت تتكلم أو تكتب ← الشخص يشير له فوراً
            </h3>
            <div className="flex items-center gap-1 rounded-lg border border-border bg-muted/50 p-0.5 text-[11px]">
              {(
                [
                  ["ar-IQ", "عراقي"],
                  ["ar-SA", "فصحى"],
                  ["en-US", "English"],
                ] as const
              ).map(([loc, lbl]) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => setSpeechLocale(loc)}
                  className={`rounded-md px-2 py-0.5 font-semibold transition ${
                    speechLocale === loc
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          {/* Speech Mic + Text Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              playSentenceText(inputText, true);
            }}
            className="flex flex-wrap items-center gap-2"
          >
            <button
              type="button"
              onClick={toggleMicrophone}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold transition shrink-0 ${
                isListening
                  ? "bg-rose-600 text-white animate-pulse"
                  : "bg-primary text-primary-foreground hover:opacity-90"
              }`}
            >
              {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              <span>{isListening ? "أوقف التسجيل" : "تكلّم بالصوت"}</span>
            </button>

            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="اكتب ما تريد قوله (مثلاً: السلام عليكم شلونك أريد ماء)..."
              className="flex-1 min-w-[180px] rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            />

            <button
              type="submit"
              disabled={!inputText.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-primary bg-primary/10 px-3.5 py-2 text-xs font-bold text-primary hover:bg-primary/20 disabled:opacity-45 shrink-0"
            >
              <Send className="h-3.5 w-3.5" />
              <span>أدِّ الإشارة</span>
            </button>
          </form>

          {micError && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-300">
              {micError}
            </div>
          )}

          {/* Quick Ready-to-Sign Phrases */}
          <div className="flex flex-wrap gap-1.5">
            {QUICK_PHRASES_AR.map((phrase) => (
              <button
                key={phrase}
                type="button"
                onClick={() => playSentenceText(phrase, true)}
                className="rounded-lg border border-border bg-muted/45 px-2.5 py-1 text-[11px] font-semibold text-foreground hover:bg-muted transition"
              >
                {phrase}
              </button>
            ))}
          </div>

          {/* 3D Soft Human Signer Stage */}
          {currentStep && (
            <SignAvatar3D
              pose={currentStep.pose}
              choreography={currentStep.choreography}
              playing={isPlayingSeq}
              onTogglePlay={() => setIsPlayingSeq((p) => !p)}
              slowMode={slowMode}
              onToggleSlow={() => setSlowMode((s) => !s)}
              replayNonce={replayNonce}
              liveCaption={{
                ar: currentStep.labelAr,
                gloss: currentStep.gloss,
              }}
            />
          )}

          {/* Timeline Sequence Controls & Word Chips */}
          {steps.length > 0 && (
            <div className="space-y-2 rounded-xl border border-border bg-muted/30 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (!isPlayingSeq && safeStepIdx >= steps.length - 1) setStepIdx(0);
                      setIsPlayingSeq((p) => !p);
                      setReplayNonce((n) => n + 1);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-[11px] font-bold text-primary-foreground"
                  >
                    {isPlayingSeq ? (
                      <>
                        <Square className="h-3 w-3" />
                        <span>إيقاف</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3 w-3" />
                        <span>تشغيل الجملة ({steps.length})</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStepIdx(0);
                      setIsPlayingSeq(true);
                      setReplayNonce((n) => n + 1);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1.5 text-[11px] font-semibold text-foreground hover:bg-muted"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>من البداية</span>
                  </button>
                </div>

                <span className="text-[11px] text-muted-foreground tabular-nums">
                  خطوة {safeStepIdx + 1} / {steps.length} ·{" "}
                  {translation.spelledLettersCount > 0
                    ? `${translation.matchedWordsCount} كلمة + ${translation.spelledLettersCount} تهجئة`
                    : `${translation.matchedWordsCount} إشارة مباشرة`}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {steps.map((st, idx) => {
                  const active = idx === safeStepIdx;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        setIsPlayingSeq(false);
                        setStepIdx(idx);
                        setReplayNonce((n) => n + 1);
                      }}
                      className={`rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
                        active
                          ? "border-primary bg-primary text-primary-foreground shadow-sm"
                          : st.kind === "letter"
                            ? "border-dashed border-border bg-card/80 text-muted-foreground hover:text-foreground"
                            : "border-border bg-card text-foreground hover:bg-muted"
                      }`}
                    >
                      {st.kind === "letter" ? st.gloss : st.labelAr}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* =================================================================
            RIGHT COLUMN (5 cols): CAMERA SIGN READER -> DEAF TO HEARING
           ================================================================= */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-3 rounded-2xl border border-border bg-card p-3.5">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-extrabold text-foreground">
                  2. المقابل يشير بالكاميرا ← افهم كلامه
                </h3>
                <p className="text-[11px] text-muted-foreground">
                  يجمع 4 لقطات في صورة واحدة لقراءة الحركة بأقل استهلاك ({apiCallsCount} طلب في الجلسة)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAutoSpeakResult((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
                  autoSpeakResult
                    ? "border-primary/40 bg-primary/10 text-primary"
                    : "border-border bg-muted/50 text-muted-foreground"
                }`}
                title="نطق معنى الإشارة صوتياً فور ترجمتها"
              >
                {autoSpeakResult ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                <span>نطق تلقائي</span>
              </button>
            </div>

            {/* Camera Preview Viewport */}
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-border bg-slate-950">
              {cameraActive ? (
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  autoPlay
                  className={`h-full w-full object-cover ${facingMode === "user" ? "-scale-x-100" : ""}`}
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 p-5 text-center text-slate-300">
                  <Camera className="h-8 w-8 text-sky-400 opacity-85" />
                  <p className="text-xs font-semibold text-white">
                    افتح الكاميرا لتصوير الشخص وهو يتحدث بلغة الإشارة
                  </p>
                  <p className="text-[11px] text-slate-400 leading-relaxed max-w-xs">
                    لا نرسل أي بيانات للذكاء الاصطناعي بالخلفية إلا عندما تضغط «ترجمة الإشارة» أو عند
                    تفعيل الكشف الذكي بالحركة.
                  </p>
                </div>
              )}

              {/* Subtle status badge when burst capturing or analyzing */}
              {(capturePhaseText || analyzingSign) && (
                <div className="absolute inset-x-2 bottom-2 flex items-center justify-center gap-2 rounded-xl bg-slate-950/90 border border-sky-500/40 px-3 py-2 text-xs font-bold text-white">
                  <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
                  <span>{capturePhaseText || "جاري تحليل الإشارة..."}</span>
                </div>
              )}

              {/* Flip camera button when active */}
              {cameraActive && (
                <button
                  type="button"
                  onClick={() => {
                    const next = facingMode === "user" ? "environment" : "user";
                    setFacingMode(next);
                    void startCamera(next);
                  }}
                  className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-lg bg-slate-950/80 border border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-900"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>تبديل الكاميرا</span>
                </button>
              )}
            </div>

            {/* Camera Controls */}
            <div className="flex flex-wrap gap-2">
              {!cameraActive ? (
                <button
                  type="button"
                  onClick={() => void startCamera(facingMode)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary px-3 py-2.5 text-xs font-bold text-primary-foreground hover:opacity-90"
                >
                  <Camera className="h-4 w-4" />
                  <span>تشغيل الكاميرا</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={analyzingSign}
                    onClick={() => void captureGestureBurst()}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>فهم حركته (1.5 ثانية)</span>
                  </button>

                  <button
                    type="button"
                    disabled={analyzingSign}
                    onClick={() => void captureSingleSnapshot()}
                    className="inline-flex items-center gap-1 rounded-xl border border-border bg-muted/60 px-2.5 py-2 text-[11px] font-bold text-foreground hover:bg-muted disabled:opacity-50"
                    title="لقطة ثابتة واحدة سريعة"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    <span>لقطة</span>
                  </button>

                  <button
                    type="button"
                    onClick={stopCamera}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-500/35 bg-rose-500/10 px-2.5 py-2 text-[11px] font-bold text-rose-600 dark:text-rose-400"
                    title="إغلاق الكاميرا"
                  >
                    <CameraOff className="h-3.5 w-3.5" />
                  </button>
                </>
              )}

              {/* Upload / native camera fallback */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  handleUploadImageFile(f);
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                disabled={analyzingSign}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-muted/50 px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-50"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>صورة جاهزة</span>
              </button>
            </div>

            {/* Quota-Safe Smart Motion Watch Toggle */}
            {cameraActive && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-muted/35 px-3 py-2 text-[11px]">
                <div className="flex items-center gap-1.5">
                  <Zap className={`h-3.5 w-3.5 ${smartMotionWatch ? "text-amber-500" : "text-muted-foreground"}`} />
                  <span className="font-semibold text-foreground">
                    تفعيل تلقائي عند الحركة فقط (موفّر جداً)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSmartMotionWatch((v) => !v)}
                  className={`rounded-lg px-2.5 py-1 font-bold transition ${
                    smartMotionWatch
                      ? "bg-amber-500 text-slate-950"
                      : "bg-card border border-border text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {smartMotionWatch ? "مُفعّل" : "إيقاف"}
                </button>
              </div>
            )}

            {cameraError && (
              <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-2.5 text-xs text-rose-700 dark:text-rose-300">
                {cameraError}
              </div>
            )}

            {/* Understood Meaning + Instant Quick-Sign Replies */}
            {lastResult && (
              <div
                className={`rounded-xl border p-3.5 space-y-2.5 ${
                  lastResult.hasClearSign
                    ? "border-emerald-500/35 bg-emerald-500/8"
                    : "border-amber-500/35 bg-amber-500/8"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-bold text-primary">
                      {lastResult.hasClearSign ? lastResult.recognizedSignNameAr : "تنبيه الكاميرا"}
                    </div>
                    <div className="text-base font-extrabold text-foreground leading-snug mt-0.5">
                      {lastResult.hasClearSign
                        ? lastResult.spokenTranslationAr
                        : lastResult.handCueNoteAr || "حرّك يديك بوضوح أمام الكاميرا وحاول مرة أخرى"}
                    </div>
                    {lastResult.hasClearSign && lastResult.spokenTranslationTarget && (
                      <div className="text-xs text-muted-foreground mt-0.5" dir="ltr">
                        {lastResult.spokenTranslationTarget}
                      </div>
                    )}
                  </div>

                  {lastResult.hasClearSign && (
                    <button
                      type="button"
                      onClick={() => speak(lastResult.spokenTranslationAr, "ar")}
                      className="shrink-0 rounded-lg border border-border bg-card p-2 text-foreground hover:bg-muted"
                      title="استمع للترجمة"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {lastResult.hasClearSign && (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-muted-foreground border-t border-border/50 pt-2">
                      <span>{lastResult.handCueNoteAr}</span>
                      {lastResult.glossSequence && (
                        <span className="font-mono text-primary" dir="ltr">
                          {lastResult.glossSequence}
                        </span>
                      )}
                    </div>

                    {/* Instant Sign-Back Reply Suggestions */}
                    <div className="space-y-1.5 pt-1">
                      <div className="text-[11px] font-bold text-foreground">
                        اضغط على رد جاهز ليشير له الشخص 3D فوراً:
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {lastResult.suggestedRepliesAr.map((reply) => (
                          <button
                            key={reply}
                            type="button"
                            onClick={() => playSentenceText(reply, true)}
                            className="rounded-lg border border-primary/35 bg-primary/10 px-2.5 py-1 text-[11px] font-bold text-primary hover:bg-primary/20 transition"
                          >
                            {reply}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Session Conversation Log */}
          {history.length > 0 && (
            <div className="border-t border-border pt-2.5 space-y-1.5">
              <div className="text-[11px] font-bold text-muted-foreground">سجل المحادثة الحالية:</div>
              <div className="max-h-36 overflow-y-auto space-y-1.5 pr-0.5">
                {history.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => playSentenceText(item.textAr, false)}
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-right text-[11px] transition hover:bg-muted/70 ${
                      item.who === "signer"
                        ? "border-emerald-500/30 bg-emerald-500/5"
                        : "border-border bg-muted/35"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-primary">
                        {item.who === "signer" ? "المقابل (إشارة)" : "أنت (تمثيل 3D)"}
                      </span>
                      <span className="text-[10px] text-muted-foreground tabular-nums">
                        {item.timestamp}
                      </span>
                    </div>
                    <div className="font-semibold text-foreground mt-0.5">{item.textAr}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
