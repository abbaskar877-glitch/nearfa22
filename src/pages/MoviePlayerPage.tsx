import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  BookmarkCheck,
  Captions,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Gauge,
  Languages,
  LoaderCircle,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { MarkDifficultButton } from "../components/MarkDifficultButton";
import { Button } from "../components/ui/button";
import { markDailyRoutineStep } from "../lib/dailyRoutine";
import {
  getClipPosterUrl,
  getMovieStreamUrl,
  movieDetailQuery,
  useMoviesState,
  type MovieLine,
  type MovieVocabItem,
} from "../lib/movies";
import { emitNiEvent } from "../lib/niCompanion";
import {
  fetchNeuralTtsBlobUrl,
  stopAllSpeech,
  usePrefs,
  type TtsVoiceId,
} from "../lib/prefs";
import { recordStudyActivity } from "../lib/studyActivity";
import { cn } from "../lib/utils";

interface SpeechRecInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechRecConstructor(): (new () => SpeechRecInstance) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecInstance;
    webkitSpeechRecognition?: new () => SpeechRecInstance;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const MOVIE_CONTRACTIONS: Array<[RegExp, string]> = [
  [/\bi['’]m\b/g, "i am"],
  [/\byou['’]re\b/g, "you are"],
  [/\bwe['’]re\b/g, "we are"],
  [/\bthey['’]re\b/g, "they are"],
  [/\bit['’]s\b/g, "it is"],
  [/\bthat['’]s\b/g, "that is"],
  [/\bthere['’]s\b/g, "there is"],
  [/\bi['’]ve\b/g, "i have"],
  [/\bi['’]ll\b/g, "i will"],
  [/\bi['’]d\b/g, "i would"],
  [/\bdon['’]t\b/g, "do not"],
  [/\bdoesn['’]t\b/g, "does not"],
  [/\bdidn['’]t\b/g, "did not"],
  [/\bcan['’]t\b/g, "cannot"],
  [/\bwon['’]t\b/g, "will not"],
  [/\bisn['’]t\b/g, "is not"],
  [/\baren['’]t\b/g, "are not"],
  [/\blet['’]s\b/g, "let us"],
];

function normalizeMatch(s: string): string {
  let out = s
    .replace(/\u0130/g, "i")
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه");
  for (const [re, rep] of MOVIE_CONTRACTIONS) {
    out = out.replace(re, rep);
  }
  return out
    .replace(/[.,!?؟،'"’`\-:;()]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function overlapScore(expected: string, spoken: string): number {
  const a = normalizeMatch(expected);
  const b = normalizeMatch(spoken);
  if (!a || !b) return 0;
  if (b.includes(a) || a === b) return 100;
  const aw = a.split(" ").filter(Boolean);
  const bWords = b.split(" ").filter(Boolean);
  if (aw.length === 1) return b.includes(aw[0]) ? 100 : 0;
  const bw = new Set(bWords);
  let hit = 0;
  for (const w of aw) if (bw.has(w)) hit++;
  return Math.round((hit / Math.max(1, aw.length)) * 100);
}

interface WordToken {
  text: string;
  wordOrder: number | null;
}

function tokenizeLineWords(text: string): WordToken[] {
  let order = 0;
  return text.split(/(\s+)/).map((part) => {
    if (!part || /^\s+$/.test(part)) return { text: part, wordOrder: null };
    return { text: part, wordOrder: order++ };
  });
}

function computeWeightedWordIndex(tokens: WordToken[], ratio: number): number {
  const words = tokens.filter((t) => t.wordOrder !== null);
  if (words.length === 0) return -1;
  const clamped = Math.max(0, Math.min(0.9999, ratio));
  const weights = words.map((w) => Math.max(2, w.text.replace(/[^a-zA-Z0-9]/g, "").length));
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  let target = clamped * totalWeight;
  for (let i = 0; i < weights.length; i++) {
    target -= weights[i];
    if (target <= 0) return i;
  }
  return words.length - 1;
}

function fmtRelSec(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, "0")}`;
}

export function MoviePlayerPage() {
  const { clipId = "" } = useParams<{ clipId: string }>();
  const navigate = useNavigate();
  const [prefs] = usePrefs();
  const lang = prefs.active || "en";

  const { progress, setGender, markCompleted, recordLastWatched } = useMoviesState();
  const query = useQuery(movieDetailQuery(clipId, prefs.uiLang || "ar"));
  const clip = query.data;

  // Subtitle display toggles (immediately visible under video)
  const [showAr, setShowAr] = useState(true);
  const [showPron, setShowPron] = useState(false);
  const [speed, setSpeed] = useState<0.75 | 1>(1);
  const [muted, setMuted] = useState(false);
  const [secondaryTab, setSecondaryTab] = useState<"lines" | "vocab">("lines");

  const clipStartSec = clip?.startSec ?? clip?.lines[0]?.startSec ?? 0;
  const clipEndSec =
    clip?.endSec ?? clip?.lines[clip.lines.length - 1]?.endSec ?? clipStartSec + 18;
  const clipDuration = Math.max(1, clipEndSec - clipStartSec);

  // Strict video time + sync refs
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [videoTime, setVideoTime] = useState(clipStartSec);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [useDirectMp4, setUseDirectMp4] = useState(false);
  const pendingSeekRef = useRef<number | null>(clipStartSec);
  const wantAutoPlayRef = useRef(false);

  // Neural TTS line practice state (separate from video playback)
  const [ttsLineIdx, setTtsLineIdx] = useState<number | null>(null);
  const [ttsWordIdx, setTtsWordIdx] = useState(-1);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playTokenRef = useRef(0);

  // Speech shadowing mic state
  const [isRecording, setIsRecording] = useState(false);
  const [spokenText, setSpokenText] = useState("");
  const [matchScore, setMatchScore] = useState<number | null>(null);
  const recRef = useRef<SpeechRecInstance | null>(null);

  const isTtsPlaying = ttsLineIdx !== null;

  const stopTtsAudio = useCallback(() => {
    playTokenRef.current++;
    if (audioRef.current) {
      const a = audioRef.current;
      audioRef.current = null;
      a.onended = null;
      a.onerror = null;
      try {
        a.pause();
        a.removeAttribute("src");
        a.load();
      } catch {
        // ignore
      }
    }
    if (typeof window !== "undefined" && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    stopAllSpeech();
    setTtsLineIdx(null);
    setTtsWordIdx(-1);
  }, []);

  const stopMic = useCallback(() => {
    if (recRef.current) {
      try {
        recRef.current.stop();
      } catch {
        // ignore
      }
      recRef.current = null;
    }
    setIsRecording(false);
  }, []);

  // Reset cleanly whenever clip changes
  useEffect(() => {
    if (!clip) return;
    const start = clip.startSec ?? clip.lines[0]?.startSec ?? 0;
    setGender(clip.gender);
    recordLastWatched(clip.gender, clip.id);
    setVideoTime(start);
    setIsVideoPlaying(false);
    setIsBuffering(false);
    setUseDirectMp4(false);
    setSpokenText("");
    setMatchScore(null);
    pendingSeekRef.current = start;
    wantAutoPlayRef.current = false;
    stopTtsAudio();
    stopMic();
  }, [clip?.id, clip?.gender, recordLastWatched, setGender, stopMic, stopTtsAudio]);

  useEffect(() => {
    return () => {
      stopTtsAudio();
      stopMic();
    };
  }, [stopMic, stopTtsAudio]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.playbackRate = speed;
    v.muted = muted;
  }, [speed, muted]);

  // Apply pending seek once metadata/canplay arrives without breaking active play() gesture
  const applyPendingSeekIfReady = useCallback(
    (v: HTMLVideoElement) => {
      if (pendingSeekRef.current === null || v.readyState < 1) return;
      const target = pendingSeekRef.current;
      if (Math.abs(v.currentTime - target) > 0.35) {
        try {
          v.currentTime = target;
        } catch {
          // wait for next readiness event
          return;
        }
      }
      pendingSeekRef.current = null;
      v.muted = muted;
      setVideoTime(v.currentTime);
    },
    [muted],
  );

  // Continuous 60fps time & boundary guard during video playback
  useEffect(() => {
    if (!isVideoPlaying || !clip) return;
    let rafId = 0;

    const tick = () => {
      const v = videoRef.current;
      if (!v) return;
      const t = v.currentTime;

      // Guard: if browser briefly starts at 0 before seek settles, snap cleanly to clipStartSec
      if (pendingSeekRef.current !== null && v.readyState >= 1) {
        applyPendingSeekIfReady(v);
        rafId = requestAnimationFrame(tick);
        return;
      }
      if (pendingSeekRef.current === null && t < clipStartSec - 1.2) {
        try {
          v.currentTime = clipStartSec;
          setVideoTime(clipStartSec);
        } catch {
          // ignore
        }
        rafId = requestAnimationFrame(tick);
        return;
      }

      if (t >= clipEndSec) {
        v.pause();
        setIsVideoPlaying(false);
        setVideoTime(clipEndSec);
        return;
      }

      setVideoTime(t);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [applyPendingSeekIfReady, clip, clipEndSec, clipStartSec, isVideoPlaying]);

  const seekAndOptionallyPlay = useCallback(
    (targetSec: number, autoPlay: boolean) => {
      const v = videoRef.current;
      stopTtsAudio();
      const clamped = Math.max(clipStartSec, Math.min(clipEndSec - 0.1, targetSec));
      setVideoTime(clamped);
      pendingSeekRef.current = clamped;
      wantAutoPlayRef.current = autoPlay;

      if (!v) return;
      v.playbackRate = speed;

      if (v.readyState >= 1) {
        if (Math.abs(v.currentTime - clamped) > 0.25) {
          try {
            v.currentTime = clamped;
          } catch {
            // keep pendingSeekRef
          }
        }
        pendingSeekRef.current = null;
        v.muted = muted;
      } else {
        // Temporarily mute until seek lands on targetSec so frame 0 audio never bleeds
        v.muted = true;
      }

      if (autoPlay) {
        setIsBuffering(true);
        // MUST call v.play() synchronously inside user click handler to keep browser activation
        v.play()
          .then(() => {
            if (pendingSeekRef.current !== null && v.readyState >= 1) {
              applyPendingSeekIfReady(v);
            } else if (pendingSeekRef.current === null) {
              v.muted = muted;
            }
            setIsVideoPlaying(true);
            setIsBuffering(false);
          })
          .catch((err) => {
            v.muted = muted;
            setIsVideoPlaying(false);
            setIsBuffering(false);
            if (err && (err as Error).name !== "AbortError") {
              toast.error("تعذّر بدء تشغيل الفيديو — أعد المحاولة");
            }
          });
      } else {
        if (!v.paused) v.pause();
        v.muted = muted;
        setIsVideoPlaying(false);
        setIsBuffering(false);
      }
    },
    [applyPendingSeekIfReady, clipEndSec, clipStartSec, muted, speed, stopTtsAudio],
  );

  const toggleMp4Play = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    stopTtsAudio();
    if (!v.paused) {
      wantAutoPlayRef.current = false;
      v.pause();
      setIsVideoPlaying(false);
      setIsBuffering(false);
      return;
    }
    const resumeTarget =
      v.readyState >= 1 && v.currentTime >= clipStartSec - 0.3 && v.currentTime < clipEndSec - 0.25
        ? v.currentTime
        : clipStartSec;
    seekAndOptionallyPlay(resumeTarget, true);
  }, [clipEndSec, clipStartSec, seekAndOptionallyPlay, stopTtsAudio]);

  // STRICT TIMESTAMP-BASED ACTIVE LINE + ACTIVE WHITE WORD CALCULATION
  const syncState = useMemo(() => {
    const lines = clip?.lines ?? [];
    if (lines.length === 0) {
      return { lineIdx: 0, line: undefined, isSpeakingNow: false, wordIdx: -1 };
    }

    // If practicing a line via Neural TTS, show that exact line & TTS word
    if (ttsLineIdx !== null && lines[ttsLineIdx]) {
      return {
        lineIdx: ttsLineIdx,
        line: lines[ttsLineIdx],
        isSpeakingNow: true,
        wordIdx: ttsWordIdx,
      };
    }

    const t = videoTime;
    const exactIdx = lines.findIndex(
      (l) => typeof l.startSec === "number" && typeof l.endSec === "number" && t >= l.startSec - 0.08 && t <= l.endSec + 0.08,
    );

    if (exactIdx !== -1) {
      const line = lines[exactIdx];
      const tokens = tokenizeLineWords(line.en);
      const start = line.startSec ?? clipStartSec;
      const end = line.endSec ?? start + 2.5;
      const ratio = (t - start) / Math.max(0.35, end - start);
      return {
        lineIdx: exactIdx,
        line,
        isSpeakingNow: isVideoPlaying,
        wordIdx: isVideoPlaying ? computeWeightedWordIndex(tokens, ratio) : -1,
      };
    }

    // Between lines (silence gap): show upcoming line calmly without false white highlight
    const upcomingIdx = lines.findIndex((l) => typeof l.startSec === "number" && l.startSec > t);
    const fallbackIdx = upcomingIdx !== -1 ? upcomingIdx : lines.length - 1;
    return {
      lineIdx: fallbackIdx,
      line: lines[fallbackIdx],
      isSpeakingNow: false,
      wordIdx: -1,
    };
  }, [clip?.lines, clipStartSec, isVideoPlaying, ttsLineIdx, ttsWordIdx, videoTime]);

  const activeLine = syncState.line;
  const activeLineIdx = syncState.lineIdx;
  const activeWordIdx = syncState.wordIdx;
  const activeWordTokens = useMemo(
    () => (activeLine ? tokenizeLineWords(activeLine.en) : []),
    [activeLine],
  );

  // Neural TTS playback for isolated clear pronunciation study
  const preferredVoice: TtsVoiceId = clip?.gender === "female" ? "f1" : "m1";

  const playOneLineTts = useCallback(
    async (line: MovieLine, idx: number, rate: number, token: number): Promise<boolean> => {
      if (playTokenRef.current !== token) return false;
      const tokens = tokenizeLineWords(line.en);
      setTtsLineIdx(idx);
      setTtsWordIdx(0);
      try {
        const blobUrl = await fetchNeuralTtsBlobUrl(line.en, "en", 0.9, preferredVoice);
        if (playTokenRef.current !== token) return false;

        return await new Promise<boolean>((resolve) => {
          const audio = new Audio(blobUrl);
          audio.preservesPitch = true;
          audio.playbackRate = rate;
          audioRef.current = audio;

          let raf = 0;
          const syncWord = () => {
            if (playTokenRef.current !== token || audioRef.current !== audio) return;
            const dur = audio.duration;
            if (Number.isFinite(dur) && dur > 0) {
              setTtsWordIdx(computeWeightedWordIndex(tokens, audio.currentTime / dur));
            }
            if (!audio.paused && !audio.ended) {
              raf = requestAnimationFrame(syncWord);
            }
          };

          audio.onplay = () => {
            raf = requestAnimationFrame(syncWord);
          };
          audio.onended = () => {
            cancelAnimationFrame(raf);
            if (audioRef.current === audio) audioRef.current = null;
            resolve(playTokenRef.current === token);
          };
          audio.onerror = () => {
            cancelAnimationFrame(raf);
            if (audioRef.current === audio) audioRef.current = null;
            resolve(false);
          };
          audio.play().catch(() => {
            cancelAnimationFrame(raf);
            if (audioRef.current === audio) audioRef.current = null;
            resolve(false);
          });
        });
      } catch {
        return false;
      }
    },
    [preferredVoice],
  );

  const handleListenClearLine = async (idx: number) => {
    if (!clip) return;
    const line = clip.lines[idx];
    if (!line) return;
    if (videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause();
      setIsVideoPlaying(false);
    }
    stopTtsAudio();
    const myToken = ++playTokenRef.current;
    await playOneLineTts(line, idx, speed, myToken);
    if (playTokenRef.current === myToken) {
      setTtsLineIdx(null);
      setTtsWordIdx(-1);
    }
  };

  const handlePracticeMic = () => {
    if (!clip || !activeLine) return;
    if (isRecording) {
      stopMic();
      return;
    }
    const Rec = getSpeechRecConstructor();
    if (!Rec) {
      toast.info("المتصفح الحالي لا يدعم المايك المباشر — استمع وكرر بصوتك");
      void handleListenClearLine(activeLineIdx);
      return;
    }
    if (videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause();
      setIsVideoPlaying(false);
    }
    stopTtsAudio();
    stopMic();
    setIsRecording(true);
    setSpokenText("");
    setMatchScore(null);
    try {
      const rec = new Rec();
      rec.lang = "en-US";
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript ?? "";
        setSpokenText(transcript);
        const sc = overlapScore(activeLine.en, transcript);
        setMatchScore(sc);
        if (sc >= 75) toast.success(`ممتاز! تطابق نطقك ${sc}%`);
      };
      rec.onerror = () => setIsRecording(false);
      rec.onend = () => setIsRecording(false);
      recRef.current = rec;
      rec.start();
    } catch {
      setIsRecording(false);
    }
  };

  const handleMarkDone = () => {
    if (!clip) return;
    markCompleted(clip.id);
    markDailyRoutineStep("immersion", lang);
    recordStudyActivity(lang);
    emitNiEvent("progress_step", "أتممت مشهد فيلم جديد! 🎬");
    toast.success("تم تسجيل إتمام المشهد!");
  };

  if (query.isPending) {
    return (
      <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center gap-3 px-5">
        <LoaderCircle className="size-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">جارٍ تجهيز المشهد وترجمته…</p>
      </main>
    );
  }

  if (query.isError || !clip) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-3 px-5 text-center">
        <AlertCircle className="size-10 text-destructive" />
        <h1 className="text-base font-bold">تعذّر العثور على هذا المشهد</h1>
        <Button asChild variant="secondary">
          <Link to="/movies">الرجوع إلى قسم الأفلام</Link>
        </Button>
      </main>
    );
  }

  const isCompleted = progress.completedIds.includes(clip.id);
  const mp4Src = useDirectMp4 && clip.mp4Url ? clip.mp4Url : getMovieStreamUrl(clip.id);
  const relPos = Math.max(0, Math.min(clipDuration, videoTime - clipStartSec));
  const progressPct = Math.round((relPos / clipDuration) * 100);

  return (
    <main className="mx-auto min-h-screen max-w-3xl px-3.5 pb-16 pt-4 sm:px-5">
      {/* Calm Single-Row Header */}
      <header className="flex items-center justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <Button asChild variant="secondary" size="icon" className="size-10 shrink-0 rounded-full">
            <Link to="/movies" aria-label="رجوع للأفلام">
              <ChevronRight />
            </Link>
          </Button>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-bold text-foreground sm:text-base">
              {clip.movieTitleAr} · {clip.sceneTitleAr}
            </h1>
            <p className="truncate text-[11px] text-muted-foreground tabular-nums">
              {clip.gender === "male" ? "قسم الشباب" : "قسم البنات"} · {clip.level} ·{" "}
              {clip.positionInGender.toLocaleString("en-US")} /{" "}
              {clip.totalInGender.toLocaleString("en-US")}
            </p>
          </div>
        </div>

        <Button
          type="button"
          size="sm"
          variant={isCompleted ? "secondary" : "default"}
          onClick={handleMarkDone}
          className={cn(
            "h-9 shrink-0 rounded-xl px-3 text-xs font-bold",
            isCompleted && "border border-success/40 bg-success/15 text-success",
          )}
        >
          {isCompleted ? <CheckCircle2 className="size-4" /> : <BookmarkCheck className="size-4" />}
          <span>{isCompleted ? "مكتمل" : "إتمام"}</span>
        </Button>
      </header>

      {/* UNIFIED CINEMA CARD: Frame-Synced MP4 + Attached Live Subtitle & White Word Highlight */}
      <section className="mt-3.5 overflow-hidden rounded-2xl border border-border bg-slate-950 text-white shadow-md">
        <div className="relative aspect-video w-full bg-black">
          <video
            ref={videoRef}
            key={`${clip.id}-${useDirectMp4 ? "direct" : "proxy"}`}
            src={mp4Src}
            poster={getClipPosterUrl(clip)}
            playsInline
            preload="auto"
            // @ts-expect-error referrerPolicy is supported on HTMLMediaElement in Chromium
            referrerPolicy="no-referrer"
            onClick={toggleMp4Play}
            onLoadedMetadata={(e) => {
              applyPendingSeekIfReady(e.currentTarget);
              if (wantAutoPlayRef.current && e.currentTarget.paused) {
                e.currentTarget.play().catch(() => {});
              }
            }}
            onCanPlay={(e) => {
              setIsBuffering(false);
              applyPendingSeekIfReady(e.currentTarget);
              if (wantAutoPlayRef.current && e.currentTarget.paused) {
                e.currentTarget.play().catch(() => {});
              }
            }}
            onSeeked={(e) => {
              const v = e.currentTarget;
              pendingSeekRef.current = null;
              v.muted = muted;
              setIsBuffering(false);
              setVideoTime(v.currentTime);
              if (wantAutoPlayRef.current && v.paused) {
                v.playbackRate = speed;
                v.play()
                  .then(() => setIsVideoPlaying(true))
                  .catch(() => setIsVideoPlaying(false));
              }
            }}
            onTimeUpdate={(e) => {
              const v = e.currentTarget;
              if (pendingSeekRef.current === null && !v.seeking && v.currentTime >= clipStartSec - 1.2) {
                setVideoTime(v.currentTime);
              }
            }}
            onWaiting={() => {
              if (wantAutoPlayRef.current) setIsBuffering(true);
            }}
            onPlaying={(e) => {
              const v = e.currentTarget;
              if (pendingSeekRef.current === null) {
                v.muted = muted;
              }
              setIsBuffering(false);
              setIsVideoPlaying(true);
            }}
            onPause={(e) => {
              const v = e.currentTarget;
              if (v.seeking || pendingSeekRef.current !== null) return;
              wantAutoPlayRef.current = false;
              setIsVideoPlaying(false);
              setIsBuffering(false);
            }}
            onError={() => {
              if (!useDirectMp4 && clip.mp4Url) {
                setUseDirectMp4(true);
                toast.info("تم التحويل لمصدر الفيديو المباشر…");
              } else {
                wantAutoPlayRef.current = false;
                setIsBuffering(false);
                setIsVideoPlaying(false);
                toast.error("تعذّر تحميل هذا الفيديو — يمكنك الاستماع للجمل بالزر الصوتي");
              }
            }}
            className="size-full cursor-pointer bg-black object-contain"
          />

          {(!isVideoPlaying || isBuffering) && (
            <button
              type="button"
              onClick={toggleMp4Play}
              aria-label="تشغيل المشهد"
              className="absolute inset-0 flex items-center justify-center bg-black/30 transition hover:bg-black/20"
            >
              <span className="grid size-14 place-items-center rounded-full bg-white text-slate-950 shadow-lg transition hover:scale-105">
                {isBuffering ? (
                  <LoaderCircle className="size-6 animate-spin" />
                ) : (
                  <Play className="size-6 translate-x-[-1px] fill-current" />
                )}
              </span>
            </button>
          )}
        </div>

        {/* Relative Clip Progress Bar */}
        <div className="bg-slate-900/90 px-4 pt-2.5">
          <div className="flex items-center gap-2.5">
            <span dir="ltr" className="font-display text-[11px] font-semibold text-white/75 tabular-nums">
              {fmtRelSec(relPos)}
            </span>
            <input
              type="range"
              aria-label="شريط تقدم المشهد"
              min={0}
              max={clipDuration}
              step={0.1}
              value={relPos}
              onChange={(e) => {
                const offset = Number(e.target.value);
                seekAndOptionallyPlay(clipStartSec + offset, isVideoPlaying);
              }}
              dir="ltr"
              className="h-1.5 flex-1 cursor-pointer accent-white"
            />
            <span dir="ltr" className="font-display text-[11px] font-semibold text-white/60 tabular-nums">
              {fmtRelSec(clipDuration)}
            </span>
          </div>
          <div className="mt-1 h-0.5 w-full overflow-hidden rounded-full bg-white/10">
            <div className="h-full bg-white transition-all duration-100" style={{ width: `${progressPct}%` }} />
          </div>
        </div>

        {/* LIVE SUBTITLE + ARABIC TRANSLATION + WHITE WORD HIGHLIGHT — DIRECTLY ATTACHED TO VIDEO */}
        {activeLine && (
          <div className="border-t border-white/10 bg-slate-950 px-4 py-3.5 sm:px-5 sm:py-4">
            <div className="flex items-center justify-between gap-2 text-[11px] text-white/60">
              <span className="truncate font-semibold text-white/80">
                {activeLine.speaker} · سطر {activeLineIdx + 1} / {clip.lines.length}
                {!syncState.isSpeakingNow && isVideoPlaying ? " (وقفة قصيرة)" : ""}
              </span>
              <span dir="ltr" className="font-display tabular-nums text-white/50">
                {fmtRelSec(Math.max(0, (activeLine.startSec ?? clipStartSec) - clipStartSec))}
              </span>
            </div>

            {/* Spoken English Line — Active Spoken Word Highlighted in Bright WHITE */}
            <p
              dir="ltr"
              className="mt-2 text-left text-base font-semibold leading-loose tracking-wide sm:text-lg"
            >
              {activeWordTokens.map((tok, i) => {
                if (tok.wordOrder === null) {
                  return <span key={i}>{tok.text}</span>;
                }
                const isActiveWord = syncState.isSpeakingNow && tok.wordOrder === activeWordIdx;
                const isSpoken = syncState.isSpeakingNow && activeWordIdx > tok.wordOrder;
                return (
                  <span
                    key={i}
                    className={cn(
                      "inline-block rounded-md transition-all duration-75",
                      isActiveWord
                        ? "bg-white px-1.5 py-0.5 font-extrabold text-slate-950 shadow-sm scale-[1.03]"
                        : isSpoken
                          ? "text-white"
                          : "text-white/75",
                    )}
                  >
                    {tok.text}
                  </span>
                );
              })}
            </p>

            {/* Immediate Translation Directly Under the English Line */}
            {showAr && (
              <p dir="auto" className="mt-2 text-sm font-bold leading-relaxed text-amber-200 sm:text-base">
                {activeLine.ar || "جارٍ عرض الترجمة…"}
              </p>
            )}

            {/* Optional Pronunciation Line */}
            {showPron && activeLine.pron && (
              <p dir="auto" className="mt-1.5 text-xs leading-relaxed text-slate-300">
                النطق: {activeLine.pron}
              </p>
            )}

            {/* Speech check result inline */}
            {(spokenText || matchScore !== null) && (
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs">
                <span dir="ltr" className="text-left text-white/90">
                  “{spokenText || "…"}”
                </span>
                {matchScore !== null && (
                  <span className="font-display font-bold text-emerald-300 tabular-nums">
                    تطابق {matchScore}%
                  </span>
                )}
              </div>
            )}

            {/* Single Clean Control Row */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={toggleMp4Play}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white px-3.5 text-xs font-bold text-slate-950 transition hover:bg-white/90"
                >
                  {isVideoPlaying ? <Pause className="size-3.5" /> : <Play className="size-3.5 fill-current" />}
                  <span>{isVideoPlaying ? "إيقاف" : "تشغيل"}</span>
                </button>

                <button
                  type="button"
                  disabled={activeLineIdx <= 0}
                  onClick={() => {
                    const prevIdx = Math.max(0, activeLineIdx - 1);
                    const target = clip.lines[prevIdx]?.startSec ?? clipStartSec;
                    seekAndOptionallyPlay(target, true);
                  }}
                  aria-label="السطر السابق"
                  className="grid size-9 place-items-center rounded-xl bg-white/10 text-white transition hover:bg-white/20 disabled:opacity-35"
                >
                  <SkipForward className="size-4" />
                </button>

                <button
                  type="button"
                  disabled={activeLineIdx >= clip.lines.length - 1}
                  onClick={() => {
                    const nextIdx = Math.min(clip.lines.length - 1, activeLineIdx + 1);
                    const target = clip.lines[nextIdx]?.startSec ?? clipStartSec;
                    seekAndOptionallyPlay(target, true);
                  }}
                  aria-label="السطر التالي"
                  className="grid size-9 place-items-center rounded-xl bg-white/10 text-white transition hover:bg-white/20 disabled:opacity-35"
                >
                  <SkipBack className="size-4" />
                </button>

                <button
                  type="button"
                  onClick={() => seekAndOptionallyPlay(clipStartSec, true)}
                  aria-label="إعادة المشهد"
                  className="grid size-9 place-items-center rounded-xl bg-white/10 text-white transition hover:bg-white/20"
                >
                  <RotateCcw className="size-4" />
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleListenClearLine(activeLineIdx)}
                  aria-label="استماع واضح للسطر"
                  title="استماع واضح للسطر"
                  className={cn(
                    "grid size-9 place-items-center rounded-xl transition",
                    isTtsPlaying ? "bg-white text-slate-950" : "bg-white/10 text-white hover:bg-white/20",
                  )}
                >
                  <Volume2 className="size-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  aria-label={muted ? "إلغاء الكتم" : "كتم الفيديو"}
                  className="grid size-9 place-items-center rounded-xl bg-white/10 text-white transition hover:bg-white/20"
                >
                  {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
                </button>

                <button
                  type="button"
                  onClick={() => setSpeed((s) => (s === 1 ? 0.75 : 1))}
                  dir="ltr"
                  className="font-display inline-flex h-9 items-center gap-1 rounded-xl bg-white/10 px-2.5 text-[11px] font-bold text-white transition hover:bg-white/20"
                >
                  <Gauge className="size-3.5" />
                  {speed}x
                </button>

                <button
                  type="button"
                  onClick={() => setShowAr((v) => !v)}
                  className={cn(
                    "inline-flex h-9 items-center gap-1 rounded-xl px-2.5 text-[11px] font-bold transition",
                    showAr ? "bg-white text-slate-950" : "bg-white/10 text-white/75",
                  )}
                >
                  <Languages className="size-3.5" />
                  <span>ترجمة</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowPron((v) => !v)}
                  className={cn(
                    "inline-flex h-9 items-center gap-1 rounded-xl px-2.5 text-[11px] font-bold transition",
                    showPron ? "bg-white text-slate-950" : "bg-white/10 text-white/75",
                  )}
                >
                  <Captions className="size-3.5" />
                  <span>نطق</span>
                </button>

                <button
                  type="button"
                  onClick={handlePracticeMic}
                  aria-label="تحدث للتدريب"
                  className={cn(
                    "grid size-9 place-items-center rounded-xl transition",
                    isRecording ? "bg-red-500 text-white" : "bg-white/10 text-white hover:bg-white/20",
                  )}
                >
                  {isRecording ? <MicOff className="size-4" /> : <Mic className="size-4" />}
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Calm Secondary Drawer Below: Lines vs Key Vocab */}
      <section className="surface mt-4 overflow-hidden rounded-2xl">
        <div className="flex border-b border-border/70 p-1.5">
          <button
            type="button"
            onClick={() => setSecondaryTab("lines")}
            className={cn(
              "flex-1 rounded-xl py-2 text-xs font-bold transition",
              secondaryTab === "lines"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            جمل المشهد ({clip.lines.length})
          </button>
          <button
            type="button"
            onClick={() => setSecondaryTab("vocab")}
            className={cn(
              "flex-1 rounded-xl py-2 text-xs font-bold transition",
              secondaryTab === "vocab"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            كلمات مهمة ({clip.keyVocab.length})
          </button>
        </div>

        {secondaryTab === "lines" ? (
          <div className="divide-y divide-border/60">
            {clip.lines.map((line: MovieLine, idx: number) => {
              const isActive = idx === activeLineIdx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    const target = line.startSec ?? clipStartSec;
                    seekAndOptionallyPlay(target, true);
                  }}
                  className={cn(
                    "flex w-full items-start gap-3 px-4 py-3 text-right transition hover:bg-muted/50",
                    isActive && "bg-primary/8",
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg text-xs font-bold tabular-nums",
                      isActive ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                    )}
                  >
                    {idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p dir="ltr" className="text-left text-xs font-bold text-foreground sm:text-sm">
                      {line.en}
                    </p>
                    {showAr && (
                      <p dir="auto" className="mt-0.5 text-xs text-muted-foreground">{line.ar}</p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        ) : clip.keyVocab.length === 0 ? (
          <p className="p-5 text-center text-xs text-muted-foreground">
            جميع كلمات هذا المشهد واضحة وبسيطة.
          </p>
        ) : (
          <div className="divide-y divide-border/60">
            {clip.keyVocab.map((v: MovieVocabItem) => (
              <div key={v.word} className="flex items-center justify-between gap-3 px-4 py-3">
                <button
                  type="button"
                  onClick={async () => {
                    stopTtsAudio();
                    const t = ++playTokenRef.current;
                    await playOneLineTts(
                      { speaker: clip.speaker, en: v.word, ar: v.meaningAr, pron: v.pron },
                      activeLineIdx,
                      speed,
                      t,
                    );
                    if (playTokenRef.current === t) {
                      setTtsLineIdx(null);
                      setTtsWordIdx(-1);
                    }
                  }}
                  className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground"
                  aria-label={`نطق ${v.word}`}
                >
                  <Volume2 className="size-4" />
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span dir="ltr" className="font-display text-sm font-bold text-foreground">
                      {v.word}
                    </span>
                    <span dir="auto" className="text-xs font-semibold text-primary">
                      {v.meaningAr || v.pron}
                    </span>
                  </div>
                </div>
                <MarkDifficultButton
                  size="sm"
                  item={{
                    id: `movie-${clip.id}-${v.word}`,
                    kind: "word",
                    target: v.word,
                    meaningAr: v.meaningAr || v.pron,
                    pron: v.pron,
                    lang: "en",
                    sourceType: "story",
                    sourceLabelAr: `فيلم: ${clip.movieTitleAr}`,
                    sourceUrl: `/movies/${clip.id}`,
                    exampleEn: v.exampleEn,
                  }}
                />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Prev / Next Scene */}
      <nav aria-label="التنقل بين المشاهد" className="mt-5 flex items-center justify-between gap-3">
        {clip.prevId ? (
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(`/movies/${clip.prevId}`)}
            className="h-10 rounded-xl px-4 text-xs font-semibold"
          >
            <ChevronRight className="size-4" />
            <span>السابق</span>
          </Button>
        ) : (
          <span />
        )}

        <Button asChild variant="ghost" size="sm" className="h-10 rounded-xl text-xs">
          <Link to="/movies">الكل</Link>
        </Button>

        {clip.nextId ? (
          <Button
            size="sm"
            onClick={() => navigate(`/movies/${clip.nextId}`)}
            className="h-10 rounded-xl px-4 text-xs font-semibold"
          >
            <span>التالي</span>
            <ChevronLeft className="size-4" />
          </Button>
        ) : (
          <span />
        )}
      </nav>
    </main>
  );
}
