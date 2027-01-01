import { useMemo, useState } from "react";
import {
  BadgeCheck,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  HelpCircle,
  LoaderCircle,
  MessageCircle,
  MoreHorizontal,
  Play,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  StickyNote,
  Trash2,
  UserPlus,
  X,
  Youtube,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import speakingIllustration from "../assets/images/yt_course_speaking_1798765249331.jpg";
import grammarIllustration from "../assets/images/yt_course_grammar_1798765248863.jpg";
import listeningIllustration from "../assets/images/yt_course_listening_1798765249041.jpg";
import { ChannelSupervisorsModal } from "../components/youtube/ChannelSupervisorsModal";
import { SupervisorDashboardSheet } from "../components/youtube/SupervisorDashboardSheet";
import { VideoQuizEditorModal } from "../components/youtube/VideoQuizEditorModal";
import {
  YoutubeCoursesGuard,
  useYoutubeCoursesAccess,
} from "../components/youtube/YoutubeCoursesGuard";
import {
  deleteYoutubeNote,
  formatYtCount,
  formatYtDateAr,
  mergeYoutubeCatalog,
  toggleYoutubeListItem,
  useYoutubeCoursesCatalog,
  YOUTUBE_CATEGORIES,
  type YoutubeVideoCategory,
  type YoutubeVideoItem,
} from "../data/youtubeCoursesData";
import {
  deleteChannelCustomVideo,
  saveChannelCustomVideo,
  useChannelCustomVideos,
  useChannelQuizzes,
} from "../lib/youtubeQuizStore";
import { cn } from "../lib/utils";

type ProfileTab = "courses" | "videos" | "posts";

const FOLLOW_KEY_PREFIX = "nearfa-yt-follow-v1:";

function readFollowed(channelId: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(`${FOLLOW_KEY_PREFIX}${channelId}`) === "1";
  } catch {
    return false;
  }
}

function writeFollowed(channelId: string, val: boolean): void {
  if (typeof window === "undefined") return;
  try {
    if (val) localStorage.setItem(`${FOLLOW_KEY_PREFIX}${channelId}`, "1");
    else localStorage.removeItem(`${FOLLOW_KEY_PREFIX}${channelId}`);
  } catch {
    // ignore
  }
}

interface CourseTrack {
  id: string;
  title: string;
  badge: string;
  image: string;
  videos: YoutubeVideoItem[];
}

export function YoutubeVideosPage() {
  return (
    <YoutubeCoursesGuard>
      <YoutubeVideosPageInner />
    </YoutubeCoursesGuard>
  );
}

function YoutubeVideosPageInner() {
  const navigate = useNavigate();
  const { channel, videos: feedVideos, saved, refreshing, refreshFeed } =
    useYoutubeCoursesCatalog();
  const { isDev, isSupervisor, canManageChannel } = useYoutubeCoursesAccess(channel.id);
  const { quizzes, refresh: refreshQuizzes } = useChannelQuizzes(channel.id);
  const { customVideos, refresh: refreshCustomVideos } = useChannelCustomVideos(channel.id);

  const videos = useMemo(
    () => mergeYoutubeCatalog(feedVideos, customVideos),
    [feedVideos, customVideos],
  );

  const [tab, setTab] = useState<ProfileTab>("courses");
  const [followed, setFollowed] = useState<boolean>(() => readFollowed(channel.id));
  const [category, setCategory] = useState<YoutubeVideoCategory>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [channelAvatarBroken, setChannelAvatarBroken] = useState(false);
  const [brokenThumbs, setBrokenThumbs] = useState<Record<string, boolean>>({});

  // Sheets & Modals
  const [contactOpen, setContactOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [supervisorsOpen, setSupervisorsOpen] = useState(false);
  const [dashboardOpen, setDashboardOpen] = useState(false);
  const [quizTarget, setQuizTarget] = useState<YoutubeVideoItem | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [savingVideo, setSavingVideo] = useState(false);

  // Add video form
  const [newUrl, setNewUrl] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newCat, setNewCat] = useState<Exclude<YoutubeVideoCategory, "all">>("tips");

  // Group real videos from the channel into clean structured course tracks
  const courseTracks = useMemo<CourseTrack[]>(() => {
    const speaking = videos.filter((v) => v.category === "speaking");
    const listening = videos.filter((v) => v.category === "listening");
    const vocabTips = videos.filter(
      (v) => v.category === "vocabulary" || v.category === "tips",
    );

    const tracks: CourseTrack[] = [
      {
        id: "track-speaking",
        title: "كورس تأسيس المحادثة والشادوينغ",
        badge: "الأعلى تقييماً",
        image: speakingIllustration,
        videos: speaking.length > 0 ? speaking : videos.slice(0, 2),
      },
      {
        id: "track-grammar-vocab",
        title: "المفردات والاختلافات وطرق التعلّم",
        badge: "مستوى مبتدئ",
        image: grammarIllustration,
        videos: vocabTips.length > 0 ? vocabTips : videos,
      },
      {
        id: "track-listening",
        title: "كورس الاستماع اليومي والطلاقة",
        badge: "تأسيس عملي",
        image: listeningIllustration,
        videos: listening.length > 0 ? listening : videos.slice(0, 2),
      },
    ];
    return tracks;
  }, [videos]);

  const filteredVideos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return videos.filter((v) => {
      if (category !== "all" && v.category !== category) return false;
      if (!q) return true;
      return `${v.title} ${v.description}`.toLowerCase().includes(q);
    });
  }, [videos, category, searchQuery]);

  const handleToggleFollow = () => {
    const next = !followed;
    setFollowed(next);
    writeFollowed(channel.id, next);
    toast.success(next ? `تمت متابعة ${channel.name}` : `أُلغيت متابعة ${channel.name}`);
  };

  const handleRefreshAll = async () => {
    setMoreOpen(false);
    await Promise.all([
      refreshFeed(true),
      refreshQuizzes(true),
      refreshCustomVideos(true),
    ]);
    toast.success("تم تحديث المقاطع والأسئلة");
  };

  const handleToggleSave = (video: YoutubeVideoItem) => {
    const isSaved = saved.watchLater.includes(video.id) || saved.favorites.includes(video.id);
    if (isSaved) {
      if (saved.watchLater.includes(video.id)) toggleYoutubeListItem("watchLater", video.id);
      if (saved.favorites.includes(video.id)) toggleYoutubeListItem("favorites", video.id);
      toast.success("أُزيل من المحفوظات");
    } else {
      toggleYoutubeListItem("watchLater", video.id);
      toast.success("تم الحفظ في المحفوظات");
    }
  };

  const handleAddVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingVideo(true);
    try {
      await saveChannelCustomVideo({
        channelId: channel.id,
        url: newUrl,
        title: newTitle,
        description: newDesc,
        category: newCat,
      });
      setNewUrl("");
      setNewTitle("");
      setNewDesc("");
      setAddModalOpen(false);
      toast.success("تمت إضافة المقطع للقناة بنجاح");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّرت إضافة المقطع");
    } finally {
      setSavingVideo(false);
    }
  };

  const handleDeleteCustomVideo = async (video: YoutubeVideoItem) => {
    try {
      await deleteChannelCustomVideo(channel.id, video.id);
      toast.info("تم حذف المقطع");
    } catch {
      toast.error("تعذّر حذف المقطع");
    }
  };

  const handleOpenCourseTrack = (track: CourseTrack) => {
    const target =
      track.videos.find((v) => !saved.watchedIds.includes(v.id)) ??
      track.videos[0] ??
      videos[0];
    if (target) navigate(`/youtube-videos/${target.id}`);
  };

  const totalViews = useMemo(
    () => videos.reduce((acc, v) => acc + (v.views || 0), 0),
    [videos],
  );

  const socialLinks = [
    { label: "قناة يوتيوب", url: channel.channelUrl, accent: "text-[#CC2929]" },
    channel.telegramUrl
      ? { label: "قناة تليغرام", url: channel.telegramUrl, accent: "text-sky-600 dark:text-sky-400" }
      : null,
    channel.whatsappUrl
      ? { label: "قناة واتساب", url: channel.whatsappUrl, accent: "text-emerald-600 dark:text-emerald-400" }
      : null,
    channel.instagramUrl
      ? { label: "إنستغرام", url: channel.instagramUrl, accent: "text-pink-600 dark:text-pink-400" }
      : null,
    channel.tiktokUrl
      ? { label: "تيك توك", url: channel.tiktokUrl, accent: "text-[#231914] dark:text-[#FAF4EC]" }
      : null,
  ].filter((x): x is { label: string; url: string; accent: string } => Boolean(x));

  const renderVideoCard = (video: YoutubeVideoItem) => {
    const isWatched = saved.watchedIds.includes(video.id);
    const isSaved = saved.watchLater.includes(video.id) || saved.favorites.includes(video.id);
    const qCount = quizzes[video.id]?.length ?? 0;

    return (
      <article
        key={video.id}
        className="group flex flex-col overflow-hidden rounded-[22px] border border-[#E8DAC8] bg-[#FCF8F3] transition hover:border-[#C79E7A] dark:border-[#33251D] dark:bg-[#1E1612]"
      >
        <button
          type="button"
          onClick={() => navigate(`/youtube-videos/${video.id}`)}
          className="relative aspect-video w-full overflow-hidden bg-[#231914] text-right"
        >
          {brokenThumbs[video.id] ? (
            <div className="grid size-full place-items-center bg-gradient-to-br from-[#3D291E] to-[#1E140F] text-[#F5CCA6]">
              <Youtube className="size-8 opacity-75" />
            </div>
          ) : (
            <img
              src={video.thumbnailUrl}
              alt={video.title}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setBrokenThumbs((prev) => ({ ...prev, [video.id]: true }))}
              className="size-full object-cover transition duration-300 group-hover:scale-[1.03]"
            />
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
          <span className="absolute inset-0 m-auto grid size-11 place-items-center rounded-full bg-black/55 text-white backdrop-blur-[2px] transition group-hover:scale-105 group-hover:bg-[#EE7341]">
            <Play className="size-4.5 translate-x-[-1px] fill-current" />
          </span>

          {isWatched && (
            <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10.5px] font-bold text-white shadow-sm">
              <CheckCircle2 className="size-3" />
              <span>مُكتمل</span>
            </span>
          )}

          {qCount > 0 && (
            <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-black/72 px-2.5 py-0.5 text-[10.5px] font-bold text-[#F7D7B5] backdrop-blur-[2px]">
              <HelpCircle className="size-3" />
              <span>
                {qCount} {qCount === 1 ? "سؤال" : "أسئلة"}
              </span>
            </span>
          )}
        </button>

        <div className="flex flex-1 flex-col justify-between p-3.5">
          <div>
            <button
              type="button"
              onClick={() => navigate(`/youtube-videos/${video.id}`)}
              className="w-full text-right"
            >
              <h3 className="line-clamp-2 font-display text-[14px] font-extrabold leading-snug text-[#231914] group-hover:text-[#D96534] dark:text-[#FAF4EC]">
                {video.title}
              </h3>
            </button>
            <p className="mt-1 text-[11px] font-medium text-[#7D6655] tabular-nums dark:text-[#BBA48E]">
              {video.views > 0
                ? `${formatYtCount(video.views)} مشاهدة`
                : video.isShort
                  ? "مقطع قصير"
                  : "فيديو تعليمي"}
              {video.publishedAt ? ` · ${formatYtDateAr(video.publishedAt)}` : ""}
            </p>
          </div>

          <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#EEE3D6] pt-2.5 dark:border-[#2E2119]">
            <button
              type="button"
              onClick={() => navigate(`/youtube-videos/${video.id}`)}
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#231914] px-3.5 text-[11.5px] font-extrabold text-[#FAF4EC] transition active:scale-95 dark:bg-[#EE7341]"
            >
              <Play className="size-3 translate-x-[-1px] fill-current" />
              <span>{isWatched ? "إعادة" : "ابدأ الآن"}</span>
            </button>

            <div className="flex items-center gap-1">
              {canManageChannel && (
                <button
                  type="button"
                  onClick={() => setQuizTarget(video)}
                  className="inline-flex h-8 items-center gap-1 rounded-full border border-[#DFCEBA] bg-white px-2.5 text-[11px] font-bold text-[#6E492D] transition hover:border-[#EE7341] dark:border-[#3A2B22] dark:bg-[#2A1E18] dark:text-[#E5B885]"
                >
                  <HelpCircle className="size-3.5" />
                  <span>{qCount > 0 ? `الأسئلة (${qCount})` : "سؤال"}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => handleToggleSave(video)}
                aria-label="حفظ"
                className={cn(
                  "grid size-8 place-items-center rounded-full transition hover:bg-black/5 dark:hover:bg-white/10",
                  isSaved ? "text-[#EE7341]" : "text-[#8D7665] dark:text-[#B9A28D]",
                )}
              >
                <Bookmark className={cn("size-4", isSaved && "fill-current")} />
              </button>

              {canManageChannel && video.isCustom && (
                <button
                  type="button"
                  onClick={() => void handleDeleteCustomVideo(video)}
                  aria-label="حذف"
                  className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="size-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#F6EFE6] text-[#231914] dark:bg-[#140E0A] dark:text-[#FAF4EC]"
    >
      <main className="mx-auto w-full max-w-2xl pb-28 sm:max-w-3xl">
        {/* ============================================================
         * HERO COVER BANNER (matches mockup dark brown "Learn & Grow")
         * ============================================================ */}
        <div className="relative h-44 w-full overflow-hidden rounded-b-[28px] bg-[linear-gradient(125deg,#241710_0%,#472E1E_55%,#6E492D_100%)] shadow-[0_14px_34px_-22px_rgba(24,14,8,0.85)] sm:h-52">
          {/* Subtle decorative rings & book silhouettes */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-14 size-64 rounded-full border border-[#E5B885]/14"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-10 right-6 size-44 rounded-full border border-[#E5B885]/10"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-16 left-6 size-56 rounded-full bg-[#C97B48]/22 blur-2xl"
          />
          {/* Minimalist books silhouette on the left side */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-5 flex items-end gap-1.5 opacity-22"
          >
            <span className="h-24 w-7 rounded-t-md bg-[#E8C9A5]" />
            <span className="h-16 w-6 rounded-t-md bg-[#D6AD80]" />
            <span className="h-20 w-7 rounded-t-md bg-[#E8C9A5]" />
          </div>

          {/* Serif italic "Learn & Grow" text */}
          <p
            dir="ltr"
            aria-hidden="true"
            className="pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 select-none font-serif text-[26px] italic tracking-wide text-[#D9A76A]/85 sm:bottom-8 sm:text-[32px]"
          >
            Learn &amp; Grow
          </p>

          {/* Back Arrow inside cover (top-right in RTL) */}
          <button
            type="button"
            onClick={() => navigate("/settings")}
            aria-label="رجوع"
            className="absolute right-4 top-4 grid size-10 place-items-center rounded-full bg-white/22 text-white backdrop-blur-sm transition hover:bg-white/32 active:scale-95"
          >
            <ChevronRight className="size-5" />
          </button>
        </div>

        {/* ============================================================
         * PROFILE HEADER:
         * - Circular avatar overlaps bottom-RIGHT of cover
         * - Teacher name + @handle sit EXACTLY directly under cover on the LEFT
         * - متابعة & مراسلة sit DIRECTLY below the avatar row!
         * ============================================================ */}
        <section className="px-4 sm:px-6">
          <div className="flex items-start justify-between gap-3">
            {/* RIGHT (RTL start): Overlapping Circular Avatar */}
            <div className="relative -mt-[50px] shrink-0 sm:-mt-[56px]">
              <div className="size-[98px] overflow-hidden rounded-full bg-[#2B1F19] ring-[5px] ring-[#F6EFE6] shadow-[0_10px_24px_-10px_rgba(35,25,20,0.55)] dark:ring-[#140E0A] sm:size-[110px]">
                {!channelAvatarBroken ? (
                  <img
                    src={channel.avatarUrl}
                    alt={channel.name}
                    referrerPolicy="no-referrer"
                    onError={() => setChannelAvatarBroken(true)}
                    className="size-full object-cover"
                  />
                ) : (
                  <div className="grid size-full place-items-center text-2xl font-extrabold text-[#F5CCA6]">
                    FQ
                  </div>
                )}
              </div>
              <span
                title="حساب موثّق"
                className="absolute bottom-1 left-0 grid size-6 place-items-center rounded-full bg-[#F6EFE6] dark:bg-[#140E0A]"
              >
                <BadgeCheck className="size-5 fill-[#EE7341] text-white" />
              </span>
            </div>

            {/* LEFT (RTL end): Name & Handle DIRECTLY beneath the cover image on the left! */}
            <div
              dir="ltr"
              className="flex min-w-0 flex-1 flex-col items-start justify-start pt-2.5 text-left"
            >
              <h1 className="max-w-full truncate font-display text-[20px] font-extrabold leading-tight tracking-tight text-[#231914] dark:text-[#FAF4EC] sm:text-[23px]">
                {channel.name}
              </h1>
              <div className="mt-0.5 flex flex-wrap items-center gap-2">
                <span className="font-mono text-[12.5px] font-semibold text-[#7A6353] dark:text-[#C5AE98]">
                  {channel.handle}
                </span>
                {(isDev || isSupervisor) && (
                  <span
                    dir="rtl"
                    className="inline-flex items-center gap-1 rounded-full bg-[#EE7341]/14 px-2 py-0.5 text-[10px] font-bold text-[#C85626] dark:text-[#F4A27B]"
                  >
                    <ShieldCheck className="size-3" />
                    <span>{isDev ? "مطوّر" : "مشرف"}</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* ACTION ROW: DIRECTLY beneath the circular avatar! */}
          <div className="mt-3.5 flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleToggleFollow}
              className={cn(
                "inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full text-[14px] font-extrabold transition active:scale-[0.98]",
                followed
                  ? "border border-[#D5C3B0] bg-[#EFE5D8] text-[#231914] dark:border-[#4A382C] dark:bg-[#2B1F19] dark:text-[#FAF4EC]"
                  : "bg-[#EE7341] text-white shadow-[0_12px_24px_-12px_rgba(238,115,65,0.85)] hover:bg-[#E16634]",
              )}
            >
              {followed ? <Check className="size-4" /> : <UserPlus className="size-4" />}
              <span>{followed ? "متابَع" : "متابعة"}</span>
            </button>

            <button
              type="button"
              onClick={() => setContactOpen(true)}
              className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#E5D7C6] bg-[#FCF8F3] text-[14px] font-extrabold text-[#231914] shadow-2xs transition hover:bg-white active:scale-[0.98] dark:border-[#3A2B22] dark:bg-[#231914] dark:text-[#FAF4EC]"
            >
              <MessageCircle className="size-4" />
              <span>مراسلة</span>
            </button>

            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              aria-label="المزيد من الخيارات"
              className="grid size-11 shrink-0 place-items-center rounded-full border border-[#E5D7C6] bg-[#FCF8F3] text-[#5C4639] shadow-2xs transition hover:bg-white active:scale-95 dark:border-[#3A2B22] dark:bg-[#231914] dark:text-[#E6D5C3]"
            >
              <MoreHorizontal className="size-5" />
            </button>
          </div>

          {/* ============================================================
           * 3-TAB CAPSULE: الكورسات | المقاطع | المنشورات
           * ============================================================ */}
          <div className="mt-4 flex items-center gap-1 rounded-full border border-[#E8DAC8] bg-[#FCF8F3] p-1 dark:border-[#33251D] dark:bg-[#1E1612]">
            {(
              [
                { id: "courses", label: "الكورسات" },
                { id: "videos", label: "المقاطع" },
                { id: "posts", label: "المنشورات" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={cn(
                  "flex-1 rounded-full py-2.5 text-[13.5px] font-extrabold transition whitespace-nowrap",
                  tab === item.id
                    ? "bg-[#231914] text-[#FAF4EC] shadow-xs dark:bg-[#FAF4EC] dark:text-[#231914]"
                    : "text-[#4E3B30] hover:text-[#231914] dark:text-[#C5AE98] dark:hover:text-[#FAF4EC]",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        </section>

        {/* ============================================================
         * TAB CONTENT
         * ============================================================ */}
        <section className="mt-5 px-4 sm:px-6">
          {/* TAB 1: الكورسات (Exact warm ivory cards with right text & left peach illustration) */}
          {tab === "courses" && (
            <div className="space-y-3.5">
              {courseTracks.map((track) => {
                const trackWatched = track.videos.filter((v) =>
                  saved.watchedIds.includes(v.id),
                ).length;
                const trackPct =
                  track.videos.length > 0
                    ? Math.round((trackWatched / track.videos.length) * 100)
                    : 0;
                const quizTotal = track.videos.reduce(
                  (acc, v) => acc + (quizzes[v.id]?.length ?? 0),
                  0,
                );

                return (
                  <article
                    key={track.id}
                    onClick={() => handleOpenCourseTrack(track)}
                    className="group flex cursor-pointer items-center justify-between gap-4 rounded-[26px] border border-[#E8DAC8] bg-[#FCF8F3] p-4 shadow-[0_8px_22px_-18px_rgba(35,25,20,0.35)] transition hover:border-[#D2AE8A] active:scale-[0.99] dark:border-[#33251D] dark:bg-[#1E1612] sm:p-5"
                  >
                    {/* Right side (RTL start): Title, meta, badge, progress bar + ابدأ الآن */}
                    <div className="flex min-w-0 flex-1 flex-col justify-between self-stretch text-right">
                      <div>
                        <h2 className="font-display text-[16px] font-extrabold leading-snug text-[#231914] transition group-hover:text-[#D96534] dark:text-[#FAF4EC] sm:text-[17.5px]">
                          {track.title}
                        </h2>
                        <p className="mt-1 text-[12px] font-semibold text-[#7A6353] tabular-nums dark:text-[#C5AE98]">
                          {track.videos.length}{" "}
                          {track.videos.length === 1 ? "درس" : "دروس"}
                          {quizTotal > 0 ? ` · ${quizTotal} أسئلة تفاعلية` : ""}
                        </p>
                        <p className="mt-1 text-[11.5px] font-bold text-[#D97A42] dark:text-[#F0A472]">
                          {track.badge}
                        </p>
                      </div>

                      <div className="mt-3.5 flex items-center gap-3">
                        <div className="h-[6px] flex-1 overflow-hidden rounded-full bg-[#EFE2D3] dark:bg-[#34251C]">
                          <div
                            className="h-full rounded-full bg-[#EE7341] transition-all duration-500"
                            style={{ width: `${trackPct}%` }}
                          />
                        </div>
                        <span className="shrink-0 text-[12.5px] font-extrabold text-[#231914] dark:text-[#FAF4EC]">
                          {trackPct > 0 ? (trackPct === 100 ? "مُكتمل" : "أكمل الآن") : "ابدأ الآن"}
                        </span>
                      </div>
                    </div>

                    {/* Left side (RTL end): Crisp warm-peach illustration */}
                    <div className="size-24 shrink-0 overflow-hidden rounded-[20px] bg-[#F5E6D6] ring-1 ring-[#E8D6C2] dark:ring-[#3A2B22] sm:size-[106px]">
                      <img
                        src={track.image}
                        alt={track.title}
                        className="size-full object-cover transition duration-300 group-hover:scale-[1.04]"
                      />
                    </div>
                  </article>
                );
              })}

              {/* Quick Management Strip for Dev / Supervisor only */}
              {canManageChannel && (
                <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setDashboardOpen(true)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#231914] px-4 text-xs font-extrabold text-[#FAF4EC] shadow-xs transition hover:opacity-92 active:scale-95 dark:bg-[#EE7341]"
                  >
                    <SlidersHorizontal className="size-3.5" />
                    <span>لوحة المشرف</span>
                  </button>
                  {isDev && (
                    <button
                      type="button"
                      onClick={() => setSupervisorsOpen(true)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#DFCEBA] bg-white px-4 text-xs font-bold text-[#4A382C] hover:border-[#EE7341] dark:border-[#3A2B22] dark:bg-[#231914] dark:text-[#E9DACB]"
                    >
                      <ShieldCheck className="size-3.5 text-[#EE7341]" />
                      <span>إدارة المشرفين</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setAddModalOpen(true)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#DFCEBA] bg-white px-4 text-xs font-bold text-[#4A382C] hover:border-[#EE7341] dark:border-[#3A2B22] dark:bg-[#231914] dark:text-[#E9DACB]"
                  >
                    <Plus className="size-3.5 text-[#EE7341]" />
                    <span>إضافة مقطع جديد</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: المقاطع (Clean video grid with supervisor quiz controls) */}
          {tab === "videos" && (
            <div className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1 sm:max-w-xs">
                  <Search className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-[#8C7463]" />
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ابحث في المقاطع..."
                    className="h-10 w-full rounded-full border border-[#E4D6C4] bg-white pr-10 pl-4 text-xs outline-none focus:border-[#EE7341] dark:border-[#3A2B22] dark:bg-[#1E1612]"
                  />
                </div>
                <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
                  {YOUTUBE_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.id)}
                      className={cn(
                        "shrink-0 rounded-full px-3.5 py-1.5 text-[11.5px] font-bold transition whitespace-nowrap",
                        category === cat.id
                          ? "bg-[#EE7341] text-white"
                          : "border border-[#E4D6C4] bg-white text-[#5E493C] dark:border-[#3A2B22] dark:bg-[#1E1612] dark:text-[#C8B19B]",
                      )}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              {canManageChannel && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E6D4C0] bg-[#FCF8F3] px-3.5 py-2.5 dark:border-[#3A2B22] dark:bg-[#1E1612]">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#4A382C] dark:text-[#E9DACB]">
                    <ShieldCheck className="size-4 text-[#EE7341]" />
                    <span>
                      {videos.filter((v) => (quizzes[v.id]?.length ?? 0) > 0).length} من{" "}
                      {videos.length} مقاطع بها أسئلة
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDashboardOpen(true)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#231914] px-3.5 text-[11px] font-extrabold text-[#FAF4EC] transition hover:opacity-92 active:scale-95 dark:bg-[#EE7341]"
                  >
                    <SlidersHorizontal className="size-3.5" />
                    <span>لوحة المشرف</span>
                  </button>
                </div>
              )}

              {filteredVideos.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-[#DFCEBA] bg-white p-12 text-center dark:border-[#3A2B22] dark:bg-[#1E1612]">
                  <Search className="mx-auto size-8 text-[#9E8774]" />
                  <p className="mt-2 text-sm font-extrabold">لا توجد مقاطع مطابقة</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {filteredVideos.map(renderVideoCard)}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: المنشورات (Teacher bio, links, stats & saved notes) */}
          {tab === "posts" && (
            <div className="space-y-4">
              <article className="rounded-[24px] border border-[#E8DAC8] bg-[#FCF8F3] p-5 dark:border-[#33251D] dark:bg-[#1E1612]">
                <h2 className="font-display text-base font-extrabold">نبذة عن المدرّسة</h2>
                <p className="mt-2 text-xs leading-relaxed text-[#5E493C] dark:text-[#D5C0AA]">
                  {channel.bioAr}
                </p>
                <div className="mt-4 flex flex-wrap gap-4 border-t border-[#EEE3D6] pt-3.5 text-xs font-bold tabular-nums text-[#7A6353] dark:border-[#2E2119] dark:text-[#C5AE98]">
                  <span>{videos.length} مقاطع تعليمية</span>
                  <span>{formatYtCount(totalViews)} مشاهدة</span>
                  <span>{saved.notes.length} ملاحظات محفوظة</span>
                </div>
              </article>

              {saved.notes.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="font-display text-sm font-extrabold">ملاحظاتي الأخيرة</h3>
                  {saved.notes.map((note) => {
                    const vid = videos.find((v) => v.id === note.videoId);
                    return (
                      <article
                        key={note.id}
                        className="rounded-2xl border border-[#E8DAC8] bg-[#FCF8F3] p-4 dark:border-[#33251D] dark:bg-[#1E1612]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => navigate(`/youtube-videos/${note.videoId}`)}
                            className="line-clamp-1 text-right text-xs font-extrabold text-[#D96534] hover:underline dark:text-[#F0A472]"
                          >
                            {vid?.title ?? "مقطع يوتيوب"}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              deleteYoutubeNote(note.id);
                              toast.info("تم حذف الملاحظة");
                            }}
                            aria-label="حذف الملاحظة"
                            className="text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                        <p className="mt-1.5 whitespace-pre-wrap text-xs leading-relaxed">
                          {note.text}
                        </p>
                      </article>
                    );
                  })}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {socialLinks.map((link) => (
                  <a
                    key={link.url}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-2 rounded-2xl border border-[#E8DAC8] bg-[#FCF8F3] px-3.5 py-3 text-xs font-extrabold transition hover:border-[#EE7341] dark:border-[#33251D] dark:bg-[#1E1612]"
                  >
                    <span className={link.accent}>{link.label}</span>
                    <ExternalLink className="size-3.5 text-muted-foreground" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </section>
      </main>

      {/* Contact / Messaging Sheet */}
      {contactOpen && (
        <div
          className="fixed inset-0 z-50 grid place-items-end bg-black/50 p-3 backdrop-blur-[2px] sm:place-items-center"
          onClick={() => setContactOpen(false)}
        >
          <div
            dir="rtl"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[28px] border border-[#E2D4C3] bg-[#FCF8F3] p-5 shadow-2xl dark:border-[#3A2B22] dark:bg-[#1E1611]"
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-base font-extrabold">التواصل مع {channel.name}</h3>
              <button
                type="button"
                onClick={() => setContactOpen(false)}
                aria-label="إغلاق"
                className="grid size-8 place-items-center rounded-full hover:bg-black/5"
              >
                <X className="size-4.5" />
              </button>
            </div>
            <p className="mb-4 text-xs text-muted-foreground">
              اختر القناة الرسمية المفضلة للتواصل أو متابعة الدروس المباشرة.
            </p>
            <div className="space-y-2">
              {socialLinks.map((link) => (
                <a
                  key={link.url}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-12 items-center justify-between rounded-2xl border border-[#E8DACA] bg-white px-4 text-xs font-extrabold transition hover:border-[#EE7341] dark:border-[#34251C] dark:bg-[#271C16]"
                >
                  <span className={link.accent}>{link.label}</span>
                  <ExternalLink className="size-4 text-muted-foreground" />
                </a>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* More Options Sheet (...) */}
      {moreOpen && (
        <div
          className="fixed inset-0 z-50 grid place-items-end bg-black/50 p-3 backdrop-blur-[2px] sm:place-items-center"
          onClick={() => setMoreOpen(false)}
        >
          <div
            dir="rtl"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-[28px] border border-[#E2D4C3] bg-[#FCF8F3] p-4 shadow-2xl dark:border-[#3A2B22] dark:bg-[#1E1611]"
          >
            <div className="mb-2 flex items-center justify-between px-1">
              <span className="font-display text-sm font-extrabold">خيارات الصفحة</span>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="إغلاق"
                className="grid size-8 place-items-center rounded-full hover:bg-black/5"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="space-y-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => void handleRefreshAll()}
                className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 hover:bg-black/5 dark:hover:bg-white/5"
              >
                <RefreshCw className={cn("size-4 text-[#EE7341]", refreshing && "animate-spin")} />
                <span>تحديث المقاطع والأسئلة</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  setTab("posts");
                }}
                className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 hover:bg-black/5 dark:hover:bg-white/5"
              >
                <StickyNote className="size-4 text-[#EE7341]" />
                <span>نبذة وملاحظاتي ({saved.notes.length})</span>
              </button>
              <a
                href={channel.channelUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMoreOpen(false)}
                className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 hover:bg-black/5 dark:hover:bg-white/5"
              >
                <Youtube className="size-4 text-[#CC2929]" />
                <span>فتح القناة على يوتيوب</span>
              </a>
              {canManageChannel && (
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    setDashboardOpen(true);
                  }}
                  className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-[#C85626] hover:bg-[#EE7341]/10 dark:text-[#F4A27B]"
                >
                  <SlidersHorizontal className="size-4" />
                  <span>لوحة تحكم المشرف</span>
                </button>
              )}
              {isDev && (
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    setSupervisorsOpen(true);
                  }}
                  className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-[#C85626] hover:bg-[#EE7341]/10 dark:text-[#F4A27B]"
                >
                  <ShieldCheck className="size-4" />
                  <span>إدارة مشرفي القناة</span>
                </button>
              )}
              {canManageChannel && (
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    setAddModalOpen(true);
                  }}
                  className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-[#C85626] hover:bg-[#EE7341]/10 dark:text-[#F4A27B]"
                >
                  <Plus className="size-4" />
                  <span>إضافة مقطع جديد للقناة</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Channel Supervisors Modal (Developer Only) */}
      {supervisorsOpen && isDev && (
        <ChannelSupervisorsModal
          channel={channel}
          onClose={() => setSupervisorsOpen(false)}
        />
      )}

      {/* Supervisor Control Panel Sheet */}
      {dashboardOpen && canManageChannel && (
        <SupervisorDashboardSheet
          channel={channel}
          videos={videos}
          quizzes={quizzes}
          isDev={isDev}
          onClose={() => setDashboardOpen(false)}
          onAddVideo={() => setAddModalOpen(true)}
          onManageSupervisors={() => setSupervisorsOpen(true)}
        />
      )}

      {/* Video Quiz Editor Modal (Developer or Channel Supervisor) */}
      {quizTarget && canManageChannel && (
        <VideoQuizEditorModal
          channelId={channel.id}
          videoId={quizTarget.id}
          videoTitle={quizTarget.title}
          initialQuestions={quizzes[quizTarget.id] ?? []}
          onClose={() => setQuizTarget(null)}
        />
      )}

      {/* Add Custom Video Modal */}
      {addModalOpen && canManageChannel && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/55 p-4 backdrop-blur-[2px]"
          onClick={() => setAddModalOpen(false)}
        >
          <form
            dir="rtl"
            onSubmit={handleAddVideo}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-3 rounded-[26px] border border-[#E2D4C3] bg-[#FCF8F3] p-5 shadow-2xl dark:border-[#3A2B22] dark:bg-[#1E1611]"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-extrabold">إضافة مقطع للقناة</h3>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                aria-label="إغلاق"
                className="grid size-8 place-items-center rounded-full hover:bg-black/5"
              >
                <X className="size-4.5" />
              </button>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold">رابط يوتيوب</label>
              <input
                required
                dir="ltr"
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                placeholder="https://youtube.com/shorts/..."
                className="h-10 w-full rounded-xl border border-[#DFCEBA] bg-white px-3 text-xs outline-none focus:border-[#EE7341] dark:border-[#3A2B22] dark:bg-[#271C16]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold">عنوان المقطع</label>
              <input
                required
                maxLength={140}
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="عنوان واضح ومختصر..."
                className="h-10 w-full rounded-xl border border-[#DFCEBA] bg-white px-3 text-xs outline-none focus:border-[#EE7341] dark:border-[#3A2B22] dark:bg-[#271C16]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold">التصنيف</label>
              <select
                value={newCat}
                onChange={(e) => setNewCat(e.target.value as Exclude<YoutubeVideoCategory, "all">)}
                className="h-10 w-full rounded-xl border border-[#DFCEBA] bg-white px-3 text-xs outline-none focus:border-[#EE7341] dark:border-[#3A2B22] dark:bg-[#271C16]"
              >
                {YOUTUBE_CATEGORIES.filter((c) => c.id !== "all").map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold">وصف قصير (اختياري)</label>
              <textarea
                rows={2}
                maxLength={500}
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="ملخص سريع..."
                className="w-full rounded-xl border border-[#DFCEBA] bg-white p-3 text-xs outline-none focus:border-[#EE7341] dark:border-[#3A2B22] dark:bg-[#271C16]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="h-10 rounded-full border border-[#DFCEBA] px-4 text-xs font-bold dark:border-[#3A2B22]"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={savingVideo}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#EE7341] px-5 text-xs font-extrabold text-white disabled:opacity-60"
              >
                {savingVideo && <LoaderCircle className="size-3.5 animate-spin" />}
                <span>نشر المقطع</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
