import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  HelpCircle,
  Lock,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  StickyNote,
  Trash2,
  Youtube,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { SupervisorDashboardSheet } from "../components/youtube/SupervisorDashboardSheet";
import { VideoQuizBuilder } from "../components/youtube/VideoQuizBuilder";
import {
  YoutubeCoursesGuard,
  useYoutubeCoursesAccess,
} from "../components/youtube/YoutubeCoursesGuard";
import {
  addYoutubeNote,
  deleteYoutubeNote,
  formatYtCount,
  formatYtDateAr,
  markYoutubeVideoWatched,
  mergeYoutubeCatalog,
  setYoutubeLastWatched,
  toggleYoutubeListItem,
  useYoutubeCoursesCatalog,
} from "../data/youtubeCoursesData";
import {
  formatCheckpointTime,
  markQuestionPassed,
  resetVideoQuizProgressLocal,
  sortQuizQuestions,
  useChannelCustomVideos,
  useChannelQuizzes,
  usePassedQuizQuestions,
  type YoutubeQuizQuestion,
} from "../lib/youtubeQuizStore";
import { cn } from "../lib/utils";

type PlayerTab = "playlist" | "questions" | "notes";

interface YTPlayerInstance {
  getCurrentTime?: () => number;
  getDuration?: () => number;
  pauseVideo?: () => void;
  playVideo?: () => void;
  seekTo?: (seconds: number, allowSeekAhead?: boolean) => void;
  destroy?: () => void;
}

interface YTGlobal {
  Player: new (
    element: HTMLElement | string,
    options: {
      videoId: string;
      host?: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: () => void;
        onStateChange?: (e: { data: number }) => void;
      };
    },
  ) => YTPlayerInstance;
  PlayerState?: { ENDED: number; PLAYING: number; PAUSED: number };
}

declare global {
  interface Window {
    YT?: YTGlobal;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<YTGlobal | null> | null = null;
function loadYouTubeIframeApi(): Promise<YTGlobal | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (window.YT && typeof window.YT.Player === "function") {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) return ytApiPromise;
  ytApiPromise = new Promise((resolve) => {
    const prev = window.onYouTubeIframeAPIReady;
    const timer = window.setTimeout(() => resolve(window.YT ?? null), 5000);
    window.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timer);
      if (typeof prev === "function") prev();
      resolve(window.YT ?? null);
    };
    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const s = document.createElement("script");
      s.src = "https://www.youtube.com/iframe_api";
      s.async = true;
      s.onerror = () => {
        window.clearTimeout(timer);
        resolve(null);
      };
      document.head.appendChild(s);
    }
  });
  return ytApiPromise;
}

export function YoutubeVideoPlayerPage() {
  return (
    <YoutubeCoursesGuard>
      <YoutubeVideoPlayerInner />
    </YoutubeCoursesGuard>
  );
}

function YoutubeVideoPlayerInner() {
  const { videoId } = useParams<{ videoId: string }>();
  const navigate = useNavigate();
  const { channel, videos: feedVideos, saved } = useYoutubeCoursesCatalog();
  const { isDev, canManageChannel } = useYoutubeCoursesAccess(channel.id);
  const { customVideos } = useChannelCustomVideos(channel.id);
  const { quizzes } = useChannelQuizzes(channel.id);

  const videos = useMemo(
    () => mergeYoutubeCatalog(feedVideos, customVideos),
    [feedVideos, customVideos],
  );

  const currentIdx = useMemo(() => {
    const i = videos.findIndex((v) => v.id === videoId);
    return i >= 0 ? i : 0;
  }, [videos, videoId]);

  const video = videos[currentIdx] ?? null;
  const prevVideo = currentIdx > 0 ? videos[currentIdx - 1] : null;
  const nextVideo = currentIdx < videos.length - 1 ? videos[currentIdx + 1] : null;

  const passedIds = usePassedQuizQuestions(video?.id);
  const questions = useMemo(
    () => sortQuizQuestions(video ? (quizzes[video.id] ?? []) : []),
    [quizzes, video],
  );
  const requiredQuestions = useMemo(
    () => questions.filter((q) => q.required !== false),
    [questions],
  );
  const unansweredRequired = useMemo(
    () => requiredQuestions.filter((q) => !passedIds.includes(q.id)),
    [requiredQuestions, passedIds],
  );
  const hasLockedQuiz = unansweredRequired.length > 0;

  const [tab, setTab] = useState<PlayerTab>("playlist");
  const [portraitMode, setPortraitMode] = useState(false);
  const [noteInput, setNoteInput] = useState("");
  const [dashboardOpen, setDashboardOpen] = useState(false);
  const [studentPreview, setStudentPreview] = useState(false);
  const [currentSecond, setCurrentSecond] = useState(0);

  // Active blocking question overlay
  const [activeQuestion, setActiveQuestion] = useState<YoutubeQuizQuestion | null>(null);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [answerState, setAnswerState] = useState<"idle" | "wrong" | "correct">("idle");
  const [ytApiFailed, setYtApiFailed] = useState(false);

  const playerHostRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const activeQuestionRef = useRef<YoutubeQuizQuestion | null>(null);
  const unansweredRef = useRef<YoutubeQuizQuestion[]>([]);
  const bypassGateRef = useRef(false);

  const isGatingActive = !canManageChannel || studentPreview;
  activeQuestionRef.current = activeQuestion;
  unansweredRef.current = unansweredRequired;
  bypassGateRef.current = !isGatingActive;

  useEffect(() => {
    if (video?.id) {
      setYoutubeLastWatched(video.id);
      setActiveQuestion(null);
      setSelectedOpt(null);
      setAnswerState("idle");
      setCurrentSecond(0);
    }
  }, [video?.id]);

  // Immediately lock video before playback starts if there is a start question (atSecond === 0)
  useEffect(() => {
    if (!isGatingActive || activeQuestion) return;
    const startQ = unansweredRequired.find((q) => q.atSecond === 0);
    if (startQ) {
      setActiveQuestion(startQ);
      setSelectedOpt(null);
      setAnswerState("idle");
      try {
        playerRef.current?.pauseVideo?.();
      } catch {
        // ignore
      }
    }
  }, [isGatingActive, unansweredRequired, activeQuestion]);

  // Initialize YouTube IFrame API player for pause / seek-back / checkpoint gating
  useEffect(() => {
    if (!video?.id) return;
    let cancelled = false;
    let pollTimer: number | null = null;

    const mountPlayer = async () => {
      const YT = await loadYouTubeIframeApi();
      if (cancelled) return;
      if (!YT || !playerHostRef.current) {
        setYtApiFailed(true);
        return;
      }
      setYtApiFailed(false);

      // Clear previous iframe container safely
      playerHostRef.current.innerHTML = "";
      const mountNode = document.createElement("div");
      mountNode.className = "size-full";
      playerHostRef.current.appendChild(mountNode);

      try {
        playerRef.current = new YT.Player(mountNode, {
          videoId: video.id,
          host: "https://www.youtube-nocookie.com",
          playerVars: {
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            enablejsapi: 1,
            origin: window.location.origin,
          },
          events: {
            onStateChange: (ev) => {
              // 0 === ENDED
              if (ev.data === 0 && !bypassGateRef.current) {
                const pendingEnd = unansweredRef.current.find(
                  (q) => q.atSecond === -1 || q.atSecond >= 0,
                );
                if (pendingEnd) {
                  setActiveQuestion(pendingEnd);
                  setSelectedOpt(null);
                  setAnswerState("idle");
                }
              }
              // 1 === PLAYING: ensure start question hasn't been bypassed
              if (ev.data === 1 && !bypassGateRef.current && activeQuestionRef.current) {
                try {
                  playerRef.current?.pauseVideo?.();
                } catch {
                  // ignore
                }
              }
            },
          },
        });
      } catch {
        setYtApiFailed(true);
        return;
      }

      // Lightweight local checkpoint poll (0 Firestore reads/writes)
      pollTimer = window.setInterval(() => {
        const p = playerRef.current;
        if (!p || typeof p.getCurrentTime !== "function") return;
        let t = 0;
        try {
          t = p.getCurrentTime() || 0;
        } catch {
          return;
        }
        setCurrentSecond(t);

        if (bypassGateRef.current || activeQuestionRef.current) return;

        // Check earliest unanswered timed checkpoint that has been reached or scrubbed past
        const due = unansweredRef.current.find(
          (q) => q.atSecond >= 0 && t >= Math.max(0.2, q.atSecond),
        );
        if (due) {
          try {
            p.pauseVideo?.();
            if (due.atSecond >= 0 && t > due.atSecond + 1.2) {
              p.seekTo?.(due.atSecond, true);
            }
          } catch {
            // ignore
          }
          setActiveQuestion(due);
          setSelectedOpt(null);
          setAnswerState("idle");
        }
      }, 450);
    };

    void mountPlayer();

    return () => {
      cancelled = true;
      if (pollTimer !== null) window.clearInterval(pollTimer);
      try {
        playerRef.current?.destroy?.();
      } catch {
        // ignore
      }
      playerRef.current = null;
    };
  }, [video?.id]);

  const handleOpenPendingQuiz = useCallback(() => {
    const nextQ = unansweredRequired[0] ?? questions[0];
    if (!nextQ) return;
    try {
      playerRef.current?.pauseVideo?.();
    } catch {
      // ignore
    }
    setActiveQuestion(nextQ);
    setSelectedOpt(null);
    setAnswerState("idle");
  }, [unansweredRequired, questions]);

  const handleSelectOption = async (optIndex: number) => {
    if (!activeQuestion || !video || answerState === "correct") return;
    setSelectedOpt(optIndex);

    if (optIndex === activeQuestion.correctIndex) {
      setAnswerState("correct");
      await markQuestionPassed({
        channelId: channel.id,
        videoId: video.id,
        questionId: activeQuestion.id,
      });

      window.setTimeout(() => {
        // Check if another question is due at the same checkpoint (e.g. another start or end question)
        const remainingSameSpot = unansweredRequired.filter(
          (q) => q.id !== activeQuestion.id && q.atSecond === activeQuestion.atSecond,
        );
        if (remainingSameSpot.length > 0) {
          setActiveQuestion(remainingSameSpot[0]);
          setSelectedOpt(null);
          setAnswerState("idle");
        } else {
          setActiveQuestion(null);
          setSelectedOpt(null);
          setAnswerState("idle");
          try {
            playerRef.current?.playVideo?.();
          } catch {
            // ignore
          }
        }
      }, 650);
    } else {
      setAnswerState("wrong");
    }
  };

  if (!video) {
    return (
      <main
        dir="rtl"
        className="mx-auto flex min-h-[70dvh] max-w-md flex-col items-center justify-center px-5 text-center"
      >
        <Youtube className="size-10 text-[#B86A3D]" />
        <p className="mt-3 font-display text-base font-extrabold">المقطع غير موجود</p>
        <Link
          to="/youtube-videos"
          className="mt-4 inline-flex h-10 items-center rounded-full bg-[#231914] px-5 text-xs font-extrabold text-[#FAF4EC]"
        >
          العودة لمقاطع يوتيوب
        </Link>
      </main>
    );
  }

  const isWatched = saved.watchedIds.includes(video.id);
  const isSaved = saved.watchLater.includes(video.id) || saved.favorites.includes(video.id);
  const videoNotes = saved.notes.filter((n) => n.videoId === video.id);
  const embedSrc = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.id)}?rel=0&modestbranding=1&playsinline=1&enablejsapi=1`;

  const handleToggleComplete = () => {
    if (!isWatched && isGatingActive && hasLockedQuiz) {
      toast.warning("أجب عن الأسئلة الإلزامية أولاً لإكمال المقطع.");
      handleOpenPendingQuiz();
      return;
    }
    markYoutubeVideoWatched(video.id, !isWatched);
    toast.success(!isWatched ? "تم تحديد المقطع كمُكتمل" : "أُزيل التحديد");
  };

  const handleNextVideo = () => {
    if (!nextVideo) return;
    if (isGatingActive && hasLockedQuiz) {
      toast.warning("أجب عن الأسئلة الإلزامية أولاً للانتقال للمقطع التالي.");
      handleOpenPendingQuiz();
      return;
    }
    navigate(`/youtube-videos/${nextVideo.id}`);
  };

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteInput.trim()) return;
    addYoutubeNote(video.id, noteInput);
    setNoteInput("");
    toast.success("تم حفظ الملاحظة");
  };

  const handleToggleSave = () => {
    if (isSaved) {
      if (saved.watchLater.includes(video.id)) toggleYoutubeListItem("watchLater", video.id);
      if (saved.favorites.includes(video.id)) toggleYoutubeListItem("favorites", video.id);
      toast.success("أُزيل من المحفوظات");
    } else {
      toggleYoutubeListItem("watchLater", video.id);
      toast.success("تم الحفظ في المحفوظات");
    }
  };

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#F6EFE6] text-[#231914] dark:bg-[#140E0A] dark:text-[#FAF4EC]"
    >
      <main className="mx-auto w-full max-w-3xl px-4 pb-16 pt-4 sm:px-6 sm:pt-6">
        {/* Clean Minimal Top Bar */}
        <header className="mb-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => navigate("/youtube-videos")}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#E2D4C3] bg-white px-4 text-xs font-extrabold transition hover:bg-[#FAF4EC] active:scale-95 dark:border-[#3A2B22] dark:bg-[#231914]"
          >
            <ArrowRight className="size-4" />
            <span>الفيديوهات</span>
          </button>

          <div className="flex items-center gap-1.5">
            {canManageChannel && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const next = !studentPreview;
                    setStudentPreview(next);
                    if (!next) setActiveQuestion(null);
                    toast.info(
                      next
                        ? "تم تفعيل معاينة الطالب (الأسئلة تقفل الفيديو الآن)"
                        : "عدت لوضع المشرف",
                    );
                  }}
                  className={cn(
                    "inline-flex h-9 items-center gap-1 rounded-full border px-3 text-[11px] font-bold transition",
                    studentPreview
                      ? "border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300"
                      : "border-[#E2D4C3] bg-white dark:border-[#3A2B22] dark:bg-[#231914]",
                  )}
                >
                  <ShieldCheck className="size-3.5" />
                  <span>{studentPreview ? "إنهاء المعاينة" : "معاينة كطالب"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDashboardOpen(true)}
                  className="inline-flex h-9 items-center gap-1 rounded-full bg-[#231914] px-3 text-[11px] font-extrabold text-[#FAF4EC] transition hover:opacity-92 active:scale-95 dark:bg-[#B86A3D]"
                >
                  <SlidersHorizontal className="size-3.5" />
                  <span>لوحة المشرف ({questions.length})</span>
                </button>
              </>
            )}

            {video.isShort && (
              <button
                type="button"
                onClick={() => setPortraitMode((v) => !v)}
                aria-label="تبديل أبعاد المشغّل"
                className="grid size-9 place-items-center rounded-full border border-[#E2D4C3] bg-white dark:border-[#3A2B22] dark:bg-[#231914]"
              >
                {portraitMode ? <Maximize2 className="size-4" /> : <Minimize2 className="size-4" />}
              </button>
            )}

            <a
              href={video.watchUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="فتح في يوتيوب"
              className="grid size-9 place-items-center rounded-full bg-[#CC2929] text-white"
            >
              <ExternalLink className="size-4" />
            </a>
          </div>
        </header>

        {/* Player Frame with Mandatory Quiz Lock Overlay */}
        <section className="relative overflow-hidden rounded-[24px] border border-[#3E2C22] bg-black shadow-[0_20px_42px_-24px_rgba(20,12,8,0.8)]">
          <div
            className={cn(
              "relative mx-auto w-full bg-black",
              portraitMode && video.isShort ? "max-w-[340px] aspect-[9/16]" : "aspect-video",
            )}
          >
            <div ref={playerHostRef} className="size-full" />
            {ytApiFailed && (
              <iframe
                key={video.id}
                src={embedSrc}
                title={video.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
                className="absolute inset-0 size-full border-0"
              />
            )}

            {/* BLOCKING QUIZ OVERLAY */}
            {activeQuestion && (
              <div
                dir="rtl"
                className="absolute inset-0 z-30 flex items-center justify-center bg-[#140E0A]/92 p-4 backdrop-blur-md"
              >
                <div className="max-h-full w-full max-w-md overflow-y-auto rounded-3xl border border-[#B86A3D]/40 bg-[#FCF8F3] p-5 text-[#231914] shadow-2xl dark:bg-[#211813] dark:text-[#FAF4EC]">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-[11px] font-extrabold text-amber-800 dark:text-amber-300">
                      <Lock className="size-3" />
                      <span>أجب لمتابعة الفيديو</span>
                    </span>
                    <span className="text-[11px] font-bold text-muted-foreground tabular-nums">
                      {formatCheckpointTime(activeQuestion.atSecond)}
                    </span>
                  </div>

                  <h3 className="font-display text-[15px] font-extrabold leading-relaxed sm:text-base">
                    {activeQuestion.text}
                  </h3>

                  <div className="mt-4 space-y-2">
                    {activeQuestion.options.map((opt, idx) => {
                      const isPicked = selectedOpt === idx;
                      const isRight = answerState === "correct" && isPicked;
                      const isWrong = answerState === "wrong" && isPicked;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => void handleSelectOption(idx)}
                          className={cn(
                            "flex w-full items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-right text-xs font-bold transition active:scale-[0.99]",
                            isRight
                              ? "border-emerald-600 bg-emerald-500/15 text-emerald-800 dark:text-emerald-300"
                              : isWrong
                                ? "border-rose-500 bg-rose-500/12 text-rose-700 dark:text-rose-300"
                                : "border-[#E2D4C3] bg-white hover:border-[#B86A3D] dark:border-[#3A2B22] dark:bg-[#2B1F19]",
                          )}
                        >
                          <span>{opt}</span>
                          {isRight && <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />}
                        </button>
                      );
                    })}
                  </div>

                  {answerState === "wrong" && (
                    <div className="mt-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
                      إجابة غير صحيحة — حاول مرة أخرى.
                      {activeQuestion.explanation && (
                        <p className="mt-1 font-normal text-[#5E493C] dark:text-[#E5D2BE]">
                          تلميح: {activeQuestion.explanation}
                        </p>
                      )}
                    </div>
                  )}

                  {answerState === "correct" && (
                    <p className="mt-3 text-center text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                      أحسنت! جارٍ متابعة الفيديو...
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Clean Quiz Checkpoint Strip (only shown when video has questions) */}
        {questions.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl border border-[#E6D9C9] bg-[#FCF8F3] px-3.5 py-2.5 dark:border-[#33251D] dark:bg-[#1E1612]">
            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#7D6655] dark:text-[#C5AE98]">
              <HelpCircle className="size-3.5 text-[#B86A3D]" />
              <span>نقاط الأسئلة:</span>
            </span>
            {questions.map((q, idx) => {
              const solved = passedIds.includes(q.id);
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    if (canManageChannel && !studentPreview) {
                      setDashboardOpen(true);
                    } else if (!solved) {
                      try {
                        playerRef.current?.pauseVideo?.();
                      } catch {
                        // ignore
                      }
                      setActiveQuestion(q);
                      setSelectedOpt(null);
                      setAnswerState("idle");
                    }
                  }}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition",
                    solved
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      : "bg-amber-500/15 text-amber-800 hover:bg-amber-500/25 dark:text-amber-300",
                  )}
                >
                  {solved ? (
                    <CheckCircle2 className="size-3" />
                  ) : (
                    <Lock className="size-3" />
                  )}
                  <span>
                    س{idx + 1} · {formatCheckpointTime(q.atSecond)}
                  </span>
                </button>
              );
            })}
            {studentPreview && canManageChannel && passedIds.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  resetVideoQuizProgressLocal(video.id);
                  toast.info("تمت إعادة ضبط الإجابات محلياً للمعاينة");
                }}
                className="mr-auto inline-flex items-center gap-1 text-[11px] font-bold text-[#9E522B] hover:underline"
              >
                <RotateCcw className="size-3" />
                <span>إعادة الاختبار</span>
              </button>
            )}
          </div>
        )}

        {/* Video Details & Primary Actions */}
        <section className="mt-4 rounded-3xl border border-[#E6D9C9] bg-[#FCF8F3] p-4 sm:p-5 dark:border-[#33251D] dark:bg-[#1E1612]">
          <p className="text-[11px] font-bold text-[#9E522B] dark:text-[#E5B885]">
            المقطع {currentIdx + 1} من {videos.length} · {channel.name}
          </p>
          <h1 className="mt-1 font-display text-lg font-extrabold leading-snug sm:text-xl">
            {video.title}
          </h1>

          <div className="mt-2 flex flex-wrap items-center gap-3 text-[11.5px] font-medium text-[#7D6655] tabular-nums dark:text-[#C5AE98]">
            {video.views > 0 && (
              <span className="inline-flex items-center gap-1">
                <Eye className="size-3.5" />
                {formatYtCount(video.views)} مشاهدة
              </span>
            )}
            {video.publishedAt && <span>{formatYtDateAr(video.publishedAt)}</span>}
          </div>

          {video.description && (
            <p className="mt-3 text-xs leading-relaxed text-[#5E493C] dark:text-[#D9C7B4]">
              {video.description}
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#EEE3D6] pt-3.5 dark:border-[#2E2119]">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleToggleComplete}
                className={cn(
                  "inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-extrabold transition active:scale-95",
                  isWatched
                    ? "bg-emerald-600 text-white"
                    : hasLockedQuiz && isGatingActive
                      ? "bg-amber-600 text-white"
                      : "bg-[#231914] text-[#FAF4EC] dark:bg-[#B86A3D]",
                )}
              >
                {isWatched ? (
                  <CheckCircle2 className="size-4" />
                ) : hasLockedQuiz && isGatingActive ? (
                  <Lock className="size-4" />
                ) : (
                  <CheckCircle2 className="size-4" />
                )}
                <span>
                  {isWatched
                    ? "مُكتمل"
                    : hasLockedQuiz && isGatingActive
                      ? `أجب عن الأسئلة (${unansweredRequired.length})`
                      : "تحديد كمُكتمل"}
                </span>
              </button>

              <button
                type="button"
                onClick={handleToggleSave}
                className={cn(
                  "inline-flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold transition",
                  isSaved
                    ? "border-[#B86A3D] bg-[#B86A3D]/12 text-[#9E522B] dark:text-[#E5B885]"
                    : "border-[#E2D4C3] bg-white dark:border-[#3A2B22] dark:bg-[#2A1E18]",
                )}
              >
                <Bookmark className={cn("size-4", isSaved && "fill-current")} />
                <span>{isSaved ? "محفوظ" : "حفظ"}</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={!prevVideo}
                onClick={() => prevVideo && navigate(`/youtube-videos/${prevVideo.id}`)}
                className="inline-flex h-9 items-center gap-1 rounded-full border border-[#E2D4C3] bg-white px-3 text-xs font-bold disabled:opacity-40 dark:border-[#3A2B22] dark:bg-[#2A1E18]"
              >
                <ArrowRight className="size-3.5" />
                <span>السابق</span>
              </button>
              <button
                type="button"
                disabled={!nextVideo}
                onClick={handleNextVideo}
                className={cn(
                  "inline-flex h-9 items-center gap-1 rounded-full px-3.5 text-xs font-extrabold disabled:opacity-40",
                  hasLockedQuiz && isGatingActive
                    ? "bg-amber-600/90 text-white"
                    : "bg-[#231914] text-[#FAF4EC] dark:bg-[#B86A3D]",
                )}
              >
                {hasLockedQuiz && isGatingActive && <Lock className="size-3" />}
                <span>التالي</span>
                <ArrowLeft className="size-3.5" />
              </button>
            </div>
          </div>
        </section>

        {/* Clean 3-Tab Panel */}
        <div className="mt-5 flex items-center gap-1 rounded-full border border-[#E6D9C9] bg-white p-1 dark:border-[#33251D] dark:bg-[#1E1612]">
          {(
            [
              { id: "playlist", label: `المقاطع (${videos.length})`, icon: Play },
              { id: "questions", label: `الأسئلة (${questions.length})`, icon: HelpCircle },
              { id: "notes", label: `ملاحظاتي (${videoNotes.length})`, icon: StickyNote },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={cn(
                  "flex flex-1 items-center justify-center gap-1.5 rounded-full py-2 text-xs font-extrabold transition",
                  tab === t.id
                    ? "bg-[#231914] text-[#FAF4EC] dark:bg-[#B86A3D] dark:text-white"
                    : "text-[#7A6353] dark:text-[#C5AE98]",
                )}
              >
                <Icon className="size-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <section className="mt-4">
          {tab === "playlist" && (
            <div className="space-y-2">
              {videos.map((item) => {
                const active = item.id === video.id;
                const watched = saved.watchedIds.includes(item.id);
                const qCount = quizzes[item.id]?.length ?? 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(`/youtube-videos/${item.id}`)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-2xl border p-2.5 text-right transition",
                      active
                        ? "border-[#B86A3D] bg-[#F3E6D8] dark:bg-[#2C1F17]"
                        : "border-[#E9DCCB] bg-[#FCF8F3] hover:border-[#C9A98A] dark:border-[#34251C] dark:bg-[#1E1612]",
                    )}
                  >
                    <div className="relative h-13 w-22 shrink-0 overflow-hidden rounded-xl bg-[#231914]">
                      <img
                        src={item.thumbnailUrl}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="size-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-1 text-[13px] font-extrabold">{item.title}</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                        {item.views > 0 ? `${formatYtCount(item.views)} مشاهدة` : item.isShort ? "مقطع قصير" : "فيديو"}
                        {qCount > 0 ? ` · ${qCount} ${qCount === 1 ? "سؤال" : "أسئلة"}` : ""}
                      </p>
                    </div>
                    {watched && <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />}
                  </button>
                );
              })}
            </div>
          )}

          {tab === "questions" && (
            <div className="space-y-3">
              {canManageChannel && !studentPreview ? (
                <div className="rounded-3xl border border-[#E6D9C9] bg-[#FCF8F3] p-4 dark:border-[#33251D] dark:bg-[#1E1612]">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#EEE3D6] pb-3 dark:border-[#2E2119]">
                    <div className="flex items-center gap-2">
                      <span className="grid size-8 place-items-center rounded-xl bg-[#B86A3D]/12 text-[#9E522B] dark:text-[#E5B885]">
                        <HelpCircle className="size-4" />
                      </span>
                      <div>
                        <p className="text-xs font-extrabold">إدارة أسئلة المقطع</p>
                        <p className="text-[10.5px] text-muted-foreground">
                          أضف وعدّل الأسئلة مباشرة أثناء تشغيل الفيديو
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDashboardOpen(true)}
                      className="inline-flex h-8 items-center gap-1 rounded-full border border-[#DFCEBA] bg-white px-3 text-[11px] font-bold text-[#4A382C] hover:border-[#B86A3D] dark:border-[#3A2B22] dark:bg-[#231914] dark:text-[#E9DACB]"
                    >
                      <SlidersHorizontal className="size-3" />
                      <span>كل المقاطع</span>
                    </button>
                  </div>

                  <VideoQuizBuilder
                    key={video.id}
                    channelId={channel.id}
                    videoId={video.id}
                    initialQuestions={questions}
                    currentPlayerSecond={currentSecond}
                    autoOpenFormWhenEmpty
                    onPreviewQuestion={(q) => {
                      try {
                        playerRef.current?.pauseVideo?.();
                      } catch {
                        // ignore
                      }
                      setActiveQuestion(q);
                      setSelectedOpt(null);
                      setAnswerState("idle");
                    }}
                  />
                </div>
              ) : questions.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#DFCEBA] bg-white p-8 text-center text-xs text-muted-foreground dark:border-[#3A2B22] dark:bg-[#1E1612]">
                  لا توجد أسئلة مضافة لهذا المقطع بعد.
                </div>
              ) : (
                questions.map((q, idx) => {
                  const solved = passedIds.includes(q.id);
                  return (
                    <div
                      key={q.id}
                      className="rounded-2xl border border-[#E6D9C9] bg-[#FCF8F3] p-4 dark:border-[#33251D] dark:bg-[#1E1612]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#B86A3D]/12 px-2.5 py-0.5 text-[10.5px] font-bold text-[#9E522B] dark:text-[#E5B885]">
                          <Clock className="size-3" />
                          {formatCheckpointTime(q.atSecond)}
                        </span>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 text-[11px] font-bold",
                            solved ? "text-emerald-600" : "text-amber-700 dark:text-amber-300",
                          )}
                        >
                          {solved ? (
                            <>
                              <CheckCircle2 className="size-3.5" />
                              <span>تمت الإجابة</span>
                            </>
                          ) : (
                            <>
                              <Lock className="size-3.5" />
                              <span>{q.required ? "إلزامي" : "اختياري"}</span>
                            </>
                          )}
                        </span>
                      </div>
                      <p className="mt-2 text-xs font-extrabold leading-relaxed">
                        {idx + 1}. {q.text}
                      </p>
                      {!solved && (
                        <button
                          type="button"
                          onClick={() => {
                            try {
                              playerRef.current?.pauseVideo?.();
                            } catch {
                              // ignore
                            }
                            setActiveQuestion(q);
                            setSelectedOpt(null);
                            setAnswerState("idle");
                          }}
                          className="mt-3 inline-flex h-8 items-center gap-1 rounded-full bg-[#231914] px-3.5 text-[11px] font-extrabold text-[#FAF4EC] dark:bg-[#B86A3D]"
                        >
                          <span>أجب الآن</span>
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {tab === "notes" && (
            <div className="space-y-3">
              <form onSubmit={handleSaveNote} className="flex gap-2">
                <input
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="اكتب ملاحظة من المقطع..."
                  className="h-11 flex-1 rounded-2xl border border-[#E2D4C3] bg-white px-4 text-xs outline-none focus:border-[#B86A3D] dark:border-[#3A2B22] dark:bg-[#1E1612]"
                />
                <button
                  type="submit"
                  aria-label="حفظ الملاحظة"
                  className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[#231914] text-[#FAF4EC] dark:bg-[#B86A3D]"
                >
                  <Send className="size-4" />
                </button>
              </form>
              {videoNotes.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-[#DFCEBA] bg-white p-6 text-center text-xs text-muted-foreground dark:border-[#3A2B22] dark:bg-[#1E1612]">
                  لا توجد ملاحظات على هذا المقطع بعد.
                </p>
              ) : (
                videoNotes.map((n) => (
                  <article
                    key={n.id}
                    className="flex items-start justify-between gap-2 rounded-2xl border border-[#E6D9C9] bg-[#FCF8F3] p-3.5 text-xs dark:border-[#33251D] dark:bg-[#1E1612]"
                  >
                    <p className="whitespace-pre-wrap leading-relaxed">{n.text}</p>
                    <button
                      type="button"
                      onClick={() => deleteYoutubeNote(n.id)}
                      aria-label="حذف الملاحظة"
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </article>
                ))
              )}
            </div>
          )}
        </section>
      </main>

      {dashboardOpen && canManageChannel && (
        <SupervisorDashboardSheet
          channel={channel}
          videos={videos}
          quizzes={quizzes}
          isDev={isDev}
          initialVideoId={video.id}
          currentPlayerSecond={currentSecond}
          onClose={() => setDashboardOpen(false)}
        />
      )}
    </div>
  );
}
