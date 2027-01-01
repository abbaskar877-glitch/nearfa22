import { useMemo, useState } from "react";
import {
  ArrowRight,
  ExternalLink,
  HelpCircle,
  Lock,
  Plus,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import type {
  YoutubeChannelProfile,
  YoutubeVideoItem,
} from "../../data/youtubeCoursesData";
import type { YoutubeQuizQuestion } from "../../lib/youtubeQuizStore";
import { VideoQuizBuilder } from "./VideoQuizBuilder";
import { cn } from "../../lib/utils";

type QuizFilter = "all" | "with_quiz" | "no_quiz";

interface SupervisorDashboardSheetProps {
  channel: YoutubeChannelProfile;
  videos: YoutubeVideoItem[];
  quizzes: Record<string, YoutubeQuizQuestion[]>;
  isDev: boolean;
  initialVideoId?: string | null;
  currentPlayerSecond?: number | null;
  onClose: () => void;
  onAddVideo?: () => void;
  onManageSupervisors?: () => void;
}

export function SupervisorDashboardSheet({
  channel,
  videos,
  quizzes,
  isDev,
  initialVideoId = null,
  currentPlayerSecond,
  onClose,
  onAddVideo,
  onManageSupervisors,
}: SupervisorDashboardSheetProps) {
  const navigate = useNavigate();
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(initialVideoId);
  const [filter, setFilter] = useState<QuizFilter>("all");
  const [search, setSearch] = useState("");

  const stats = useMemo(() => {
    let videosWithQuiz = 0;
    let totalQuestions = 0;
    let requiredQuestions = 0;
    for (const v of videos) {
      const qs = quizzes[v.id] ?? [];
      if (qs.length > 0) videosWithQuiz += 1;
      totalQuestions += qs.length;
      requiredQuestions += qs.filter((q) => q.required !== false).length;
    }
    return {
      totalVideos: videos.length,
      videosWithQuiz,
      totalQuestions,
      requiredQuestions,
    };
  }, [videos, quizzes]);

  const selectedVideo = useMemo(
    () => (selectedVideoId ? videos.find((v) => v.id === selectedVideoId) ?? null : null),
    [videos, selectedVideoId],
  );

  const filteredVideos = useMemo(() => {
    const q = search.trim().toLowerCase();
    return videos.filter((v) => {
      const count = quizzes[v.id]?.length ?? 0;
      if (filter === "with_quiz" && count === 0) return false;
      if (filter === "no_quiz" && count > 0) return false;
      if (!q) return true;
      return `${v.title} ${v.description}`.toLowerCase().includes(q);
    });
  }, [videos, quizzes, filter, search]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        dir="rtl"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[28px] border border-[#E2D4C3] bg-[#F6EFE6] text-[#231914] shadow-2xl dark:border-[#3A2B22] dark:bg-[#16100C] dark:text-[#FAF4EC] sm:rounded-[28px]"
      >
        {/* Header */}
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-[#E6D9C9] bg-[#FCF8F3] px-5 py-4 dark:border-[#2F221A] dark:bg-[#1E1612]">
          <div className="flex min-w-0 items-center gap-2.5">
            {selectedVideo ? (
              <button
                type="button"
                onClick={() => setSelectedVideoId(null)}
                aria-label="العودة لكل المقاطع"
                className="grid size-9 shrink-0 place-items-center rounded-full border border-[#E2D4C3] bg-white transition hover:bg-[#FAF4EC] dark:border-[#3A2B22] dark:bg-[#2B1F19]"
              >
                <ArrowRight className="size-4" />
              </button>
            ) : (
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#EE7341]/15 text-[#D96534] dark:text-[#F4A27B]">
                <ShieldCheck className="size-5" />
              </span>
            )}
            <div className="min-w-0">
              <h2 className="truncate font-display text-base font-extrabold">
                {selectedVideo ? "إدارة أسئلة المقطع" : "لوحة تحكم المشرف"}
              </h2>
              <p className="truncate text-[11px] font-medium text-[#7D6655] dark:text-[#C5AE98]">
                {selectedVideo ? selectedVideo.title : `${channel.name} · ${channel.handle}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="size-4.5" />
          </button>
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {selectedVideo ? (
            <div className="space-y-4">
              {/* Mini selected video header */}
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#E6D9C9] bg-white p-3 dark:border-[#33251D] dark:bg-[#1E1612]">
                <div className="flex min-w-0 items-center gap-3">
                  <img
                    src={selectedVideo.thumbnailUrl}
                    alt={selectedVideo.title}
                    referrerPolicy="no-referrer"
                    className="h-12 w-20 shrink-0 rounded-xl object-cover bg-[#231914]"
                  />
                  <div className="min-w-0">
                    <p className="line-clamp-1 text-xs font-extrabold">{selectedVideo.title}</p>
                    <p className="mt-0.5 text-[10.5px] text-muted-foreground">
                      الأسئلة الإلزامية توقف الفيديو حتى يجيب المتعلّم صح
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigate(`/youtube-videos/${selectedVideo.id}`);
                  }}
                  className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-[#DFCEBA] px-3 text-[11px] font-bold hover:border-[#EE7341] dark:border-[#3A2B22]"
                >
                  <ExternalLink className="size-3" />
                  <span>فتح</span>
                </button>
              </div>

              <VideoQuizBuilder
                key={selectedVideo.id}
                channelId={channel.id}
                videoId={selectedVideo.id}
                initialQuestions={quizzes[selectedVideo.id] ?? []}
                currentPlayerSecond={
                  selectedVideo.id === initialVideoId ? currentPlayerSecond : null
                }
                autoOpenFormWhenEmpty
              />
            </div>
          ) : (
            <div className="space-y-4">
              {/* 3 Compact KPI Tiles */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-2xl border border-[#E6D9C9] bg-[#FCF8F3] p-3 text-center dark:border-[#33251D] dark:bg-[#1E1612]">
                  <p className="font-display text-xl font-extrabold tabular-nums">
                    {stats.totalVideos}
                  </p>
                  <p className="mt-0.5 text-[10.5px] font-bold text-[#7D6655] dark:text-[#C5AE98]">
                    مقاطع القناة
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E6D9C9] bg-[#FCF8F3] p-3 text-center dark:border-[#33251D] dark:bg-[#1E1612]">
                  <p className="font-display text-xl font-extrabold text-[#EE7341] tabular-nums">
                    {stats.videosWithQuiz}
                  </p>
                  <p className="mt-0.5 text-[10.5px] font-bold text-[#7D6655] dark:text-[#C5AE98]">
                    بها اختبارات
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E6D9C9] bg-[#FCF8F3] p-3 text-center dark:border-[#33251D] dark:bg-[#1E1612]">
                  <p className="font-display text-xl font-extrabold text-amber-700 dark:text-amber-400 tabular-nums">
                    {stats.requiredQuestions}
                  </p>
                  <p className="mt-0.5 text-[10.5px] font-bold text-[#7D6655] dark:text-[#C5AE98]">
                    أسئلة إلزامية
                  </p>
                </div>
              </div>

              {/* Quick Management Actions */}
              {(onAddVideo || (isDev && onManageSupervisors)) && (
                <div className="flex flex-wrap gap-2">
                  {onAddVideo && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onAddVideo();
                      }}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#EE7341] px-4 text-xs font-extrabold text-white transition hover:bg-[#E16634]"
                    >
                      <Plus className="size-3.5" />
                      <span>إضافة مقطع جديد</span>
                    </button>
                  )}
                  {isDev && onManageSupervisors && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onManageSupervisors();
                      }}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#DFCEBA] bg-white px-4 text-xs font-bold text-[#4A382C] transition hover:border-[#EE7341] dark:border-[#3A2B22] dark:bg-[#231914] dark:text-[#E9DACB]"
                    >
                      <ShieldCheck className="size-3.5 text-[#EE7341]" />
                      <span>إدارة المشرفين</span>
                    </button>
                  )}
                </div>
              )}

              {/* Search & Quiz Status Filter */}
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-[#8C7463]" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="ابحث عن فيديو..."
                    className="h-10 w-full rounded-full border border-[#E4D6C4] bg-white pr-10 pl-4 text-xs outline-none focus:border-[#EE7341] dark:border-[#3A2B22] dark:bg-[#1E1612]"
                  />
                </div>
                <div className="flex gap-1.5">
                  {(
                    [
                      { id: "all", label: "الكل" },
                      { id: "with_quiz", label: "بها أسئلة" },
                      { id: "no_quiz", label: "بدون أسئلة" },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFilter(f.id)}
                      className={cn(
                        "rounded-full px-3 py-1.5 text-[11px] font-bold transition whitespace-nowrap",
                        filter === f.id
                          ? "bg-[#231914] text-[#FAF4EC] dark:bg-[#EE7341] dark:text-white"
                          : "border border-[#E4D6C4] bg-white text-[#5E493C] dark:border-[#3A2B22] dark:bg-[#1E1612] dark:text-[#C5AE98]",
                      )}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Videos List */}
              {filteredVideos.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#DFCEBA] bg-white p-8 text-center text-xs text-muted-foreground dark:border-[#3A2B22] dark:bg-[#1E1612]">
                  لا توجد مقاطع مطابقة للبحث.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredVideos.map((video) => {
                    const qs = quizzes[video.id] ?? [];
                    const reqCount = qs.filter((q) => q.required !== false).length;
                    return (
                      <article
                        key={video.id}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-[#E6D9C9] bg-[#FCF8F3] p-2.5 transition hover:border-[#D2AE8A] dark:border-[#33251D] dark:bg-[#1E1612] sm:p-3"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <img
                            src={video.thumbnailUrl}
                            alt={video.title}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="h-13 w-20 shrink-0 rounded-xl object-cover bg-[#231914]"
                          />
                          <div className="min-w-0">
                            <p className="line-clamp-1 text-xs font-extrabold sm:text-[13px]">
                              {video.title}
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10.5px] font-bold">
                              {qs.length > 0 ? (
                                <>
                                  <span className="inline-flex items-center gap-1 rounded-full bg-[#EE7341]/14 px-2 py-0.5 text-[#C85626] dark:text-[#F4A27B]">
                                    <HelpCircle className="size-3" />
                                    {qs.length} {qs.length === 1 ? "سؤال" : "أسئلة"}
                                  </span>
                                  {reqCount > 0 && (
                                    <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/15 px-2 py-0.5 text-amber-800 dark:text-amber-300">
                                      <Lock className="size-2.5" />
                                      {reqCount} إلزامي
                                    </span>
                                  )}
                                </>
                              ) : (
                                <span className="text-muted-foreground font-semibold">
                                  بدون أسئلة بعد
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setSelectedVideoId(video.id)}
                          className={cn(
                            "inline-flex h-9 shrink-0 items-center gap-1 rounded-full px-3.5 text-[11.5px] font-extrabold transition active:scale-95",
                            qs.length > 0
                              ? "border border-[#DFCEBA] bg-white text-[#231914] hover:border-[#EE7341] dark:border-[#3A2B22] dark:bg-[#2B1F19] dark:text-[#FAF4EC]"
                              : "bg-[#231914] text-[#FAF4EC] dark:bg-[#EE7341] dark:text-white",
                          )}
                        >
                          <span>{qs.length > 0 ? "تعديل الأسئلة" : "إضافة أسئلة"}</span>
                        </button>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
